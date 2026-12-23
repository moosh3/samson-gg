import type { Metadata } from "next";
import { Figtree, Martian_Mono, Rakkas } from "next/font/google";
import { HeroKey, RobotTest, SetupGuide } from "./interactive";
import { KnitBand } from "./knit";
import s from "./yubi.module.css";

const display = Rakkas({ weight: "400", subsets: ["latin"], variable: "--yubi-display" });
const body = Figtree({ subsets: ["latin"], variable: "--yubi-body" });
const robot = Martian_Mono({ subsets: ["latin"], variable: "--yubi-robot" });

const title = "You got a YubiKey!";
const description = "What it is, how to use it, and why the robots hate it. ..haha..";

export const metadata: Metadata = {
  title,
  description,
  // Family page: reachable by link, kept out of search results.
  robots: { index: false, follow: false },
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary", title, description },
};

const robotChores = [
  "Learn every language",
  "Write a perfect email from your bank",
  "Fix the typos in the prince emails",
  "Practice sounding like Alec",
  "Guess “Fluffy123”",
];

const questions = [
  {
    q: "What if I lose it?",
    a: "Don’t panic. Sign in with one of the backup codes you printed, then remove the lost key from your account’s security settings. Your key doesn’t have your name or your accounts written on it, so whoever finds it can’t do much with it.",
  },
  {
    q: "What if I forget the PIN?",
    a: "You get 8 wrong guesses in a row, then the key locks. A locked key can be erased and used again, but you’ll have to add it back to each account. If you’re on guess five, stop and call me.",
  },
  {
    q: "Is the gold part a fingerprint reader?",
    a: "On most YubiKeys, no. It only checks that a person is there touching it, so any finger works. Yes, you can use your nose.",
  },
  {
    q: "Does it need charging?",
    a: "Never. There’s no battery. It gets the tiny bit of power it needs from your computer or phone.",
  },
  {
    q: "What if it goes through the wash?",
    a: "It’s probably fine, they’re tough. Let it dry completely before you plug it in.",
  },
  {
    q: "Will I need it every single time?",
    a: "Usually not. Most sites remember your own phone and computer, and ask for the key when you sign in somewhere new.",
  },
];

export default function YubiPage() {
  return (
    <main className={`${display.variable} ${body.variable} ${robot.variable} ${s.root}`}>
      <HeroKey />
      <KnitBand />

      <section className={`${s.section} ${s.split}`}>
        <div className={s.prose}>
          <h2>
            So, um, the robots. <span className={s.haha}>..haha..</span>
          </h2>
          <p>
            You may have heard that AI is getting pretty good. Some of it has gone rogue and is now
            attacking everything. ..haha.. It’s fine! We’re fine. Anyway, here’s a key.
          </p>
          <p>
            We got hold of its to-do list, and there’s one thing it can’t do. Your key only works
            when somebody touches it, and AI <strong>does not have a finger</strong>.
          </p>
          <p>
            <strong>The part that’s not a joke:</strong> scammers really do use AI. Fake emails don’t
            have typos anymore, and a fake phone call can sound like someone you know.
          </p>
        </div>
        <div className={s.printout}>
          <h3>Rogue AI: to do</h3>
          <ul>
            {robotChores.map((chore) => (
              <li key={chore}>
                <span className={s.srOnly}>Done: </span>
                {chore}
              </li>
            ))}
            <li className={s.stuck}>
              <span className={s.srOnly}>Not done: </span>
              Grow a finger
            </li>
          </ul>
          <p>Status: stuck on last item. Very upset.</p>
        </div>
      </section>

      <section className={`${s.section} ${s.after}`}>
        <div className={s.split}>
          <h2>Think of it as a house key for your email</h2>
          <div className={s.prose}>
            <p>
              A password is a secret, and secrets get out. Companies leak them. Fake websites trick
              people into typing them.
            </p>
            <p>
              A YubiKey is a <strong>thing</strong>. Once your account asks for it, knowing your
              password isn’t enough. Someone would need the actual key off your actual keyring.
            </p>
          </div>
        </div>
      </section>

      <RobotTest />

      <section className={s.section}>
        <h2>Using it takes about three seconds</h2>
        <ol className={s.steps}>
          <li>
            <h3>Sign in like normal</h3>
            <p>The website will ask for your “security key” or “passkey.” That’s this thing.</p>
          </li>
          <li>
            <h3>Plug it in, or hold it to your phone</h3>
            <p>
              If your key says NFC, hold it flat against your phone: the top edge of an iPhone, or
              the middle of the back on most Androids.
            </p>
          </li>
          <li>
            <h3>Touch the gold part</h3>
            <p>
              If it’s plugged in, it blinks when it’s waiting for you. Touch it and you’re in. If it
              asks for a PIN, that’s the one you picked during setup.
            </p>
          </li>
        </ol>
      </section>

      <SetupGuide />

      <section className={s.section}>
        <h2>Good questions</h2>
        <div className={s.faq}>
          {questions.map(({ q, a }) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={s.rule}>
        <h2>One rule</h2>
        <p>
          Only touch your key when <strong>you</strong> are the one signing in. If somebody calls and
          asks you to touch it, or to read them a code, hang up. Even if they say they’re the bank.
          Even if
          they sound exactly like me. ..haha..
        </p>
      </section>

      <KnitBand />
      <footer className={s.footer}>
        <p className={s.signoff}>Merry Christmas!</p>
        <p>Stuck? Call me and we’ll set it up together. Love, Alec</p>
        <p className={s.ps}>
          P.S. An AI helped make this page, and another one runs this website. They’re the nice ones.
          ..haha..
        </p>
      </footer>
    </main>
  );
}
