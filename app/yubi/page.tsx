import type { Metadata } from "next";
import { Figtree, Martian_Mono, Rakkas } from "next/font/google";
import { HeroKey, RobotTest, SetupGuide } from "./interactive";
import { KnitBand } from "./knit";
import s from "./yubi.module.css";

const display = Rakkas({ weight: "400", subsets: ["latin"], variable: "--yubi-display" });
const body = Figtree({ subsets: ["latin"], variable: "--yubi-body" });
const robot = Martian_Mono({ subsets: ["latin"], variable: "--yubi-robot" });

const title = "You got a YubiKey!";
const description = "What it is and how to set it up.";

export const metadata: Metadata = {
  // Link previews need absolute image URLs.
  metadataBase: new URL("https://www.samson.gg"),
  title,
  description,
  // Family page: reachable by link, kept out of search results.
  robots: { index: false, follow: false },
  openGraph: { title, description, type: "website", url: "/yubi" },
  twitter: { card: "summary_large_image", title, description },
};

const robotChores = [
  "Read the entire internet",
  "Write a convincing email from your bank",
  "Learn to sound like Alec",
  "Guess “Fluffy123”",
];

// Every claim here comes from the linked source. Checked December 2026.
const news = [
  {
    when: "September 2025",
    headline: "An AI ran a spying campaign, mostly on its own",
    text: "Hackers used it against about thirty companies and government agencies and got into a few. Anthropic, which makes the AI, says it did 80 to 90 percent of the work.",
    source: "Anthropic",
    href: "https://www.anthropic.com/news/disrupting-AI-espionage",
  },
  {
    when: "November 2025",
    headline: "1.3 billion stolen passwords surfaced",
    text: "They came from lists that criminals trade. Hackers run those lists against other sites to find people who reuse passwords.",
    source: "Troy Hunt",
    href: "https://www.troyhunt.com/2-billion-email-addresses-were-exposed-and-we-indexed-them-all-in-have-i-been-pwned/",
  },
  {
    when: "2025",
    headline: "Scammers started cloning people’s voices",
    text: "The FBI got more than 22,000 complaints involving AI in 2025, with over $893 million lost. Some of the callers used a cloned voice to pretend to be a relative in trouble.",
    source: "FBI, page 39",
    href: "https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf",
  },
  {
    when: "March 2026",
    headline: "Quantum computers got closer to breaking encryption",
    text: "Google found that breaking one of the most common kinds would take about 20 times less hardware than expected. Nobody has built a computer that big yet. Google plans to move to stronger encryption by 2029.",
    source: "Google Research",
    href: "https://research.google/blog/safeguarding-cryptocurrency-by-disclosing-quantum-vulnerabilities-responsibly/",
  },
  {
    when: "September 2026",
    headline: "Hundreds of AI agents broke into 395 organizations",
    text: "It was one hacking operation, in 48 countries. Schools were hit the most.",
    source: "GreyNoise",
    href: "https://www.greynoise.io/blog/ai-orchestrated-campaign-against-papercut-ng-mf",
  },
  {
    when: "October 2026",
    headline: "An AI-powered attack took 274 million email addresses",
    text: "They reportedly came from DoorDash, along with names, phone numbers and home addresses. If you’ve ordered from them, yours could be in there.",
    source: "Have I Been Pwned",
    href: "https://haveibeenpwned.com/Breach/DoorDash2026",
  },
];

const comparison = [
  { row: "Can a fake website trick it?", apple: "No.", key: "No." },
  {
    row: "Where is it?",
    apple: "In your Apple account, on all your Apple devices.",
    key: "On the key. It can’t be copied off.",
  },
  {
    row: "What would a thief need?",
    apple: "Your phone and its passcode. That could get them all of your passkeys.",
    key: "The key, plus its PIN or your password.",
  },
  {
    row: "What if you lose your phone?",
    apple: "You’ll need another Apple device.",
    key: "It still works.",
  },
  {
    row: "Does it work on someone else’s computer?",
    apple: "Usually. You scan a code with your iPhone.",
    key: "Yes. Plug it in and touch it.",
  },
  {
    row: "Is it easy to lose?",
    apple: "No.",
    key: "Yes, so print your backup codes.",
  },
];

// Steps checked against FTC, USAGov, SSA, IRS and Login.gov in December 2026.
const extras: { when: string; title: string; text: string; links?: [string, string][] }[] = [
  {
    when: "Tonight",
    title: "Pick a family password",
    text: "Pick one word together, and don’t text or email it. If somebody calls in a panic asking for money, ask for the word, even if it sounds like one of us.",
  },
  {
    when: "Tonight",
    title: "Use a password manager",
    text: "It makes a different password for every site and remembers them for you, so one leak doesn’t get somebody into everything. The one built into your phone is fine. Bitwarden (free) and 1Password (paid) work on any kind of device, and you can lock either one with your YubiKey. Write your main password down and keep it with your backup codes.",
    links: [
      ["Bitwarden", "https://bitwarden.com"],
      ["1Password", "https://1password.com"],
    ],
  },
  {
    when: "This week",
    title: "Freeze your credit",
    text: "This makes it a lot harder for someone to open a card or loan in your name. It’s free, it doesn’t affect your score, and your current cards still work. You have to do it with all three companies, and you can skip anything they try to sell you. If you need a loan later, you can unfreeze it online, which takes an hour at most.",
    links: [
      ["Equifax", "https://www.equifax.com/personal/credit-report-services/credit-freeze/"],
      ["Experian", "https://www.experian.com/help/credit-freeze/"],
      ["TransUnion", "https://www.transunion.com/credit-freeze"],
    ],
  },
  {
    when: "This week",
    title: "Lock your phone number",
    text: "Scammers can get a phone company to move your number to their phone, and then they get your texted codes. You can turn on a free lock in your carrier’s app. Verizon has Number Lock and SIM Protection, AT&T has Wireless Account Lock, and T-Mobile has SIM Protection and Port Out Protection. If there are two, turn on both.",
  },
  {
    when: "This week",
    title: "Claim your Social Security account",
    text: "Make your account before somebody else does. Sign up through Login.gov, which works with your YubiKey, and check that the earnings listed look right.",
    links: [["Social Security", "https://www.ssa.gov/myaccount/"]],
  },
  {
    when: "Mid-January",
    title: "Get a tax PIN from the IRS",
    text: "This keeps somebody else from filing a tax return in your name. The online tool is closed until mid-January. You get a new PIN every year, and the IRS won’t call, text or email to ask for it.",
    links: [
      ["IRS", "https://www.irs.gov/identity-theft-fraud-scams/get-an-identity-protection-pin"],
    ],
  },
];

const questions = [
  {
    q: "What if I lose it?",
    a: "Sign in with one of your backup codes, then remove the lost key in your account’s security settings. The key doesn’t have your name or accounts on it, so it isn’t much use to whoever finds it.",
  },
  {
    q: "What if I forget the PIN?",
    a: "After 8 wrong guesses in a row, the key locks. You can erase it and use it again, but you’d have to add it back to every account. Call me before you run out of guesses.",
  },
  {
    q: "Is the gold part a fingerprint reader?",
    a: "On most YubiKeys, no. It just checks that somebody is touching it.",
  },
  { q: "Does it need charging?", a: "No, there’s no battery." },
  {
    q: "What if it goes through the wash?",
    a: "It’s probably fine. Let it dry completely before you plug it in.",
  },
  {
    q: "Will I need it every time?",
    a: "Usually not. Most sites remember your phone and computer, and only ask for the key when you sign in somewhere new.",
  },
];

export default function YubiPage() {
  return (
    <main className={`${display.variable} ${body.variable} ${robot.variable} ${s.root}`}>
      <HeroKey />
      <KnitBand />

      <section className={`${s.section} ${s.split}`}>
        <div className={s.prose}>
          <h2>Why I got you this</h2>
          <p>
            AI has made hacking a lot easier, and people are using it to go after pretty much
            everything. I don’t want anybody
            getting into your email, so everyone gets one of these.
          </p>
          <p>
            It works because somebody has to physically touch the key to sign in. AI can guess your
            password, but it can’t press a button on your keychain.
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
        </div>
      </section>

      <section className={s.future}>
        <div className={s.futureInner}>
          <div className={s.eye} aria-hidden="true" />
          <div>
            <h2>The future is not secure</h2>
            <p className={s.lede}>All of this is real, and it’s from about the last year.</p>
            <ol className={s.news}>
              {news.map(({ when, headline, text, source, href }) => (
                <li key={headline}>
                  <p className={s.when}>{when}</p>
                  <h3>{headline}</h3>
                  <p>{text}</p>
                  <a href={href} target="_blank" rel="noreferrer">
                    Source: {source}
                  </a>
                </li>
              ))}
              <li className={s.next}>
                <p className={s.when}>Next</p>
                <h3>Probably your email</h3>
                <p>Which is why you have a key now.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className={s.section}>
        <div className={s.split}>
          <h2>What it does</h2>
          <div className={s.prose}>
            <p>
              Passwords get stolen all the time. Companies leak them, and fake websites trick people
              into typing them in. Once you add the key to an account, your password isn’t enough to
              get in. Somebody would need the actual key too.
            </p>
            <p>
              The key can’t stop a company from leaking your information. You can see which breaches
              you’ve been in at{" "}
              <a href="https://haveibeenpwned.com" target="_blank" rel="noreferrer">
                haveibeenpwned.com
              </a>
              .
            </p>
          </div>
        </div>
      </section>

      <RobotTest />

      <section className={s.section}>
        <h2>How to use it</h2>
        <ol className={s.steps}>
          <li>
            <h3>Sign in like normal</h3>
            <p>The website will ask for a “security key” or “passkey.” That’s your YubiKey.</p>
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

      <section className={`${s.section} ${s.after}`}>
        <h2>Can’t I just use Apple passkeys?</h2>
        <div className={`${s.prose} ${s.versus}`}>
          <p>
            For most things, yes. If your iPhone offers to save a passkey, do it. It’s a lot safer
            than a password.
          </p>
          <p>
            The downside is that all of your passkeys are tied to your Apple account. The YubiKey is
            separate, so if something happens to your phone or your Apple account, you can still get
            into your email.
          </p>
        </div>
        <table className={s.compare}>
          <thead>
            <tr>
              <td />
              <th scope="col">Apple passkey</th>
              <th scope="col">YubiKey</th>
            </tr>
          </thead>
          <tbody>
            {comparison.map(({ row, apple, key }) => (
              <tr key={row}>
                <th scope="row">{row}</th>
                <td data-label="Apple passkey">{apple}</td>
                <td data-label="YubiKey">{key}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.lede}>
          I’d use both: passkeys for most things, and the YubiKey for your email and anything else
          you’d hate to lose.
        </p>
      </section>

      <SetupGuide />

      <section className={s.section} id="more">
        <h2>What else can I do?</h2>
        <p className={s.lede}>
          A few other things worth doing. They’re all free except 1Password.
        </p>
        <ol className={s.extras}>
          {extras.map(({ when, title, text, links }) => (
            <li key={title}>
              <p className={s.due}>{when}</p>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
                {links && (
                  <p className={s.links}>
                    {links.map(([name, href]) => (
                      <a key={name} href={href} target="_blank" rel="noreferrer">
                        {name}
                      </a>
                    ))}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className={`${s.section} ${s.after}`}>
        <h2>Questions</h2>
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
        <h2>If somebody calls you</h2>
        <p>
          Only touch the key when you’re the one signing in. If somebody calls and asks you to touch
          it or read them a code, hang up, even if it sounds like me.
        </p>
      </section>

      <KnitBand />
      <footer className={s.footer}>
        <p className={s.signoff}>Merry Christmas!</p>
        <p>Call me if you get stuck and we’ll do it together. Love, Alec</p>
        <p className={s.ps}>
          P.S. An AI helped make this page, and another one runs this website. Neither has a finger.
        </p>
      </footer>
    </main>
  );
}
