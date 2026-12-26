import { useEffect, useState } from "react";
import badmintonCourt from "../assets/scenes/badminton.svg";
import basketballCourt from "../assets/scenes/basketball.svg";
import beachVolleyballCourt from "../assets/scenes/beach-volleyball.svg";
import cheerFloor from "../assets/scenes/cheer.svg";
import chessBoard from "../assets/scenes/chess.svg";
import esportsMap from "../assets/scenes/esports.svg";
import footballPitch from "../assets/scenes/football.svg";
import tableTennisTable from "../assets/scenes/table-tennis.svg";
import taekwondoArea from "../assets/scenes/taekwondo.svg";
import tennisCourt from "../assets/scenes/tennis.svg";
import swimmingPool from "../assets/scenes/swimming.svg";
import runningTrack from "../assets/scenes/track.svg";
import volleyballAttack from "../assets/scenes/volleyball-attack.svg";
import volleyballNet from "../assets/scenes/volleyball-net.svg";
import { ChevronLeftIcon, ChevronRightIcon, PauseIcon, PlayIcon } from "./Icons";

/* The sign-in pages open on Arellano's sports (feature 19). The drawings are in src/assets/scenes.
   Each caption is a senior NCAA result; the sources are in docs/features/19-sign-in-scenes.md. */

interface Source {
  label: string;
  url: string;
}

interface Scene {
  sport: string;
  /** A real NCAA title. Left out when there is none. */
  caption?: string;
  /** Where the caption can be checked; shown as links under it. */
  sources?: Source[];
  image: string;
}

const wiki = (season: number): Source => ({ label: `Wikipedia, Season ${season}`, url: `https://en.wikipedia.org/wiki/NCAA_Season_${season}` });

export const SCENES: Scene[] = [
  {
    sport: "Cheerleading",
    caption: "Chiefsquad: seven straight NCAA titles, through Season 101 (2026)",
    sources: [{ label: "Arellano University", url: "https://arellano.edu.ph/news/sports-news/arellano-chiefsquad-extends-legacy-seven-peat-title-ncaa-101-cheerleading-tilt/" }],
    image: cheerFloor,
  },
  {
    sport: "Men's volleyball",
    caption: "Chiefs: first NCAA men's volleyball title, Season 100 (2025)",
    sources: [{ label: "Arellano University", url: "https://arellano.edu.ph/news/sports-news/arellano-chiefs-finally-strike-gold-win-first-ncaa-volleyball-title-after-16-year" }],
    image: volleyballNet,
  },
  {
    sport: "Women's volleyball",
    caption: "Lady Chiefs: four NCAA titles in five seasons, Seasons 90 to 94",
    sources: [{ label: "Philstar", url: "https://www.philstar.com/sports/2019/02/14/1893504/after-historic-ncaa-three-peat-lady-chiefs-want-four-and-more" }],
    image: volleyballAttack,
  },
  {
    sport: "Basketball",
    caption: "Chiefs: NCAA finalists in Seasons 90 and 92",
    sources: [{ label: "Rappler", url: "https://www.rappler.com/sports/148892-photos-san-beda-reclaims-ncaa-championship-arellano-season-92/" }],
    image: basketballCourt,
  },
  {
    sport: "Chess",
    caption: "Chiefs: two straight NCAA chess titles, Seasons 90 and 91",
    sources: [{ label: "Philstar", url: "https://www.philstar.com/sports/2014/09/28/1374092/chiefs-nip-pirates-cop-nc-chess-title" }, wiki(91)],
    image: chessBoard,
  },
  {
    sport: "Track and field",
    caption: "Chiefs: three straight NCAA titles, Seasons 91 to 93",
    sources: [{ label: "Manila Times", url: "https://www.pressreader.com/philippines/manila-times/20180314/282226601244937" }, wiki(93)],
    image: runningTrack,
  },
  {
    sport: "Football",
    caption: "Chiefs: NCAA champions, Season 91; Braves (juniors), Season 94",
    sources: [wiki(91), wiki(94)],
    image: footballPitch,
  },
  {
    sport: "Badminton",
    caption: "Lady Chiefs: NCAA titles, Seasons 92 and 93",
    sources: [wiki(92), wiki(93)],
    image: badmintonCourt,
  },
  {
    sport: "Taekwondo",
    caption: "Braves (juniors): three straight NCAA titles, Seasons 92 to 94",
    sources: [wiki(92), wiki(93), wiki(94)],
    image: taekwondoArea,
  },
  {
    sport: "Beach volleyball",
    caption: "Braves (juniors): NCAA titles, Seasons 93 and 100",
    sources: [wiki(93), { label: "Arellano University", url: "https://arellano.edu.ph/news/sports-news/chiefs-century-arellano-ends-season-100-heart-history-and-hope/" }],
    image: beachVolleyballCourt,
  },
  { sport: "Table tennis", caption: "Braves (juniors): NCAA title, Season 92", sources: [wiki(92)], image: tableTennisTable },
  { sport: "Lawn tennis", caption: "Braves (juniors): NCAA title, Season 92", sources: [wiki(92)], image: tennisCourt },
  { sport: "Swimming", image: swimmingPool },
  { sport: "Esports", image: esportsMap },
];

export const SCENE_INTERVAL_MS = 7000;

function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduce, setReduce] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const change = () => setReduce(list.matches);
    list.addEventListener("change", change);
    return () => list.removeEventListener("change", change);
  }, []);
  return reduce;
}

function usePageHidden() {
  const [hidden, setHidden] = useState(() => document.hidden);
  useEffect(() => {
    const change = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", change);
    return () => document.removeEventListener("visibilitychange", change);
  }, []);
  return hidden;
}

const controlClass =
  "inline-flex size-11 items-center justify-center rounded-full text-ink-soft hover:bg-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-accent";

/** `hold` stops the rotation while the student is typing in the form beside it. */
export function SportScenes({ hold = false }: { hold?: boolean }) {
  const reduce = useReducedMotion();
  const hidden = usePageHidden();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const running = !reduce && !paused && !hovered && !focused && !hold && !hidden;
  const scene = SCENES[index];
  const go = (step: number) => setIndex((current) => (current + step + SCENES.length) % SCENES.length);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % SCENES.length), SCENE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [running, index]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Arellano sports"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
      }}
      className="relative isolate flex min-h-64 flex-col justify-between overflow-hidden px-5 pb-4 pt-6 lg:min-h-dvh lg:px-12 lg:pb-10 lg:pt-10"
    >
      {SCENES.map((item, i) => (
        <img
          key={item.image}
          src={item.image}
          alt=""
          data-active={i === index}
          className="t-scene absolute inset-0 -z-10 h-full w-full object-cover object-right"
        />
      ))}
      <p className="font-display text-2xl">Thesis</p>
      <div className="mt-10 max-w-xl">
        <p className="t-scene-headline text-4xl leading-[0.95] sm:text-5xl lg:text-7xl">
          Study around
          <br />
          the game.
        </p>
        <div
          aria-live={running ? "off" : "polite"}
          aria-atomic="true"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${SCENES.length}`}
          className="mt-4 min-h-28 lg:mt-6 lg:min-h-20"
        >
          <p className="font-semibold">{scene.sport}</p>
          {scene.caption && <p className="text-ink-soft">{scene.caption}</p>}
          {scene.sources && (
            <p className="text-sm text-ink-soft">
              Source:{" "}
              {scene.sources.map((source, i) => (
                <span key={source.url}>
                  {i > 0 && " · "}
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${source.label} (opens in a new tab)`}
                    className="underline underline-offset-2 hover:text-ink"
                  >
                    {source.label}
                  </a>
                </span>
              ))}
            </p>
          )}
        </div>
        <div className="-ml-3 mt-2 flex items-center lg:mt-4">
          <button type="button" className={controlClass} onClick={() => go(-1)} aria-label="Previous sport">
            <ChevronLeftIcon className="size-5" />
          </button>
          {!reduce && (
            <button
              type="button"
              className={controlClass}
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? "Play sports" : "Pause sports"}
            >
              {paused ? <PlayIcon className="size-5" /> : <PauseIcon className="size-5" />}
            </button>
          )}
          <button type="button" className={controlClass} onClick={() => go(1)} aria-label="Next sport">
            <ChevronRightIcon className="size-5" />
          </button>
          <p className="num ml-2 text-sm text-ink-soft" aria-hidden>
            {index + 1} of {SCENES.length}
          </p>
        </div>
      </div>
    </section>
  );
}
