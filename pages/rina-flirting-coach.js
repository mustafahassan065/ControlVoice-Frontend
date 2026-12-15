import Head from 'next/head';
import { useRouter } from 'next/router';
import { useCallback, useEffect, useRef, useState } from 'react';
import styles from '../styles/Attraction.module.css';

/* ───────── CONFIG: yahan sirf yeh cheezein replace karni hain ───────── */
// TEST: abhi payment button seedha course page par le jata hai ('/rina-course').
// Real Stripe link aane par sirf is ek line ki value replace karo, e.g. 'https://buy.stripe.com/xxxx'
// (Stripe ke "after payment" redirect mein bhi https://voicecontrol.tech/rina-course set karo.)
const STRIPE_PAYMENT_LINK = '/rina-course'; // $4.99 challenge
const AUDIO = {
  before: '/audio/before.mp3',        // same man, before coaching
  after: '/audio/after.mp3',          // same man, after coaching
  example: '/audio/example-wish.mp3', // Rina "I wish you were here… right now"
  tip: '/audio/rina-tip.mp3',         // Rina's pause tip (hero + feedback)
  day1: '/audio/day1-example.mp3',    // "Hey… I've been meaning to read that…"
};
// Optional: /audio/topics/1.mp3 … 8.mp3 (What You'll Learn ke examples). File na ho to sirf animation chalti hai.
const TOPIC_AUDIO = i => `/audio/topics/${i + 1}.mp3`;
const IMG = {
  rina: '/images/rina.jpg',
  rinaAvatar: '/images/rina-avatar.jpg',
  couple2: '/images/couple-walk.jpg',
  manFeedback: '/images/man-feedback.jpg',
};
/* Background videos — files ko /public/videos/ mein rakho (ya yahan path badlo) */
const VIDEO = {
  hero: '/videos/video1.mp4',   // hero section
  hello: '/videos/video2.mp4',  // "The first hello" section
  offer: '/videos/video3.mp4',  // "7-Day Flirting Challenge" section
};
const SENTENCE = ['I wish you were here…', 'right now.'];
const MAX_SECONDS = 15;
const API = process.env.NEXT_PUBLIC_API_URL;
const NO_HEAR_TIP = "I couldn't catch that. Try again a little closer to the mic and say the full line.";
const tipPrompt = t => `I just practised this line as a flirty voice message to a woman I like: "${SENTENCE.join(' ')}" Transcript of my attempt: "${t}". Reply as Rina, my warm voice coach, with ONE short, specific delivery tip (max 30 words) about pauses and emphasis. No lists, no greeting.`;
const DEFAULT_TIP = "You went straight from ‘here’ to ‘right now.’ Pause for half a second after ‘here’ and let the last two words land softly.";

const PRACTISE = [
  { t: 'Starting a conversation', ex: '“Hey… I couldn’t help noticing that book.”' },
  { t: 'Flirting through intonation', ex: '“Oh, really? Tell me more.”' },
  { t: 'A warm, attractive voice', ex: '“I was hoping I’d run into you.”' },
  { t: 'Dating app voice messages', ex: '“Hey, it’s me… I wanted you to hear my voice.”' },
  { t: 'Expressing romantic interest', ex: '“I’ll be honest — I really like talking to you.”' },
  { t: 'Creating playful tension', ex: '“Are you always this charming?”' },
  { t: 'Asking a woman out', ex: '“I’d love to take you to dinner. Are you free Friday?”' },
  { t: 'Communicating intimacy confidently', ex: '“Come a little closer… I want to tell you something.”' },
];

const PLANS = [
  { name: 'First voice analysis', price: 'Free', note: '' },
  { name: '7-Day Flirting Challenge', price: '$4.99', note: 'One-time', hot: true },
  { name: 'Rina Dating Coach', price: '$9.99', note: '/month' },
  { name: 'Rina Pro — all programs', price: '$19', note: '/month' },
];

/* "I wish you were here… right now." — word start times (fraction of the clip) */
const WISH = ['I', 'wish', 'you', 'were', 'here…', 'right', 'now.'];
const WISH_T = {
  before: [0, 0.12, 0.26, 0.38, 0.5, 0.7, 0.8],
  after: [0, 0.1, 0.22, 0.34, 0.46, 0.7, 0.8], // longer gap after "here" = the pause
};

/* "Hey… I've been meaning to read that. What do you think so far?" */
const HELLO = [['Hey…'], ['I’ve', 'been', 'meaning', 'to', 'read', 'that.'], ['What', 'do', 'you', 'think', 'so', 'far?']];
const HELLO_FLAT = HELLO.flat();
const HELLO_T = (() => {
  const w = HELLO_FLAT.map((_, i) => (i === 0 ? 3 : 1)); // extra weight = pause after "Hey"
  const total = w.reduce((a, b) => a + b, 0);
  let t = 0;
  return w.map(x => { const s = t / total; t += x; return s; });
})();

/* ───────── helpers ───────── */
function Img({ src, className, alt = '' }) {
  const [ok, setOk] = useState(true);
  return ok ? <img src={src} alt={alt} className={className} onError={() => setOk(false)} /> : <div className={`${className} ${styles.imgFallback}`} />;
}

/* Muted looping background video; file na mile to dark gradient dikhta hai. Reduced-motion mein play nahi hota. */
function BgVideo({ src, className }) {
  const ref = useRef(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    const v = ref.current; if (!v) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.pause();
  }, []);
  if (bad) return <div className={`${className} ${styles.imgFallback}`} />;
  return <video ref={ref} className={className} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden="true" onError={() => setBad(true)} />;
}

function useReveal(threshold = 0.25) {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, seen];
}

/* Plays a clip and reports progress (0–1). If the mp3 is missing it simulates ~4s so the demo animation still works. */
function useClip(src, simMs = 4000) {
  const ref = useRef(null);
  const raf = useRef(0);
  const id = useRef(Math.random().toString(36).slice(2));
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const a = ref.current; if (a) { a.pause(); a.currentTime = 0; }
    setPlaying(false); setP(0);
  }, []);
  const simulate = useCallback(() => {
    const t0 = performance.now(); setPlaying(true);
    const loop = now => {
      const v = Math.min(1, (now - t0) / simMs); setP(v);
      if (v < 1) raf.current = requestAnimationFrame(loop);
      else { setPlaying(false); setTimeout(() => setP(0), 700); }
    };
    raf.current = requestAnimationFrame(loop);
  }, [simMs]);
  const play = useCallback(() => {
    window.dispatchEvent(new CustomEvent('rina-stop', { detail: id.current }));
    const a = ref.current; if (!a) { simulate(); return; }
    a.currentTime = 0;
    a.play().then(() => setPlaying(true)).catch(simulate);
  }, [simulate]);
  const toggle = useCallback(() => (playing ? stop() : play()), [playing, stop, play]);

  useEffect(() => {
    const h = e => { if (e.detail !== id.current) stop(); };
    window.addEventListener('rina-stop', h);
    return () => { window.removeEventListener('rina-stop', h); cancelAnimationFrame(raf.current); };
  }, [stop]);

  const audioProps = {
    ref, src, preload: 'none',
    onTimeUpdate: e => { const a = e.currentTarget; if (a.duration) setP(a.currentTime / a.duration); },
    onEnded: () => { setPlaying(false); setP(1); setTimeout(() => setP(0), 800); },
  };
  return { audioProps, playing, p, toggle, play, stop };
}

/* ───────── icons ───────── */
const PlayIcon = ({ s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>;
const PauseIcon = ({ s = 16 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>;
const SpeakerIcon = ({ s = 20 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" fillOpacity=".18" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);
function Mic({ s = 22 }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

/* ───────── signature golden voice waveform ───────── */
function Wave({ bars = 56, gold, seed = 1, progress = 0, live = false, idle = false }) {
  const hs = Array.from({ length: bars }, (_, i) => 18 + Math.abs(Math.sin(i * 0.55 * seed) * Math.cos(i * 0.21)) * 82);
  return (
    <div className={`${styles.wave} ${gold ? styles.waveGold : ''} ${live ? styles.wavePlaying : ''} ${idle ? styles.waveIdle : ''}`}>
      {hs.map((h, i) => (
        <span key={i} className={progress > 0 && i / bars < progress ? styles.barOn : ''} style={{ height: `${h}%`, '--i': i }} />
      ))}
    </div>
  );
}

/* waveform that reacts to the user's real microphone level */
function LiveWave({ analyser, bars = 22, seed = 1 }) {
  const [lv, setLv] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!analyser) return;
    const buf = new Uint8Array(analyser.fftSize);
    let raf, last = 0;
    const loop = ts => {
      raf = requestAnimationFrame(loop);
      if (ts - last < 50) return; last = ts;
      analyser.getByteTimeDomainData(buf);
      let s = 0; for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; s += d * d; }
      setLv(Math.min(1, Math.sqrt(s / buf.length) * 6)); setT(ts / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [analyser]);
  return (
    <div className={`${styles.wave} ${styles.waveGold}`}>
      {Array.from({ length: bars }, (_, i) => {
        const v = 0.25 + 0.75 * Math.abs(Math.sin(i * 0.7 * seed + t * 6));
        return <span key={i} className={styles.barOn} style={{ height: `${8 + v * lv * 92}%` }} />;
      })}
    </div>
  );
}

function AudioChip({ src, label, gold, id, onState, children }) {
  const clip = useClip(src);
  useEffect(() => { onState && onState(id, clip.p, clip.playing); }, [clip.p, clip.playing]); // eslint-disable-line
  return (
    <div className={`${styles.player} ${gold ? styles.playerGold : ''} ${clip.playing ? styles.playerOn : ''}`}>
      <audio {...clip.audioProps} />
      <div className={styles.playerLabel}>{label}</div>
      <div className={styles.playerRow}>
        <button className={styles.playBtn} onClick={clip.toggle} aria-label={clip.playing ? 'Pause' : 'Play'}>{clip.playing ? <PauseIcon /> : <PlayIcon />}</button>
        <Wave gold={gold} seed={gold ? 1.7 : 1} progress={clip.p} live={clip.playing} />
        {children}
      </div>
    </div>
  );
}

function Listen({ src, children, clip: external }) {
  const own = useClip(src);
  const clip = external || own;
  return (
    <button className={`${styles.linkBtn} ${clip.playing ? styles.linkBtnOn : ''}`} onClick={clip.toggle}>
      {!external && <audio {...own.audioProps} />}
      <SpeakerIcon /> <span>{children}</span>
    </button>
  );
}

/* Before / after intonation line */
function WishLine({ mode, p, active }) {
  const T = WISH_T[mode];
  const inPause = active && mode === 'after' && p >= 0.56 && p < 0.7;
  return (
    <h2 className={styles.baTitle}>
      {WISH.map((w, i) => {
        const lit = active && p >= T[i];
        const cls = [styles.word, lit ? styles.wordLit : '', lit && mode === 'after' && w === 'now.' ? styles.wordFall : ''].join(' ');
        return (
          <span key={i}>
            <span className={cls}>{w}</span>{' '}
            {i === 4 && <span className={`${styles.pauseMark} ${mode === 'after' ? styles.pauseShow : ''} ${inPause ? styles.pauseOn : ''}`} aria-hidden>‖</span>}
          </span>
        );
      })}
      <span className={`${styles.fallArrow} ${mode === 'after' ? styles.pauseShow : ''} ${active && mode === 'after' && p >= 0.8 ? styles.pauseOn : ''}`} aria-hidden>↘</span>
    </h2>
  );
}

function Topic({ i, item, open, onOpen }) {
  const clip = useClip(TOPIC_AUDIO(i), 2500);
  return (
    <li className={`${styles.topic} ${open ? styles.topicOpen : ''}`} onMouseEnter={() => onOpen(i)} onMouseLeave={() => onOpen(null)} onClick={() => onOpen(open ? null : i)}>
      <audio {...clip.audioProps} />
      <span className={styles.topicTitle}>{item.t}</span>
      <div className={styles.topicEx}>
        <div className={styles.topicExInner}>
          <span>{item.ex}</span>
          <button className={styles.miniAudio} onClick={e => { e.stopPropagation(); clip.toggle(); }} aria-label="Hear the delivery"><SpeakerIcon s={16} /></button>
        </div>
      </div>
    </li>
  );
}

export default function Attraction() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [heard, setHeard] = useState('');
  const [step, setStep] = useState(0); // 0 record, 1 feedback, 2 retry
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clipUrl, setClipUrl] = useState(null);
  const [clipLen, setClipLen] = useState(0);
  const [tip, setTip] = useState(DEFAULT_TIP);
  const [err, setErr] = useState('');
  const [analyser, setAnalyser] = useState(null);
  const [showCard, setShowCard] = useState(false);
  const [act, setAct] = useState({ id: null, p: 0 });
  const [openTopic, setOpenTopic] = useState(null);
  const recRef = useRef(null);
  const acRef = useRef(null);
  const chunks = useRef([]);
  const timer = useRef(null);
  const clipAudio = useRef(null);
  const secRef = useRef(0);

  const heroClip = useClip(AUDIO.tip);
  const helloClip = useClip(AUDIO.day1, 5000);
  const [baRef, baSeen] = useReveal(0.2);
  const [tryRef, trySeen] = useReveal(0.2);
  const [helloRef, helloSeen] = useReveal(0.3);
  const [learnRef, learnSeen] = useReveal(0.2);
  const [offerRef, offerSeen] = useReveal(0.3);
  const [coRef, coSeen] = useReveal(0.2);

  useEffect(() => {
    const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = setTimeout(() => setShowCard(true), reduce ? 0 : 2000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => () => { clearInterval(timer.current); recRef.current?.stream?.getTracks().forEach(t => t.stop()); acRef.current?.close?.(); }, []);

  const onChipState = useCallback((id, p, playing) => {
    setAct(prev => (playing || p > 0 ? { id, p } : prev.id === id ? { id: null, p: 0 } : prev));
  }, []);

  async function analyze(blob) {
    setStep(1); setAnalyzing(true); setHeard(''); setTip('');
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!API || !token) { setTimeout(() => { setTip(DEFAULT_TIP); setAnalyzing(false); }, 1400); return; } // logged-out visitor: default tip
    try {
      const auth = { Authorization: `Bearer ${token}` };
      const ext = blob.type.includes('mp4') ? 'mp4' : blob.type.includes('ogg') ? 'ogg' : 'webm';
      const fd = new FormData(); fd.append('audio', blob, `demo.${ext}`);
      const tr = await fetch(`${API}/coach/transcribe`, { method: 'POST', headers: auth, body: fd });
      const td = await tr.json();
      if (!tr.ok) throw new Error('transcribe');
      const text = (td.text || '').trim();
      if (!text) { setTip(NO_HEAR_TIP); return; }
      setHeard(text);
      const ar = await fetch(`${API}/coach/ask`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', ...auth },
        body: JSON.stringify({ message: tipPrompt(text) }),
      });
      const ad = await ar.json();
      setTip(ar.ok && ad.reply ? ad.reply : DEFAULT_TIP);
    } catch (e) { setTip(DEFAULT_TIP); } finally { setAnalyzing(false); }
  }

  async function startRec() {
    setErr('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErr('Voice recording is not supported in this browser. Please use an updated browser over HTTPS.'); return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(t => MediaRecorder.isTypeSupported(t));
      const mr = type ? new MediaRecorder(stream, { mimeType: type }) : new MediaRecorder(stream);
      chunks.current = []; secRef.current = 0; setSeconds(0);
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          const ctx = new AC(); const src = ctx.createMediaStreamSource(stream);
          const an = ctx.createAnalyser(); an.fftSize = 512; src.connect(an);
          acRef.current = ctx; setAnalyser(an);
        }
      } catch (e) { /* live waveform is optional */ }
      mr.ondataavailable = e => e.data && e.data.size > 0 && chunks.current.push(e.data);
      mr.onerror = () => { setErr('Recording failed. Please check your microphone and try again.'); setRecording(false); stream.getTracks().forEach(t => t.stop()); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' });
        if (!blob.size) { setErr('No audio was captured. Please try recording again.'); return; }
        setClipUrl(URL.createObjectURL(blob));
        setClipLen(secRef.current);
        analyze(blob);
      };
      recRef.current = mr; mr.start(); setRecording(true);
      timer.current = setInterval(() => {
        secRef.current += 1; setSeconds(secRef.current);
        if (secRef.current >= MAX_SECONDS) stopRec();
      }, 1000);
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') setErr('Microphone permission was denied. Allow microphone access in your browser settings and try again.');
      else if (e.name === 'NotFoundError') setErr('No microphone was found. Connect a microphone and try again.');
      else setErr('Could not start recording. Please check your microphone and try again.');
    }
  }
  function stopRec() {
    clearInterval(timer.current); setRecording(false);
    if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
    acRef.current?.close?.(); acRef.current = null; setAnalyser(null);
  }
  function retry() { setStep(0); setClipUrl(null); setHeard(''); setTip(DEFAULT_TIP); setSeconds(0); }
  const mmss = s => `00:${String(s).padStart(2, '0')}`;

  const baMode = act.id || 'after';
  const helloActive = helloClip.playing || helloClip.p > 0;

  return (
    <div className={styles.page}>
      <Head>
        <title>Rina AI — The Voice of Attraction</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </Head>

      {/* ── NAV (content copied from index.js) ── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.navLogo} onClick={() => router.push('/')}>Voice<span>Control</span> AI</div>
          <div className={styles.navLinks}>
            <a href="/pricing">Pricing</a>
            <a href="/programs">Programs</a>
            <a href="/login">Sign In</a>
          </div>
          <button className={styles.navCta} onClick={() => router.push('/signup')}>Start Free</button>
          <button className={styles.burger} onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu"><span /><span /><span /></button>
        </div>
        {menuOpen && (
          <div className={styles.mobileNav}>
            <a href="/pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
            <a href="/programs" onClick={() => setMenuOpen(false)}>Programs</a>
            <a href="/login" onClick={() => setMenuOpen(false)}>Sign In</a>
            <a href="/signup" onClick={() => setMenuOpen(false)}>Start Free</a>
          </div>
        )}
      </nav>

      {/* ── 1. HERO (48% text / 52% photo) ── */}
      <section className={styles.hero}>
        <BgVideo src={VIDEO.hero} className={styles.heroVideo} />
        <div className={styles.heroShade} />
        <div className={styles.heroGrid}>
          <div className={styles.heroText}>
            <p className={`${styles.eyebrow} ${styles.fadeA}`}>THE VOICE OF ATTRACTION</p>
            <h1 className={styles.h1}>
              <span className={`${styles.h1Line} ${styles.fadeB}`}>Can your voice</span>
              <em className={`${styles.h1Line} ${styles.glowIn}`}>turn a woman on?</em>
            </h1>
            <p className={`${styles.sub} ${styles.fadeC}`}>Discover how to sound more confident, playful and attractive when talking to women. Practise flirting with Rina, your AI voice coach.</p>
            <div className={`${styles.ctaWrap} ${styles.fadeC}`}>
              <a href="#try" className={`${styles.cta} ${styles.breathe}`}><Mic /> Test my voice free</a>
              <span className={styles.ctaNote}>No credit card required</span>
            </div>
          </div>
          <div className={`${styles.rinaCard} ${showCard ? styles.rinaCardOn : ''}`}>
            <Img src={IMG.rinaAvatar} className={styles.avatar} alt="Rina" />
            <div className={styles.rinaCardBody}>
              <div className={styles.cardHead}>
                <b>Rina · AI coach</b>
                <span className={styles.miniWave} aria-hidden><i /><i /><i /><i /><i /></span>
              </div>
              <p>“Pause after ‘here’. Let the last two words land softly.”</p>
              <audio {...heroClip.audioProps} />
              <button className={styles.hearBtn} onClick={heroClip.toggle}>{heroClip.playing ? <PauseIcon s={12} /> : <PlayIcon s={12} />} Hear Rina</button>
            </div>
          </div>
        </div>
      </section>

      {/* ── 2. BEFORE / AFTER (compact demo) ── */}
      <section ref={baRef} className={`${styles.beforeAfter} ${baSeen ? styles.in : ''}`}>
        <div className={styles.wrap}>
          <WishLine mode={baMode} p={act.p} active={!!act.id} />
          <div className={styles.baGrid}>
            <AudioChip id="before" onState={onChipState} src={AUDIO.before} label="Before coaching"><span className={styles.time}>0:04</span></AudioChip>
            <AudioChip id="after" onState={onChipState} src={AUDIO.after} label="After coaching" gold><span className={styles.time}>0:04</span></AudioChip>
          </div>
        </div>
      </section>

      {/* ── 3. RECORD → FEEDBACK → RETRY ── */}
      <section id="try" ref={tryRef} className={`${styles.split} ${trySeen ? styles.in : ''}`}>
        <div className={`${styles.splitImg} ${styles.photo} ${styles.posTry}`}>
          {step === 0
            ? <><Img src={IMG.rina} className={`${styles.cover} ${styles.alive}`} alt="Rina, your AI voice coach" /><div className={styles.rinaTag}><b>Rina</b><span>Your AI voice coach</span></div></>
            : <Img src={IMG.manFeedback} className={styles.cover} />}
          <div className={styles.photoFade} />
        </div>
        <div className={styles.splitBody}>
          <div className={styles.tabs}>
            {['01 Record', '02 Feedback', '03 Retry'].map((t, i) => (
              <span key={t} className={i === step ? styles.tabOn : ''}>{t}</span>
            ))}
          </div>

          {step === 0 && (<div className={styles.stepIn}>
            <h2 className={styles.h2}>Let’s hear your voice</h2>
            <p className={styles.lead}>Imagine you’re sending her a voice message. Read this line out loud:</p>
            <p className={styles.quote}>“{SENTENCE[0]} {SENTENCE[1]}”</p>
            <div className={styles.micRow}>
              {recording && analyser ? <LiveWave analyser={analyser} seed={2.2} /> : <Wave bars={22} gold seed={2.2} idle />}
              <button className={`${styles.micBtn} ${recording ? styles.micLive : ''}`} onClick={recording ? stopRec : startRec} aria-label={recording ? 'Stop recording' : 'Tap to record'}>
                <Mic s={34} />
              </button>
              {recording && analyser ? <LiveWave analyser={analyser} seed={3.1} /> : <Wave bars={22} gold seed={3.1} idle />}
            </div>
            <p className={styles.tap}>{recording ? 'Recording… tap to stop' : 'Tap to record'}</p>
            <p className={styles.timer}>{mmss(seconds)} / {mmss(MAX_SECONDS)}</p>
            {err && <p className={styles.err}>{err}</p>}
            <div className={styles.center}><Listen src={AUDIO.example}>Hear an example</Listen></div>
          </div>)}

          {step >= 1 && (<div className={styles.stepIn}>
            <h2 className={styles.h2}>Rina’s feedback</h2>
            <div className={styles.yourRec}>
              <span>Your recording</span>
              <audio ref={clipAudio} src={clipUrl || undefined} />
              <button className={styles.playBtn} onClick={() => clipAudio.current?.play()} aria-label="Play your recording"><PlayIcon /></button>
              <Wave bars={34} gold seed={1.3} />
              <span className={styles.time}>0:{String(clipLen).padStart(2, '0')}</span>
            </div>
            {analyzing ? (
              <div className={styles.analysing}>
                <div className={styles.ringWrap}>
                  <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="44" /></svg>
                  <Mic s={30} />
                </div>
                <p className={styles.lead}>Rina is listening…</p>
              </div>
            ) : (
              <div className={styles.coachCard}>
                <p className={styles.kicker}>TRY A SHORT PAUSE</p>
                <p className={styles.quote}>“I wish you were <span className={styles.gold}>here…</span> right now.”</p>
                <p className={styles.lead}>{tip}</p>
                {heard && <p className={styles.small}>Rina heard: “{heard}”</p>}
                <div className={styles.center}><Listen src={AUDIO.tip}>Hear Rina’s tip</Listen></div>
                <button className={styles.cta} onClick={retry}><Mic /> Try again</button>
              </div>
            )}
          </div>)}
        </div>
      </section>

      {/* ── 4. THE FIRST HELLO ── */}
      <section ref={helloRef} className={`${styles.vSec} ${styles.vRight} ${helloSeen ? styles.in : ''}`}>
        <BgVideo src={VIDEO.hello} className={styles.vVideo} />
        <div className={styles.vShade} />
        <div className={`${styles.wrap} ${styles.vInner}`}>
        <div className={styles.vBody}>
          <p className={styles.kicker}>DAY 1 OF 7</p>
          <h2 className={styles.h2}>The first hello</h2>
          <p className={styles.lead}>She’s holding a book you’ve been meaning to read. Start a conversation.</p>
          <p className={styles.helloQuote}>
            {HELLO.map((ph, pi) => {
              const base = HELLO.slice(0, pi).reduce((n, x) => n + x.length, 0);
              return (
                <span key={pi} className={styles.phrase} style={{ '--d': `${pi * 0.45}s` }}>
                  {ph.map((w, wi) => {
                    const gi = base + wi;
                    const lit = helloActive && helloClip.p >= HELLO_T[gi];
                    return <span key={wi} className={`${styles.hw} ${lit ? styles.hwLit : ''} ${w === 'you' ? styles.hwYou : ''}`}>{w} </span>;
                  })}
                </span>
              );
            })}
          </p>
          <div className={styles.tipBox}>
            <Img src={IMG.rinaAvatar} className={styles.avatarSm} alt="Rina" />
            <div><b>Rina’s tip</b><p>Pause after ‘Hey’ and put a little emphasis on ‘<span className={styles.you}>you</span>’.</p></div>
          </div>
          <div className={styles.actions}>
            <audio {...helloClip.audioProps} />
            <Listen clip={helloClip}>Hear an example</Listen>
            <a href="#try" className={styles.cta}><Mic /> Record my greeting</a>
          </div>
        </div>
        </div>
      </section>

      {/* ── 5. WHAT YOU'LL LEARN ── */}
      <section ref={learnRef} className={`${styles.learn} ${learnSeen ? styles.in : ''}`}>
        <div className={styles.wrap}>
          <h2 className={`${styles.h2} ${styles.centerText}`}>What You’ll Learn</h2>
          <ul className={styles.topics}>
            {PRACTISE.map((it, i) => (
              <Topic key={it.t} i={i} item={it} open={openTopic === i} onOpen={setOpenTopic} />
            ))}
          </ul>
        </div>
      </section>

      {/* ── 6. OFFER ── */}
      <section ref={offerRef} className={`${styles.vSec} ${styles.vRight} ${offerSeen ? styles.in : ''}`}>
        <BgVideo src={VIDEO.offer} className={styles.vVideo} />
        <div className={styles.vShade} />
        <div className={`${styles.wrap} ${styles.vInner}`}>
        <div className={`${styles.vBody} ${styles.offerBody}`}>
          <p className={styles.eyebrow}>THE VOICE OF ATTRACTION</p>
          <h2 className={styles.h2}>7-Day Flirting <em>Challenge</em></h2>
          <p className={styles.lead}><em>Practise one real dating moment each day.</em></p>
          <ul className={styles.checks}>
            {['7 guided voice exercises', 'Personal feedback from Rina', 'Before-and-after recordings'].map((b, i) => (
              <li key={b} style={{ '--n': i }}><svg viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{b}</li>
            ))}
          </ul>
          <div className={styles.priceRow}><span className={styles.price}>$4.99</span><span className={styles.priceNote}>— One-time payment</span></div>
          <a href="#checkout" className={`${styles.cta} ${styles.shine}`}>Start the 7-Day Challenge →</a>
        </div>
        </div>
      </section>

      {/* ── 7. PRICING COMPARISON ── */}
      <section className={styles.plansSec}>
        <div className={styles.wrap}>
          <div className={styles.plans}>
            {PLANS.map(p => (
              <div key={p.name} className={`${styles.plan} ${p.hot ? styles.planHot : ''}`}>
                <span>{p.name}</span><b>{p.price}<small>{p.note}</small></b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 8. CHECKOUT ── */}
      <section id="checkout" ref={coRef} className={`${styles.checkout} ${coSeen ? styles.in : ''}`}>
        <div className={styles.wrap}>
          <div className={styles.checkoutGrid}>
            <div className={`${styles.orderCol} ${styles.photo}`}>
              <h2 className={styles.h3}>Your order</h2>
              <div className={styles.orderPhoto}><Img src={IMG.couple2} className={styles.orderImg} /><div className={styles.streetlights} /></div>
              <div className={styles.orderInfo}>
                <div>
                  <h3 className={styles.orderTitle}>7-Day Flirting Challenge</h3>
                  <p className={styles.small}>7 guided exercises · Personal feedback from Rina · Before-and-after recordings</p>
                </div>
                <div className={styles.totalRow}><span>Total</span><b>US$4.99</b></div>
              </div>
              <p className={styles.small}>One-time payment. No subscription.</p>
            </div>
            <div className={styles.payCard}>
              <h2 className={styles.h3}>Secure checkout</h2>
              <p className={styles.lead}>You’ll enter your email and card details on Stripe’s secure payment page — we never see or store your card.</p>
              <div className={styles.payTotal}><span>7-Day Flirting Challenge</span><b>US$4.99</b></div>
              <a href={STRIPE_PAYMENT_LINK} className={`${styles.cta} ${styles.ctaFull}`}>Pay US$4.99</a>
              <p className={styles.small}>One-time payment · Instant access after payment.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FOOTER (content copied from index.js) ── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerTop}>
            <div className={styles.footerLogo}>Voice<span>Control</span> AI</div>
            <div className={styles.footerCols}>
              <div className={styles.footerCol}>
                <p>Product</p>
                <a href="/pricing">Pricing</a>
                <a href="/programs">Programs</a>
                <a href="#">Voice Control Method</a>
              </div>
              <div className={styles.footerCol}>
                <p>Company</p>
                <a href="#">About</a>
                <a href="/login">Sign In</a>
                <a href="/signup">Start Free</a>
              </div>
              <div className={styles.footerCol}>
                <p>Follow</p>
                <a href="#">Instagram</a>
                <a href="#">YouTube</a>
                <a href="#">LinkedIn</a>
              </div>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>© {new Date().getFullYear()} Voice Control AI</p>
            <div className={styles.footerLegal}>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}