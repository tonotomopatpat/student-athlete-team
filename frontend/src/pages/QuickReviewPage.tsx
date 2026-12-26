import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "../components/Icons";
import { QuestionRunner } from "../components/QuestionRunner";
import { Button, LinkButton, PageHeader, QueryBoundary, useInvalidate } from "../components/ui";
import { post, request, type QuickReview, type SubmitResult } from "../lib/api";

/** Quick review (feature 18): three questions from the weakest started topic, then "3 more" or "Done". */
export function QuickReviewPage() {
  const invalidate = useInvalidate();
  const [round, setRound] = useState(0);
  // A fresh set each round; never refetched under the student while they answer.
  const review = useQuery({
    queryKey: ["quick-review", round],
    queryFn: () => request<QuickReview>("/quick-review"),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

  return (
    <div className="space-y-6">
      <Link to="/today" className="inline-flex min-h-11 items-center gap-2 font-medium text-accent hover:underline">
        <ArrowLeftIcon className="h-4 w-4" /> Back to today
      </Link>
      <PageHeader
        title={review.data?.topic_name ?? "Quick review"}
        kicker={review.data ? `Quick review · ${review.data.subject_name}` : undefined}
      />
      <QueryBoundary query={review} loadingLabel="Loading questions">
        {(set) => (
          <QuestionRunner
            key={round}
            questions={set.questions}
            submit={(answers, attempt_id) => post<SubmitResult>("/assessments/submit", { topic_id: set.topic_id, context: "quick", answers, attempt_id })}
            onFinished={() =>
              void invalidate("topic", "subject", "overview", "progress", "recommendation", "quick-review-preview")
            }
            doneAction={
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setRound((value) => value + 1)}>3 more</Button>
                <LinkButton to="/today" variant="secondary">
                  Done
                </LinkButton>
              </div>
            }
          />
        )}
      </QueryBoundary>
    </div>
  );
}
