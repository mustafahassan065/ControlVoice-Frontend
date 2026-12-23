/* Say It AI: "How should I say this?"   pages/how-to-say-it.js   (styles/HowToSay.module.css)
   Audio only. Free: the first sentence needs no account; the second needs the normal site sign-up. Then Weekly / Monthly plans (Stripe Payment Links).
   Subscribers can buy extra characters (one-time pack). The account (plan, allowance, billing, log out) lives in My Account. */
import Head from 'next/head';
import Script from 'next/script';
import { useCallback, useEffect, useRef, useState } from 'react';
import s from '../styles/HowToSay.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const YM_ID = 115230338;   // Yandex Metrika counter

const YM_CODE = `(function(m,e,t,r,i,k,a){
  m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
  m[i].l=1*new Date();
  for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
})(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=${YM_ID}', 'ym');
ym(${YM_ID}, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});`;

// ── Stripe Payment Links: paste YOUR two links here (Stripe → Payment links). See the steps in the delivery notes. ──
const LINKS = {
  weekly: 'https://buy.stripe.com/test_6oU00igxF7nH0fk8MUgIo09',    // $4.99 / week (recurring)
  monthly: 'https://buy.stripe.com/test_7sY6oGdltdM59PU3sAgIo0a',  // $9.99 / month (recurring)
};
const PLANS = {
  weekly: { name: 'Weekly', price: '$4.99', per: 'week', note: 'Renews weekly' },
  monthly: { name: 'Monthly', price: '$9.99', per: 'month', note: 'Renews monthly', badge: 'BEST VALUE' },
};
const PAGE_PATH = '/how-to-say-it';
const MAX = 250;
const FREE_TOTAL = 2;
const SEALS = 'data:image/png;base64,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';   // seals logo (also delivered as say-it-ai-seals.png)
const USAGE = '1,000 characters per day · Unlimited replays';
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const VOICE_OPTS = [['male', 'Male'], ['female', 'Female']];
const CTX_OPTS = [['business', 'Business meeting'], ['presentation', 'Presentation'], ['interview', 'Job interview'], ['romantic', 'Romantic date'],
  ['negotiation', 'Negotiation'], ['friendly', 'Friendly conversation'], ['ielts', 'IELTS speaking'], ['public', 'Public speaking']];
const ctxLabel = k => (CTX_OPTS.find(([x]) => x === k) || [k, k])[1];
const STEPS = ['Analyzing your sentence…', 'Understanding your communicative intention…', 'Identifying emotional context…', 'Applying Sevil Velsha’s Voice Control methodology…',
  'Selecting logical stress and strategic pauses…', 'Designing your intonation pattern…', 'Generating your vocal delivery…'];
const DEFAULT_VOICE = 'female';     // the warm, soft, mature coach voice; nobody has to choose before hearing a sentence
const cap = x => (x ? x.charAt(0).toUpperCase() + x.slice(1) : '');
const BARS = [3, 3, 4, 6, 9, 13, 18, 24, 31, 38, 30, 22, 16, 12, 9, 14, 19, 12, 8, 6, 9, 16, 26, 36, 44, 52, 44, 34, 24, 16, 12, 18, 28, 40, 48, 40, 28, 18, 12, 9, 13, 17, 12, 8, 6, 10, 20, 32, 44, 52, 44, 32, 20, 12, 9, 7, 5, 4, 3, 3];

const MSG = {
  too_long: 'Please keep your sentence under 250 characters.',
  empty: 'Type a sentence first.',
  not_allowed: 'Please try a different, friendlier sentence.',
  rate_limited: 'You are going a little fast. Please wait a few minutes and try again.',
  ip_limit: 'Too many free trials were used from this network today. Please subscribe, or try again tomorrow.',
  busy: 'The free demo is very busy right now. Please try again later.',
  unavailable: 'The voice is not available right now. Nothing was used. Please try again in a moment.',
  stripe_unavailable: 'We could not reach the payment system. Please try again in a moment.',
  no_subscription: 'We could not find an active subscription for your account.',
  not_paid: 'This payment is not complete yet.',
  not_yours: 'This payment belongs to a different account.',
};

const tok = () => { try { return localStorage.getItem('token'); } catch { return null; } };
let memAnon = '';
const anonId = () => {                       // anonymous browser id: lets the first free sentence work without an account
  try {
    let a = localStorage.getItem('vm_anon');
    if (!a) { a = (window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, ''); localStorage.setItem('vm_anon', a); }
    return a;
  } catch { memAnon = memAnon || `${Date.now()}${Math.random().toString(36).slice(2)}`; return memAnon; }
};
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
const norm = t => t.trim().replace(/\s+/g, ' ');
const dateFmt = ms => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
const timeFmt = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Logo() {
  return (
    <span className={s.logo}>
      <img className={s.seals} src={SEALS} alt="" width="130" height="82" />
      <span className={s.logoDiv} aria-hidden="true" />
      <span className={s.logoText}><b>Say It AI</b><em>Every voice matters.</em></span>
    </span>
  );
}

export default function HowToSay() {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [err, setErr] = useState('');
  const [me, setMe] = useState(null);          // account + subscription (null = guest)
  const [plan, setPlan] = useState('monthly');
  const [, bump] = useState(0);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [working, setWorking] = useState(false);
  const [note, setNote] = useState('');
  const [vc, setVc] = useState(DEFAULT_VOICE);   // default voice; "Try another voice" (after the first result) lets the visitor switch, and the choice is remembered
  const [showVoices, setShowVoices] = useState(false);
  const [step, setStep] = useState(0);             // thinking messages while the sentence is analysed
  const [found, setFound] = useState(null);        // findings of the real analysis: { items, shown }
  const stepTimer = useRef(null);
  const foundTimer = useRef(null);
  const [acct, setAcct] = useState(false);     // My Account panel
  const [gate, setGate] = useState(false);     // guest used the first free sentence: sign up for the next one
  const [short, setShort] = useState(null);    // { left, need } when a subscriber's sentence is longer than the characters left
  const [forced, setForced] = useState('auto');   // context chosen by the user as a correction ('auto' = the AI decides)
  const [heard, setHeard] = useState(null);       // what the AI inferred for the sentence being played: { key, label, tone }
  const [pick, setPick] = useState(false);        // context list open
  const [demoUsed, setDemoUsed] = useState(false);  // this browser already heard its first free sentence
  const cache = useRef(new Map());   // sentence+voice+context -> blob url: replays never touch the server
  const audio = useRef(null);
  const taRef = useRef(null);
  const pricingRef = useRef(null);
  const missionRef = useRef(null);
  const restored = useRef(false);
  const t0 = useRef(0);              // moment the button was pressed (to measure the time to the first spoken word)
  const srv = useRef(null);          // the server's own timing for that request
  const stm = useRef(null);          // the stream being played: { ckey, url, mode, body, started, fell }
  const fbTimer = useRef(null);
  const prepKey = useRef('');
  const lastCtx = useRef('auto');    // context used by the last request (for a free correction)

  const subscribed = !!me?.subscribed;
  const freeLeft = me ? (me.freeLeft ?? FREE_TOTAL) : FREE_TOTAL;
  const avail = me ? Math.max(0, (me.dailyLimit || 0) - (me.usedToday || 0)) + (me.topupLeft || 0) : 0;

  const loadMe = useCallback(async () => {
    if (!tok()) { setMe(null); return null; }
    try { const m = await api(`me?anon=${encodeURIComponent(anonId())}`, { method: 'GET', auth: true }); setMe(m); return m; }
    catch { setMe(null); return null; }
  }, []);

  useEffect(() => {
    try {                                      // the visitor left this page (sign in / payment) and came back: bring their sentence and voice back
      const pend = JSON.parse(sessionStorage.getItem('vm_pending') || localStorage.getItem('vm_resume') || 'null');
      sessionStorage.removeItem('vm_pending'); localStorage.removeItem('vm_resume');
      if (pend) {
        restored.current = true;
        if (pend.text) setText(String(pend.text).slice(0, MAX));
        if (pend.vc === 'female' || pend.vc === 'male') setVc(pend.vc);
      }
    } catch {}
    try { setDemoUsed(localStorage.getItem('vm_demo') === '1'); const sv = localStorage.getItem('vm_voice'); if (sv === 'female' || sv === 'male') setVc(sv); } catch {}
    const q = new URLSearchParams(window.location.search);
    if (q.get('plan') === 'weekly' || q.get('plan') === 'monthly') setPlan(q.get('plan'));
    const sid = q.get('session_id');
    const isTopup = q.get('topup') === '1';
    (async () => {
      let m = await loadMe();
      if (m && !restored.current && (m.voicePref === 'female' || m.voicePref === 'male')) { setVc(m.voicePref); try { localStorage.setItem('vm_voice', m.voicePref); } catch {} }   // remembered voice
      if (sid && tok()) {                       // customer just came back from Stripe
        setWorking(true);
        try {
          if (isTopup) { m = await api('topup/claim', { auth: true, body: { sessionId: sid } }); setMe(m); setNote('Thank you. Your extra characters were added.'); }
          else { m = await api('claim', { auth: true, body: { sessionId: sid } }); setMe(m); setNote('Thank you. Your subscription is active.'); }
        } catch {
          if (!isTopup) { try { m = await api('sync', { auth: true }); setMe(m); setNote('Thank you. Your subscription is active.'); } catch (e) { setErr(MSG[e.code] || 'We could not confirm your payment yet. Open My Account and use “I already subscribed” in a minute.'); } }
          else setErr('We could not confirm your payment yet. Please refresh this page in a minute.');
        }
        setWorking(false);
        try { window.history.replaceState({}, '', PAGE_PATH); } catch {}
      }
    })();
    return () => { clearTimeout(fbTimer.current); clearInterval(stepTimer.current); clearInterval(foundTimer.current); cache.current.forEach(u => URL.revokeObjectURL(u)); };
  }, [loadMe]);

  const key = norm(text);
  const ck = `${key}|${vc}|${forced}`;        // a different voice or context = different audio
  const hasAudio = !!key && cache.current.has(ck);

  // While the visitor is still typing: quietly analyse the sentence once they pause, so "Say It" has less to wait for. Costs nothing for the user.
  useEffect(() => {
    if (!key || key.split(' ').length < 3 || forced !== 'auto') return undefined;
    const sig = `${key}|${vc}`;
    if (prepKey.current === sig) return undefined;
    const id = setTimeout(() => { prepKey.current = sig; api('prepare', { body: { sentence: key, voice: vc, context: 'auto' } }).catch(() => {}); }, 1200);
    return () => clearTimeout(id);
  }, [key, vc, forced]);

  // Real speech started (not the silent unlock clip): stop the waiting state and record the time to the first spoken word.
  function onPlaying(e) {
    const src = String(e.currentTarget.currentSrc || e.currentTarget.src || '');
    if (src.startsWith('data:')) return;               // the silent unlock clip is not the voice: keep "Preparing your voice…" showing
    setPlaying(true); setBusy(false);
    if (stm.current) { stm.current.started = true; clearTimeout(fbTimer.current); }
    if (!t0.current) return;
    const ms = Math.round(performance.now() - t0.current);
    t0.current = 0;
    try { console.debug('[SAIT] time to first spoken word:', ms, 'ms', srv.current ? `(server analysis ${srv.current.analysisMs} ms)` : '(replay)'); } catch {}
    try { if (window.ym) window.ym(YM_ID, 'params', { first_word_ms: ms, analysis_ms: srv.current?.analysisMs, streamed: !!stm.current }); } catch {}
  }
  function onEnded() {
    setPlaying(false);
    const st = stm.current;
    if (st && st.started && !st.saved) {                 // the server now holds the whole recording: keep a copy so Replay is instant and free
      st.saved = true;
      fetch(st.url).then(r => (r.ok ? r.blob() : Promise.reject())).then(b => { cache.current.set(st.ckey, URL.createObjectURL(b)); bump(n => n + 1); }).catch(() => {});
    }
  }
  function onError() { if (stm.current && !stm.current.started) fetchWhole(); }

  function play(url) {
    const a = audio.current; if (!a) return;
    a.src = url; a.currentTime = 0;
    a.play().then(() => setErr('')).catch(() => setErr('Tap Replay to play.'));
  }
  function startStream(path, ckey, mode, body) {         // playback begins while the recording is still being made
    const a = audio.current; if (!a) return;
    const url = `${API}${path}`;
    stm.current = { ckey, url, mode, body, started: false, fell: false, saved: false };
    a.src = url;
    a.play().catch(() => {});
    clearTimeout(fbTimer.current);
    fbTimer.current = setTimeout(() => { if (stm.current && !stm.current.started) fetchWhole(); }, 9000);
  }
  async function fetchWhole() {                          // safety net: if streaming does not start, fetch the whole recording the normal way
    const st = stm.current; if (!st || st.fell) return;
    st.fell = true; clearTimeout(fbTimer.current);
    try { audio.current?.pause(); } catch {}
    try {
      const d = await api(st.mode, { auth: st.mode !== 'demo', body: { ...st.body, stream: false } });
      const url = toUrl(d.audio);
      cache.current.set(st.ckey, url); bump(n => n + 1);
      stm.current = null;
      play(url); setBusy(false);
    } catch (e) { stm.current = null; setBusy(false); setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
  }
  function saveResume() { try { localStorage.setItem('vm_resume', JSON.stringify({ text, vc })); } catch {} }
  function login(next, mode = 'login') {            // Say It's own sign in / sign up page
    saveResume();
    try { sessionStorage.setItem('vm_pending', JSON.stringify({ text, vc })); } catch {}
    window.location.href = `/sayit-auth?mode=${mode}&next=${encodeURIComponent(next)}`;
  }

  async function sayIt(opts = {}) {
    const ctxUse = opts.ctx || forced;            // a correction chosen by the user, or the AI's own choice
    const vUse = opts.voice || vc;                // a voice switch for the same sentence (the same plan, another voice)
    const fromCtx = opts.ctx ? lastCtx.current : '';
    setErr(''); setNote(''); setAcct(false); setShort(null); setGate(false); setPick(false);
    t0.current = performance.now(); srv.current = null;
    if (!key) { setErr(MSG.empty); return; }
    const cKey = `${key}|${vUse}|${ctxUse}`;
    const a = audio.current;
    if (a) { a.src = SILENT; a.play().catch(() => {}); }          // unlocks audio on mobile Safari so the voice can start by itself
    if (cache.current.has(cKey)) { play(cache.current.get(cKey)); return; }   // Replay: no cost
    const guest = !me;
    let sameDemo = false;
    try { sameDemo = localStorage.getItem('vm_demo_key') === `${key}|${ctxUse}`; } catch {}
    const free2 = !!(opts.voice || fromCtx);                       // another voice or a corrected context for the sentence just heard is not a new sentence: the server decides
    if (guest && demoUsed && !free2 && !sameDemo) { setGate(true); return; }   // the first free sentence is used: sign up for the next one
    if (!guest && !subscribed && freeLeft <= 0 && !free2) { pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    setBusy(true);
    setFound(null); setStep(0);                                    // "visible intelligence": real steps first, then the real findings
    clearInterval(stepTimer.current); clearInterval(foundTimer.current);
    stepTimer.current = setInterval(() => setStep(n => Math.min(n + 1, STEPS.length - 1)), 650);
    let streaming = false;
    try {
      const mode = guest ? 'demo' : subscribed ? 'generate' : 'free';
      const body = { sentence: key, context: ctxUse, voice: vUse, ...(fromCtx ? { fromCtx } : {}), ...(guest || mode === 'free' ? { anon: anonId() } : {}) };
      const d = await api(mode, { auth: !guest, body: { ...body, stream: true } });
      if (guest) { try { localStorage.setItem('vm_demo', '1'); if (!demoUsed) localStorage.setItem('vm_demo_key', `${key}|${ctxUse}`); } catch {} setDemoUsed(true); }
      else if (subscribed) setMe(m => (m ? { ...m, usedToday: d.usedToday, topupLeft: d.topupLeft ?? m.topupLeft } : m));
      else setMe(m => (m ? { ...m, freeLeft: d.left } : m));
      srv.current = d.timing || null;
      lastCtx.current = ctxUse;
      setHeard({ key: d.contextKey, label: d.context, tone: d.emotion });      // shown while the voice is being prepared
      clearInterval(stepTimer.current);
      if (Array.isArray(d.findings) && d.findings.length) {
        setFound({ items: d.findings, shown: 0 });
        foundTimer.current = setInterval(() => setFound(f => { if (!f) return f; if (f.shown >= f.items.length) { clearInterval(foundTimer.current); return f; } return { ...f, shown: f.shown + 1 }; }), 130);
      }
      if (d.stream) { streaming = true; startStream(d.stream, cKey, mode, body); }
      else { const url = toUrl(d.audio); cache.current.set(cKey, url); bump(n => n + 1); play(url); }
    } catch (e) {
      clearInterval(stepTimer.current); setFound(null);
      if (e.code === 'login_required') { try { localStorage.setItem('vm_demo', '1'); } catch {} setDemoUsed(true); setGate(true); }
      else if (e.code === 'free_used') setMe(m => (m ? { ...m, freeLeft: 0 } : m));
      else if (e.code === 'daily_limit') {
        const m = await loadMe();
        const left = m ? Math.max(0, m.dailyLimit - m.usedToday) + (m.topupLeft || 0) : 0;
        setShort({ left, need: key.length, resetsAt: m?.resetsAt || me?.resetsAt });
      } else if (e.code === 'no_subscription') { await loadMe(); setErr(MSG.no_subscription); }
      else if (e.status === 401) { setMe(null); setErr('Please sign in again, then press Say It.'); }
      else setErr(MSG[e.code] || 'Something went wrong. Please try again.');
    }
    if (!streaming) setBusy(false);       // while streaming, "Preparing your voice…" stays until the first word is heard
  }
  function pickVoice(k) {
    if (busy || k === vc) return;
    setVc(k);
    try { localStorage.setItem('vm_voice', k); } catch {}
    if (key) sayIt({ voice: k });                                    // the same sentence, no retyping; the plan is the same, only the voice changes
  }
  function correct(k) { setForced(k); sayIt({ ctx: k }); }

  function subscribe() {
    if (!me) { login(`${PAGE_PATH}?plan=${plan}`, 'signup'); return; }
    saveResume();
    window.location.href = `${LINKS[plan]}?client_reference_id=${encodeURIComponent(me.userId)}&prefilled_email=${encodeURIComponent(me.email || '')}`;
  }
  function buyMore() {
    if (!me?.topup?.link) return;
    saveResume();
    window.location.href = `${me.topup.link}?client_reference_id=${encodeURIComponent(me.userId)}&prefilled_email=${encodeURIComponent(me.email || '')}`;
  }
  async function already() {
    if (!tok() || !me) { login(`${PAGE_PATH}?plan=${plan}`); return; }
    setWorking(true); setErr('');
    try { const m = await api('sync', { auth: true }); setMe(m); setNote('Your subscription is active.'); setAcct(false); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); setAcct(false); }
    setWorking(false);
  }
  async function manage(kind) {
    setWorking(true); setErr('');
    try { const m = await api(kind, { auth: true }); setMe(m); setConfirmCancel(false); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
    setWorking(false);
  }
  function signOut() {
    try { localStorage.removeItem('token'); } catch {}
    setMe(null); setAcct(false); setConfirmCancel(false); setShort(null);
  }
  function toPricing() { setAcct(false); setTimeout(() => pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }
  function editSentence() { setShort(null); try { taRef.current?.focus(); } catch {} }

  const left = me ? Math.max(0, me.dailyLimit - me.usedToday) : 0;
  const label = busy ? 'Preparing your voice…' : 'Say It';

  return (
    <div className={s.page}>
      <Head>
        <title>How should I say this? | Say It AI</title>
        <meta name="description" content="Hear how to say it before you say it." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600;1,8..60,700&family=Great+Vibes&display=swap" rel="stylesheet" />
      </Head>
      <Script id="yandex-metrika" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: YM_CODE }} />
      <noscript><div><img src={`https://mc.yandex.ru/watch/${YM_ID}`} style={{ position: 'absolute', left: '-9999px' }} alt="" /></div></noscript>
      <audio ref={audio} onPlaying={onPlaying} onPause={() => setPlaying(false)} onEnded={onEnded} onError={onError} />

      <header className={s.header}>
        <a href="/" aria-label="Say It AI"><Logo /></a>
      </header>

      <main className={s.main}>
        <h1 className={s.h1}>How should I say <em>this</em>?</h1>
        <p className={s.sub}>Hear how to say it before you say it.</p>

        <section className={s.card}>
          <div className={s.field}>
            <label className={s.sr} htmlFor="vm-text">Your sentence</label>
            <textarea id="vm-text" ref={taRef} className={s.input} rows={3} maxLength={MAX} value={text} placeholder="Type or paste your sentence…"
              onChange={e => { setText(e.target.value); setErr(''); setShort(null); setGate(false); setForced('auto'); setHeard(null); setPick(false); setFound(null); setShowVoices(false); }} />
            <span className={s.count}>{text.length} / {MAX} characters</span>
          </div>
          <div className={`${s.wave} ${playing || busy ? s.waveOn : ''}`} aria-hidden="true">
            {BARS.map((h, i) => <i key={i} style={{ height: h, '--i': i % 12 }} />)}
          </div>
          <button type="button" className={s.hear} onClick={() => sayIt()} disabled={busy || working}>
            {!busy && <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 3.5v17l14-8.5z" fill="currentColor" /></svg>} {label}
          </button>
          {(busy || found) && (
            <div className={s.think} aria-live="polite">
              {!found && (
                <div className={s.steps}>
                  {step > 0 && <p key={`p${step - 1}`} className={s.stepOld}>✓ {STEPS[step - 1]}</p>}
                  <p key={`c${step}`} className={s.stepNow}><i className={s.dot} aria-hidden="true" />{STEPS[step]}</p>
                </div>
              )}
              {found && (
                <ul className={s.finds}>
                  {found.items.slice(0, found.shown).map(f => (
                    <li key={f.k} className={s.find}><span className={s.tick} aria-hidden="true">✓</span><b>{f.label}</b> <span>{f.value}</span></li>
                  ))}
                  {busy && found.shown >= found.items.length && <li className={s.stepNow}><i className={s.dot} aria-hidden="true" />{STEPS[STEPS.length - 1]}</li>}
                </ul>
              )}
            </div>
          )}
          {!busy && hasAudio && (
            <div className={s.after}>
              <button type="button" className={s.link2} onClick={() => sayIt()}>Listen again</button>
              <span className={s.navSep} aria-hidden="true" />
              <button type="button" className={s.link2} aria-expanded={showVoices} onClick={() => setShowVoices(o => !o)}>Try another voice</button>
              {heard && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.link2} aria-expanded={pick} onClick={() => setPick(o => !o)}>Not right? Change context</button></>}
              {showVoices && (
                <div className={s.segRow}>
                  <div className={s.seg} role="radiogroup" aria-label="Voice">
                    {VOICE_OPTS.map(([k, l]) => (
                      <button key={k} type="button" role="radio" aria-checked={vc === k} className={`${s.segBtn} ${vc === k ? s.segOn : ''}`} onClick={() => pickVoice(k)}>{l}</button>
                    ))}
                  </div>
                </div>
              )}
              {pick && heard && (
                <div className={s.ctxList} role="group" aria-label="Choose the situation">
                  {CTX_OPTS.map(([k, l]) => (
                    <button key={k} type="button" className={`${s.ctxBtn} ${(forced === k || (forced === 'auto' && heard.key === k)) ? s.ctxOn : ''}`} onClick={() => correct(k)}>{l}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          {err && <p className={s.err} role="alert">{err}</p>}
          {note && <p className={s.ok} role="status">{note}</p>}
        </section>

        <nav className={s.nav} aria-label="More">
          <a href="#mission" className={s.navLink} onClick={e => { e.preventDefault(); setAcct(false); missionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>Meet Our Mission</a>
          {!me && <><span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH)}>Log In</button>
            <span className={s.navSep} aria-hidden="true" /><button type="button" className={s.navLink} onClick={() => login(PAGE_PATH, 'signup')}>Sign Up</button></>}
          {me && <><span className={s.navSep} aria-hidden="true" />
            <button type="button" className={s.navLink} aria-expanded={acct} aria-controls="vm-account" onClick={() => setAcct(o => !o)}>My Account</button></>}
        </nav>
    {me && acct && (
      <div id="vm-account" className={s.acct} role="region" aria-label="My Account">
        <p className={s.acctMail}>{me.email || 'Signed in'}</p>
        {subscribed ? (
          <>
            <p className={s.plain}>
              {PLANS[me.plan]?.name || 'Plan'} · {PLANS[me.plan]?.price}/{PLANS[me.plan]?.per}
              {me.renewsAt && (me.cancelAtPeriodEnd ? ` · access until ${dateFmt(me.renewsAt)}` : ` · renews on ${dateFmt(me.renewsAt)}`)}
            </p>
            <p className={s.plain}><b>{left}</b> of {me.dailyLimit} characters left today{me.topupLeft ? <> · <b>{me.topupLeft}</b> extra</> : null} · replays are free</p>
            {me.topup?.link && <button type="button" className={s.acctMain} onClick={buyMore}>Buy {me.topup.chars} extra characters · {me.topup.price}</button>}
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
          </>
        ) : (
          <>
            <p className={s.plain}>No active plan · {freeLeft > 0 ? `${freeLeft} free sentence${freeLeft === 1 ? '' : 's'} left` : 'your free sentences are used'}</p>
            <button type="button" className={s.acctMain} onClick={toPricing}>View plans</button>
            <button type="button" className={s.link} onClick={already} disabled={working}>I already subscribed. Check my payment</button>
          </>
        )}
        <button type="button" className={s.link} onClick={signOut}>Log Out</button>
      </div>
    )}

        {gate && (
          <div className={s.gate} role="status">
            <b>Create your free account to hear your next sentence.</b>
            <span>It takes a minute. Your sentence and voice will be waiting for you.</span>
            <div>
              <button type="button" className={s.gateMain} onClick={() => login(PAGE_PATH, 'signup')}>Sign up free</button>
              <button type="button" className={s.link} onClick={() => login(PAGE_PATH)}>I already have an account</button>
            </div>
          </div>
        )}
        {short && (
          <div className={s.short} role="alert">
            <b>You have {short.left} character{short.left === 1 ? '' : 's'} left. This sentence needs {short.need}.</b>
            <span>{short.resetsAt ? `Your daily allowance resets at ${timeFmt(short.resetsAt)}.` : 'Your daily allowance resets tomorrow.'} Replaying audio is always free.</span>
            <div>
              {me?.topup?.link && <button type="button" className={s.gateMain} onClick={buyMore}>Buy extra characters · {me.topup.chars} for {me.topup.price}</button>}
              <button type="button" className={s.ghost} onClick={editSentence}>Edit sentence</button>
            </div>
          </div>
        )}

        {!subscribed && (
          <p className={s.free}>
            {!me ? (demoUsed ? 'Your first sentence was free. Sign up to hear your second one.' : 'Try 2 sentences free. No credit card required.')
              : freeLeft > 0 ? `You have ${freeLeft} free sentence${freeLeft === 1 ? '' : 's'} remaining.` : ''}
          </p>
        )}
        {subscribed && <p className={s.free}><b>{left}</b> of {me.dailyLimit} characters left today{me.topupLeft ? <> · <b>{me.topupLeft}</b> extra</> : null} · replays are always free</p>}
      </main>

      {!subscribed && (
        <section id="pricing" className={s.paywall} ref={pricingRef} aria-label="Pricing">
          <div className={s.pwIn}>
            <h2 className={s.h2}>{me && freeLeft <= 0 ? 'You’ve used your free sentences.' : 'Pricing'}</h2>
            <p className={s.pwSub}>{me && freeLeft <= 0 ? 'Choose a plan to hear your next sentence.' : 'Choose a plan. Cancel anytime.'}</p>
            <div className={s.plans} role="radiogroup" aria-label="Plan">
              {Object.entries(PLANS).map(([k, p]) => (
                <button key={k} type="button" role="radio" aria-checked={plan === k} className={`${s.plan} ${plan === k ? s.planOn : ''}`} onClick={() => setPlan(k)}>
                  <span className={s.planTop}><i className={s.radio} /> <span>{p.name}</span>{p.badge && <em className={s.badge}>{p.badge}</em>}</span>
                  <span className={s.price}>{p.price}<small> / {p.per}</small></span>
                </button>
              ))}
            </div>
            <p className={s.feat}>{USAGE}</p>
            <button type="button" className={s.subscribe} onClick={subscribe}>
              Subscribe for {PLANS[plan].price}/{PLANS[plan].per}
            </button>
            <p className={s.fine}>USD · {PLANS[plan].note} · Cancel anytime</p>
            {me && <button type="button" className={s.link} onClick={already} disabled={working}>I already subscribed. Check my payment</button>}
          </div>
        </section>
      )}

      <section id="mission" className={s.mission} ref={missionRef} aria-labelledby="mission-h">
        <div className={s.msIn}>
          <p className={s.msBrand}>Say It AI</p>
          <p className={s.msTag}>One sentence. One button.</p>
          <h2 id="mission-h" className={s.h2}>Our Mission</h2>
          <p>One evening, while running along the shores of the Pacific Ocean, I suddenly felt someone watching me.</p>
          <p>A mother seal and her baby were swimming among debris in murky water. They looked at me, then at each other. For twenty seconds, our eyes met.</p>
          <p>They couldn’t speak my language, yet I felt they were begging for help.</p>
          <p>I couldn’t forget their eyes. Protecting them became my obsession.</p>
          <p>That is why two seals became the symbol of Say It AI. My dream is to use the success of our technology to protect these beautiful creatures and their natural habitats.</p>
          <p className={s.msEnd}>Helping people find their voice.<br />Giving a voice to those who cannot speak.</p>
          <p className={s.msLast}>Because every voice matters.</p>
          <p className={s.sign}>Sevil Velsha</p>
          <p className={s.signRole}>Founder &amp; CEO, Say It AI</p>
          <img className={s.msSeals} src={SEALS} alt="Say It AI, two seals" width="130" height="82" />
        </div>
      </section>

      <footer className={s.footer}>© {new Date().getFullYear()} Say It AI</footer>
    </div>
  );
}
