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
const USAGE = '1,000 characters per day · Unlimited replays';
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const VOICE_OPTS = [['female', 'Female'], ['male', 'Male']];
const CTX_OPTS = [['business', 'Business meeting'], ['presentation', 'Presentation'], ['interview', 'Job interview'], ['romantic', 'Romantic date'],
  ['negotiation', 'Negotiation'], ['friendly', 'Friendly conversation'], ['ielts', 'IELTS speaking'], ['public', 'Public speaking']];
const ctxLabel = k => (CTX_OPTS.find(([x]) => x === k) || [k, k])[1];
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
      <svg viewBox="0 0 64 32" width="48" height="24" aria-hidden="true">
        {[3, 5, 9, 14, 22, 30, 22, 28, 18, 12, 7, 4, 3].map((h, i) => <rect key={i} x={i * 5 + 0.5} y={16 - h / 2} width="2.2" height={h} rx="1.1" fill="#c39a46" />)}
      </svg>
      <b>Say It AI</b>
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
  const [vc, setVc] = useState('');            // '' = not chosen yet (the visitor chooses Female or Male once; it is remembered)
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
    try { setDemoUsed(localStorage.getItem('vm_demo') === '1'); } catch {}
    const q = new URLSearchParams(window.location.search);
    if (q.get('plan') === 'weekly' || q.get('plan') === 'monthly') setPlan(q.get('plan'));
    const sid = q.get('session_id');
    const isTopup = q.get('topup') === '1';
    (async () => {
      let m = await loadMe();
      if (m && !restored.current && (m.voicePref === 'female' || m.voicePref === 'male')) setVc(m.voicePref);   // remembered voice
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
    return () => { clearTimeout(fbTimer.current); cache.current.forEach(u => URL.revokeObjectURL(u)); };
  }, [loadMe]);

  const key = norm(text);
  const ck = `${key}|${vc}|${forced}`;        // a different voice or context = different audio
  const hasAudio = key && cache.current.has(ck);

  // While the visitor is still typing: quietly analyse the sentence once they pause, so "Say It" has less to wait for. Costs nothing for the user.
  useEffect(() => {
    if (!vc || !key || key.split(' ').length < 3 || forced !== 'auto') return undefined;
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
  function login(next) {
    saveResume();
    try { sessionStorage.setItem('vm_pending', JSON.stringify({ text, vc })); } catch {}
    window.location.href = `/login?next=${encodeURIComponent(next)}`;
  }

  async function sayIt(opts = {}) {
    const ctxUse = opts.ctx || forced;            // a correction chosen by the user, or the AI's own choice
    const fromCtx = opts.ctx ? lastCtx.current : '';
    setErr(''); setNote(''); setAcct(false); setShort(null); setGate(false); setPick(false);
    t0.current = performance.now(); srv.current = null;
    if (!key) { setErr(MSG.empty); return; }
    if (vc !== 'female' && vc !== 'male') { setErr('Please choose a voice first: Female or Male.'); return; }   // chosen once, then remembered
    const cKey = `${key}|${vc}|${ctxUse}`;
    const a = audio.current;
    if (a) { a.src = SILENT; a.play().catch(() => {}); }          // unlocks audio on mobile Safari so the voice can start by itself
    if (cache.current.has(cKey)) { play(cache.current.get(cKey)); return; }   // Replay: no cost
    const guest = !me;
    if (guest && demoUsed) { setGate(true); return; }              // the first free sentence is used: sign up for the next one
    if (!guest && !subscribed && freeLeft <= 0 && !fromCtx) { pricingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    setBusy(true);
    let streaming = false;
    try {
      const mode = guest ? 'demo' : subscribed ? 'generate' : 'free';
      const body = { sentence: key, context: ctxUse, voice: vc, ...(fromCtx ? { fromCtx } : {}), ...(guest || mode === 'free' ? { anon: anonId() } : {}) };
      const d = await api(mode, { auth: !guest, body: { ...body, stream: true } });
      if (guest) { try { localStorage.setItem('vm_demo', '1'); } catch {} setDemoUsed(true); }
      else if (subscribed) setMe(m => (m ? { ...m, usedToday: d.usedToday, topupLeft: d.topupLeft ?? m.topupLeft } : m));
      else setMe(m => (m ? { ...m, freeLeft: d.left } : m));
      srv.current = d.timing || null;
      lastCtx.current = ctxUse;
      setHeard({ key: d.contextKey, label: d.context, tone: d.emotion });      // shown while the voice is being prepared
      if (d.stream) { streaming = true; startStream(d.stream, cKey, mode, body); }
      else { const url = toUrl(d.audio); cache.current.set(cKey, url); bump(n => n + 1); play(url); }
    } catch (e) {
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
  function correct(k) { setForced(k); sayIt({ ctx: k }); }

  function subscribe() {
    if (!me) { login(`${PAGE_PATH}?plan=${plan}`); return; }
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
  const label = busy ? 'Preparing your voice…' : hasAudio ? 'Replay' : 'Say It';
  const showHeard = !!heard && !!heard.label && (busy || playing || hasAudio);

  return (
    <div className={s.page}>
      <Head>
        <title>How should I say this? | Say It AI</title>
        <meta name="description" content="Hear how to say it before you say it." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600;1,8..60,700&display=swap" rel="stylesheet" />
      </Head>
      <Script id="yandex-metrika" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: YM_CODE }} />
      <noscript><div><img src={`https://mc.yandex.ru/watch/${YM_ID}`} style={{ position: 'absolute', left: '-9999px' }} alt="" /></div></noscript>
      <audio ref={audio} onPlaying={onPlaying} onPause={() => setPlaying(false)} onEnded={onEnded} onError={onError} />

      <header className={s.header}>
        <a href="/" aria-label="Say It AI"><Logo /></a>
        <nav className={s.nav} aria-label="Account">
          <a href="#pricing" className={s.navLink} onClick={e => { e.preventDefault(); toPricing(); }}>Pricing</a>
          {!me && <button type="button" className={s.navLink} onClick={() => login(PAGE_PATH)}>Log In</button>}
          {!me && <button type="button" className={s.navBtn} onClick={() => login(PAGE_PATH)}>Sign Up</button>}
          {me && (
            <div className={s.acctWrap}>
              <button type="button" className={s.acctBtn} aria-expanded={acct} aria-controls="vm-account" onClick={() => setAcct(o => !o)}>
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></svg>
                <span>My Account</span>
              </button>
              {acct && (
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
            </div>
          )}
        </nav>
      </header>

      <main className={s.main}>
        <h1 className={s.h1}>How should I say <em>this</em>?</h1>
        <p className={s.sub}>Hear how to say it before you say it.</p>

        <section className={s.card}>
          <div className={s.field}>
            <label className={s.sr} htmlFor="vm-text">Your sentence</label>
            <textarea id="vm-text" ref={taRef} className={s.input} rows={3} maxLength={MAX} value={text} placeholder="Type or paste your sentence…"
              onChange={e => { setText(e.target.value); setErr(''); setShort(null); setGate(false); setForced('auto'); setHeard(null); setPick(false); }} />
            <span className={s.count}>{text.length} / {MAX} characters</span>
          </div>
          <div className={s.segWrap}>
            <div className={s.seg} role="radiogroup" aria-label="Voice">
              {VOICE_OPTS.map(([k, l]) => (
                <button key={k} type="button" role="radio" aria-checked={vc === k} className={`${s.segBtn} ${vc === k ? s.segOn : ''}`} onClick={() => { setVc(k); setErr(''); setForced('auto'); setHeard(null); }}>{l}</button>
              ))}
            </div>
          </div>
          <div className={`${s.wave} ${playing || busy ? s.waveOn : ''}`} aria-hidden="true">
            {BARS.map((h, i) => <i key={i} style={{ height: h, '--i': i % 12 }} />)}
          </div>
          {showHeard && (
            <div className={s.heard} aria-live="polite">
              <span className={s.heardTag}>{heard.label}{heard.tone ? ` / ${cap(heard.tone)}` : ''}</span>
              {!busy && <button type="button" className={s.link} onClick={() => setPick(o => !o)} aria-expanded={pick}>Not right? Change</button>}
              {pick && (
                <div className={s.ctxList} role="group" aria-label="Choose the situation">
                  {CTX_OPTS.map(([k, l]) => (
                    <button key={k} type="button" className={`${s.ctxBtn} ${(forced === k || (forced === 'auto' && heard.key === k)) ? s.ctxOn : ''}`} onClick={() => correct(k)}>{l}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          <button type="button" className={s.hear} onClick={() => sayIt()} disabled={busy || working}>
            {!busy && <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 3.5v17l14-8.5z" fill="currentColor" /></svg>} {label}
          </button>
          {err && <p className={s.err} role="alert">{err}</p>}
          {note && <p className={s.ok} role="status">{note}</p>}
        </section>

        {gate && (
          <div className={s.gate} role="status">
            <b>Create your free account to hear your next sentence.</b>
            <span>It takes a minute. Your sentence and voice will be waiting for you.</span>
            <div>
              <button type="button" className={s.gateMain} onClick={() => login(PAGE_PATH)}>Sign up free</button>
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

      <footer className={s.footer}>© {new Date().getFullYear()} Say It AI</footer>
    </div>
  );
}
