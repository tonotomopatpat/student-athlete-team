import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QuickReviewCard } from "./QuickReviewCard";

function answer(status: number, body: unknown) {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

function show() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <QuickReviewCard />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => vi.restoreAllMocks());

test("names the topic and links to the quick review", async () => {
  answer(200, { topic_id: 2, topic_name: "Sets and Venn Diagrams", subject_name: "Mathematics", questions: [] });
  show();
  expect(await screen.findByRole("link", { name: "Quick review: 3 questions" })).toHaveAttribute("href", "/quick-review");
  expect(screen.getByText("Sets and Venn Diagrams")).toBeInTheDocument();
});

test("asks for a starting quiz when no topic has been started", async () => {
  answer(409, { detail: { code: "no_ready_topic", message: "Take the starting quiz for a topic first." } });
  show();
  expect(await screen.findByRole("link", { name: "Go to Subjects" })).toHaveAttribute("href", "/learn");
  expect(screen.queryByRole("link", { name: "Quick review: 3 questions" })).not.toBeInTheDocument();
});
