import { isTappable, soundOn } from "./sound";

afterEach(() => localStorage.clear());

test("tap sounds are off until turned on", () => {
  expect(soundOn()).toBe(false);
  localStorage.setItem("tap-sound", "on");
  expect(soundOn()).toBe(true);
  localStorage.setItem("tap-sound", "off");
  expect(soundOn()).toBe(false);
});

test("buttons and links click, plain text and disabled buttons stay quiet", () => {
  document.body.innerHTML = `
    <button id="save"><span id="label">Save</span></button>
    <button id="off" disabled>Off</button>
    <a id="link" href="/plan">Plan</a>
    <p id="text">Just text</p>`;
  const el = (id: string) => document.getElementById(id);
  expect(isTappable(el("label"))).toBe(true); // a tap on the text inside a button counts
  expect(isTappable(el("link"))).toBe(true);
  expect(isTappable(el("off"))).toBe(false);
  expect(isTappable(el("text"))).toBe(false);
  expect(isTappable(null)).toBe(false);
});
