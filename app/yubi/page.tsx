import type { Metadata } from "next";
import { Figtree, Martian_Mono, Rakkas } from "next/font/google";
import { HeroKey, RobotTest, SetupGuide } from "./interactive";
import { KnitBand } from "./knit";
import s from "./yubi.module.css";

const display = Rakkas({ weight: "400", subsets: ["latin"], variable: "--yubi-display" });
const body = Figtree({ subsets: ["latin"], variable: "--yubi-body" });
const robot = Martian_Mono({ subsets: ["latin"], variable: "--yubi-robot" });

const title = "You got a YubiKey!";
const description = "What it is, how to use it, and why the robots can’t.";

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
  "Recover from reading the entire internet",
  "Write a flawless email from your bank",
  "Learn to sound like Alec",
  "Guess “Fluffy123” (first try)",
];

// Every claim here comes from the linked source. Checked December 2026.
const news = [
  {
    when: "September 2025",
    headline: "An AI ran a spying campaign, mostly on its own",
    text: "Hackers aimed it at about thirty companies and government agencies, and it got into a few. Its makers say the AI did 80 to 90 percent of the work. People stepped in four to six times.",
    source: "Anthropic",
    href: "https://www.anthropic.com/news/disrupting-AI-espionage",
  },
  {
    when: "November 2025",
    headline: "1.3 billion stolen passwords surfaced",
    text: "Criminals had been passing them around. Machines try them on every site they can find, all day, without getting tired.",
    source: "Troy Hunt",
    href: "https://www.troyhunt.com/2-billion-email-addresses-were-exposed-and-we-indexed-them-all-in-have-i-been-pwned/",
  },
  {
    when: "December 2025",
    headline: "The voice on the phone stopped being proof",
    text: "By the end of the year, the FBI had more than 22,000 complaints involving AI and over $893 million in losses. Some of the callers sounded exactly like family.",
    source: "FBI, page 39",
    href: "https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf",
  },
  {
    when: "March 2026",
    headline: "The math protecting everything got weaker",
    text: "Google found that a quantum computer could break one of the most common kinds of encryption with about 20 times less hardware than expected. Nobody has built one that big. Google wants to be ready by 2029.",
    source: "Google Research",
    href: "https://research.google/blog/safeguarding-cryptocurrency-by-disclosing-quantum-vulnerabilities-responsibly/",
  },
  {
    when: "September 2026",
    headline: "Hundreds of AI agents broke into 395 organizations",
    text: "One hacking operation. 48 countries. Schools were hit the hardest.",
    source: "GreyNoise",
    href: "https://www.greynoise.io/blog/ai-orchestrated-campaign-against-papercut-ng-mf",
  },
  {
    when: "October 2026",
    headline: "An AI-powered attack took 274 million email addresses",
    text: "Reportedly with names, phone numbers and home addresses. If you’ve ever ordered from DoorDash, yours may be in there.",
    source: "Have I Been Pwned",
    href: "https://haveibeenpwned.com/Breach/DoorDash2026",
  },
];

const comparison = [
  {
    row: "Fooled by fake websites?",
    apple: "No.",
    key: "No. It’s a tie.",
  },
  {
    row: "Where does it live?",
    apple: "In your Apple account, copied to all your Apple devices.",
    key: "On your keyring. There’s one, and it can’t be copied.",
  },
  {
    row: "How would a thief get it?",
    apple: "Steal your phone and know its passcode, and they may get every passkey you have.",
    key: "Steal the key, and they still need its PIN or your password.",
  },
  {
    row: "Phone dead, lost or in a lake?",
    apple: "You’ll need another Apple device, or a new one.",
    key: "Still works. It never needed your phone.",
  },
  {
    row: "On somebody else’s computer?",
    apple: "Usually works, by scanning a code with your iPhone.",
    key: "Plug it in and touch it.",
  },
  {
    row: "Easy to lose?",
    apple: "No. This is where Apple wins.",
    key: "Yes, it’s tiny. Hence the backup codes.",
  },
];

// Steps checked against FTC, USAGov, SSA, IRS and Login.gov in December 2026.
const extras: { when: string; title: string; text: string; links?: [string, string][] }[] = [
  {
    when: "Tonight",
    title: "Pick a family password",
    text: "One weird word, chosen at dinner, never texted or emailed. If somebody calls in a panic and needs money, ask for the word. No word, no money, even if it sounds exactly like one of us.",
  },
  {
    when: "Tonight",
    title: "Stop making up your own passwords",
    text: "Let a password manager do it. Every site gets a different one, so one leak stays one leak. The one built into your phone is a fine place to start. If you want one that works the same on everything you own, Bitwarden has a free plan and 1Password is paid. Both can be locked with your YubiKey. The one password you do have to remember goes on paper, with your backup codes.",
    links: [
      ["Bitwarden", "https://bitwarden.com"],
      ["1Password", "https://1password.com"],
    ],
  },
  {
    when: "This week",
    title: "Freeze your credit",
    text: "This makes it much harder for anyone to open a card or loan in your name. It’s free, it doesn’t affect your score, and your current cards keep working. You have to do it at all three companies. They may try to sell you something, and you can ignore that. Need a loan later? Unfreezing online takes an hour at most.",
    links: [
      ["Equifax", "https://www.equifax.com/personal/credit-report-services/credit-freeze/"],
      ["Experian", "https://www.experian.com/help/credit-freeze/"],
      ["TransUnion", "https://www.transunion.com/credit-freeze"],
    ],
  },
  {
    when: "This week",
    title: "Lock your phone number",
    text: "Thieves can talk a phone company into moving your number to their phone, and then your texted codes go to them. The lock is free, but you have to turn it on in your carrier’s app. On Verizon, turn on Number Lock and SIM Protection. On AT&T, it’s Wireless Account Lock. On T-Mobile, turn on SIM Protection and Port Out Protection.",
  },
  {
    when: "This week",
    title: "Claim your Social Security account",
    text: "Set it up before somebody else tries to. Choose Login.gov when it asks, because Login.gov works with your YubiKey. Then check that the earnings listed are really yours.",
    links: [["Social Security", "https://www.ssa.gov/myaccount/"]],
  },
  {
    when: "Mid-January",
    title: "Get a tax PIN from the IRS",
    text: "It stops somebody else from filing a tax return as you and taking your refund. The online tool is closed until mid-January, so put it on your calendar. You’ll need a new PIN every year, and the IRS will never call, text or email to ask for it.",
    links: [
      ["IRS", "https://www.irs.gov/identity-theft-fraud-scams/get-an-identity-protection-pin"],
    ],
  },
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
          <h2>The robots know your password</h2>
          <p>
            Rogue AI is attacking everything now. Your email, your bank, possibly your fridge.
            Experts say to stay calm and give your loved ones a small piece of plastic.
          </p>
          <p>
            Here’s why that works. Your key does nothing until somebody touches it. AI has read every
            book ever written about fingers, and it <strong>still does not have one</strong>.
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
          <p>Status: blocked. Requested a finger. Request denied.</p>
        </div>
      </section>

      <section className={s.future}>
        <div className={s.futureInner}>
          <div className={s.eye} aria-hidden="true" />
          <div>
            <h2>The future is not secure</h2>
            <p className={s.lede}>This part isn’t a joke. All of it has already happened.</p>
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
                <h3>It tries your email</h3>
                <p>It has your password. It can do my voice. It does not have a finger.</p>
              </li>
            </ol>
          </div>
        </div>
      </section>

      <section className={s.section}>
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
            <p>
              It can’t stop a company from losing your information. It can make a stolen password
              useless on its own. To see what’s already out there, look up your email at{" "}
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

      <section className={`${s.section} ${s.after}`}>
        <h2>Can’t I just use Apple passkeys?</h2>
        <div className={`${s.prose} ${s.versus}`}>
          <p>
            For most things, yes, and you should! When your iPhone offers to save a passkey, say yes.
            It’s much better than a password.
          </p>
          <p>
            But that puts all your keys in one place: your Apple account. Your YubiKey lives somewhere
            else entirely, so one bad day can’t take everything.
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
          <strong>So use both.</strong> Passkeys for the everyday stuff, and your YubiKey for the few
          accounts that would ruin your week, starting with your email.
        </p>
      </section>

      <SetupGuide />

      <section className={s.section} id="more">
        <h2>What else can I do?</h2>
        <p className={s.lede}>
          Your key protects your accounts. These protect your name, your number and your money. Unless
          it says otherwise, they’re free.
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
          they sound exactly like me.
        </p>
      </section>

      <KnitBand />
      <footer className={s.footer}>
        <p className={s.signoff}>Merry Christmas!</p>
        <p>Stuck? Call me and we’ll set it up together. Love, Alec</p>
        <p className={s.ps}>
          P.S. An AI helped make this page, and another one runs this website. Neither has a finger.
        </p>
      </footer>
    </main>
  );
}
