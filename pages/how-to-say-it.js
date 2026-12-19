/* Voice Control AI: "How should I say this?"   pages/how-to-say-it.js   (styles/HowToSay.module.css)
   Audio only. Free: 2 sentences, no registration. Then Weekly / Monthly plans (Stripe Payment Links, subscription managed with the site login). */
import Head from 'next/head';
import { useCallback, useEffect, useRef, useState } from 'react';
import s from '../styles/HowToSay.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';

// ── Stripe Payment Links: paste YOUR two links here (Stripe → Payment links). See the steps in the delivery notes. ──
const LINKS = {
  weekly: 'https://buy.stripe.com/test_6oU00igxF7nH0fk8MUgIo09',    // $4.99 / week (recurring)
  monthly: 'https://buy.stripe.com/test_7sY6oGdltdM59PU3sAgIo0a',  // $9.99 / month (recurring)
};
const PLANS = {
  weekly: { name: 'Weekly', price: '$4.99', per: 'week', note: 'Renews weekly' },
  monthly: { name: 'Monthly', price: '$9.99', per: 'month', note: 'Renews monthly', badge: 'BEST VALUE' },
};
const RINA_URL = '/live-coach';        // existing AI-avatar coaching page
const PAGE_PATH = '/how-to-say-it';
const MAX = 250;
const FREE_TOTAL = 2;
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const BARS = [3, 4, 6, 9, 13, 18, 24, 31, 38, 30, 22, 16, 12, 9, 14, 19, 12, 8, 6, 9, 16, 26, 36, 44, 52, 44, 34, 24, 16, 12, 18, 28, 40, 48, 40, 28, 18, 12, 9, 13, 17, 12, 8, 6, 10, 20, 32, 44, 52, 44, 32, 20, 12, 9, 7, 5, 4, 3, 3, 3, 3];

const MSG = {
  too_long: 'Please keep your sentence under 250 characters.',
  empty: 'Type a sentence first.',
  not_allowed: 'Please try a different, friendlier sentence.',
  rate_limited: 'You are going a little fast. Please wait a few minutes and try again.',
  busy: 'The free demo is very busy right now. Please try again later.',
  unavailable: 'The voice is not available right now. Nothing was used. Please try again in a moment.',
  stripe_unavailable: 'We could not reach the payment system. Please try again in a moment.',
  no_subscription: 'We could not find an active subscription for your account.',
  not_paid: 'This payment is not complete yet.',
  not_yours: 'This payment belongs to a different account.',
};

const tok = () => { try { return localStorage.getItem('token'); } catch { return null; } };
async function api(path, { method = 'POST', body, auth = false } = {}) {
  const t = auth ? tok() : null;
  const r = await fetch(`${API}/voice-model/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(typeof d.detail === 'string' ? d.detail : 'error'); e.code = e.message; e.status = r.status; throw e; }
  return d;
}
const toUrl = b64 => {
  const bin = atob(b64); const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([u8], { type: 'audio/mpeg' }));
};
const anonId = () => {
  try {
    let a = localStorage.getItem('vm_anon');
    if (!a) { a = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('vm_anon', a); }
    return a;
  } catch { return ''; }
};
const norm = t => t.trim().replace(/\s+/g, ' ');
const dateFmt = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function Logo() {
  return (
    <span className={s.logo}>
      <svg viewBox="0 0 54 32" width="44" height="26" aria-hidden="true">
        {[8, 14, 22, 30, 20, 26, 14, 8].map((h, i) => <rect key={i} x={i * 7 + 1} y={16 - h / 2} width="3" height={h} rx="1.5" fill="#c39a46" />)}
      </svg>
      <b>Voice Control AI</b>
    </span>
  );
}

export default function HowToSay() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState('');
  const [freeLeft, setFreeLeft] = useState(FREE_TOTAL);
  const [me, setMe] = useState(null);          // account + subscription (null = not signed in)
  const [plan, setPlan] = useState('monthly');
  const [, bump] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState('');
  const cache = useRef(new Map());   // sentence -> blob url: replays never touch the server
  const audio = useRef(null);
  const paywallRef = useRef(null);

  const subscribed = !!me?.subscribed;

  const loadMe = useCallback(async () => {
    if (!tok()) { setMe(null); return null; }
    try { const m = await api('me', { method: 'GET', auth: true }); setMe(m); return m; }
    catch { setMe(null); return null; }
  }, []);

  useEffect(() => {
    try { const used = Math.min(FREE_TOTAL, +(localStorage.getItem('vm_free_used') || 0)); setFreeLeft(FREE_TOTAL - used); } catch {}
    const q = new URLSearchParams(window.location.search);
    if (q.get('plan') === 'weekly' || q.get('plan') === 'monthly') setPlan(q.get('plan'));
    const sid = q.get('session_id');
    (async () => {
      let m = await loadMe();
      if (sid && tok()) {                       // customer just came back from Stripe
        setWorking(true);
        try { m = await api('claim', { auth: true, body: { sessionId: sid } }); setMe(m); setNote('Thank you. Your subscription is active.'); }
        catch { try { m = await api('sync', { auth: true }); setMe(m); setNote('Thank you. Your subscription is active.'); } catch (e) { setErr(MSG[e.code] || 'We could not confirm your payment yet. Use “I already subscribed” below in a minute.'); } }
        setWorking(false);
        try { window.history.replaceState({}, '', PAGE_PATH); } catch {}
      }
    })();
    return () => cache.current.forEach(u => URL.revokeObjectURL(u));
  }, [loadMe]);

  const key = norm(text);
  const hasAudio = key && cache.current.has(key);
  const showPaywall = !subscribed && freeLeft <= 0;

  function play(url) {
    const a = audio.current; if (!a) return;
    a.src = url; a.currentTime = 0;
    a.play().then(() => setErr('')).catch(() => setErr('Tap Replay to play.'));
  }
  function login(next) { window.location.href = `/login?next=${encodeURIComponent(next)}`; }

  async function hear() {
    setErr(''); setNote('');
    if (!key) { setErr(MSG.empty); return; }
    const a = audio.current;
    if (a) { a.src = SILENT; a.play().catch(() => {}); }          // unlocks audio on mobile Safari so the voice can start by itself
    if (cache.current.has(key)) { play(cache.current.get(key)); return; }   // Replay: no cost
    if (!subscribed && freeLeft <= 0) { paywallRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    setBusy(true);
    try {
      let d;
      if (subscribed) {
        d = await api('generate', { auth: true, body: { sentence: key } });
        setMe(m => (m ? { ...m, usedToday: d.usedToday } : m));
      } else {
        d = await api('free', { body: { sentence: key, anon: anonId() } });
        setFreeLeft(d.left);
        try { localStorage.setItem('vm_free_used', String(FREE_TOTAL - d.left)); } catch {}
      }
      const url = toUrl(d.audio);
      cache.current.set(key, url); bump(n => n + 1);
      play(url);
    } catch (e) {
      if (e.code === 'free_used') { setFreeLeft(0); try { localStorage.setItem('vm_free_used', String(FREE_TOTAL)); } catch {} }
      else if (e.code === 'daily_limit') setErr(`You have used today’s ${me?.dailyLimit || 1000} characters. Your allowance resets at ${me?.resetsAt ? new Date(me.resetsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'midnight UTC'}. Replays are always free.`);
      else if (e.code === 'no_subscription') { await loadMe(); setErr(MSG.no_subscription); }
      else if (e.status === 401) setErr('Please sign in again.');
      else setErr(MSG[e.code] || 'Something went wrong. Please try again.');
    }
    setBusy(false);
  }

  function subscribe() {
    if (!me) { login(`${PAGE_PATH}?plan=${plan}`); return; }
    window.location.href = `${LINKS[plan]}?client_reference_id=${encodeURIComponent(me.userId)}&prefilled_email=${encodeURIComponent(me.email || '')}`;
  }
  async function already() {
    if (!tok() || !me) { login(`${PAGE_PATH}?plan=${plan}`); return; }
    setWorking(true); setErr('');
    try { const m = await api('sync', { auth: true }); setMe(m); setNote('Your subscription is active.'); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
    setWorking(false);
  }
  async function manage(kind) {
    setWorking(true); setErr('');
    try { const m = await api(kind, { auth: true }); setMe(m); setConfirmCancel(false); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
    setWorking(false);
  }

  const left = me ? Math.max(0, me.dailyLimit - me.usedToday) : 0;
  const label = busy ? 'Rina is thinking…' : hasAudio ? 'Replay' : 'Hear It';

  return (
    <div className={s.page}>
      <Head>
        <title>How should I say this? | Voice Control AI</title>
        <meta name="description" content="Type your sentence. Hear how to say it." />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600;1,8..60,700&display=swap" rel="stylesheet" />
      </Head>
      <audio ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />

      <header className={s.header}>
        <a href="/" aria-label="Voice Control AI"><Logo /></a>
        {me ? <a className={s.signin} href="/dashboard">Dashboard</a> : <a className={s.signin} href={`/login?next=${encodeURIComponent(PAGE_PATH)}`}>Sign in</a>}
      </header>

      <main className={s.main}>
        <h1 className={s.h1}>How should I say <em>this</em>?</h1>
        <p className={s.sub}>Type your sentence. Hear how to say it.</p>

        <section className={s.card}>
          <label className={s.sr} htmlFor="vm-text">Your sentence</label>
          <textarea id="vm-text" className={s.input} rows={2} maxLength={MAX} value={text} placeholder="Enter your sentence here..."
            onChange={e => { setText(e.target.value); setErr(''); }} />
          <div className={`${s.wave} ${playing ? s.waveOn : ''}`} aria-hidden="true">
            {BARS.map((h, i) => <i key={i} style={{ height: h, '--i': i % 12 }} />)}
          </div>
          <button type="button" className={s.hear} onClick={hear} disabled={busy || working}>
            {!busy && <span aria-hidden="true">▶</span>} {label}
          </button>
          <p className={s.count}>{text.length} / {MAX}</p>
          {err && <p className={s.err} role="alert">{err}</p>}
          {note && <p className={s.ok} role="status">{note}</p>}
        </section>

        {!subscribed && (
          <p className={s.free}>
            {freeLeft === FREE_TOTAL && 'Try 2 sentences free. No registration required.'}
            {freeLeft === 1 && 'You have 1 free sentence remaining.'}
          </p>
        )}
        {subscribed && <p className={s.free}><b>{left}</b> of {me.dailyLimit} characters left today · replays are always free</p>}

        <a className={s.rina} href={RINA_URL}>
          <span>Want to practise speaking with an AI coach?</span>
          <b>Meet Rina — Your Personal AI Voice Coach →</b>
        </a>
      </main>

      {showPaywall && (
        <section className={s.paywall} ref={paywallRef} aria-label="Choose a plan">
          <div className={s.pwIn}>
            <h2 className={s.h2}>You’ve used both free sentences.</h2>
            <p className={s.pwSub}>Choose a plan to hear your next sentence.</p>
            <div className={s.plans} role="radiogroup" aria-label="Plan">
              {Object.entries(PLANS).map(([k, p]) => (
                <button key={k} type="button" role="radio" aria-checked={plan === k} className={`${s.plan} ${plan === k ? s.planOn : ''}`} onClick={() => setPlan(k)}>
                  <span className={s.planTop}><i className={s.radio} /> <span>{p.name}</span>{p.badge && <em className={s.badge}>{p.badge}</em>}</span>
                  <span className={s.price}>{p.price}<small> / {p.per}</small></span>
                </button>
              ))}
            </div>
            <p className={s.feat}>1,000 characters per day <span>·</span> Unlimited replays</p>
            <button type="button" className={s.subscribe} onClick={subscribe}>
              Subscribe for {PLANS[plan].price}/{PLANS[plan].per}
            </button>
            <p className={s.fine}>USD · {PLANS[plan].note} · Cancel anytime</p>
            <button type="button" className={s.link} onClick={already} disabled={working}>I already subscribed. Check my payment</button>
          </div>
        </section>
      )}

      {subscribed && (
        <section className={s.manage} aria-label="Your subscription">
          <h2 className={s.h3}>Your subscription</h2>
          <p className={s.plain}>
            {PLANS[me.plan]?.name || 'Plan'} · {PLANS[me.plan]?.price}/{PLANS[me.plan]?.per}
            {me.renewsAt && (me.cancelAtPeriodEnd ? ` · access until ${dateFmt(me.renewsAt)}` : ` · renews on ${dateFmt(me.renewsAt)}`)}
          </p>
          {me.cancelAtPeriodEnd ? (
            <>
              <p className={s.plain}>Your subscription is cancelled and will not renew. You can keep using it until the date above.</p>
              <button type="button" className={s.ghost} disabled={working} onClick={() => manage('resume')}>Keep my subscription</button>
            </>
          ) : confirmCancel ? (
            <div className={s.confirm}>
              <p>Cancel your subscription? You will keep access until {me.renewsAt ? dateFmt(me.renewsAt) : 'the end of this period'} and you will not be charged again.</p>
              <div>
                <button type="button" className={s.danger} disabled={working} onClick={() => manage('cancel')}>Yes, cancel</button>
                <button type="button" className={s.ghost} onClick={() => setConfirmCancel(false)}>Keep it</button>
              </div>
            </div>
          ) : (
            <button type="button" className={s.link} onClick={() => setConfirmCancel(true)}>Cancel subscription</button>
          )}
        </section>
      )}

      <footer className={s.footer}>© {new Date().getFullYear()} Voice Control AI</footer>
    </div>
  );
}