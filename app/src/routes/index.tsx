import { createFileRoute } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useRef, useState } from "react";

import { ScrollScrub } from "@/components/scroll-scrub/scroll-scrub";
import { HERO_WAVE } from "@/hero-wave";
import { scrollScrubScenes, scrollScrubTheme } from "@/scroll-scrub-scenes";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [
      { rel: "canonical", href: "https://hookloop-studio.higgsfield.app/" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Inter+Tight:wght@500;600;700&family=Geist+Mono:wght@400;500;600&family=Doto:wght@700;900&display=swap",
      },
      { rel: "stylesheet", href: "/assets/hl-ui.css" },
    ],
  }),
  component: Index,
});

const DEMO_URL = "https://d2ol7oe51mr4n9.cloudfront.net/user_38M6wr4oppoz0KUfTo3ipoiKzti/b09e91f1-91b3-4bba-8a3f-1166cbd7323e.mp4";
const DEMO_POSTER = "/assets/demo-poster.jpg";

const d = (s: string) => ({ "--d": s }) as CSSProperties;

const LINKS = [
  { href: "/#features", label: "Platform" },
  { href: "/#how", label: "How it works" },
  { href: "/learn/", label: "How it learns" },
  { href: "/#faq", label: "Questions" },
] as const;

const STUDIO = [
  { href: "/studio/#song", label: "1 · Song" },
  { href: "/studio/#radar", label: "2 · Hook radar" },
  { href: "/studio/#wall", label: "3 · Variants" },
  { href: "/studio/#swipe", label: "4 · Swipe" },
  { href: "/studio/#loop", label: "5 · Loop" },
  { href: "/studio/#clips", label: "6 · Clip finder" },
  { href: "/studio/#campaign", label: "7 · Campaign and post" },
] as const;

const KPIS = [
  { label: "Tempo", value: "100", unit: "BPM" },
  { label: "Sections", value: "10", unit: "" },
  { label: "Hook at", value: "0:57", unit: "" },
  { label: "Cuts", value: "20", unit: "" },
  { label: "Top score", value: "80", unit: "%" },
] as const;

const FORMATS = [
  "Dance challenge", "POV caption", "Lip-sync close-up", "Outfit transition", "Night drive", "Crowd moment", "Studio BTS",
  "Slowed + reverb", "Duet prompt", "Get ready with me", "Friends trend", "Car karaoke", "Beach run", "Pet reaction",
  "Gym set", "Travel diary", "Dance tutorial", "Festival aerial", "Rainy night", "Golden hour skate",
] as const;

const FEATURES = [
  {
    id: "radar", size: "v2-f-wide", label: "Step 2 · Hook radar", title: "Finds the fourteen seconds that travel.",
    text: "Beats, bars and sections in seconds, then every bar window scored for loudness, repetition and punch.",
    href: "/studio/#radar", cta: "Open the hook radar", img: "/assets/v2/sphere.jpg",
    alt: "The hook radar: a particle sphere inside a ring of the song's waveform, with the hook at 0:57 lit in coral",
  },
  {
    id: "cuts", size: "v2-f-narrow", label: "Steps 3–4 · 20 scored cuts", title: "Twenty cuts, on the beat, scored.",
    text: "Each trend format is cut on the part of the song that suits it, labelled as AI and scored on nine factors.",
    href: "/studio/#wall", cta: "See them on the beat", img: "", alt: "",
  },
  {
    id: "swipe", size: "v2-f-half", label: "Steps 4–5 · Swipe and room vote", title: "Swipe the keepers. The room picks.",
    text: "Right to post, left to skip. Finalists go to a live phone vote, and every vote moves the score.",
    href: "/studio/#swipe", cta: "Start swiping", img: "/assets/v2/swipe.jpg",
    alt: "The Swipe step: a vertical AI cut with its virality score and skip and post buttons, beside the reasons for the score",
  },
  {
    id: "post", size: "v2-f-half", label: "Step 7 · Campaign and post", title: "One cut, eight networks, one calendar.",
    text: "A 14-day plan, with a title, description and hashtags written for each network, editable and posted from the calendar. A preview for now: accounts connect at launch.",
    href: "/studio/#campaign", cta: "Open the campaign", img: "/assets/v2/post.jpg",
    alt: "Post preview: the winning cut in the centre with glowing arms to eight short-video networks",
  },
  {
    id: "clips", size: "v2-f-half", label: "Step 6 · Clip finder", title: "Got the music video? Six clips, ranked.",
    text: "Drop the video: it listens for the hook and the drop, watches for movement and camera cuts, and exports vertical clips.",
    href: "/studio/#clips", cta: "Open the Clip finder", img: "/assets/v2/clips.jpg",
    alt: "Clip finder results: a timeline of ranked moments and a vertical clip preview",
  },
  {
    id: "learn", size: "v2-f-half", label: "Learns from results", title: "Every result trains the next batch.",
    text: "Swipes, votes, views and sound uses move the engine's weights, and the range narrows as results come in.",
    href: "/learn/", cta: "How it learns", img: "/assets/v2/learn.jpg",
    alt: "The learning loop: predict, swipe, room vote, post, measure and update, around the HOOKLOOP engine",
  },
] as const;

const CUT_STACK = [
  { src: "/studio/media/s3.jpg", score: "80%", name: "Lip-sync close-up" },
  { src: "/studio/media/s11.jpg", score: "80%", name: "Friends trend" },
  { src: "/studio/media/s18.jpg", score: "73%", name: "Festival aerial" },
] as const;

const STEPS = [
  { n: "01", name: "Song", href: "/studio/#song", text: "Drop in the release. Beats, bars and sections are read in seconds, right in the browser." },
  { n: "02", name: "Hook radar", href: "/studio/#radar", text: "Every bar window is scored for loudness, repetition and punch. The hook starts on a bar line." },
  { n: "03", name: "Variants", href: "/studio/#wall", text: "Trend formats cut on the beat of the part of the song that suits each, every one labelled as AI." },
  { n: "04", name: "Swipe", href: "/studio/#swipe", text: "Twenty cuts with a virality score and the reasons. The team swipes right on the keepers." },
  { n: "05", name: "Loop", href: "/studio/#loop", text: "The room votes by QR, then Gen 2 re-edits the winner on the beat, live." },
  { n: "06", name: "Clip finder", href: "/studio/#clips", text: "Drop the official video: six ranked vertical clips join the plan, cut in the browser." },
  { n: "07", name: "Campaign and post", href: "/studio/#campaign", text: "A 14-day plan with a title, description and hashtags per network, editable, posted from the calendar." },
] as const;

const COMPARE = [
  { row: "Finding the hook", before: "Scrubbing the song by ear", after: "Every bar window scored in seconds" },
  { row: "Making versions", before: "Two or three edits a day", after: "Twenty cuts on the beat, labelled as AI" },
  { row: "Choosing what to post", before: "A gut call in a group chat", after: "Swipe, a live room vote, a score with its reasons" },
  { row: "Posting", before: "One network at a time", after: "Eight networks prepared in one go (preview)" },
  { row: "Learning", before: "Every release starts from zero", after: "Every result trains the next batch" },
] as const;

const PROOF = [
  {
    figure: "600", label: "songs released by Global Records in 2025, about twelve every week", source: "Profit.ro, January 2026",
    href: "https://profit.ro/povesti-cu-profit/modelul-global-records-40-de-miliarde-de-stream-uri-si-un-ecosistem-care-a-generat-aproximativ-100-de-milioane-de-euro-pentru-industria-creativa-22315643",
  },
  {
    figure: "60M+", label: "TikTok and Reels clips used Global Records songs in 2025", source: "Profit.ro, January 2026",
    href: "https://profit.ro/povesti-cu-profit/modelul-global-records-40-de-miliarde-de-stream-uri-si-un-ecosistem-care-a-generat-aproximativ-100-de-milioane-de-euro-pentru-industria-creativa-22315643",
  },
  {
    figure: "$154", label: "average price of one real creator video", source: "Collabstr data via Digital Applied, 2026",
    href: "https://www.digitalapplied.com/blog/ai-avatar-ads-vs-real-ugc-creators-cost-trust-2026",
  },
] as const;

const PROMISES = [
  { title: "Consent first", text: "Built for one label's own catalogue. AI scenes never use an artist's face without a signed yes." },
  { title: "Labelled always", text: "Every AI frame carries an AI-generated label, start to finish, in line with the EU AI Act's transparency rules." },
  { title: "Human approval", text: "Nothing posts until the artist or manager presses approve." },
] as const;

const FAQ = [
  { q: "What is HOOKLOOP?", a: "A studio for record labels. It finds the hook in a song, cuts short vertical videos on the beat, scores them, lets the team and the room pick, and prepares the winner for every short-video network." },
  { q: "Does it work on any song?", a: "Yes. “Analyse your own song” in the studio and the Clip finder both run in the browser on any file, and nothing is uploaded." },
  { q: "Where does the virality score come from?", a: "Nine factors from the song, the picture and the caption: inside the hook, chorus or drop energy, starting on a hit, format fit, a format that travels, movement, fast cuts, colour, and a caption that asks for a response. The weights start hand-set; swipes, votes and results move them." },
  { q: "How accurate is it?", a: "On Nirvana it found 100 BPM, ten sections and the hook at 0:57–1:12, the top of the chorus. The virality score is not validated yet: the Learn page backtests it on a label's own past clips. Until then it ranks, and the room decides." },
  { q: "Does it really post?", a: "Not yet. Posting from the campaign calendar is a preview: connecting accounts needs each network's approved API access, so nothing is posted." },
  { q: "What about rights and AI labels?", a: "Built for a label's own catalogue. AI scenes never show the artist, every AI frame is labelled, the official video plays only through YouTube's player, and pasted lyrics stay in the browser." },
  { q: "What does it cost to run?", a: "About six generation credits per AI cut: one image and one five-second clip. The analysis, the Clip finder and the voting need none." },
] as const;

function useUi() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => entries.forEach((e) => {
          if (e.isIntersecting) { e.target.classList.add("is-in"); io?.unobserve(e.target); }
        }),
        { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
      );
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.9) { el.classList.add("hl-armed"); io?.observe(el); }
      });
    }
    const spot = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const c = t?.closest?.(".hl-spot") as HTMLElement | null;
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", `${e.clientX - r.left}px`);
      c.style.setProperty("--my", `${e.clientY - r.top}px`);
    };
    document.addEventListener("pointermove", spot, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); io?.disconnect(); document.removeEventListener("pointermove", spot); };
  }, []);
  return scrolled;
}

function HeroField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const n = window.innerWidth < 700 ? 70 : 160;
    const pts = Array.from({ length: n }, () => ({
      x: Math.random(), y: Math.random(), z: Math.random(),
      vx: (Math.random() - 0.5) * 0.00012, vy: -0.00004 - Math.random() * 0.0001,
    }));
    let w = 0;
    let h = 0;
    let raf = 0;
    let on = true;
    const size = () => { const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const dot = getComputedStyle(cv).getPropertyValue("--v2-dot").trim() || "white";
    const draw = () => {
      g.clearRect(0, 0, w, h);
      g.fillStyle = dot;
      for (const p of pts) {
        if (!still) {
          p.x += p.vx; p.y += p.vy;
          if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
          if (p.x < 0) p.x = 1;
          if (p.x > 1) p.x = 0;
        }
        const s = 0.6 + p.z * 1.5;
        g.globalAlpha = 0.12 + p.z * 0.55;
        g.fillRect(p.x * w, p.y * h, s, s);
      }
      if (on && !still) raf = requestAnimationFrame(draw);
    };
    size();
    window.addEventListener("resize", size);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(draw);
    });
    io.observe(cv);
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="v2-field" aria-hidden="true" />;
}

function RadarCard() {
  return (
    <div className="v2-card hl-enter" style={d(".38s")}>
      <div className="v2-card-top">
        <span className="v2-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="v2-card-title">Hook radar · INNA, Nirvana</span>
        <span className="v2-ready">Analysis ready</span>
      </div>
      <div className="v2-kpis">
        {KPIS.map((k) => (
          <div key={k.label} className="v2-kpi">
            <span className="v2-kpi-l">{k.label}</span>
            <b className="v2-kpi-n">{k.value}<small>{k.unit}</small></b>
          </div>
        ))}
      </div>
      <div className="v2-wave">
        <svg viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label={`Waveform of the song with the hook at ${HERO_WAVE.hookLabel} highlighted`}>
          <rect className="v2-wave-hook" x={HERO_WAVE.hookX} y="0" width={HERO_WAVE.hookW} height="120" rx="4" />
          {HERO_WAVE.sections.map((x) => <line key={x} className="v2-wave-sec" x1={x} x2={x} y1="0" y2="120" />)}
          <path className="v2-wave-path" d={HERO_WAVE.path} />
          <path className="v2-wave-path v2-wave-hot" d={HERO_WAVE.hookPath} />
          <rect className="v2-wave-head" x="0" y="0" width="2" height="120" />
        </svg>
        <div className="v2-wave-labels">
          <span>0:00</span>
          <span className="v2-hook-tag" style={{ left: `${HERO_WAVE.hookPct}%` }}>Hook {HERO_WAVE.hookLabel} · score {HERO_WAVE.hookScore}</span>
          <span>{HERO_WAVE.duration}</span>
        </div>
      </div>
      <div className="v2-card-row">
        <div><span>Top cut</span><b>Lip-sync close-up · 80%</b></div>
        <div><span>Room vote</span><b>Live, by QR code</b></div>
        <div><span>Networks</span><b>8 prepared · preview</b></div>
      </div>
    </div>
  );
}

function Index() {
  const scrolled = useUi();
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(false); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  return (
    <div className="hl-page" id="top">
      <header className={`hl-nav${scrolled ? " is-scrolled" : ""}`}>
        <div className="hl-nav-in">
          <a className="hl-brand" href="/" aria-label="HOOKLOOP home"><i />HOOKLOOP</a>
          <nav className="hl-links" aria-label="Product">
            {LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
          <div className="hl-cta">
            <a className="hl-btn hl-btn-ghost" href="#demo">Watch demo</a>
            <a className="hl-btn hl-btn-light" href="/studio/">Launch studio</a>
            <button className="hl-burger" type="button" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} aria-controls="hl-sheet" onClick={() => setMenu((m) => !m)}>
              <span /><span />
            </button>
          </div>
        </div>
        <nav className="hl-sheet" id="hl-sheet" aria-label="Menu" hidden={!menu} onClick={(e) => { if ((e.target as Element).closest("a")) setMenu(false); }}>
          {LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          <a href="#demo">Watch the demo</a>
        </nav>
      </header>

      <main>
        <section className="v2-hero" aria-labelledby="hero-title">
          <HeroField />
          <div className="v2-beam" aria-hidden="true" />
          <div className="v2-hero-in">
            <a className="v2-badge hl-enter" style={d(".05s")} href="/studio/#swipe">
              <span className="v2-badge-new">New</span>Swipe 20 cuts, vote live, post everywhere<span aria-hidden="true">→</span>
            </a>
            <h1 id="hero-title" className="v2-h1 hl-enter" style={d(".12s")}>Find the 14 seconds<br />that <span className="hl-grad-text">travel.</span></h1>
            <p className="v2-sub hl-enter" style={d(".2s")}>HOOKLOOP finds the hook in any song, cuts twenty on-beat videos, scores their virality with the reasons, lets the room vote, and prepares the winner for eight networks.</p>
            <div className="v2-ctas hl-enter" style={d(".28s")}>
              <a className="hl-btn hl-btn-light hl-btn-lg" href="/studio/">Launch the studio</a>
              <a className="hl-btn hl-btn-ghost hl-btn-lg" href="#demo">Watch the 40-second demo</a>
            </div>
            <RadarCard />
          </div>
        </section>

        <div className="v2-marquee" aria-label="Trend formats HOOKLOOP cuts">
          <div className="v2-marquee-track">
            {[...FORMATS, ...FORMATS].map((f, i) => <span key={`${f}-${i}`} aria-hidden={i >= FORMATS.length}>{f}</span>)}
          </div>
        </div>

        <ScrollScrub scenes={scrollScrubScenes} theme={scrollScrubTheme} />

        <section id="features" className="v2-sec" aria-labelledby="features-title">
          <div className="v2-head" data-reveal>
            <span className="hl-label">The platform</span>
            <h2 id="features-title" className="v2-h2">Everything between a release<br />and a post that travels.</h2>
          </div>
          <div className="v2-bento">
            {FEATURES.map((f, i) => (
              <a key={f.id} className={`v2-feat hl-spot ${f.size}`} href={f.href} data-reveal style={d(`${(i % 2) * 0.08}s`)}>
                <div className="v2-feat-copy">
                  <span className="v2-feat-l">{f.label}</span>
                  <h3 className="v2-feat-t">{f.title}</h3>
                  <p className="v2-feat-p">{f.text}</p>
                  <span className="v2-feat-cta">{f.cta} <span aria-hidden="true">→</span></span>
                </div>
                {f.img ? (
                  <img className="v2-feat-img" src={f.img} alt={f.alt} loading="lazy" />
                ) : (
                  <div className="v2-stack" aria-hidden="true">
                    {CUT_STACK.map((c) => (
                      <figure key={c.src} className="v2-stack-card"><img src={c.src} alt="" loading="lazy" /><b>{c.score}</b><span>{c.name}</span></figure>
                    ))}
                  </div>
                )}
              </a>
            ))}
          </div>
        </section>

        <section id="demo" className="v2-sec v2-demo" aria-labelledby="demo-title">
          <div className="v2-head v2-head-c" data-reveal>
            <span className="hl-label">Demo</span>
            <h2 id="demo-title" className="v2-h2">Watch it work.</h2>
            <p className="v2-lede">The whole flow, from the song to eight networks, in 40 seconds. Narrated, with sound.</p>
          </div>
          <div className="v2-video" data-reveal>
            <video src={DEMO_URL} poster={DEMO_POSTER} controls playsInline preload="metadata" />
          </div>
        </section>

        <section id="how" className="v2-sec" aria-labelledby="how-title">
          <div className="v2-head" data-reveal>
            <span className="hl-label">How it works</span>
            <h2 id="how-title" className="v2-h2">From song to campaign<br />in seven steps.</h2>
          </div>
          <ol className="v2-steps">
            {STEPS.map((s, i) => (
              <li key={s.n} className="v2-step hl-spot" data-reveal style={d(`${i * 0.07}s`)}>
                <span className="v2-step-n">{s.n}</span>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
                <a className="v2-step-go" href={s.href}>Open step {i + 1} →</a>
              </li>
            ))}
            <li className="v2-step v2-step-cta hl-spot" data-reveal style={d(".5s")}>
              <h3>One studio, every step</h3>
              <p>The whole flow lives in the studio, in order, from the song to the posting calendar.</p>
              <a className="hl-btn hl-btn-light" href="/studio/">Launch the studio</a>
            </li>
          </ol>
        </section>

        <section id="compare" className="v2-sec" aria-labelledby="compare-title">
          <div className="v2-head v2-head-c" data-reveal>
            <span className="hl-label">The difference</span>
            <h2 id="compare-title" className="v2-h2">A smarter way to launch a song.</h2>
          </div>
          <div className="v2-table" data-reveal role="table" aria-label="Without and with HOOKLOOP">
            <div className="v2-tr v2-th" role="row"><span role="columnheader">Step</span><span role="columnheader">Without HOOKLOOP</span><span role="columnheader">With HOOKLOOP</span></div>
            {COMPARE.map((c) => (
              <div key={c.row} className="v2-tr" role="row">
                <span role="cell">{c.row}</span>
                <span role="cell" className="v2-before">{c.before}</span>
                <span role="cell" className="v2-after">{c.after}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="proof" className="v2-sec" aria-labelledby="proof-title">
          <div className="v2-head" data-reveal>
            <span className="hl-label">Why it matters</span>
            <h2 id="proof-title" className="v2-h2">A label that ships every week<br />needs a sound machine.</h2>
          </div>
          <div className="v2-proof">
            {PROOF.map((p, i) => (
              <figure key={p.figure} className="v2-proof-card hl-spot" data-reveal style={d(`${i * 0.08}s`)}>
                <span className="v2-proof-n">{p.figure}</span>
                <figcaption>
                  {p.label}
                  <a href={p.href} target="_blank" rel="noopener noreferrer">{p.source}</a>
                </figcaption>
              </figure>
            ))}
          </div>
          <ul className="v2-promise">
            {PROMISES.map((p, i) => (
              <li key={p.title} data-reveal style={d(`${i * 0.08}s`)}><h3>{p.title}</h3><p>{p.text}</p></li>
            ))}
          </ul>
        </section>

        <section id="faq" className="v2-sec v2-faq" aria-labelledby="faq-title">
          <div className="v2-faq-side" data-reveal>
            <span className="hl-label">Questions</span>
            <h2 id="faq-title" className="v2-h2">Everything you need to know.</h2>
            <p className="v2-lede">How the engine scores, what is live today and what comes at launch.</p>
            <div className="v2-faq-card">
              <h3>Still curious?</h3>
              <p>Open the studio and press “Find the hook”: it takes ten seconds.</p>
              <a className="hl-btn hl-btn-ghost" href="/studio/">Open the studio</a>
            </div>
          </div>
          <div className="v2-faq-list" data-reveal>
            {FAQ.map((f) => (
              <details key={f.q} className="v2-qa">
                <summary>{f.q}<span aria-hidden="true" /></summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="v2-final" aria-labelledby="final-title">
          <div className="v2-final-glow" aria-hidden="true" />
          <h2 id="final-title" className="v2-final-t" data-reveal>Find the hook.<br /><span className="hl-grad-text">Let the room decide.</span></h2>
          <p className="v2-lede" data-reveal>INNA, Nirvana: hook at 0:57, twenty AI cuts across eight parts of the song, ready for the room.</p>
          <div className="v2-ctas" data-reveal>
            <a className="hl-btn hl-btn-light hl-btn-lg" href="/studio/">Launch the studio</a>
            <a className="hl-btn hl-btn-ghost hl-btn-lg" href="/studio/#swipe">Start swiping</a>
          </div>
        </section>
      </main>

      <footer className="v2-foot">
        <div className="v2-foot-in">
          <div className="v2-foot-brand">
            <a className="hl-brand" href="/" aria-label="HOOKLOOP home"><i />HOOKLOOP</a>
            <p>Find the hook. Let the room decide. Built in 24 hours at HACKSTAGE 2026, Bucharest.</p>
          </div>
          <nav className="v2-foot-col" aria-label="The studio">
            <span>The studio</span>
            {STUDIO.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
          </nav>
          <nav className="v2-foot-col" aria-label="On this page">
            <span>On this page</span>
            <a href="#demo">Demo</a><a href="#features">Platform</a><a href="#how">How it works</a><a href="#faq">Questions</a>
          </nav>
        </div>
        <p className="v2-fine">Song: INNA, Nirvana (Global Records), used within the event. Every AI scene is labelled. Posting is a preview until each network approves API access.</p>
      </footer>
    </div>
  );
}
