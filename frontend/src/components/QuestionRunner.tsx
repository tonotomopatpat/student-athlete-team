import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import type { QuestionPublic, ReportResult, SubmitResult } from "../lib/api";
import { ReportQuestion } from "./ReportQuestion";
import { Button, FormError, Mastery, errorMessage } from "./ui";

interface Props {
  questions: QuestionPublic[];
  submit: (answers: { question_id: number; chosen_index: number }[], attemptId: string) => Promise<SubmitResult>;
  onFinished?: (result: SubmitResult) => void;
  doneAction: ReactNode;
  draftKey?: string;
}

const LETTERS = "ABCDEF";

function readDraft(key: string | undefined, questions: QuestionPublic[]) {
  if (!key) return null;
  try {
    const draft = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!draft || draft.ids !== questions.map(q => q.id).join(",") || !questions[draft.index]) return null;
    return { index: Number(draft.index), chosen: draft.chosen as Record<number, number> };
  } catch {
    return null;
  }
}

export function QuestionRunner({ questions, submit, onFinished, doneAction, draftKey }: Props) {
  const [draft] = useState(() => readDraft(draftKey, questions));
  const [index, setIndex] = useState(draft?.index ?? 0);
  const [chosen, setChosen] = useState<Record<number, number>>(draft?.chosen ?? {});
  // getRandomValues also works on a phone connected to a local HTTP dev server.
  const [attemptId] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join(""),
  );
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!draftKey) return;
    try {
      if (result) sessionStorage.removeItem(draftKey);
      else sessionStorage.setItem(draftKey, JSON.stringify({ ids: questions.map(q => q.id).join(","), index, chosen }));
    } catch {
      // Storage may be disabled. The current activity still works in memory.
    }
  }, [draftKey, questions, index, chosen, result]);

  if (result) return <Results questions={questions} chosen={chosen} result={result} doneAction={doneAction} />;

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const answeredAll = questions.every((q) => chosen[q.id] !== undefined);

  const finish = async () => {
    setPending(true);
    setError(null);
    try {
      const outcome = await submit(questions.map((q) => ({ question_id: q.id, chosen_index: chosen[q.id] })), attemptId);
      setResult(outcome);
      onFinished?.(outcome);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  };

  return (
    <section aria-labelledby="question-heading" className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="label" id="question-heading">
          Question <span className="num">{index + 1}</span> of <span className="num">{questions.length}</span>
        </p>
        <div className="flex gap-1" aria-hidden>
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={`h-2 w-6 rounded-full ${i === index ? "bg-accent" : chosen[q.id] !== undefined ? "bg-ink-soft" : "bg-muted"}`}
            />
          ))}
        </div>
      </div>
      <fieldset disabled={pending || !!error} className="space-y-3">
        <legend className="mb-3 text-xl font-bold leading-snug">{question.text}</legend>
        {question.choices.map((choice, choiceIndex) => {
          const selected = chosen[question.id] === choiceIndex;
          return (
            <label
              key={choiceIndex}
              className={`flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-4 py-3 ${
                selected ? "bg-accent-soft outline-2 -outline-offset-2 outline-accent" : "bg-surface hover:bg-muted"
              }`}
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                className="size-5 accent-accent-fill"
                checked={selected}
                onChange={() => setChosen((current) => ({ ...current, [question.id]: choiceIndex }))}
              />
              <span className="font-medium text-ink-soft">{LETTERS[choiceIndex]}</span>
              <span className="text-lg">{choice}</span>
            </label>
          );
        })}
      </fieldset>
      <FormError message={error} />
      <div className="flex justify-between gap-3">
        <Button variant="secondary" disabled={pending || !!error || index === 0} onClick={() => setIndex(index - 1)}>
          Back
        </Button>
        {isLast ? (
          <Button loading={pending} disabled={!answeredAll} onClick={() => void finish()}>
            Submit answers
          </Button>
        ) : (
          <Button disabled={chosen[question.id] === undefined} onClick={() => setIndex(index + 1)}>
            Next
          </Button>
        )}
      </div>
      {isLast && !answeredAll && <p className="text-sm text-ink-soft">Answer every question to submit.</p>}
    </section>
  );
}

function Results({
  questions,
  chosen,
  result,
  doneAction,
}: {
  questions: QuestionPublic[];
  chosen: Record<number, number>;
  result: SubmitResult;
  doneAction: ReactNode;
  draftKey?: string;
}) {
  const byId = new Map(result.results.map((r) => [r.question_id, r]));
  const delta = Math.round((result.mastery_after - result.mastery_before) * 100);
  const [reportedIds, setReportedIds] = useState<number[]>([]);
  const [mastery, setMastery] = useState(result.mastery_after);
  const onReport = (change: ReportResult, reported: boolean) => {
    setMastery(change.mastery);
    setReportedIds((ids) => (reported ? [...ids, change.question_id] : ids.filter((id) => id !== change.question_id)));
  };
  return (
    <section aria-labelledby="result-heading" className="space-y-6">
      <div>
        <h2 id="result-heading" className="text-2xl">
          <span className="num">{result.correct_count}</span> of <span className="num">{result.total}</span> correct
        </h2>
        <div className="mt-4 space-y-2">
          <p className="label">Mastery estimate</p>
          {reportedIds.length === 0 ? (
            <>
              <Mastery value={result.mastery_before} label="Mastery before" />
              <Mastery value={result.mastery_after} from={result.mastery_before} label="Mastery after" />
              <p className="flex items-center gap-2 font-semibold" role="status">
                {result.mastered
                  ? <><SuccessCheck />You have mastered this topic.</>
                  : delta === 0
                    ? "No change this time. Review the explanations below."
                    : delta > 0
                    ? `Up ${delta} points.`
                    : `Down ${Math.abs(delta)} points. Review the explanations below.`}
              </p>
            </>
          ) : (
            <>
              <Mastery value={mastery} label="Mastery now" />
              <p className="font-semibold" role="status">
                Mastery is now {Math.round(mastery * 100)}% without the reported{" "}
                {reportedIds.length === 1 ? "question" : "questions"}.
              </p>
            </>
          )}
        </div>
      </div>
      <ol className="space-y-4">
        {questions.map((question, i) => {
          const outcome = byId.get(question.id);
          if (!outcome) return null;
          return (
            <li key={question.id} className={`rounded-xl px-4 py-3 ${outcome.correct ? "bg-ok-soft" : "bg-danger-soft"}`}>
              <p className="label !text-ink">
                {i + 1}. {outcome.correct ? "Correct" : "Not quite"}
              </p>
              <p className="font-semibold">{question.text}</p>
              {!outcome.correct && (
                <p>
                  You chose: <span className="font-semibold">{question.choices[chosen[question.id]]}</span>
                </p>
              )}
              <p>
                Answer: <span className="font-semibold">{question.choices[outcome.correct_index]}</span>
              </p>
              {outcome.explanation && <p className="text-ink-soft">{outcome.explanation}</p>}
              <ReportQuestion questionId={question.id} questionText={question.text} onChange={onReport} />
            </li>
          );
        })}
      </ol>
      <div>{doneAction}</div>
    </section>
  );
}

/** Success check (transitions.dev 10): fades in, turns upright and draws its tick once. Smaller bob than the
 * recipe's 40px, to suit a 24px icon. The tick path is about 16 units long, so 17 is its dash length. */
function SuccessCheck() {
  const [state, setState] = useState<"out" | "in">("out");
  useEffect(() => {
    const frame = requestAnimationFrame(() => setState("in"));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <span
      className="t-success-check shrink-0 text-ok"
      data-state={state}
      aria-hidden="true"
      style={{ "--check-y-amount": "12px" } as CSSProperties}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
        <circle cx="12" cy="12" r="11" className="fill-ok-soft" />
        <path
          d="M6.5 12.5l3.5 3.5 7.5-8"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ strokeDasharray: 17, strokeDashoffset: 17 }}
        />
      </svg>
    </span>
  );
}
