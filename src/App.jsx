import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";

const ease = [0.22, 1, 0.36, 1];
const BASE = import.meta.env.BASE_URL;
const M = `${BASE}m/`;
const JOB = "https://jobs.ashbyhq.com/compound/ea671c11-4246-422a-95d7-6b021f163dd0";
const ADV = "https://compoundplanning.com/advisors";
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const HERO_WORDS = ["actually answer.", "read to the end.", "forward to a partner."];

/* the hero's live message: a template that rewrites itself into a note written for one advisor */
const MERGE_LINE = "Hi {{first_name}}, I came across your profile and was impressed by your experience. I'd love to connect and share an exciting opportunity!";
const REAL_LINE = "Hi Dana, saw most of your clients are tech folks with stock pay. That's our whole world at Compound. Would love to connect.";

/* sample advisors. Made up for this demo, not real people. Signals are the kind FINTRX, LinkedIn and Clay give you. */
const PEOPLE = [
  {
    id: "dana",
    name: "Dana",
    role: "Advisor at a big bank's wealth arm",
    signals: [["Firm type", "Wirehouse", "FINTRX"], ["Years advising", "14", "FINTRX"], ["Clients", "Mostly tech employees with stock pay", "LinkedIn bio"], ["Pain we answer", "“I earn a fraction of the value I create and have no upside.”", "your /advisors page"]],
    seq: [
      { ch: "LinkedIn invite", day: "Day 1", text: "Hi Dana, saw most of your clients are tech folks with stock pay. That's our whole world at Compound. Would love to connect." },
      { ch: "Email", day: "Day 3", subject: "your stock-pay clients", text: "Hi Dana,\n\nMost advisors we talk to at big firms say the same thing: they build the book, and the firm keeps the upside.\n\nAt Compound, advisors get a strong payout grid and real equity in what they build. And our team already lives in stock-pay planning, so your clients would feel at home.\n\nWorth a 30-minute intro with our recruiting lead?" },
      { ch: "LinkedIn message", day: "Day 7", text: "Dana, no pressure at all. If it helps, this is the page our advisors read first:\ncompoundplanning.com/advisors" },
    ],
  },
  {
    id: "marcus",
    name: "Marcus",
    role: "Runs a solo practice",
    signals: [["Firm type", "Independent RIA, team of one", "FINTRX"], ["Years advising", "9", "FINTRX"], ["Recent post", "About losing every Friday to paperwork", "LinkedIn"], ["Pain we answer", "“I spend too much time on manual, administrative tasks.”", "your /advisors page"]],
    seq: [
      { ch: "LinkedIn invite", day: "Day 1", text: "Hi Marcus, your post about losing Fridays to paperwork hit home. Our advisors said the same before they joined. Happy to connect." },
      { ch: "Email", day: "Day 3", subject: "your fridays back", text: "Hi Marcus,\n\nRunning a solo practice means you're the advisor, the ops team and the IT desk.\n\nAt Compound, a services team of 20+ handles the busywork, and AdvisorHQ drafts follow-ups and flags what needs you.\n\nOpen to a short call to see how it works?" },
      { ch: "LinkedIn message", day: "Day 7", text: "Marcus, if clicking around is easier than a call, the platform demo is open to anyone:\ndemo.compoundplanning.com" },
    ],
  },
  {
    id: "priya",
    name: "Priya",
    role: "Advisor at a regional firm",
    signals: [["Firm type", "Regional broker-dealer", "FINTRX"], ["Years advising", "11", "FINTRX"], ["Clients", "Several founders who just sold their company", "LinkedIn + news"], ["Pain we answer", "“We don't have services that high-net-worth clients demand.”", "your /advisors page"]],
    seq: [
      { ch: "LinkedIn invite", day: "Day 1", text: "Hi Priya, noticed a lot of your clients are founders. Sounds like their needs got complicated fast. Would love to connect." },
      { ch: "Email", day: "Day 3", subject: "when clients outgrow the firm", text: "Hi Priya,\n\nWhen a client sells a company, they suddenly need tax, estate and investment help all at once.\n\nAt Compound, all of that is in-house, so you can say yes to every part of it without sending them elsewhere.\n\nWould a quick intro with our recruiting team be useful?" },
      { ch: "LinkedIn message", day: "Day 7", text: "Priya, last note from me. If the timing is wrong, totally fine. Here's where to book whenever it's right:\ncompoundplanning.com/advisors" },
    ],
  },
];

const MERGE = (n) => [
  { ch: "LinkedIn invite", day: "Day 1", text: `Hi ${n}, I came across your profile and was impressed by your experience. I'd love to connect and share an exciting opportunity!` },
  { ch: "Email", day: "Day 3", subject: "Exciting opportunity at Compound Planning!", text: `Hi ${n},\n\nI hope this email finds you well! I wanted to reach out because Compound Planning is a fast-growing, tech-enabled RIA, and we're always looking for top talent like you.\n\nWe offer best-in-class technology, a supportive team, and competitive compensation.\n\nDo you have 15 minutes this week for a quick chat?` },
  { ch: "LinkedIn message", day: "Day 7", text: `Hi ${n}, just bumping this to the top of your inbox! Let me know if you're interested.` },
];

/* /advisors as it unfurls today (read from the page's meta tags on 8 Dec 2026), and the same card written from the page's own hero */
const CARD_TODAY = { title: "Financial Advisors | Compound Planning", desc: "Work with fiduciary advisors who specialize in equity compensation, tax strategy, and wealth management for tech professionals and entrepreneurs." };
const CARD_FIXED = { title: "Join Compound Planning | The tech-enabled RIA for modern advisors", desc: "Grow your advisory business your way, supported by an AI-powered wealth platform and a proactive services team." };
const META_FIX = `// pages/advisors: the two lines a shared link reads
<title>Join Compound Planning | The tech-enabled RIA for modern advisors</title>
<meta name="description" content="Grow your advisory business your way, supported by an AI-powered wealth platform and a proactive services team." />
<meta property="og:title" content="Join Compound Planning | The tech-enabled RIA for modern advisors" />
<meta property="og:description" content="Grow your advisory business your way, supported by an AI-powered wealth platform and a proactive services team." />`;

const MEDIA = [
  { src: `${M}technology.png`, label: "Technology" },
  { src: `${M}team.png`, label: "Team" },
  { src: `${M}services.png`, label: "Services" },
  { src: `${M}growth.png`, label: "Growth" },
  { src: `${M}compensation.png`, label: "Compensation" },
];
const PRESS = ["forbes", "barrons", "nyt", "axios", "wealthmanagement", "investmentnews", "yc"];

const STEPS = [
  ["Pick the right advisors", "Pull from FINTRX by firm type, years in, and where they are. Skip anyone already in HubSpot."],
  ["Find one real reason", "Enrich in Clay with their bio, recent posts and client niche. Each person gets one line that could only be about them."],
  ["Send three short touches", "LinkedIn invite, one email, one follow-up, through HeyReach and Smartlead. Stop everything the moment they reply."],
  ["Hand over warm calls", "Booked intros land in HubSpot for the recruiting lead. Every Friday: what we sent, who replied, who booked, what to cut."],
];

function useSmoothScroll() {
  useEffect(() => {
    if (reduced()) return;
    let lenis, id = 0, alive = true;
    const onClick = (e) => {
      const a = e.target.closest('a[href^="#"]');
      const href = a?.getAttribute("href");
      if (!a || !href || href === "#" || !lenis) return;
      const el = document.querySelector(href);
      if (el) { e.preventDefault(); lenis.scrollTo(el, { offset: -84 }); }
    };
    import("lenis").then(({ default: Lenis }) => {
      if (!alive) return;
      lenis = new Lenis({ lerp: 0.1 });
      const raf = (t) => { lenis.raf(t); id = requestAnimationFrame(raf); };
      id = requestAnimationFrame(raf);
    });
    document.addEventListener("click", onClick);
    return () => { alive = false; cancelAnimationFrame(id); lenis?.destroy(); document.removeEventListener("click", onClick); };
  }, []);
}

function Reveal({ children, delay = 0, className = "", y = 22, as = "div", ...rest }) {
  const C = motion[as];
  return (
    <C className={className} initial={{ opacity: 0, y, filter: "blur(8px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.9, delay, ease }} {...rest}>
      {children}
    </C>
  );
}

function RotatingWord({ word }) {
  return (
    <span className="relative inline-block h-[1.08em] overflow-hidden align-top">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="inline-flex" initial="hidden" animate="show" exit="exit">
          {word.split("").map((ch, k) => (
            <motion.span key={k} className="inline-block whitespace-pre"
              variants={{ hidden: { y: "100%", opacity: 0, filter: "blur(6px)" }, show: { y: 0, opacity: 1, filter: "blur(0px)" }, exit: { y: "-100%", opacity: 0, filter: "blur(6px)", transition: { duration: 0.22, delay: k * 0.006, ease: "easeIn" } } }}
              transition={{ duration: 0.5, delay: k * 0.022, ease }}>{ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function useTyped(text, speed = 14, start = true) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!start) { setN(0); return; }
    if (reduced()) { setN(text.length); return; }
    setN(0);
    let i = 0;
    const id = setInterval(() => { i += 2; setN(Math.min(i, text.length)); if (i >= text.length) clearInterval(id); }, speed);
    return () => clearInterval(id);
  }, [text, start, speed]);
  return [text.slice(0, n), n >= text.length];
}

const BTN = "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full transition duration-300 active:scale-[.97]";
const Chev = () => <svg width="8" height="12" viewBox="0 0 8 12" aria-hidden="true"><path d="M1.5 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>;

function ConceptStrip() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex h-7 items-center justify-center bg-ink px-3 text-center text-[12px] leading-none text-white/90">
      <span>Concept by <a href="https://dhruvpaleja.vercel.app" className="underline underline-offset-2">Dhruv Paleja</a> &middot; not Compound Planning&rsquo;s official site</span>
    </div>
  );
}

function Nav() {
  return (
    <motion.header initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="fixed inset-x-0 top-7 z-50 border-b border-line bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <a href="#top" aria-label="Back to top" className="flex items-baseline gap-2">
          <span className="font-serif text-[26px] leading-none tracking-[-0.02em]">dhruv</span>
          <span className="hidden text-[14px] text-mute sm:inline">for Compound</span>
        </a>
        <nav className="mx-auto hidden items-center gap-8 text-[15px] text-iron md:flex">
          {[["#sequence", "Sequences"], ["#link", "Your link"], ["#plan", "The plan"], ["#me", "Me"]].map(([h, t]) => (
            <a key={h} href={h} className="transition hover:text-ink">{t}</a>
          ))}
        </nav>
        <a href={JOB} className={`${BTN} pill ml-auto px-4 py-2 text-[15px] md:ml-0`}>The role <Chev /></a>
      </div>
    </motion.header>
  );
}

function HeroMessage() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (reduced()) { setPhase(1); return; }
    const id = setInterval(() => setPhase((p) => (p + 1) % 2), 5200);
    return () => clearInterval(id);
  }, []);
  const [typed, done] = useTyped(phase ? REAL_LINE : MERGE_LINE, 22, true);
  return (
    <div className="card w-full max-w-[470px] overflow-hidden rounded-2xl text-left">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-lilac text-[14px] text-iris">D</span>
        <div className="min-w-0">
          <p className="text-[15px] font-medium">Dana</p>
          <p className="text-[12px] text-mute">Advisor at a big bank&rsquo;s wealth arm &middot; sample</p>
        </div>
        <span className={`ml-auto shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] transition-colors duration-500 ${phase ? "bg-mint text-pine" : "bg-[#fde8e6] text-[#a0322a]"}`}>{phase ? "Written for her" : "Mail merge"}</span>
      </div>
      <div className="min-h-[150px] bg-fog px-4 py-5">
        <div className={`ml-auto max-w-[88%] rounded-2xl rounded-br-md px-4 py-3 text-[15px] leading-snug transition-colors duration-500 ${phase ? "bg-ink text-white" : "bg-white text-iron ring-1 ring-line"}`}>
          <span className={done ? "" : "caret"}>{typed}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-4 py-2.5 text-[12px] text-mute">
        <span>LinkedIn invite note</span>
        <span className="ml-auto flex gap-1.5">{[0, 1].map((k) => <span key={k} className={`h-1.5 rounded-full transition-all duration-500 ${k === phase ? "w-5 bg-ink" : "w-1.5 bg-cloud"}`} />)}</span>
      </div>
    </div>
  );
}

function Hero() {
  const [i, setI] = useState(0);
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const msgY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  useEffect(() => {
    if (reduced()) return;
    const id = setInterval(() => setI((v) => (v + 1) % HERO_WORDS.length), 3600);
    return () => clearInterval(id);
  }, []);
  return (
    <section id="top" ref={ref} className="relative overflow-hidden bg-white pb-16 pt-36 sm:pb-24 sm:pt-44">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }} className="text-[15px] text-mute">
            For the GTM Engineer, Advisor Recruiting role
          </motion.p>
          <h1 className="mt-5 font-bold leading-[1.02] tracking-[-0.05em] [font-size:clamp(2.6rem,5.4vw,5.2rem)]">
            {"Recruiting messages advisors".split(" ").map((w, k) => (
              <motion.span key={k} className="mr-[0.22em] inline-block" initial={{ opacity: 0, y: 28, filter: "blur(10px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.9, delay: 0.15 + k * 0.07, ease }}>{w}</motion.span>
            ))}
            <br />
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="font-serif font-normal tracking-[-0.03em] text-iris"><RotatingWord word={HERO_WORDS[i]} /></motion.span>
          </h1>
          <Reveal delay={0.4} className="mt-8 max-w-[520px]">
            <p className="text-[19px] leading-relaxed text-ash">You want outreach that doesn&rsquo;t read like a mail merge. So I wrote some. Pick a sample advisor below and compare.</p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <a href="#sequence" className={`${BTN} pill px-5 py-3 text-[16px]`}>See the sequences <Chev /></a>
              <a href="#link" className="inline-flex items-center gap-2 text-[16px] text-ink hover:opacity-70">A fix for your link <Chev /></a>
            </div>
          </Reveal>
        </div>
        <div className="relative min-h-[420px] sm:min-h-[460px]">
          <motion.img src={`${M}advisor_hero.png`} alt="Compound advisors and the account view, from compoundplanning.com" style={{ y: imgY }}
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, delay: 0.2, ease }}
            className="absolute right-0 top-0 w-[92%] max-w-[560px] opacity-90" />
          <motion.div style={{ y: msgY }} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.5, ease }} className="absolute bottom-0 left-0 w-[96%] sm:w-[86%]">
            <HeroMessage />
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  const row = [...MEDIA, ...MEDIA];
  return (
    <section aria-label="Images from compoundplanning.com/advisors" className="overflow-hidden border-y border-line bg-fog py-14 sm:py-20">
      <Reveal className="mx-auto mb-10 flex max-w-[1200px] flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-end lg:justify-between">
        <p className="max-w-[560px] text-[18px] leading-relaxed text-ash">Your advisors page already makes the case: technology, team, services, growth, pay. Good outbound just gets the right advisor to read it.</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 opacity-70">
          {PRESS.map((p) => <img key={p} src={`${M}${p}.png`} alt={p} className="h-5 w-auto object-contain grayscale" />)}
        </div>
      </Reveal>
      <div className="flex w-max gap-5 [animation:ticker_55s_linear_infinite] hover:[animation-play-state:paused]">
        {row.map((m, k) => (
          <figure key={k} className="w-[260px] shrink-0 sm:w-[320px]">
            <div className="card aspect-square overflow-hidden rounded-2xl"><img src={m.src} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
            <figcaption className="mt-3 text-[15px] text-iron">{m.label}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Copy({ text, dark = false }) {
  const [ok, setOk] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard?.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1600); }); }}
      className={`${BTN} px-3 py-1.5 text-[13px] ${dark ? "border border-white/25 text-white/85 hover:bg-white hover:text-ink" : "border border-line text-iron hover:border-ink/40"}`}>{ok ? "Copied" : "Copy"}</button>
  );
}

function Touch({ t, k }) {
  const text = t.subject ? `Subject: ${t.subject}\n\n${t.text}` : t.text;
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: k * 0.08, ease }} className="relative pl-7">
      <span className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-ink" />
      {k < 2 && <span className="absolute bottom-[-18px] left-[4.5px] top-5 w-px bg-line" />}
      <div className="flex items-center gap-2 text-[13px] text-mute"><span className="text-ink">{t.day}</span> &middot; {t.ch}<span className="ml-auto"><Copy text={text} /></span></div>
      <div className="mt-2 rounded-2xl border border-line bg-white p-4">
        {t.subject && <p className="mb-2 text-[14px] text-mute">Subject: <span className="text-ink">{t.subject}</span></p>}
        <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-iron">{t.text}</p>
      </div>
    </motion.div>
  );
}

/* the wow: choose an advisor, see the signals, flip between the mail merge and the version written for them */
function Sequence() {
  const [id, setId] = useState(PEOPLE[0].id);
  const [mode, setMode] = useState("real");
  const p = PEOPLE.find((x) => x.id === id);
  const seq = mode === "real" ? p.seq : MERGE(p.name);
  return (
    <section id="sequence" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
      <Reveal>
        <h2 className="max-w-[16ch] font-bold leading-[1.04] tracking-[-0.045em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">Same advisor. Two very different messages.</h2>
        <p className="mt-5 max-w-[600px] text-[18px] leading-relaxed text-ash">Three sample advisors (made up, not real people). Each one gets a single reason to reply, taken from what they&rsquo;d actually care about and answered with your own page.</p>
      </Reveal>
      <div className="mt-10 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-1" role="tablist" aria-label="Sample advisors">
            {PEOPLE.map((x) => (
              <button key={x.id} role="tab" aria-selected={x.id === id} onClick={() => setId(x.id)}
                className={`rounded-2xl border p-3 text-left transition sm:p-4 ${x.id === id ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/30"}`}>
                <span className="block text-[16px] font-medium">{x.name}</span>
                <span className={`mt-0.5 block text-[13px] leading-snug ${x.id === id ? "text-white/70" : "text-mute"}`}>{x.role}</span>
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-line bg-fog p-4">
            <p className="text-[14px] text-mute">What we know about {p.name}</p>
            <dl className="mt-3 space-y-3">
              {p.signals.map(([k, v, src]) => (
                <div key={k}>
                  <dt className="flex text-[12px] text-mute">{k}<span className="ml-auto text-iris">{src}</span></dt>
                  <dd className="text-[15px] leading-snug text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-fog p-4 sm:p-6">
          <div className="inline-flex rounded-full bg-white p-1 ring-1 ring-line" role="tablist" aria-label="Message style">
            {[["merge", "Mail merge"], ["real", "Written for them"]].map(([k, t]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)}
                className={`rounded-full px-4 py-2 text-[14px] transition ${mode === k ? "bg-ink text-white" : "text-iron hover:text-ink"}`}>{t}</button>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={id + mode} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-6 space-y-6">
              {seq.map((t, k) => <Touch key={k} t={t} k={k} />)}
            </motion.div>
          </AnimatePresence>
          <p className="mt-6 border-t border-line pt-4 text-[14px] leading-snug text-ash">
            {mode === "real" ? "No returns, no promises, no numbers about money. Short enough that compliance can approve the whole set in one read." : "This is what most advisors already get every week. It could be about anyone, so it gets read by no one."}
          </p>
        </div>
      </div>
    </section>
  );
}

function LinkCard({ d }) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white text-left">
      <img src={`${M}advisors.jpg`} alt="" className="aspect-[1.91/1] w-full object-cover" />
      <div className="border-t border-line px-3 py-2.5">
        <p className="line-clamp-2 text-[15px] font-medium leading-snug text-ink">{d.title}</p>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-mute">{d.desc}</p>
        <p className="mt-1 text-[12px] text-mute">compoundplanning.com</p>
      </div>
    </div>
  );
}

function LinkFix() {
  const [fixed, setFixed] = useState(false);
  const d = fixed ? CARD_FIXED : CARD_TODAY;
  return (
    <section id="link" className="border-y border-line bg-fog py-16 sm:py-24">
      <div className="mx-auto grid max-w-[1200px] items-start gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_440px]">
        <Reveal>
          <h2 className="max-w-[17ch] font-bold leading-[1.04] tracking-[-0.045em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">Your recruiting link talks to clients.</h2>
          <p className="mt-5 max-w-[560px] text-[18px] leading-relaxed text-ash">When a recruiter pastes <a href={ADV} className="text-ink underline underline-offset-2">compoundplanning.com/advisors</a> into a message, the preview tells the advisor to &ldquo;work with fiduciary advisors&rdquo;. It reads like you&rsquo;re pitching them as a client. The page itself is right; only the two lines a link preview reads are borrowed from the client side.</p>
          <p className="mt-4 max-w-[560px] text-[18px] leading-relaxed text-ash">The fix uses your page&rsquo;s own headline, word for word.</p>
          <div className="mt-7 rounded-2xl bg-ink p-4 text-white sm:p-5">
            <div className="flex items-center"><span className="text-[14px]">The change</span><span className="ml-auto"><Copy text={META_FIX} dark /></span></div>
            <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed text-white/80">{META_FIX}</pre>
          </div>
        </Reveal>
        <Reveal delay={0.1} className="card rounded-3xl p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-ink text-[13px] text-white">R</span>
            <div><p className="text-[14px] font-medium">Your recruiter</p><p className="text-[12px] text-mute">LinkedIn message to an advisor</p></div>
          </div>
          <p className="mt-4 rounded-2xl rounded-tl-md bg-fog px-4 py-3 text-[15px] text-iron">Here&rsquo;s the page our advisors read first: compoundplanning.com/advisors</p>
          <div className="mt-3"><AnimatePresence mode="wait" initial={false}><motion.div key={String(fixed)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease }}><LinkCard d={d} /></motion.div></AnimatePresence></div>
          <div className="mt-4 inline-flex rounded-full bg-fog p-1 ring-1 ring-line" role="tablist" aria-label="Link preview">
            {[[false, "Today"], [true, "Fixed"]].map(([v, t]) => (
              <button key={t} role="tab" aria-selected={fixed === v} onClick={() => setFixed(v)} className={`rounded-full px-4 py-2 text-[14px] transition ${fixed === v ? "bg-ink text-white" : "text-iron"}`}>{t}</button>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Plan() {
  return (
    <section id="plan" className="mx-auto max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
      <Reveal>
        <h2 className="max-w-[18ch] font-bold leading-[1.04] tracking-[-0.045em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">How I&rsquo;d keep the calendar full.</h2>
        <p className="mt-5 max-w-[600px] text-[18px] leading-relaxed text-ash">Your tools stay. HubSpot, Clay and FINTRX are the base; HeyReach and Smartlead send. My first weeks would go into clean data and steady weekly volume.</p>
      </Reveal>
      <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(([h, p], k) => (
          <Reveal as="li" key={h} delay={k * 0.07} className="rounded-3xl border border-line bg-white p-5 sm:p-6">
            <span className="font-serif text-[40px] leading-none text-iris">{k + 1}</span>
            <p className="mt-5 text-[18px] font-medium tracking-[-0.01em]">{h}</p>
            <p className="mt-2 text-[15px] leading-relaxed text-ash">{p}</p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}

function Me() {
  return (
    <section id="me" className="px-3 pb-16 sm:px-6 sm:pb-24">
      <div className="mx-auto max-w-[1200px] overflow-hidden rounded-[28px] bg-ink px-5 py-14 text-white sm:px-12 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
            <h2 className="font-bold leading-[1.04] tracking-[-0.045em] [font-size:clamp(2.1rem,4.4vw,3.7rem)]">I already do this every day.</h2>
            <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-white/75">I&rsquo;m Dhruv, 20, from Mumbai. Right now I research companies, build each one a page like this, and write short notes by email, LinkedIn, X and Instagram. I&rsquo;d love to point that at financial advisors for you. I can join immediately.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={JOB} className={`${BTN} bg-white px-5 py-3 text-[16px] text-ink hover:bg-cloud`}>See the role <Chev /></a>
              <a href="https://dhruvpaleja.vercel.app" className={`${BTN} border border-white/25 px-5 py-3 text-[16px] hover:bg-white/10`}>My work</a>
              <a href="https://www.linkedin.com/in/dhruvpaleja" className={`${BTN} border border-white/25 px-5 py-3 text-[16px] hover:bg-white/10`}>LinkedIn</a>
            </div>
          </Reveal>
          <Reveal delay={0.1} className="space-y-3">
            {[
              ["Outreach that gets read", "From age 15 I ran communications at Go Shoonya and did 600+ interviews. I pitched VCs for Soul Yatri, the startup I co-founded."],
              ["Builder, not just a sender", "5 years with TypeScript, React, Node and Python. I built Soul Yatri's backend, including an AI calling agent, so Clay tables and APIs feel normal."],
              ["Growth basics", "2 years of SEO and hands-on Meta and Google ads, so I'm used to tracking what each lead costs."],
            ].map(([h, p]) => (
              <div key={h} className="rounded-2xl border border-white/12 bg-white/[.04] p-4 sm:p-5">
                <p className="text-[16px] font-medium">{h}</p>
                <p className="mt-1 text-[15px] leading-snug text-white/65">{p}</p>
              </div>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default function App() {
  useSmoothScroll();
  return (
    <>
      <ConceptStrip />
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Sequence />
        <LinkFix />
        <Plan />
        <Me />
      </main>
      <footer className="px-5 pb-10 text-center text-[13px] text-mute sm:px-8">
        Unsolicited concept by Dhruv Paleja, not affiliated with Compound Planning. Images, press logos and typefaces belong to Compound and are shown from compoundplanning.com for this review. Page text and link preview read on 8 Dec 2026. Dana, Marcus and Priya are made-up examples, not real advisors. Nothing here is investment advice.
      </footer>
    </>
  );
}
