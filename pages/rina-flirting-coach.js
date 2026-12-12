import Head from 'next/head';
import { useRouter } from 'next/router';
import { useEffect, useRef, useState } from 'react';
import styles from '../styles/Attraction.module.css';

/* ───────── CONFIG: yahan sirf yeh cheezein replace karni hain ───────── */
const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/REPLACE_ME'; // $4.99 challenge
const AUDIO = {
  before: '/audio/before.mp3',        // same man, before coaching
  after: '/audio/after.mp3',          // same man, after coaching
  example: '/audio/example-wish.mp3', // Rina "I wish you were here… right now"
  tip: '/audio/rina-tip.mp3',         // Rina's pause tip
  day1: '/audio/day1-example.mp3',    // Day 1 example (exercises ki practice file se)
};
const IMG = {
  rina: '/images/rina.jpg',
  rinaAvatar: '/images/rina-avatar.jpg',
  hero: '/images/man-phone.jpg',      // jab client ki images aaein
  bookstore: '/images/bookstore.jpg',
  couple: '/images/couple-cafe.jpg',
  couple2: '/images/couple-walk.jpg',
  manFeedback: '/images/man-feedback.jpg',
};
const SENTENCE = ['I wish you were here…', 'right now.'];
const MAX_SECONDS = 15;
const API = process.env.NEXT_PUBLIC_API_URL;
const NO_HEAR_TIP = "I couldn't catch that. Try again a little closer to the mic and say the full line.";
const tipPrompt = t => `I just practised this line as a flirty voice message to a woman I like: "${SENTENCE.join(' ')}" Transcript of my attempt: "${t}". Reply as Rina, my warm voice coach, with ONE short, specific delivery tip (max 30 words) about pauses and emphasis. No lists, no greeting.`;
const DEFAULT_TIP = "You went straight from ‘here’ to ‘right now.’ Pause for half a second after ‘here’ and let the last two words land softly.";

const PRACTISE = [
  'Starting a conversation', 'Flirting through intonation', 'A warm, attractive voice',
  'Dating app voice messages', 'Expressing romantic interest', 'Creating playful tension',
  'Asking a woman out', 'Communicating intimacy confidently',
];

const PLANS = [
  { name: 'First voice analysis', price: 'Free', note: '' },
  { name: '7-Day Attraction Challenge', price: '$4.99', note: 'One-time', hot: true },
  { name: 'Rina Dating Coach', price: '$9.99', note: '/month' },
  { name: 'Rina Pro — all programs', price: '$19', note: '/month' },
];

function Img({ src, className, alt = '' }) {
  const [ok, setOk] = useState(true);
  return ok ? <img src={src} alt={alt} className={className} onError={() => setOk(false)} /> : <div className={`${className} ${styles.imgFallback}`} />;
}

function Wave({ bars = 56, gold, seed = 1 }) {
  const hs = Array.from({ length: bars }, (_, i) => 18 + Math.abs(Math.sin(i * 0.55 * seed) * Math.cos(i * 0.21)) * 82);
  return (
    <div className={`${styles.wave} ${gold ? styles.waveGold : ''}`}>
      {hs.map((h, i) => <span key={i} style={{ height: `${h}%` }} />)}
    </div>
  );
}

function AudioChip({ src, label, gold, children }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  function toggle() {
    const a = ref.current; if (!a) return;
    if (playing) { a.pause(); a.currentTime = 0; setPlaying(false); }
    else { a.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  }
  return (
    <div className={`${styles.player} ${gold ? styles.playerGold : ''}`}>
      <audio ref={ref} src={src} preload="none" onEnded={() => setPlaying(false)} />
      <div className={styles.playerLabel}>{label}</div>
      <div className={styles.playerRow}>
        <button className={styles.playBtn} onClick={toggle} aria-label={playing ? 'Stop' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
        <Wave gold={gold} seed={gold ? 1.7 : 1} />
        {children}
      </div>
    </div>
  );
}

function SpeakerLink({ src, children }) {
  const ref = useRef(null);
  return (
    <button className={styles.linkBtn} onClick={() => { const a = ref.current; if (a) { a.currentTime = 0; a.play().catch(() => {}); } }}>
      <audio ref={ref} src={src} preload="none" />
      <span aria-hidden>🔊</span> {children}
    </button>
  );
}

function Mic() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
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
  const recRef = useRef(null);
  const chunks = useRef([]);
  const timer = useRef(null);
  const clipAudio = useRef(null);
  const secRef = useRef(0);

  useEffect(() => () => { clearInterval(timer.current); recRef.current?.stream?.getTracks().forEach(t => t.stop()); }, []);

  async function analyze(blob) {
    setStep(1); setAnalyzing(true); setHeard(''); setTip('');
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!API || !token) { setTip(DEFAULT_TIP); setAnalyzing(false); return; } // logged-out visitor: default tip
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
  }
  function retry() { setStep(0); setClipUrl(null); setHeard(''); setTip(DEFAULT_TIP); }
  const mmss = s => `00:${String(s).padStart(2, '0')}`;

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

      {/* ── 1. HERO + BEFORE / AFTER ── */}
      <section className={`${styles.hero} ${styles.sec}`}>
        <div className={styles.heroTop}>
        <Img src={IMG.hero} className={styles.heroBg} />
        <div className={styles.heroShade} />
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>THE VOICE OF ATTRACTION</p>
          <h1 className={styles.h1}>Can your voice <em>turn a woman on?</em></h1>
          <p className={styles.sub}>Discover how to sound more confident, playful and attractive when talking to women. Practise flirting with Rina, your AI voice coach.</p>
          <a href="#try" className={styles.cta}><Mic /> Test my voice free</a>
          <p className={styles.small}>No credit card needed</p>
          <div className={styles.rinaBubble}>
            <Img src={IMG.rinaAvatar} className={styles.avatar} alt="Rina" />
            <div><b>Rina · AI coach</b><p>“Pause after ‘here’. Let the last two words land softly.”</p></div>
          </div>
        </div>
        </div>
        <div className={styles.beforeAfter}>
          <h2 className={styles.baTitle}><em>I wish you were here… right now.</em></h2>
          <div className={styles.baGrid}>
            <AudioChip src={AUDIO.before} label="Before coaching"><span className={styles.time}>0:04</span></AudioChip>
            <AudioChip src={AUDIO.after} label="After coaching" gold><span className={styles.time}>0:04</span></AudioChip>
          </div>
        </div>
      </section>

      {/* ── 2. RECORD → FEEDBACK → RETRY ── */}
      <section id="try" className={`${styles.split} ${styles.sec}`}>
        <div className={styles.splitImg}>{step === 0
            ? <><Img src={IMG.rina} className={styles.cover} alt="Rina, your AI voice coach" /><div className={styles.rinaTag}><b>Rina</b><span>Your AI voice coach</span></div></>
            : <Img src={IMG.manFeedback} className={styles.cover} />}
        </div>
        <div className={styles.splitBody}>
          <div className={styles.tabs}>
            {['01 Record', '02 Feedback', '03 Retry'].map((t, i) => (
              <span key={t} className={i === step ? styles.tabOn : ''}>{t}</span>
            ))}
          </div>

          {step === 0 && (<>
            <h2 className={styles.h2}>Let’s hear your voice</h2>
            <p className={styles.lead}>Imagine you’re sending her a voice message.</p>
            <p className={styles.quote}>“{SENTENCE[0]} {SENTENCE[1]}”</p>
            <div className={styles.micRow}>
              <Wave bars={22} gold seed={2.2} />
              <button className={`${styles.micBtn} ${recording ? styles.micLive : ''}`} onClick={recording ? stopRec : startRec} aria-label={recording ? 'Stop recording' : 'Tap to record'}>
                <Mic />
              </button>
              <Wave bars={22} gold seed={3.1} />
            </div>
            <p className={styles.tap}>{recording ? 'Recording… tap to stop' : 'Tap to record'}</p>
            <p className={styles.small}>{mmss(seconds)} / {mmss(MAX_SECONDS)}</p>
            {err && <p className={styles.err}>{err}</p>}
            <div className={styles.center}><SpeakerLink src={AUDIO.example}>Hear an example ▶</SpeakerLink></div>
          </>)}

          {step >= 1 && (<>
            <h2 className={styles.h2}>Rina’s feedback</h2>
            <div className={styles.yourRec}>
              <span>Your recording</span>
              <audio ref={clipAudio} src={clipUrl || undefined} />
              <button className={styles.playBtn} onClick={() => clipAudio.current?.play()}>▶</button>
              <Wave bars={34} gold seed={1.3} />
              <span className={styles.time}>0:{String(clipLen).padStart(2, '0')}</span>
            </div>
            <p className={styles.kicker}>TRY A SHORT PAUSE</p>
            <p className={styles.quote}>“I wish you were <span className={styles.gold}>here…</span> right now.”</p>
            <p className={styles.lead}>{analyzing ? 'Rina is listening…' : tip}</p>
            {heard && !analyzing && <p className={styles.small}>Rina heard: “{heard}”</p>}
            <div className={styles.center}><SpeakerLink src={AUDIO.tip}>Hear Rina’s tip</SpeakerLink></div>
            <button className={styles.cta} onClick={retry} disabled={analyzing}><Mic /> Try again</button>
          </>)}
        </div>
      </section>

      {/* ── 3. DAY 1 CHALLENGE + WHAT YOU CAN PRACTISE ── */}
      <section className={`${styles.split} ${styles.sec}`}>
        <div className={styles.splitImg}><Img src={IMG.bookstore} className={styles.cover} /></div>
        <div className={styles.splitBody}>
          <p className={styles.kicker}>DAY 1 OF 7</p>
          <h2 className={styles.h2}>The first hello</h2>
          <p className={styles.lead}>She’s holding a book you’ve been meaning to read. Start a conversation.</p>
          <p className={styles.quote}>Hey, I’ve been meaning to read that. What do you think so far?</p>
          <div className={styles.tipBox}>
            <Img src={IMG.rinaAvatar} className={styles.avatar} alt="Rina" />
            <div><b>Rina’s tip</b><p>Pause after ‘Hey’ and put a little emphasis on ‘you’.</p></div>
          </div>
          <div className={styles.center}><SpeakerLink src={AUDIO.day1}><u>Hear an example</u></SpeakerLink></div>
          <a href="#try" className={styles.cta}><Mic /> Record my greeting</a>
          <ul className={styles.chips}>{PRACTISE.map(p => <li key={p}>{p}</li>)}</ul>
        </div>
      </section>

      {/* ── 4. OFFER ── */}
      <section className={`${styles.offer} ${styles.sec}`}>
        <Img src={IMG.couple} className={styles.offerImg} />
        <div className={styles.offerBody}>
          <p className={styles.eyebrow}>THE VOICE OF ATTRACTION</p>
          <h2 className={styles.h1}>7-Day Flirting <em>Challenge</em></h2>
          <p className={styles.lead}><em>Practise one real dating moment each day.</em></p>
          <ul className={styles.checks}>
            <li>7 guided voice exercises</li><li>Personal feedback from Rina</li><li>Before-and-after recordings</li>
          </ul>
          <div className={styles.priceRow}><span className={styles.price}>$4.99</span><span className={styles.priceNote}>One-time payment</span></div>
          <a href="#checkout" className={styles.cta}>Start the 7-day challenge →</a>
          <div className={styles.plans}>
            {PLANS.map(p => (
              <div key={p.name} className={`${styles.plan} ${p.hot ? styles.planHot : ''}`}>
                <span>{p.name}</span><b>{p.price}<small>{p.note}</small></b>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 5. CHECKOUT ── */}
      <section id="checkout" className={`${styles.checkout} ${styles.sec}`}>
        <div className={styles.orderCol}>
          <h2 className={styles.h2}>Your order</h2>
          <Img src={IMG.couple2} className={styles.orderImg} />
          <h3 className={styles.orderTitle}>7-Day Flirting Challenge</h3>
          <p className={styles.lead}><em>7 guided exercises with Rina</em></p>
          <div className={styles.totalRow}><span>Total</span><b>US$4.99</b></div>
          <p className={styles.small}>One-time payment. No subscription.</p>
        </div>
        <div className={styles.payCard}>
          <h2 className={styles.h2}>Secure checkout</h2>
          <p className={styles.lead}>You’ll enter your email and card details on Stripe’s secure payment page — we never see or store your card.</p>
          <a href={STRIPE_PAYMENT_LINK} className={`${styles.cta} ${styles.ctaFull}`}>Pay US$4.99</a>
          <p className={styles.small}><em>Get instant access after payment.</em></p>
        </div>
      </section>
      {/* ── FOOTER (content copied from index.js) ── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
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
          <div className={styles.footerBottom}>
            <p>© 2025 Voice Control AI</p>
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