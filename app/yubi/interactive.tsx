"use client";

import { useState, useSyncExternalStore } from "react";
import s from "./yubi.module.css";

const BULBS = ["#ff5a4f", "#ffd166", "#5ad19a", "#6cc3ff", "#ff9f43"];

export function HeroKey() {
  const [lit, setLit] = useState(false);

  return (
    <header className={s.hero} data-lit={lit}>
      <div className={s.lights} aria-hidden="true">
        {Array.from({ length: 15 }, (_, i) => (
          <i key={i} style={{ "--bulb": BULBS[i % BULBS.length], "--i": i } as React.CSSProperties} />
        ))}
      </div>
      {lit && (
        <div className={s.snow} aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  left: `${(i * 37) % 100}%`,
                  "--size": `${5 + ((i * 7) % 8)}px`,
                  "--time": `${7 + ((i * 5) % 7)}s`,
                  "--wait": `${-((i * 3) % 11)}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div className={s.heroInner}>
        <div className={s.heroText}>
          <h1>You got a YubiKey!</h1>
          <p>It’s a tiny key that keeps strangers and robots out of your accounts.</p>
          <p className={s.cue} role="status">
            {lit ? "That’s the whole trick. A website asks, you touch the gold part." : "Go on, touch the gold part."}
          </p>
        </div>
        <div className={s.ornament}>
          <svg viewBox="0 0 200 440" aria-hidden="true">
            <path d="M100 0V70" stroke="#f0bd55" strokeWidth="5" />
            <path d="M100 62C60 20 38 48 62 64S100 66 100 62C140 20 162 48 138 64S100 66 100 62Z" fill="#f4f8f8" />
            <path d="M98 66 78 100M102 66l20 34" stroke="#f4f8f8" strokeWidth="9" strokeLinecap="round" />
            <path
              fillRule="evenodd"
              d="M66 84h68a34 34 0 0 1 34 34v212a22 22 0 0 1-22 22H54a22 22 0 0 1-22-22V118a34 34 0 0 1 34-34Zm34 18a17 17 0 1 0 0 34 17 17 0 0 0 0-34Z"
              fill="#17191c"
            />
            <path d="M42 122a26 26 0 0 1 26-28" stroke="#5a6067" strokeWidth="4" fill="none" strokeLinecap="round" />
            <rect x="68" y="352" width="64" height="62" rx="16" fill="#c9d1d6" />
            <rect x="80" y="398" width="40" height="8" rx="4" fill="#5a6067" />
          </svg>
          <button type="button" className={s.gold} onClick={() => setLit((v) => !v)} aria-pressed={lit}>
            <span className={s.srOnly}>Touch the gold part of the key</span>
          </button>
        </div>
      </div>
    </header>
  );
}

const LOCKS = [
  {
    name: "Just a password",
    safe: false,
    headline: "It’s in. The cookies are gone.",
    why: "It found your password in a leak from some shopping site you forgot about, then tried it on your email. It doesn’t even eat. It took the cookies out of spite.",
  },
  {
    name: "Password + texted code",
    safe: false,
    headline: "It’s in. It took one phone call.",
    why: "It called as “your bank,” sounded lovely, and asked for the code you just got. Texted codes beat passwords alone, but you can be talked out of one.",
  },
  {
    name: "Password + YubiKey",
    safe: true,
    headline: "Locked out. The cookies are safe.",
    why: "It has your password, but the key is in your pocket and it has no fingers. A fake website won’t help it either: the key checks the site’s real address and won’t work on a copy.",
  },
];

function Robot({ x, y, sad }: { x: number; y: number; sad?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-30 34h60v46h-60z" fill="#8fa0a8" />
      <path d="M-14 46h28v16h-28z" fill="#2a3338" />
      <circle cx="-6" cy="54" r="3" fill="#f0bd55" />
      <circle cx="6" cy="54" r="3" fill="#ff5a4f" />
      <path d="M-10 26h20v10h-20z" fill="#5c6a71" />
      <path d="M0-34v-14" stroke="#5c6a71" strokeWidth="5" />
      <circle cy="-50" r="7" fill="#ff5a4f" />
      <path d="M-50-14h12v20h-12zM38-14h12v20h-12z" fill="#5c6a71" />
      <rect x="-42" y="-34" width="84" height="62" rx="9" fill="#b9c6cc" />
      <rect x="-33" y="-24" width="66" height="26" rx="6" fill="#20272b" />
      <circle cx="-16" cy="-11" r="8" fill="#ff5a4f" />
      <circle cx="16" cy="-11" r="8" fill="#ff5a4f" />
      <path
        d={sad ? "M-28-24-6-19V-26H-28ZM28-24 6-19V-26H28Z" : "M-28-20-6-13V-26H-28ZM28-20 6-13V-26H28Z"}
        fill="#20272b"
        transform={sad ? "scale(-1 1)" : undefined}
      />
      <path d={sad ? "M-16 20Q0 7 16 20" : "M-18 10Q0 26 18 10"} stroke="#20272b" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  );
}

export function RobotTest() {
  const [pick, setPick] = useState(0);
  const lock = LOCKS[pick];

  return (
    <section className={s.night}>
      <div className={s.nightInner}>
        <div>
          <h2>Can the robot get in?</h2>
          <p>It already knows your password. Pick a lock and see how it does.</p>
          <div className={s.locks} role="group" aria-label="Pick a lock">
            {LOCKS.map((l, i) => (
              <button key={l.name} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
                {l.name}
              </button>
            ))}
          </div>
          <div className={s.verdict} role="status">
            <h3>{lock.headline}</h3>
            <p>{lock.why}</p>
          </div>
        </div>
        <svg
          className={s.house}
          viewBox="0 0 520 400"
          role="img"
          aria-label={lock.safe ? "A robot stuck outside in the snow" : "A robot inside the house, and the cookies are gone"}
        >
          <circle cx="452" cy="62" r="26" fill="#f4e7b8" />
          <path d="M80 46h44v90H80z" fill="#6d1020" />
          <path d="M72 36h60v18H72z" fill="#f4f8f8" />
          <path d="M40 170h340v196H40z" fill="#a5182d" />
          <path d="M14 182 210 54l196 128Z" fill="#6d1020" />
          <path d="M6 184 210 46l204 138q-10 16-28 4L210 70 34 188q-18 12-28-4Z" fill="#f4f8f8" />
          <clipPath id="yubi-window">
            <path d="M66 206h166v110H66z" />
          </clipPath>
          <path d="M66 206h166v110H66z" fill="#ffd98a" />
          <g className={s.fade} data-show={!lock.safe} clipPath="url(#yubi-window)">
            <Robot x={128} y={268} />
          </g>
          <path d="M184 306h40l-5 8h-30z" fill="#f4f8f8" />
          <g className={s.fade} data-show={lock.safe} fill="#a8672f">
            <circle cx="195" cy="300" r="8" />
            <circle cx="211" cy="300" r="8" />
            <circle cx="203" cy="289" r="8" />
          </g>
          <path d="M66 206h166v110H66z" fill="none" stroke="#f4f8f8" strokeWidth="9" />
          <path d="M56 314h186v14H56z" fill="#f4f8f8" />
          <path d="M276 222h74v144h-74z" fill="#1c5a48" stroke="#f4f8f8" strokeWidth="7" />
          <circle cx="313" cy="262" r="18" fill="none" stroke="#5ad19a" strokeWidth="9" />
          <path d="m303 281 10-6 10 6v9l-10-5-10 5z" fill="#ff5a4f" />
          <circle cx="337" cy="306" r="6" fill="#f0bd55" />
          <path d="M-1000 372Q-300 330 40 354Q290 366 520 354T1600 366V404H-1000Z" fill="#f4f8f8" />
          <g className={s.fade} data-show={lock.safe}>
            <Robot x={456} y={290} sad />
            <path d="M412 258q44-26 88 0-44-6-88 0Z" fill="#f4f8f8" />
          </g>
        </svg>
      </div>
    </section>
  );
}

type Guide = { name: string; note?: string; href?: string; link?: string; steps: string[] };

const GUIDES: Guide[] = [
  {
    name: "Google",
    note: "Gmail, YouTube, Google Photos. Easiest on a computer.",
    href: "https://myaccount.google.com/security",
    link: "Open Google security settings",
    steps: [
      "Sign in and open the Security page.",
      "Choose 2-Step Verification, and turn it on if it’s off.",
      "Choose Passkeys and security keys, then Use a security key.",
      "Plug in your key and touch it when it blinks.",
      "Give it a name you’ll recognize, like “Christmas key.”",
      "Back in 2-Step Verification, find Backup codes and print them. Don’t skip this one!",
    ],
  },
  {
    name: "Microsoft",
    note: "Outlook, Hotmail, Xbox, Windows. Easiest on a computer.",
    href: "https://account.microsoft.com/security",
    link: "Open Microsoft security settings",
    steps: [
      "Sign in and open the Security page.",
      "Open the advanced security options.",
      "Choose Add a new way to sign in or verify.",
      "Choose Face, fingerprint, PIN, or security key.",
      "If it offers to save to your computer, pick Security key instead.",
      "Plug in your key, enter or create its PIN, and touch it.",
      "Back in the advanced security options, find Recovery code, make a new one and print it. Don’t skip this one!",
    ],
  },
  {
    name: "Apple",
    note: "Skip this one for now. Apple only allows it if you have two keys, and you have one. If you ever buy a second, here’s how. Your iPhone, iPad and Mac need to be reasonably up to date (iOS 16.3 or macOS 13.2, or newer), and iCloud for Windows won’t work afterward.",
    href: "https://support.apple.com/en-us/102637",
    link: "Read Apple’s instructions",
    steps: [
      "Have both keys next to you.",
      "On your iPhone, open Settings and tap your name.",
      "Tap Sign-In & Security, then Two-Factor Authentication.",
      "Tap Security Keys, then add your first key by following the screen.",
      "Add the second key the same way.",
      "Keep the second key at home, away from the first one.",
    ],
  },
  {
    name: "Everything else",
    note: "Lots of sites work with YubiKeys, though some banks still don’t.",
    steps: [
      "Sign in and look for Settings, then Security.",
      "Look for the words “security key,” “passkey,” or “two-factor.”",
      "Choose to add a security key, then follow the screen.",
      "Print the backup codes if the site gives you some. If it doesn’t, keep your phone number on the account as a second way in.",
    ],
  },
];

// Checked-off steps live in this browser only.
const STORE = "yubi-steps";
const listeners = new Set<() => void>();
let fallback = "";

function readDone() {
  try {
    return localStorage.getItem(STORE) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeDone(value: string) {
  fallback = value;
  try {
    localStorage.setItem(STORE, value);
  } catch {
    // Private browsing: progress lasts until the page closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function SetupGuide() {
  const [pick, setPick] = useState(0);
  const saved = useSyncExternalStore(subscribe, readDone, () => "");
  const done = new Set(saved.split(",").filter(Boolean));
  const guide = GUIDES[pick];
  const finished = guide.steps.every((_, i) => done.has(`${pick}-${i}`));

  function toggle(id: string) {
    if (done.has(id)) done.delete(id);
    else done.add(id);
    writeDone([...done].join(","));
  }

  return (
    <section className={s.setup} id="setup">
      <div className={s.setupInner}>
        <h2>Set it up</h2>
        <p className={s.lede}>
          Start with your email. Whoever has your email can reset the password on almost everything
          else.
        </p>
        <div className={s.backup}>
          <h3>You have one key, so print your backup codes</h3>
          <p>
            Backup codes are one-time passwords that let you in if your key is lost. Print them the
            same day you set up your key, and keep the paper at home with your passport and other
            important things. Never read one to anybody who calls you.
          </p>
        </div>
        <p className={s.pin}>
          <strong>Your key might ask you to make up a PIN.</strong> It belongs to the key, not to a
          website. Write it down and keep it with your backup codes, not with the key.
        </p>

        <div className={s.tabs} role="group" aria-label="Pick an account">
          {GUIDES.map((g, i) => (
            <button key={g.name} type="button" aria-pressed={i === pick} onClick={() => setPick(i)}>
              {g.name}
            </button>
          ))}
        </div>
        <div className={s.guide}>
          {guide.note && <p>{guide.note}</p>}
          {guide.href && (
            <a href={guide.href} target="_blank" rel="noreferrer">
              {guide.link}
            </a>
          )}
          <ul>
            {guide.steps.map((step, i) => {
              const id = `${pick}-${i}`;
              return (
                <li key={id}>
                  <label>
                    <input type="checkbox" checked={done.has(id)} onChange={() => toggle(id)} />
                    <span>{step}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className={s.finished} role="status">
            {finished ? "All done! Somewhere, a robot is furious." : ""}
          </p>
          <p className={s.small}>Websites move their buttons around. If a name doesn’t match exactly, look for something close.</p>
        </div>
      </div>
    </section>
  );
}
