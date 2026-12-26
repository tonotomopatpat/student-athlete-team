import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SCENES, SCENE_INTERVAL_MS, SportScenes } from "./SportScenes";

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
}

describe("SportScenes", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("moves to the next sport on its own, and stops while held", () => {
    mockReducedMotion(false);
    const { rerender } = render(<SportScenes />);
    expect(screen.getByText(SCENES[0].sport)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(SCENE_INTERVAL_MS));
    expect(screen.getByText(SCENES[1].sport)).toBeInTheDocument();

    rerender(<SportScenes hold />);
    act(() => vi.advanceTimersByTime(SCENE_INTERVAL_MS * 2));
    expect(screen.getByText(SCENES[1].sport)).toBeInTheDocument();
  });

  it("doesn't rotate with reduced motion, but the arrows still work", () => {
    mockReducedMotion(true);
    render(<SportScenes />);
    act(() => vi.advanceTimersByTime(SCENE_INTERVAL_MS * 2));
    expect(screen.getByText(SCENES[0].sport)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pause sports" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Previous sport" }));
    expect(screen.getByText(SCENES[SCENES.length - 1].sport)).toBeInTheDocument();
  });

  it("shows no caption for a sport without a title", () => {
    mockReducedMotion(true);
    render(<SportScenes />);
    fireEvent.click(screen.getByRole("button", { name: "Previous sport" }));
    const last = SCENES[SCENES.length - 1];
    expect(last.caption).toBeUndefined();
    expect(screen.getByText(last.sport).nextElementSibling).toBeNull();
  });

  it("links each caption to its source", () => {
    mockReducedMotion(true);
    render(<SportScenes />);
    const link = screen.getByRole("link", { name: `${SCENES[0].sources?.[0].label} (opens in a new tab)` });
    expect(link).toHaveAttribute("href", SCENES[0].sources?.[0].url);
    expect(link).toHaveAttribute("target", "_blank");
    for (const scene of SCENES) expect(Boolean(scene.caption)).toBe(Boolean(scene.sources?.length));
  });
});
