import Head from 'next/head';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/Academy.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
class ApiError extends Error { constructor(code, status) { super(code); this.code = code; this.status = status; } }
async function api(path, { method = 'GET', body, keepalive, blob } = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const r = await fetch(`${API}/academy/${path}`, {
    method, keepalive,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw new ApiError(typeof d.detail === 'string' ? d.detail : 'error', r.status); }
  return blob ? r.blob() : r.json();
}
const describe = e => (e instanceof ApiError ? `server answered ${e.status} (${e.code})` : 'could not reach the server (check NEXT_PUBLIC_API_URL / CORS)');
const mmss = n => { n = Math.max(0, Math.round(n)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

/* ═══════════ CURRICULUM (from the Voice Control AI Academy Student Course) ═══════════
   markup in demo texts:  *word* = stressed word   ↑ ↓ = pitch movement   | = pause */
const LESSONS = [
  { id: 1, title: 'The Power of a Pause', goal: 'Hear where one thought ends and give the next idea room.',
    parts: [{ label: 'Read aloud', text: 'I thought I’d missed my *chance.* | Then the phone rang.' }],
    read: 'Voice Control: “Why British Theatre?” (p. 11) and “Pausing” (p. 16).',
    learn: ['Actors performing Marlowe, Webster or Shakespeare are not just reciting lines. They control every breath, every pause, every flicker of tone. They can move you to tears with silence or win a crowd with a single shift in pitch.', 'A pause gives the listener time to absorb an idea and can create anticipation.'],
    demo: { bad: 'I thought I’d missed my chance. Then the phone rang.', good: 'I thought I’d missed my *chance.* | Then the phone rang.', note: 'Notice how the silence after “chance” makes you wait for what comes next.' },
    tryText: ['I thought I’d missed my chance. Then the phone rang.'], tryTask: 'Read it once straight through, then pause after “chance.” What did the silence give you time to expect?',
    rina: 'Read both thoughts aloud. Listen for where Rina heard the pause. After her spoken feedback, you can try once more.',
    learned: 'Finish one thought, leave a brief beat, then say what comes next.' },
  { id: 2, title: 'How Pitch Changes Meaning', goal: 'Use a falling and rising ending to express different intentions.',
    parts: [{ label: 'Part 1 · Confirm (falling ending)', text: 'You’re coming *tomorrow.* ↓' }, { label: 'Part 2 · Check (rising ending)', text: 'You’re coming *tomorrow?* ↑' }],
    read: 'Voice Control: Chapter 1, “Pitch” (p. 15).',
    learn: ['Pitch is how high or low your voice moves.', 'The same words can confirm a plan or check it. In this exercise, change only how your pitch moves at the end.'],
    demo: { bad: 'You’re coming tomorrow. You’re coming tomorrow. (the same flat ending both times)', good: 'Confirm: You’re coming tomorrow. ↓\nCheck: You’re coming tomorrow? ↑', note: 'Only the pitch at the end changes. The meaning changes with it.' },
    tryText: ['Confirm: “You’re coming tomorrow.” (fall)', 'Check: “You’re coming tomorrow?” (rise)'], tryTask: 'Say both versions. Keep pace and loudness similar. Which version sounds like you’re waiting for an answer?',
    rina: 'Say the statement and the question. Listen for how the endings differ. After her spoken feedback, you can try once more.',
    learned: 'Pitch helps listeners hear what you mean even when the words stay the same.' },
  { id: 3, title: 'Stress the Word That Matters', goal: 'Use stress to direct attention to the detail that answers the question.',
    parts: [{ label: 'Part 1 · Rina asks “Who wanted it?”', text: '*I* wanted the blue one.' }, { label: 'Part 2 · Rina asks “Did you want the red one?”', text: 'I wanted the *blue* one.' }],
    read: 'Voice Control: Chapter 10, “Rehearsal Room Exercises” (p. 210).',
    learn: ['Add a slight pitch rise on “carefully” to emphasise detail.', 'Stress can make a word stand out through pitch, timing, or energy. Choose the word that carries the information your listener needs.'],
    demo: { bad: 'I wanted the blue one. (every word equal, whatever the question)', good: 'Who wanted it?  →  *I* wanted the blue one.\nDid you want the red one?  →  I wanted the *blue* one.', note: 'The stressed word answers the question.' },
    tryText: ['I wanted the blue one.'], tryTask: 'Answer “Who wanted it?” by stressing “I.” Answer “Did you want the red one?” by stressing “blue.”',
    rina: 'Answer each of Rina’s questions in turn. Make the word that answers her question stand out. After her spoken feedback, you can try once more.',
    learned: 'Moving the stress changes which part of the message the listener pays attention to.' },
  { id: 4, title: 'Pace and Rhythm', goal: 'Keep related words together so the listener can follow your thoughts.',
    parts: [{ label: 'Read aloud', text: 'After the rain stopped | we went outside | and saw a rainbow over the trees.' }],
    read: 'Voice Control: Chapter 10, “Rehearsal Room Exercises” (p. 210).',
    learn: ['Then say it faster while keeping clarity. Speed tests whether your articulation holds under pressure.', 'Pace is how quickly you speak. Rhythm shapes how phrases flow and how listeners hear their boundaries.'],
    demo: { bad: 'After the rain stopped we went outside and saw a rainbow over the trees. (one rushed stream)', good: 'After the rain stopped | we went outside | and saw a rainbow over the trees.', note: 'Three groups. Words inside a group flow together; the beats sit between groups.' },
    tryText: ['After the rain stopped / we went outside / and saw a rainbow over the trees.'], tryTask: 'Read once at your natural pace, then read again with a small beat at the slashes. Keep the words within each group flowing.',
    rina: 'Read the sentence aloud. Listen for which words sound connected. After her spoken feedback, you can try once more.',
    learned: 'Speak at a comfortable pace and organise your ideas into groups the listener can follow.' },
  { id: 5, title: 'Express Warmth and Joy', goal: 'Use a gentle pitch lift to make a greeting feel personal.',
    parts: [{ label: 'Greet Maya', text: 'Hey, *Maya*↑. I’m glad you’re here. ↓' }],
    read: 'Voice Control: Chapter 2, “Joy: Projecting Radiance” (p. 29).',
    learn: ['It is about connection. The voice is used to welcome, acknowledge and include.', 'Imagine greeting someone you’re glad to see. A small lift can make their name stand out.'],
    demo: { bad: 'Hey Maya. I’m glad you’re here. (even, flat)', good: 'Hey, *Maya*↑. I’m glad you’re here. ↓', note: 'A gentle lift on the name and a relaxed ending make it personal.' },
    tryText: ['Hey, Maya. I’m glad you’re here.'], tryTask: 'Read it evenly, then try again with a gentle lift on “Maya” and a relaxed ending.',
    rina: 'Greet Maya as if she just walked into the room. After her spoken feedback, you can try once more.',
    learned: 'A small change in pitch can make a greeting feel more personal.' },
  { id: 6, title: 'Show Enthusiasm with Control', goal: 'Focus vocal energy on one detail and keep the rest easy to follow.',
    parts: [{ label: 'Tell Rina the good news', text: 'We ↑*finally* finished it, | and I can show you how it works.' }],
    read: 'Voice Control: Chapter 3, “Enthusiasm: Theatrical Energy” (pp. 44–45).',
    learn: ['Enthusiasm is not emotion alone. It is controlled energy in motion.', 'In Audio 3.1, Slender gives the repeated “Armigero” a noticeable surge in pitch and intensity. Use the book QR code if the clip is available.'],
    demo: { bad: 'We finally finished it and I can show you how it works. (one quick burst)', good: 'We ↑*finally* finished it, | and I can show you how it works.', note: 'One detail carries the energy. The ending stays at a conversational pace.' },
    tryText: ['We finally finished it, and I can show you how it works.'], tryTask: 'Try it as one quick burst, then lift slightly on “finally” and say the ending at a conversational pace.',
    rina: 'Tell Rina the good news. Give the last few words as much time as they need. After her spoken feedback, you can try once more.',
    learned: 'Put your energy on the detail that excites you and keep the rest easy to follow.' },
  { id: 7, title: 'Sound Calm and Confident', goal: 'Take a beat before answering and finish your thought clearly.',
    parts: [{ label: 'Rina asks', text: '“Are you ready to share your idea?”' }, { label: 'Your answer · after a brief beat', text: '[brief pause] Yes. | I’ll start with the *main point,* | then give an example.' }],
    read: 'Voice Control: Chapter 4, “Confidence: Stage Presence” (p. 68).',
    learn: ['If enthusiasm bursts outward, confidence stands firm. It doesn’t rush, it doesn’t wobble. It holds steady, from the first breath to the last word.', 'A brief beat gives you room to decide what to say. Continue at a steady pace through the final phrase.'],
    demo: { bad: 'Yes I’ll start with the main point then give an example. (answered instantly, rushed)', good: '[brief pause] Yes. | I’ll start with the *main point,* | then give an example.', note: 'The beat before answering sounds calm; the ending is carried to the last word.' },
    tryText: ['[Brief pause] Yes. I’ll start with the main point, then give an example.'], tryTask: 'Imagine someone asks whether you’re ready to share your idea. Answer immediately once, then try again after a brief beat.',
    rina: 'Wait a beat after Rina’s question, then answer. After her spoken feedback, you can try once more.',
    learned: 'Take a moment to think, then carry your answer clearly through the last word.' },
  { id: 8, title: 'Hold Attention When You Speak', goal: 'Use phrasing, pitch, and stress to make your takeaway stand out.',
    parts: [{ label: 'Tell the story', text: 'I almost gave up on learning to swim. | Then I tried practicing for ten minutes at a time. | By the end of the summer, I could swim a *full length* of the pool.' }],
    read: 'Voice Control: Chapter 11, “The Entrepreneur: Steve Jobs and the Voice of Vision” (p. 261).',
    learn: ['There are three clearly separated thought groups, each followed by a substantial pause. No rushing. No overlapping ideas. No compressed delivery.', 'Give each idea room, then use pitch or stress to bring the most important detail forward.'],
    demo: { bad: 'I almost gave up on learning to swim then I tried practicing for ten minutes at a time by the end of the summer I could swim a full length of the pool.', good: 'I almost gave up on learning to swim. | Then I tried practicing for ten minutes at a time. | By the end of the summer, I could swim a *full length* of the pool.', note: 'Three ideas, each with room. The takeaway stands out.' },
    tryText: ['I almost gave up on learning to swim. / Then I tried practicing for ten minutes at a time. / By the end of the summer, I could swim a full length of the pool.'], tryTask: 'Read once naturally, then pause at the slashes and emphasise “full length.” What should the listener remember?',
    rina: 'Tell Rina the story as you would tell a friend. After her spoken feedback, you can try once more.',
    learned: 'Give each idea room and make the takeaway audible.' },
  { id: 9, title: 'Speak in Your Own Words', goal: 'Use pace, phrasing, pauses, pitch, and stress in an unscripted answer and follow-up.', final: true,
    parts: [{ label: 'Your three notes', text: 'Your *point* | one *example* | the *takeaway*' }],
    read: 'Voice Control, p. 10: after you practise, take it to your world: meetings, interviews, dates, negotiations. The faster you apply, the faster it sticks.',
    learn: ['This is your final assessment. You will speak in your own words, with no script.', 'Group your ideas at a pace a listener can follow. Use a pause to separate thoughts. Let pitch or emphasis bring out a key word. Make your main point clear enough for someone to repeat.'],
    demo: { bad: 'My point is practice helps because last month I tried it and it worked so remember to practise. (everything squeezed together)', good: 'The best way to learn a skill is to practise in small pieces. | Last month I tried *ten minutes* a day. | So remember: ten focused minutes beat an hour of rushing.', note: 'A model answer: point, one example, takeaway, each with room.' },
    tryText: ['Choose any topic you care about. Jot down three notes: your point, one example, and the takeaway. Rehearse once without reading a script.'], tryTask: 'Prepare privately, then rehearse once aloud without a script.',
    rina: 'Select Start final assessment. Speak for about one minute, then answer one question from Rina about your example. Listen for one strength and one next step. You can try again with the same topic or a new one.',
    learned: 'You can use your voice deliberately while speaking in your own words. Choose what you want the listener to remember, give it room, and let the key words stand out.' },
  { id: 10, bonus: true, title: 'Rehearse a Real Conversation', goal: 'Practise the first 20–30 seconds of a conversation you want to have.',
    parts: [{ label: 'Opening example', text: 'I understand the assignment, | but I’m stuck on how to *start.* | Could we look at one example together?' }],
    read: 'Voice Control, p. 10.', learn: ['After you practise, take it to your world: meetings, interviews, dates, negotiations. The faster you apply, the faster it sticks.'],
    demo: { bad: 'I understand the assignment but I’m stuck on how to start could we look at one example together', good: 'I understand the assignment, | but I’m stuck on how to *start.* | Could we look at one example together?', note: 'A clear opening with the main point brought forward.' },
    tryText: ['I understand the assignment, but I’m stuck on how to start. Could we look at one example together?'], tryTask: 'Read the example once, then try it again using a pause or emphasis to clarify the main point. Bring your own example if you prefer.',
    rina: 'Tell Rina who to play, then begin the conversation. After her spoken feedback, you can try once more.', learned: 'Take your opening into the real conversation and say it in your own words.' },
  { id: 11, bonus: true, title: 'Disagree Without Losing Your Composure', goal: 'Acknowledge another view and state your position at a steady pace.',
    parts: [{ label: 'Your reply', text: 'I see why you’d want to decide today. | I’d prefer to *wait* until tomorrow | so we have time to think it through.' }],
    read: 'Voice Control, p. 68.', learn: ['It doesn’t rush, it doesn’t wobble. It holds steady, from the first breath to the last word.'],
    demo: { bad: 'I see why you’d want to decide today but I’d prefer to wait until tomorrow so we have time to think it through.', good: 'I see why you’d want to decide today. | I’d prefer to *wait* until tomorrow | so we have time to think it through.', note: 'Both views get room, then the reason is carried through.' },
    tryText: ['I see why you’d want to decide today. / I’d prefer to wait until tomorrow so we have time to think it through.'], tryTask: 'Read the example once, then try it again using a pause or emphasis to clarify the main point.',
    rina: 'Listen to Rina’s opinion, then explain why you would prefer to wait. After her spoken feedback, you can try once more.', learned: 'Give both views room to be heard, then carry your reason through clearly.' },
  { id: 12, bonus: true, title: 'Make a Clear Request', goal: 'Make the action and timing easy to hear.',
    parts: [{ label: 'Your request', text: 'Could you send me the photos by *Friday?* | I’d like to include them in the slideshow.' }],
    read: 'Voice Control, p. 211.', learn: ['The pause acts like punctuation. It keeps your listener from feeling overloaded and makes the request sound clear, calm, and professional.'],
    demo: { bad: 'Could you send me the photos by Friday I’d like to include them in the slideshow.', good: 'Could you send me the photos by *Friday?* | I’d like to include them in the slideshow.', note: 'The key detail gets gentle emphasis, then a beat before the reason.' },
    tryText: ['Could you send me the photos by Friday? / I’d like to include them in the slideshow.'], tryTask: 'Read the example once, then try it again using a pause or emphasis to clarify the main point.',
    rina: 'Make your request. Listen for the details Rina repeats back. After her spoken feedback, you can try once more.', learned: 'Give the key detail gentle emphasis and leave a brief beat before your reason.' },
];
const CORE = LESSONS.filter(l => !l.bonus);
const BONUS = LESSONS.filter(l => l.bonus);
const STEPS = ['Learn', 'Watch and Listen', 'Practise Independently', 'Practise with Rina', 'Receive Live Feedback', 'Complete the Lesson'];

/* ═══════════ SMALL PIECES ═══════════ */
function fmt(str) {
  return str.split('\n').map((line, li) => (
    <Fragment key={li}>
      {li > 0 && <br />}
      {line.split(/(\*[^*]+\*)/).map((p, i) => {
        if (p.startsWith('*') && p.endsWith('*')) return <mark key={i} className={s.stress}>{p.slice(1, -1)}</mark>;
        return <Fragment key={i}>{p.split(/(\||[↑↓])/).map((q, j) => (q === '|' ? <span key={j} className={s.beat} title="pause">‖</span> : q === '↑' || q === '↓' ? <span key={j} className={s.arrow}>{q}</span> : q))}</Fragment>;
      })}
    </Fragment>
  ));
}

/* Play button for the two pre-recorded demonstrations. One shared audio element: starting a clip stops the previous one.
   Clips are static mp3 files (generated once), so replaying never uses any ElevenLabs credits. */
function useDemoAudio(lessonId, onFirst, onBoth) {
  const audio = useRef(null);
  const heard = useRef({});
  const [playing, setPlaying] = useState(null);
  const [missing, setMissing] = useState({});
  useEffect(() => () => { try { audio.current?.pause(); } catch { /* ignore */ } }, []);
  const toggle = (key) => {
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    if (playing === key) { a.pause(); setPlaying(null); return; }
    a.pause();
    a.onended = () => setPlaying(p => (p === key ? null : p));
    a.onerror = () => { setPlaying(null); setMissing(m => ({ ...m, [key]: true })); };
    a.src = `/audio/academy/lesson-${lessonId}-${key}.mp3`;
    a.currentTime = 0;
    setMissing(m => ({ ...m, [key]: false }));
    setPlaying(key);
    a.play().then(() => {
      if (!Object.keys(heard.current).length) onFirst();
      heard.current[key] = true;
      if (heard.current.flat && heard.current.guided) onBoth();
    }).catch(() => { setPlaying(null); setMissing(m => ({ ...m, [key]: true })); });
  };
  return { playing, missing, toggle };
}

function PlayButton({ on, onClick, label }) {
  return (
    <button type="button" className={`${s.playBtn} ${on ? s.playOn : ''}`} onClick={onClick} aria-label={`${on ? 'Stop' : 'Play'}: ${label}`}>
      <span className={s.playIcon}>{on ? '❚❚' : '▶'}</span>{on ? 'Stop' : 'Play'}
    </button>
  );
}

function Ring({ pct, size = 132 }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r;
  return (
    <div className={s.ring} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} className={s.ringBg} />
        <circle cx={size / 2} cy={size / 2} r={r} className={s.ringFg} strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <b>{pct}%</b>
    </div>
  );
}

function Nav({ go, authed, onStart }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <nav className={s.nav}>
      <div className={s.navInner}>
        <div className={s.navLogo} onClick={() => router.push('/')}>Voice<span>Control</span> AI</div>
        <div className={s.navLinks}>
          <a href="/">Voice Control AI</a>
          <a href="/academy" onClick={e => { e.preventDefault(); go('landing'); }} className={s.navOn}>Academy</a>
          {authed ? <a href="/academy#learn" onClick={e => { e.preventDefault(); go('learn'); }}>My dashboard</a> : <a href="/login">Sign In</a>}
        </div>
        <button className={s.navCta} onClick={onStart}>{authed ? 'My learning' : 'Start Learning'}</button>
        <button className={s.burger} onClick={() => setOpen(!open)} aria-label="Menu"><span /><span /><span /></button>
      </div>
      {open && (
        <div className={s.mobileNav}>
          <a href="/">Voice Control AI</a>
          <a href="/academy" onClick={e => { e.preventDefault(); setOpen(false); go('landing'); }}>Academy</a>
          {authed ? <a href="/academy#learn" onClick={e => { e.preventDefault(); setOpen(false); go('learn'); }}>My dashboard</a> : <a href="/login">Sign In</a>}
        </div>
      )}
    </nav>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <p>© {new Date().getFullYear()} Voice Control AI · Voice Control AI Academy</p>
      <p className={s.footSmall}>Based on Voice Control by Sevil Velsha</p>
    </footer>
  );
}

/* ═══════════ LANDING ═══════════ */
/* Golden sound-wave behind the portrait. */
const WAVE = Array.from({ length: 74 }, (_, k) => {
  const x = k / 73, env = Math.exp(-Math.pow((x - 0.5) / 0.22, 2));
  const ripple = 0.55 + 0.45 * Math.abs(Math.sin(k * 1.7) * Math.cos(k * 0.45));
  return Math.max(3, Math.round(6 + 120 * env * ripple + 9 * Math.abs(Math.sin(k * 0.9))));
});
function Wave() {
  return (
    <svg className={s.heroWave} viewBox="0 0 740 160" preserveAspectRatio="none" aria-hidden="true">
      {WAVE.map((h, k) => <rect key={k} x={k * 10 + 2} y={80 - h / 2} width="3" height={h} rx="1.5" fill="url(#wg)" opacity={0.35 + 0.65 * (h / 130)} />)}
      <defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3d98d" /><stop offset="1" stopColor="#b8892e" /></linearGradient></defs>
    </svg>
  );
}

/* Portrait. Put the real photo (transparent PNG, or on black) at public/academy/sevil-velsha.png. */
function HeroPhoto() {
  const [ok, setOk] = useState(true);
  if (!ok) return <div className={s.heroPh}><span>Photo of Sevil Velsha<br />public/academy/sevil-velsha.png</span></div>;
  return <img className={s.heroImg} src="/academy/sevil-velsha.png" alt="Sevil Velsha, Founder and Intonation Researcher" onError={() => setOk(false)} />;
}

function Landing({ onStart }) {
  const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (<>
    <section className={s.hero}>
      <div className={s.heroGlow} />
      <div className={s.heroGrid}>
        <div className={s.heroText}>
          <p className={s.heroEyebrow}>VOICE CONTROL AI ACADEMY</p>
          <h1 className={s.heroH1}>Master the Way<em>You Speak</em></h1>
          <p className={s.heroLead}>Built on 8 years of research in English intonation</p>
          <p className={s.heroSub}>Learn to control pitch, rhythm and pauses with guided exercises and personalised AI coaching.</p>
          <div className={s.heroBtns}>
            <button className={s.heroCta} onClick={onStart}>Start Learning</button>
            <button className={s.heroGhost} onClick={() => scrollTo('curriculum')}>Explore the Curriculum</button>
          </div>
        </div>
        <figure className={s.heroFig}>
          <Wave />
          <HeroPhoto />
          <figcaption className={s.heroCap}>
            <b>Sevil Velsha</b>
            <em>Founder &amp; Intonation Researcher</em>
            <span>Author of Voice Control</span>
          </figcaption>
        </figure>
      </div>
    </section>

    <section className={s.wrap}>
      <h2 className={s.h2}>Two ways to learn</h2>
      <div className={s.twoCols}>
        <div className={s.optCard}>
          <p className={s.kicker}>INDEPENDENT PRACTICE</p>
          <h3 className={s.h3}>Voice Control AI</h3>
          <ul className={s.ticks}><li>Instant voice analysis</li><li>Personalised feedback</li><li>Open conversation with Rina</li><li>Ongoing practice</li></ul>
          <a className={s.ghost} href="/">Open Voice Control AI</a>
        </div>
        <div className={`${s.optCard} ${s.optGold}`}>
          <p className={s.kicker}>STRUCTURED LEARNING</p>
          <h3 className={s.h3}>Voice Control AI Academy</h3>
          <ul className={s.ticks}><li>Step-by-step lessons</li><li>Guided exercises</li><li>Lesson-specific conversations with Rina</li><li>Progress tracking and certification</li></ul>
          <button className={s.cta} onClick={onStart}>Start Learning</button>
        </div>
      </div>
    </section>

    <section className={s.wrap}>
      <h2 className={s.h2}>How every lesson works</h2>
      <ol className={s.stepsRow}>
        {STEPS.map((t, i) => <li key={t} style={{ '--i': i }}><span>{i + 1}</span>{t}</li>)}
      </ol>
      <p className={s.lead}>Every lesson is open from the start. Follow the steps in any order, skip ahead or repeat a lesson as often as you like. Press <b>Start Practice with Rina</b> whenever you are ready: your practice sentence stays on screen beside her throughout.</p>
    </section>

    <section id="curriculum" className={s.wrap}>
      <h2 className={s.h2}>The curriculum</h2>
      <div className={s.curGrid}>
        {CORE.map((l, i) => (
          <article key={l.id} className={s.curCard} style={{ '--i': i }}>
            <span className={s.curNo}>{String(l.id).padStart(2, '0')}</span>
            <h3>{l.title}</h3>
            <p>{l.goal}</p>
          </article>
        ))}
      </div>
      <p className={s.small}>Plus three optional bonus lessons: {BONUS.map(b => b.title).join(' · ')}.</p>
    </section>

    <section className={s.wrap}>
      <div className={s.certBand}>
        <p className={s.kicker}>CERTIFICATE OF COMPLETION</p>
        <h2 className={s.h2}>Pass the final assessment. Earn your certificate.</h2>
        <p className={s.lead}>Take the final assessment whenever you feel ready: a short knowledge quiz and a spoken assessment with Rina. Pass both and your personalised certificate is created automatically, ready to download as a PDF. If you do not pass, return to the lessons and try again.</p>
        <button className={s.cta} onClick={onStart}>Start Learning</button>
      </div>
    </section>
  </>);
}

/* ═══════════ DASHBOARD ═══════════ */
const STATUS = { completed: 'Completed', in_progress: 'In progress', not_started: 'Not started' };
const BTN = { not_started: 'Start Lesson', in_progress: 'Resume', completed: 'Practise Again' };

async function downloadCertificate(setBusy, setErr) {
  setBusy(true); setErr('');
  try {
    const blob = await api('certificate', { blob: true });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Voice-Control-AI-Academy-Certificate.pdf';
    document.body.appendChild(a); a.click(); a.remove();
  } catch { setErr('The certificate could not be downloaded. Please try again.'); } finally { setBusy(false); }
}

function Dashboard({ me, go }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const first = (me.user.name || '').split(' ')[0];
  const done = me.coreDone, pct = Math.round((done / CORE.length) * 100);
  const L = me.lessons;
  const current = CORE.find(l => L[l.id].status === 'in_progress') || CORE.find(l => L[l.id].status !== 'completed') || CORE[CORE.length - 1];
  const A = me.assessment || {};
  const bonusDone = BONUS.some(b => L[b.id].status === 'completed');
  const ach = [
    ['First lesson completed', done >= 1], ['Halfway there', done >= 5], ['Knowledge quiz passed', !!A.quizPassed], ['Speaking assessment passed', !!A.speakingPassed],
    ['Bonus lesson completed', bonusDone], ['Certificate earned', !!me.certificate],
  ];
  const fb = me.lastFeedback;
  return (<>
    <section className={s.dashHero}>
      <div className={s.dashText}>
        <p className={s.eyebrow}>MY LEARNING</p>
        <h1 className={s.h1s}>Welcome, {first}</h1>
        <p className={s.lead}>{done === 9 ? 'You have completed the programme.' : `${done} of ${CORE.length} lessons completed. ${CORE.length - done} remaining.`}</p>
        <div className={s.heroBtns}>
          <button className={s.cta} onClick={() => go('lesson', current.id)}>{done === 0 && current.id === 1 && L[1].status === 'not_started' ? 'Start Learning' : done === 9 ? 'Review lessons' : 'Continue Learning'}</button>
          <button className={s.ghost} onClick={() => go('assessment')}>Final assessment</button>
        </div>
      </div>
      <Ring pct={pct} />
    </section>

    {fb && (
      <section className={s.wrap}>
        <h2 className={s.h2}>Your last feedback from Rina</h2>
        <div className={s.fbGrid}>
          <div><h4>What you did well</h4><ul>{fb.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>Keep working on</h4><ul>{fb.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
        {fb.next && <p className={s.small}><b>Next:</b> {fb.next}</p>}
      </section>
    )}

    <section className={s.wrap}>
      <h2 className={s.h2}>Your nine lessons</h2>
      <div className={s.lessonGrid}>
        {CORE.map((l, i) => {
          const st = L[l.id];
          return (
            <article key={l.id} className={`${s.lcard} ${s[`st_${st.status}`]} ${current.id === l.id && st.status !== 'completed' ? s.lcardCur : ''}`} style={{ '--i': i }}>
              <div className={s.lcardTop}><span className={s.lno}>{String(l.id).padStart(2, '0')}</span><span className={s.badge}>{STATUS[st.status]}</span></div>
              <h3>{l.title}</h3>
              <p>{l.goal}</p>
              <div className={s.lbar}><span style={{ width: st.status === 'completed' ? '100%' : st.practised ? '66%' : st.watched ? '40%' : st.status === 'in_progress' ? '15%' : '0%' }} /></div>
              <button className={st.status === 'completed' ? s.ghost : s.cta} onClick={() => go('lesson', l.id)}>{BTN[st.status]}</button>
            </article>
          );
        })}
      </div>
    </section>

    <section className={s.wrap}>
      <h2 className={s.h2}>Optional bonus lessons</h2>
      <div className={s.lessonGrid}>
        {BONUS.map((l, i) => {
          const st = L[l.id];
          return (
            <article key={l.id} className={`${s.lcard} ${s[`st_${st.status}`]}`} style={{ '--i': i }}>
              <div className={s.lcardTop}><span className={s.lno}>B{l.id - 9}</span><span className={s.badge}>{STATUS[st.status]}</span></div>
              <h3>{l.title}</h3><p>{l.goal}</p>
              <button className={s.ghost} onClick={() => go('lesson', l.id)}>{BTN[st.status]}</button>
            </article>
          );
        })}
      </div>
    </section>

    <section className={s.wrap}>
      <div className={s.twoCols}>
        <div className={s.optCard}>
          <h3 className={s.h3}>Personal achievements</h3>
          <ul className={s.achList}>{ach.map(([t, on]) => <li key={t} className={on ? s.achOn : ''}><span>{on ? '★' : '☆'}</span>{t}</li>)}</ul>
        </div>
        <div className={`${s.optCard} ${me.certificate ? s.optGold : ''}`}>
          <h3 className={s.h3}>Certificate of Completion</h3>
          {me.certificate ? (<>
            <p className={s.lead}>Your certificate is ready. Certificate ID: <b>{me.certificate.number}</b></p>
            <button className={s.cta} disabled={busy} onClick={() => downloadCertificate(setBusy, setErr)}>{busy ? 'Preparing…' : 'Download certificate (PDF)'}</button>
          </>) : <><p className={s.lead}>Pass the final assessment, a knowledge quiz and a spoken assessment, whenever you feel ready. Your certificate is created automatically.</p>
            <button className={s.cta} onClick={() => go('assessment')}>Go to the final assessment</button></>}
          {err && <p className={s.err}>{err}</p>}
        </div>
      </div>
    </section>
  </>);
}

/* ═══════════ LIVE PRACTICE WITH RINA ═══════════ */
const ERR = {
  session_active: 'You already have a practice open (maybe in another tab). End it first.',
  no_attempts: 'You have used all practice attempts for this lesson.', avatar_unavailable: 'Rina could not connect just now. Your attempt was not used. Please try again in a minute.',
};
const RUBRIC = [['pace', 'A pace a listener can follow'], ['phrasing', 'Ideas grouped into clear phrases'], ['pauses', 'Pauses that separate thoughts'], ['emphasis', 'A key word brought out'], ['mainPoint', 'A main point someone could repeat']];

/* The practice sentence: always on screen before and during every live session, with target words (gold) and pauses (‖) marked. */
function ExercisePanel({ lesson, live }) {
  const parts = lesson.parts;
  const [i, setI] = useState(0);
  return (
    <aside className={`${s.exercise} ${live ? s.exerciseLive : ''}`} aria-label="Your practice sentence">
      <p className={s.kicker}>{live ? 'YOUR PRACTICE SENTENCE' : 'THE EXERCISE YOU WILL PRACTISE'}</p>
      <p className={s.exTitle}>{lesson.title}</p>
      {parts.map((p, k) => (
        <div key={k} className={`${s.exPart} ${parts.length > 1 && k === i ? s.exCur : ''}`} onClick={() => setI(k)}>
          <span className={s.exLabel}>{p.label}</span>
          <p className={s.exText}>{fmt(p.text)}</p>
        </div>
      ))}
      {parts.length > 1 && (
        <div className={s.exNav}>
          <button type="button" className={s.ghostSm} disabled={i === 0} onClick={() => setI(i - 1)}>‹ Previous</button>
          <button type="button" className={s.ghostSm} disabled={i === parts.length - 1} onClick={() => setI(i + 1)}>Next exercise ›</button>
        </div>
      )}
      {lesson.final && <ul className={s.exRubric}>{RUBRIC.map(([k, tx]) => <li key={k}>{tx}</li>)}</ul>}
      <p className={s.exKey}><mark className={s.stress}>Gold</mark> = the word to bring out · <span className={s.beat}>‖</span> = a short pause</p>
    </aside>
  );
}

function Practice({ lesson, st, me, refresh, go, nextLesson }) {
  const [phase, setPhase] = useState('idle'); // idle | starting | live | ending | summary
  const [sess, setSess] = useState(null);
  const [left, setLeft] = useState(0);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef({});
  const attemptsLeft = st.sessionsMax - st.sessionsUsed;

  const end = useCallback(async () => {
    const sid = ref.current.sid;
    if (!sid || ref.current.ending) return;
    ref.current.ending = true; setPhase('ending');
    try { await api('session/end', { method: 'POST', body: { sessionId: sid } }); } catch { /* the server also ends it */ }
    for (let i = 0; i < 30; i++) {
      await new Promise(r => setTimeout(r, i ? 4000 : 1500));
      try {
        const r = await api(`session/status?id=${sid}`);
        if (r.summary) { setOut(r); setPhase('summary'); ref.current = {}; refresh(); return; }
      } catch { /* keep polling */ }
    }
    setOut({ summary: { empty: true, didWell: [], improve: [], note: 'Your feedback is taking longer than usual. It will appear on your dashboard shortly.' } });
    setPhase('summary'); ref.current = {}; refresh();
  }, [refresh]);

  async function start() {
    setErr(''); setPhase('starting');
    try {
      const d = await api('session/start', { method: 'POST', body: { lesson: lesson.id } });
      ref.current = { sid: d.sessionId, endsAt: Date.now() + d.maxSeconds * 1000 };
      setSess(d); setLeft(d.maxSeconds); setOut(null); setPhase('live');
    } catch (e) { setErr(ERR[e.code] || 'Something went wrong. Please try again.'); setPhase('idle'); refresh(); }
  }

  useEffect(() => {
    if (phase !== 'live') return;
    const t = setInterval(() => {
      const l = Math.ceil((ref.current.endsAt - Date.now()) / 1000);
      setLeft(Math.max(0, l)); if (l <= 0) end();
    }, 1000);
    return () => clearInterval(t);
  }, [phase, end]);

  useEffect(() => {   // disconnect Rina if the student leaves the page or the lesson
    const bye = () => { const sid = ref.current.sid; if (sid && !ref.current.ending) api('session/end', { method: 'POST', body: { sessionId: sid }, keepalive: true }).catch(() => {}); };
    window.addEventListener('pagehide', bye);
    return () => { window.removeEventListener('pagehide', bye); bye(); };
  }, []);

  const sum = out?.summary;
  if (phase === 'live') return (
    <div className={s.live}>
      <div className={s.liveBar}>
        <span className={s.dot} /><b>Live with Rina</b><span className={s.clock}>{mmss(left)} left</span>
        <button className={s.ghost} onClick={end}>{lesson.final ? 'Finish assessment' : 'End practice'}</button>
      </div>
      <div className={s.liveGrid}>
        <ExercisePanel lesson={lesson} live />
        <iframe className={s.frame} src={sess.url} title="Live practice with Rina" allow="camera; microphone; autoplay; fullscreen; display-capture" />
      </div>
      <p className={s.small}>Allow your microphone when asked. Rina will guide you through this lesson only, and the practice ends automatically when the time is up.</p>
    </div>
  );
  if (phase === 'starting') return (
    <div className={s.live}>
      <div className={s.liveGrid}>
        <ExercisePanel lesson={lesson} live />
        <div className={s.center}><div className={s.spinner} /><p className={s.lead}>Connecting you to Rina…</p><p className={s.small}>Your sentence is already on screen.</p></div>
      </div>
    </div>
  );
  if (phase === 'ending') return <div className={s.center}><div className={s.spinner} /><p className={s.lead}>Rina is preparing your feedback…</p><p className={s.small}>About 30 seconds. Please keep this page open.</p></div>;

  if (phase === 'summary') return (
    <div className={s.summary}>
      <h3 className={s.h3}>Your live feedback</h3>
      {sum.empty ? <p className={s.lead}>{sum.note}</p> : (<>
        {out.completedLesson
          ? <p className={s.done}>Lesson {out.completedLesson} completed. Your progress is saved.</p>
          : lesson.final && sum.passed === false && <p className={s.warn}>You have not passed the speaking assessment yet. Revisit the lessons if you like, then try again with the same topic or a new one.</p>}
        <div className={s.fbGrid}>
          <div><h4>{lesson.final ? 'Your strength' : 'What you did well'}</h4><ul>{sum.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>{lesson.final ? 'Your next step' : 'What to improve'}</h4><ul>{sum.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
        {lesson.final && sum.rubric && <ul className={s.rubric}>{RUBRIC.map(([k, t]) => <li key={k} className={sum.rubric[k] ? s.achOn : ''}><span>{sum.rubric[k] ? '✓' : '–'}</span>{t}</li>)}</ul>}
        {sum.next && <p className={s.small}><b>Next challenge:</b> {sum.next}</p>}
      </>)}
      <div className={s.heroBtns}>
        {out.certificate && <button className={s.cta} disabled={busy} onClick={() => downloadCertificate(setBusy, setErr)}>{busy ? 'Preparing…' : 'Download your certificate'}</button>}
        {lesson.final && out.completedLesson === 9 && !out.assessment?.quizPassed && <button className={s.cta} onClick={() => go('assessment')}>Next: take the knowledge quiz</button>}
        {out.completedLesson && nextLesson && !lesson.final && <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next: {nextLesson.title}</button>}
        {attemptsLeft > 0 && !out.completedLesson && <button className={s.ghost} onClick={() => { setPhase('idle'); setOut(null); }}>Try again</button>}
        <button className={s.ghost} onClick={() => go('learn')}>My dashboard</button>
      </div>
      {err && <p className={s.err}>{err}</p>}
    </div>
  );

  return (
    <div className={s.startBox}>
      <ExercisePanel lesson={lesson} />
      <p className={s.rinaSays}>{lesson.rina}</p>
      <div className={s.allow}>
        <span>Up to <b>{Math.round(st.maxSeconds / 60)} min</b></span>
        <span>Attempt <b>{Math.min(st.sessionsUsed + 1, st.sessionsMax)}</b> of <b>{st.sessionsMax}</b></span>
      </div>
      <p className={s.small}>Start whenever you like. Rina may listen to our live conversation to give you feedback, and a short summary of each practice is saved so she can remember your progress.</p>
      <button className={s.cta} disabled={attemptsLeft <= 0} onClick={start}>{lesson.final ? 'Start speaking assessment' : 'Start Practice with Rina'}</button>
      {attemptsLeft <= 0 && <p className={s.err}>You have used all practice attempts for this lesson.</p>}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

/* ═══════════ LESSON ═══════════ */
function LessonView({ id, me, refresh, go }) {
  const lesson = LESSONS.find(l => l.id === id);
  const st = me.lessons[id];
  const demo = useDemoAudio(
    id,
    () => api('step', { method: 'POST', body: { lesson: id, step: 'demo', done: true } }).then(refresh).catch(() => {}),
    () => api('step', { method: 'POST', body: { lesson: id, step: 'watch', done: true } }).then(refresh).catch(() => {}),
  );
  const idx = LESSONS.findIndex(l => l.id === id);
  const nextLesson = LESSONS[idx + 1] || null;
  const jump = k => document.getElementById(`step-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumps = [1, 2, 3, 4, 4, 5];

  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>{lesson.bonus ? `OPTIONAL BONUS ${id - 9}` : `LESSON ${id} OF 9`}{lesson.final ? ' · FINAL ASSESSMENT, PART 2: SPEAKING' : ''}</p>
      <h1 className={s.h1s}>{lesson.title}</h1>
      <p className={s.lead}>{lesson.goal}</p>
      <ol className={s.stepper}>
        {STEPS.map((t, i) => <li key={t}><button type="button" onClick={() => jump(jumps[i])}><span>{i + 1}</span><em>{t}</em></button></li>)}
      </ol>
      <p className={s.small}>Move through the steps in any order. You can start Rina at any time.</p>
    </header>

    <section id="step-1" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>1</span>Learn</h2>
      <p className={s.small}>{lesson.read}</p>
      {lesson.learn.map((p, i) => <p key={i} className={s.prose}>{p}</p>)}
    </section>

    <section id="step-2" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>2</span>Watch and Listen</h2>
      <p className={s.small}>Press play on each example. Replay as often as you like.</p>
      <div className={s.demo}>
        <div className={s.demoBad}>
          <p className={s.kicker}>LESS EFFECTIVE</p><p className={s.demoText}>{fmt(lesson.demo.bad)}</p>
          <PlayButton on={demo.playing === 'flat'} onClick={() => demo.toggle('flat')} label="less effective example" />
          {demo.missing.flat && <p className={s.small}>This recording is not available yet. Please try again shortly.</p>}
        </div>
        <div className={s.demoGood}>
          <p className={s.kicker}>MORE EFFECTIVE</p><p className={s.demoText}>{fmt(lesson.demo.good)}</p>
          <PlayButton on={demo.playing === 'guided'} onClick={() => demo.toggle('guided')} label="more effective example" />
          {demo.missing.guided && <p className={s.small}>This recording is not available yet. Please try again shortly.</p>}
        </div>
      </div>
      <p className={s.small}>{lesson.demo.note}</p>
    </section>

    <section id="step-3" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>3</span>Practise Independently</h2>
      <p className={s.small}>Microphone off. Optional: practise here first, or go straight to Rina.</p>
      {lesson.tryText.map((t, i) => <p key={i} className={s.say}>{t}</p>)}
      <p className={s.prose}>{lesson.tryTask}</p>
    </section>

    <section id="step-4" className={`${s.block} ${s.rinaBlock}`}>
      <h2 className={s.h2}><span className={s.sn}>4</span>Practise with Rina</h2>
      {lesson.final && !me.assessment?.quizPassed && <p className={s.small}>The final assessment has two parts: the <button type="button" className={s.linkBtn} onClick={() => go('assessment')}>knowledge quiz</button> and this spoken assessment. You can do them in either order.</p>}
      <Practice key={id} lesson={lesson} st={st} me={me} refresh={refresh} go={go} nextLesson={nextLesson} />
    </section>

    <section id="step-5" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>6</span>What you learned</h2>
      <p className={s.learned}>{lesson.learned}</p>
      {st.status === 'completed' && <p className={s.done}>Lesson completed. Your progress is saved.</p>}
      <div className={s.heroBtns}>
        <button className={s.ghost} onClick={() => go('learn')}>My dashboard</button>
        {nextLesson && <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next: {nextLesson.title}</button>}
      </div>
    </section>
  </>);
}

/* ═══════════ FINAL ASSESSMENT ═══════════ */
function Assessment({ me, go, refresh }) {
  const A = me.assessment || {};
  const [qs, setQs] = useState(null);
  const [ans, setAns] = useState({});
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cb, setCb] = useState(false);
  const [err, setErr] = useState('');
  const load = async () => {
    setErr(''); setRes(null); setAns({});
    try { setQs((await api('quiz')).questions); } catch (e) { setErr(`Could not load the quiz: ${describe(e)}.`); }
  };
  const submit = async () => {
    setBusy(true); setErr('');
    try { const r = await api('quiz/submit', { method: 'POST', body: { answers: ans } }); setRes(r); setQs(null); refresh(); window.scrollTo(0, 0); }
    catch (e) { setErr(`Could not send your answers: ${describe(e)}.`); }
    setBusy(false);
  };
  const answered = qs ? Object.keys(ans).length : 0;
  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>FINAL ASSESSMENT</p>
      <h1 className={s.h1s}>Pass both parts. Earn your certificate.</h1>
      <p className={s.lead}>Take the assessment whenever you feel ready, whatever your lesson progress. It has two parts, in any order. If you do not pass, go back to the lessons and try again.</p>
    </header>
    <section className={s.wrap}>
      <div className={s.twoCols}>
        <div className={`${s.optCard} ${A.quizPassed ? s.optGold : ''}`}>
          <p className={s.kicker}>PART 1 · KNOWLEDGE QUIZ</p>
          <h3 className={s.h3}>{A.quizPassed ? 'Passed ✓' : '10 short questions'}</h3>
          <p className={s.lead}>Pass mark {A.quizPassPercent || 80}%. {A.quizBest ? `Best score: ${A.quizBest.score}/${A.quizBest.total}.` : ''}</p>
          {!qs && !res && <button className={s.cta} onClick={load}>{A.quizBest ? 'Take the quiz again' : 'Start the quiz'}</button>}
        </div>
        <div className={`${s.optCard} ${A.speakingPassed ? s.optGold : ''}`}>
          <p className={s.kicker}>PART 2 · SPEAKING ASSESSMENT</p>
          <h3 className={s.h3}>{A.speakingPassed ? 'Passed ✓' : 'Speak with Rina'}</h3>
          <p className={s.lead}>About a minute in your own words: a point, an example and a takeaway.</p>
          <button className={A.speakingPassed ? s.ghost : s.cta} onClick={() => go('lesson', 9)}>{A.speakingPassed ? 'Take it again' : 'Go to the speaking assessment'}</button>
        </div>
      </div>
      {err && <p className={s.err}>{err}</p>}
    </section>

    {res && (
      <section className={s.wrap}><div className={s.summary}>
        <h3 className={s.h3}>{res.passed ? `Quiz passed: ${res.score}/${res.total}` : `Not passed yet: ${res.score}/${res.total}`}</h3>
        {res.passed ? <p className={s.done}>Well done. {res.assessment?.speakingPassed ? 'Your certificate is ready below.' : 'Now complete the speaking assessment to earn your certificate.'}</p>
          : (<>
            <p className={s.warn}>You need {res.passPercent}% to pass. Review these lessons, then retake the quiz.</p>
            <ul className={s.missed}>{res.missed.map(m => <li key={m.id}><span>{m.q}</span><em>{m.why}</em>{m.lessons.map(n => <button key={n} type="button" className={s.ghostSm} onClick={() => go('lesson', n)}>Review Lesson {n}</button>)}</li>)}</ul>
            <button className={s.cta} onClick={load}>Retake the quiz</button>
          </>)}
      </div></section>
    )}

    {qs && (
      <section className={s.wrap}>
        <ol className={s.quiz}>
          {qs.map((q, n) => (
            <li key={q.id}>
              <p className={s.quizQ}><b>{n + 1}.</b> {q.q}</p>
              {q.options.map(o => (
                <label key={o.id} className={`${s.opt} ${ans[q.id] === o.id ? s.optSel : ''}`}>
                  <input type="radio" name={`q${q.id}`} checked={ans[q.id] === o.id} onChange={() => setAns(a => ({ ...a, [q.id]: o.id }))} /> {o.text}
                </label>
              ))}
            </li>
          ))}
        </ol>
        <button className={s.cta} disabled={busy || answered < qs.length} onClick={submit}>{busy ? 'Checking…' : answered < qs.length ? `Answer all questions (${answered}/${qs.length})` : 'Submit answers'}</button>
      </section>
    )}

    <section className={s.wrap}>
      <div className={`${s.optCard} ${me.certificate ? s.optGold : ''}`}>
        <h3 className={s.h3}>Certificate of Completion</h3>
        {me.certificate ? (<>
          <p className={s.lead}>Your certificate is ready. Certificate ID: <b>{me.certificate.number}</b></p>
          <button className={s.cta} disabled={cb} onClick={() => downloadCertificate(setCb, setErr)}>{cb ? 'Preparing…' : 'Download certificate (PDF)'}</button>
        </>) : <p className={s.lead}>It is created automatically as soon as you have passed both parts.</p>}
      </div>
    </section>
  </>);
}

/* ═══════════ PAGE ═══════════ */
const parseHash = h => { const m = /^#lesson-(\d+)$/.exec(h || ''); return m ? { v: 'lesson', id: +m[1] } : h === '#learn' ? { v: 'learn' } : h === '#assessment' ? { v: 'assessment' } : { v: 'landing' }; };

export default function Academy() {
  const router = useRouter();
  const [view, setView] = useState({ v: 'landing' });
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [authed, setAuthed] = useState(false);

  const refresh = useCallback(async () => {
    try { setMe(await api('me')); setError(''); }
    catch (e) {
      if (e.status === 401) { localStorage.removeItem('token'); setAuthed(false); router.push('/login?next=%2Facademy'); return; }
      setError(`We could not load your Academy: ${describe(e)}. Please refresh the page.`);
    }
  }, [router]);

  useEffect(() => {
    const has = !!localStorage.getItem('token');
    setAuthed(has);
    const v = parseHash(window.location.hash);
    setView(v);
    if (has) refresh();
    const pop = () => { setView(parseHash(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', pop);
    return () => window.removeEventListener('hashchange', pop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (v, id) => {
    if (v !== 'landing' && !localStorage.getItem('token')) { router.push(`/login?next=${encodeURIComponent('/academy#learn')}`); return; }
    const hash = v === 'lesson' ? `#lesson-${id}` : v === 'learn' ? '#learn' : v === 'assessment' ? '#assessment' : '';
    if (hash) window.location.hash = hash; else history.pushState(null, '', window.location.pathname);
    setView(v === 'lesson' ? { v, id } : { v }); window.scrollTo(0, 0);
    if (!me && localStorage.getItem('token')) refresh();
  };
  const start = () => go('learn');

  let body;
  if (view.v === 'landing') body = <Landing onStart={start} />;
  else if (error) body = <p className={s.err} style={{ padding: 40 }}>{error}</p>;
  else if (!me) body = <div className={s.center}><div className={s.spinner} /></div>;
  else if (view.v === 'lesson' && LESSONS.some(l => l.id === view.id)) body = <LessonView key={view.id} id={view.id} me={me} refresh={refresh} go={go} />;
  else if (view.v === 'assessment') body = <Assessment me={me} go={go} refresh={refresh} />;
  else body = <Dashboard me={me} go={go} />;

  return (
    <div className={s.page}>
      <Head>
        <title>Voice Control AI Academy · Master the Way You Speak</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="A structured voice training program based on eight years of intonation and phonetics research by Sevil Velsha." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </Head>
      <Nav go={go} authed={authed} onStart={start} />
      <main>{body}</main>
      <Footer />
    </div>
  );
}
