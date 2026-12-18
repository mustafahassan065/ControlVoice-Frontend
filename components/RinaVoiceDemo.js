/* "Hear How to Say It": components/RinaVoiceDemo.js  (styles: styles/RinaVoiceDemo.module.css)
   Audio only (ElevenLabs via /rina/tts). It NEVER starts the live avatar by itself.
   mode="landing": visitor, no login. 3 pre-made examples + 1 free custom sentence, then a $5 paywall.   props: payLink
   mode="course" : paid user. 20 demos per pass + 5 live sessions counters.   props: ent, onPractice(sentence, style), onChange() */
import { useEffect, useRef, useState } from 'react';
import s from '../styles/RinaVoiceDemo.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const STYLES = ['Confident', 'Flirtatious', 'Playful', 'Warm', 'Romantic', 'Relaxed'];
const MAX = 200;
const EXAMPLE_LINE = "I was hoping I'd see you again tonight.";
const EXAMPLES = [{ i: 0, style: 'Flirtatious' }, { i: 1, style: 'Playful' }, { i: 2, style: 'Confident' }];
const MSG = {
  too_long: 'Please keep it under 200 characters.',
  empty: 'Type a sentence first.',
  bad_style: 'Pick a delivery style.',
  not_allowed: 'Please try a different, friendlier sentence.',
  tts_unavailable: 'Rina’s voice is not available right now. Nothing was used. Please try again in a moment.',
  no_demos: 'You have used all your voice demonstrations for this pass.',
  no_access: 'Your access has ended.',
};

async function call(path, body) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const r = await fetch(`${API}/rina/${path}`, {  // eslint-disable-line
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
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
    let a = localStorage.getItem('rina_anon');
    if (!a) { a = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('rina_anon', a); }
    return a;
  } catch { return ''; }
};

export default function RinaVoiceDemo({ mode = 'course', payLink, ent, onPractice, onChange }) {
  const landing = mode === 'landing';
  const [text, setText] = useState('');
  const [style, setStyle] = useState('Flirtatious');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [hasAudio, setHasAudio] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [left, setLeft] = useState(ent?.ttsLeft ?? null);
  const cache = useRef(new Map());   // "style|text" -> blob url  (replays and repeats never call the API again)
  const last = useRef(null);
  const audio = useRef(null);

  useEffect(() => { if (ent && ent.ttsLeft != null) setLeft(ent.ttsLeft); }, [ent?.ttsLeft]); // eslint-disable-line
  useEffect(() => () => { cache.current.forEach(u => URL.revokeObjectURL(u)); }, []);

  const sessLeft = ent?.sessionsLeft;
  const sessMax = ent?.sessionsMax;
  const noDemos = !landing && left != null && left <= 0;
  const noLive = !landing && sessLeft != null && sessLeft <= 0;
  const upgrade = (
    <p className={s.upgrade}>
      {noDemos && noLive ? 'You have used all your demonstrations and live sessions. ' : noDemos ? 'You have used all your voice demonstrations. ' : 'You have used all your live sessions. '}
      <a href="#upgrade">See upgrade and extension options</a>
    </p>
  );

  function play(url) {
    const a = audio.current; if (!a) return;
    a.src = url; a.currentTime = 0;
    a.play().then(() => setErr('')).catch(() => setErr('Tap “Listen again” to play.'));
  }
  function remember(key, url) { cache.current.set(key, url); last.current = url; setHasAudio(true); play(url); }

  async function hear() {
    setErr('');
    const sentence = text.trim().replace(/\s+/g, ' ');
    if (!sentence) { setErr(MSG.empty); return; }
    const key = `${style}|${sentence}`;
    if (cache.current.has(key)) { last.current = cache.current.get(key); setHasAudio(true); play(last.current); return; }   // zero cost
    if (landing && localStorage.getItem('rina_free_used')) { setPaywall(true); return; }
    if (noDemos) return;
    setBusy(true);
    try {
      const d = landing ? await call('tts/free', { sentence, style, anon: anonId() }) : await call('tts', { sentence, style });
      remember(key, toUrl(d.audio));
      if (landing) localStorage.setItem('rina_free_used', '1');
      else { if (d.left != null) setLeft(d.left); onChange && onChange(); }
    } catch (e) {
      if (e.code === 'free_used') { localStorage.setItem('rina_free_used', '1'); setPaywall(true); }
      else if (e.status === 401) setErr('Please sign in again.');
      else setErr(MSG[e.code] || 'Something went wrong. Please try again.');
    }
    setBusy(false);
  }

  async function example(ex) {
    setErr(''); setStyle(ex.style); setText(EXAMPLE_LINE);
    const key = `ex|${ex.i}`;
    if (cache.current.has(key)) { last.current = cache.current.get(key); setHasAudio(true); play(last.current); return; }
    setBusy(true);
    try { const d = await call('tts/free', { example: ex.i }); remember(key, toUrl(d.audio)); }
    catch (e) { setErr(MSG[e.code] || 'Something went wrong. Please try again.'); }
    setBusy(false);
  }

  function again() { if (last.current) play(last.current); }
  function practise() {
    const sentence = text.trim();
    if (landing) { setPaywall(true); return; }
    if (!sentence) { setErr(MSG.empty); return; }
    if (noLive) return;
    onPractice && onPractice(sentence, style);
  }

  return (
    <div className={s.box}>
      <audio ref={audio} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} />
      <h2 className={s.h}>Type Your Sentence. Hear Rina Model It for You.</h2>
      <label className={s.label} htmlFor="rvd-text">Your sentence</label>
      <textarea id="rvd-text" className={s.input} rows={2} maxLength={MAX} value={text} onChange={e => setText(e.target.value)}
        placeholder={EXAMPLE_LINE} />
      <div className={s.count}>{text.length} / {MAX}</div>

      <div className={s.pills} role="radiogroup" aria-label="Delivery style">
        {STYLES.map(st => (
          <button key={st} type="button" role="radio" aria-checked={style === st} className={`${s.pill} ${style === st ? s.pillOn : ''}`} onClick={() => setStyle(st)}>{st}</button>
        ))}
      </div>

      <div className={s.actions}>
        <button type="button" className={s.main} onClick={hear} disabled={busy || noDemos}>
          {busy ? 'Rina is getting ready…' : <><span aria-hidden>🔊</span> Hear Rina Say It</>}
        </button>
        <button type="button" className={s.ghost} onClick={again} disabled={!hasAudio || busy}>
          <span aria-hidden>↻</span> Listen Again{playing ? ' · playing' : ''}
        </button>
        <button type="button" className={s.ghost} onClick={practise} disabled={busy || noLive}>
          <span aria-hidden>🎙</span> Practice with Rina
        </button>
      </div>

      {landing && (
        <div className={s.examples}>
          <span>Or try an example:</span>
          {EXAMPLES.map(ex => (
            <button key={ex.i} type="button" className={s.example} onClick={() => example(ex)} disabled={busy}>▶ {ex.style}</button>
          ))}
        </div>
      )}

      {!landing && (
        <div className={s.counters}>
          <span><b>{left ?? '–'}</b> of {ent?.ttsMax ?? '–'} demonstrations left</span>
          {sessMax != null && <span><b>{sessLeft}</b> of {sessMax} live sessions left · {ent.sessionMaxSeconds} seconds each</span>}
        </div>
      )}
      {(noDemos || noLive) && upgrade}
      {err && <p className={s.err} role="alert">{err}</p>}
      {!landing && <p className={s.note}>Replays and repeating the same line and style cost nothing. The live avatar only starts when you press Practice with Rina.</p>}

      {landing && paywall && (
        <div className={s.paywall} role="dialog" aria-label="Unlock Rina">
          <div className={s.paywallIn}>
            <button type="button" className={s.close} onClick={() => setPaywall(false)} aria-label="Close">×</button>
            <p className={s.pwTitle}>Unlock 20 Custom Voice Demos + 5 Live AI Practice Sessions — $5</p>
            <p className={s.pwSub}>24-hour access · Instant start · No subscription</p>
            <a className={s.main} href={payLink}>Start Practicing with Rina — $5</a>
          </div>
        </div>
      )}
    </div>
  );
}