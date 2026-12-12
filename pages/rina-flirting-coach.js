import Head from 'next/head';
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
// Optional backend analysis. Agar endpoint na ho/fail ho to default tip dikhegi.
const ANALYZE_URL = process.env.NEXT_PUBLIC_API_URL ? `${process.env.NEXT_PUBLIC_API_URL}/demo/analyze` : null;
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

  async function startRec() {
    setErr('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = []; secRef.current = 0; setSeconds(0);
      mr.ondataavailable = e => e.data.size && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks.current, { type: mr.mimeType || 'audio/webm' });
        setClipUrl(URL.createObjectURL(blob));
        setClipLen(secRef.current);
        setStep(1);
        if (ANALYZE_URL) {
          try {
            const fd = new FormData(); fd.append('audio', blob, 'demo.webm'); fd.append('sentence', SENTENCE.join(' '));
            const r = await fetch(ANALYZE_URL, { method: 'POST', body: fd });
            const d = await r.json();
            if (r.ok && d.tip) setTip(d.tip);
          } catch (e) { /* default tip */ }
        }
      };
      recRef.current = mr; mr.start(); setRecording(true);
      timer.current = setInterval(() => {
        secRef.current += 1; setSeconds(secRef.current);
        if (secRef.current >= MAX_SECONDS) stopRec();
      }, 1000);
    } catch (e) {
      setErr('Microphone access is needed to test your voice. Please allow it and try again.');
    }
  }
  function stopRec() {
    clearInterval(timer.current); setRecording(false);
    if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
  }
  function retry() { setStep(0); setClipUrl(null); setTip(DEFAULT_TIP); }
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

      {/* ── 1. HERO + BEFORE / AFTER ── */}
      <section className={styles.hero}>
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
        <div className={styles.beforeAfter}>
          <h2 className={styles.baTitle}><em>I wish you were here… right now.</em></h2>
          <div className={styles.baGrid}>
            <AudioChip src={AUDIO.before} label="Before coaching"><span className={styles.time}>0:04</span></AudioChip>
            <AudioChip src={AUDIO.after} label="After coaching" gold><span className={styles.time}>0:04</span></AudioChip>
          </div>
        </div>
      </section>

      {/* ── 2. RECORD → FEEDBACK → RETRY ── */}
      <section id="try" className={styles.split}>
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
              <audio ref={clipAudio} src={clipUrl || ''} />
              <button className={styles.playBtn} onClick={() => clipAudio.current?.play()}>▶</button>
              <Wave bars={34} gold seed={1.3} />
              <span className={styles.time}>0:{String(clipLen).padStart(2, '0')}</span>
            </div>
            <p className={styles.kicker}>TRY A SHORT PAUSE</p>
            <p className={styles.quote}>“I wish you were <span className={styles.gold}>here…</span> right now.”</p>
            <p className={styles.lead}>{tip}</p>
            <div className={styles.center}><SpeakerLink src={AUDIO.tip}>Hear Rina’s tip</SpeakerLink></div>
            <button className={styles.cta} onClick={retry}><Mic /> Try again</button>
          </>)}
        </div>
      </section>

      {/* ── 3. DAY 1 CHALLENGE + WHAT YOU CAN PRACTISE ── */}
      <section className={styles.split}>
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
      <section className={styles.offer}>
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
      <section id="checkout" className={styles.checkout}>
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
    </div>
  );
}