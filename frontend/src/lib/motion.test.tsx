import { act, render, screen } from "@testing-library/react";
import { Button, FormError } from "../components/ui";
import { cssMs, placePill } from "./motion";

/** jsdom has no layout, so give the items a position and width by hand. */
function fakeLayout(el: HTMLElement, left: number, width: number) {
  Object.defineProperty(el, "offsetLeft", { configurable: true, value: left });
  Object.defineProperty(el, "offsetWidth", { configurable: true, value: width });
}

test("the pill goes under the active item and keeps no leftover transition", () => {
  document.body.innerHTML = `
    <div id="group">
      <span id="pill" style="transition: transform 250ms"></span>
      <button id="week" data-active="false">Week</button>
      <button id="month" data-active="true">Month</button>
    </div>`;
  const pill = document.getElementById("pill")!;
  fakeLayout(document.getElementById("week")!, 4, 60);
  fakeLayout(document.getElementById("month")!, 68, 72);

  placePill(document.getElementById("group"), pill, false);
  expect(pill.style.transform).toBe("translateX(68px)");
  expect(pill.style.width).toBe("72px");
  expect(pill.style.transition).toBe("transform 250ms"); // the snap restores the transition afterwards
});

test("a form error shakes again when a different error appears", () => {
  const { container, rerender } = render(<FormError message="Wrong password." />);
  const box = () => container.querySelector('[role="alert"]')!;
  expect(box()).toHaveClass("t-input", "is-shaking");

  box().classList.remove("is-shaking"); // as when the shake ends
  rerender(<FormError message="Too many tries. Wait a minute." />);
  expect(box()).toHaveClass("is-shaking");
});

test("a quick save never shows the spinner; a slow one keeps it at least the minimum time", () => {
  vi.useFakeTimers();
  try {
    const state = () => screen.getByRole("button", { name: "Save" }).dataset.state;
    const { rerender } = render(<Button loading>Save</Button>);
    act(() => vi.advanceTimersByTime(200)); // done before the 300 ms delay
    rerender(<Button>Save</Button>);
    act(() => vi.advanceTimersByTime(1000));
    expect(state()).toBe("idle");

    rerender(<Button loading>Save</Button>);
    act(() => vi.advanceTimersByTime(300));
    expect(state()).toBe("loading");
    rerender(<Button>Save</Button>); // finished right after the spinner appeared
    act(() => vi.advanceTimersByTime(400));
    expect(state()).toBe("loading"); // still inside the 500 ms minimum
    act(() => vi.advanceTimersByTime(100));
    expect(state()).toBe("idle");
  } finally {
    vi.useRealTimers();
  }
});

test("timings are read in milliseconds whether the build wrote ms or s", () => {
  document.documentElement.style.setProperty("--t-a", ".3s");
  document.documentElement.style.setProperty("--t-b", "500ms");
  expect(cssMs("--t-a", 0)).toBe(300);
  expect(cssMs("--t-b", 0)).toBe(500);
  expect(cssMs("--t-missing", 42)).toBe(42);
});
