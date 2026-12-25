import { useState } from "react";

const KEY = "tap-sound";

/** Off unless turned on in Me → Appearance (this browser only). */
export function soundOn(): boolean {
  return localStorage.getItem(KEY) === "on";
}

/** Things a student taps on purpose: buttons, links, tabs, switches. Disabled buttons stay quiet. */
const TAPPABLE = 'button:not(:disabled), a[href], [role="button"], [role="tab"], input[type="checkbox"], input[type="radio"]';

export function isTappable(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TAPPABLE) !== null;
}

let context: AudioContext | null = null;

/** A short, quiet tick made in code, so there is no sound file to download. */
function playTap(): void {
  context ??= new AudioContext();
  void context.resume();
  const now = context.currentTime;
  const tone = context.createOscillator();
  const volume = context.createGain();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(1400, now);
  tone.frequency.exponentialRampToValueAtTime(900, now + 0.03);
  volume.gain.setValueAtTime(0.06, now);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  tone.connect(volume).connect(context.destination);
  tone.start(now);
  tone.stop(now + 0.06);
}

/**
 * Called once at start-up. Listens for click, not pointerdown: phones only allow sound to start
 * after a finished tap, and click also covers Enter and Space on a focused button.
 */
export function listenForTaps(): void {
  document.addEventListener("click", (event) => {
    if (soundOn() && isTappable(event.target)) playTap();
  });
}

/** The saved choice and a setter. */
export function useTapSound(): [boolean, (on: boolean) => void] {
  const [on, setOn] = useState(soundOn);
  const save = (next: boolean) => {
    localStorage.setItem(KEY, next ? "on" : "off");
    setOn(next);
  };
  return [on, save];
}
