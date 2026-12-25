import { useQuery } from "@tanstack/react-query";
import { ApiError, request, type QuickReview } from "../lib/api";
import { LinkButton, Tile } from "./ui";

/** Today's "Got a few minutes?" card (feature 18). Hidden until it knows which topic it would use. */
export function QuickReviewCard() {
  const preview = useQuery({
    queryKey: ["quick-review-preview"],
    queryFn: () => request<QuickReview>("/quick-review"),
    retry: false,
  });
  const notStarted = preview.error instanceof ApiError && preview.error.code === "no_ready_topic";
  if (!preview.data && !notStarted) return null;

  return (
    <Tile id="quick-heading" title="Got a few minutes?">
      {preview.data ? (
        <div className="space-y-3">
          <div>
            <p className="font-semibold">{preview.data.topic_name}</p>
            <p className="text-sm text-ink-soft">{preview.data.subject_name} · your weakest topic right now</p>
          </div>
          <LinkButton to="/quick-review" variant="secondary">
            Quick review: 3 questions
          </LinkButton>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-ink-soft">Take a starting quiz for a topic first. Quick review uses topics you have started.</p>
          <LinkButton to="/learn" variant="secondary">
            Go to Subjects
          </LinkButton>
        </div>
      )}
    </Tile>
  );
}
