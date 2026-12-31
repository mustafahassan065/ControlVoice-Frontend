import Head from 'next/head';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/Academy.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
/* Static files live directly in the public/ folder (no sub-folders).
   Change a name here if your file is called something else. */
const ASSET = {
  audio: (lessonId, key) => `/lesson-${lessonId}-${key}.mp3`,   // e.g. public/lesson-4-guided.mp3
  cover: '/voice-control-cover.jpg',                              // public/voice-control-cover.jpg
  hero: '/sevil-velsha.png',                                      // public/sevil-velsha.png
};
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
/* Book pages: the PDF has 6 pages of front matter, so the PDF page = printed page + 6. */
const BOOK_OFFSET = 6;
const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;   // replace any of these with the exact video link if you like

const LESSONS = [
  { id: 1, title: 'The Power of a Pause', goal: 'Hear where one thought ends and give the next idea room.',
    parts: [{ label: 'Read aloud', text: 'I thought I’d missed my *chance.* | Then the phone rang.' }],
    learn: ['## Why British Theatre?',
      'What can Shakespearean actors teach you about succeeding in a job interview, delivering a presentation or leading a business meeting?',
      'They understand how to command attention through silence, pitch, rhythm and emphasis.',
      'These are the same vocal techniques you will master throughout this Academy.',
      '## The Power of a Pause',
      'A well-placed pause gives your listener time to absorb an idea, creates anticipation and helps you sound composed and confident.'],
    book: { text: 'In my book Voice Control, I explain how British stage actors use silence to command attention, and how you can do the same.',
      links: [{ label: 'Read “Why British Theatre?” →', sub: 'Voice Control · Introduction · Page 11', page: 11 }, { label: 'Read “Pausing” →', sub: 'Voice Control · Chapter 1 · Page 16', page: 16 }] },
    leader: { name: 'Brian Tracy', role: 'Author and International Speaker', text: 'Listen carefully to where Brian Tracy pauses and how long he remains silent. Notice how those moments of silence give greater significance to his words.', url: yt('Brian Tracy Public Speaking Tip The Power of the Pause'), caption: 'Public Speaking Tip: The Power of the Pause' },
    demo: { bad: 'I thought I’d missed my chance. Then the phone rang.', good: 'I thought I’d missed my *chance.* | Then the phone rang.', note: 'Notice how the silence after “chance” makes you wait for what comes next.' },
    tryText: ['I thought I’d missed my chance. Then the phone rang.'], tryTask: 'Read it once straight through, then pause after “chance.” What did the silence give you time to expect?',
    rina: 'Read both thoughts aloud. Listen for where Rina heard the pause. After her spoken feedback, you can try once more.',
    learned: 'Finish one thought, leave a brief beat, then say what comes next.' },

  { id: 2, title: 'How Pitch Changes Meaning', goal: 'Use a falling or rising ending to change how confident you sound.',
    parts: [{ label: 'Part 1 · Uncertain (rising ending)', text: 'I believe we have the right *solution.* ↑' }, { label: 'Part 2 · Confident (falling ending)', text: 'I believe we have the right *solution.* ↓' }],
    learn: ['Pitch is how high or low your voice moves.',
      'The same words can sound uncertain or authoritative. Only the movement at the end changes: a rising ending invites reassurance, a falling ending communicates conviction.',
      'In a meeting, an interview or a negotiation, that small movement decides whether you sound hesitant or convincing.'],
    book: { text: 'In my book Voice Control, I explain how the movement of pitch shapes what your listener hears in your words.',
      links: [{ label: 'Read “Pitch” →', sub: 'Voice Control · Chapter 1 · Page 15', page: 15 }] },
    leader: { name: 'Julian Treasure', role: 'Sound and Communication Expert', text: 'Listen to how Julian changes the pitch of his voice. Notice how a rising ending can turn a statement into a question and completely change the listener’s interpretation.', url: yt('Julian Treasure How to Speak So That People Want to Listen TED'), caption: 'How to Speak So That People Want to Listen · TED' },
    demo: { bad: 'I believe we have the right *solution.* ↑', badSub: 'Uncertainty', badNote: 'Your voice rises, inviting reassurance.',
      good: 'I believe we have the right *solution.* ↓', goodSub: 'Confidence and authority', goodNote: 'Your voice falls, communicating conviction.', note: 'Only the pitch at the end changes. The meaning changes with it.' },
    tryText: ['“I believe we have the right solution.” ↑ (uncertain)', '“I believe we have the right solution.” ↓ (confident)'], tryTask: 'Say both versions. Keep pace and loudness similar and change only how your pitch moves at the end. Which one would you trust in a boardroom?',
    rina: 'Say the sentence twice: first sounding uncertain, then confident. After her spoken feedback, you can try once more.',
    learned: 'Pitch changes how your words are heard. A falling ending sounds convinced; a rising ending asks for reassurance.' },

  { id: 3, title: 'Stress the Word That Matters', goal: 'Use stress to direct attention to the detail that matters most.',
    parts: [{ label: 'Rina asks', text: '“By how much did your company increase revenue?”' }, { label: 'You answer', text: 'We increased revenue by *THIRTY PERCENT* in six months.' }],
    learn: ['Stress can make a word stand out through pitch, duration and intensity.',
      'Choose the word that carries the information your listener needs, and give that word more weight than the words around it.'],
    book: { text: 'In my book Voice Control, I explain how stress and emphasis direct your listener’s attention to the word that matters.',
      links: [{ label: 'Read “Rehearsal Room Exercises” →', sub: 'Voice Control · Chapter 10 · Page 210', page: 210 }] },
    leader: { name: 'Simon Sinek', role: 'Author and Leadership Expert', text: 'Listen carefully to how Simon emphasises WHAT and WHY. Notice how stressing two words creates a powerful contrast and makes his message memorable.', url: yt('Simon Sinek How great leaders inspire action TEDxPugetSound'), quote: '“People don’t buy WHAT you do. They buy WHY you do it.”', caption: 'Start With Why · TEDxPugetSound · 04:39' },
    demo: { intro: 'Imagine you are presenting your company’s results to investors.', bad: 'We increased revenue by thirty percent in six months.', badNote: 'The key achievement is lost through insufficient emphasis.',
      good: 'We increased revenue by *THIRTY PERCENT* in six months.', goodNote: 'Emphasize the magnitude of your achievement.', note: 'One sentence. One communication goal. One targeted speaking skill.' },
    tryText: ['We increased revenue by THIRTY PERCENT in six months.'], tryTask: 'Make “thirty percent” stand out through changes in pitch, duration and intensity.',
    rina: 'Rina asks: “By how much did your company increase revenue?” Answer with the sentence on your screen. After her spoken feedback, you can try once more.',
    learned: 'Moving the stress changes which part of the message the listener pays attention to.' },

  { id: 4, title: 'Pace and Rhythm', goal: 'Keep related words together so the listener can follow your thoughts.',
    parts: [{ label: 'Read aloud', text: 'After the rain stopped | we went outside | and saw a rainbow over the trees.' }],
    learn: ['Pace is how quickly you speak. Rhythm shapes how phrases flow and how listeners hear their boundaries.',
      'Then say it faster while keeping clarity. Speed tests whether your articulation holds under pressure.'],
    book: { text: 'In my book Voice Control, I explain how pace and rhythm give your thoughts shape, and how to practise them like an actor.',
      links: [{ label: 'Read “Rehearsal Room Exercises” →', sub: 'Voice Control · Chapter 10 · Page 210', page: 210 }] },
    leader: { name: 'Denzel Washington', role: 'Academy Award-Winning Actor and Director', text: 'Listen to how Denzel Washington varies his speaking pace, stretches important words and uses pauses to create a powerful rhythm. Notice when he speeds up, when he slows down and how these changes hold your attention.', url: yt('Denzel Washington Fall Forward University of Pennsylvania commencement 2011'), caption: 'Fall Forward · University of Pennsylvania, 2011' },
    demo: { bad: 'After the rain stopped we went outside and saw a rainbow over the trees.', good: 'After the rain stopped | we went outside | and saw a rainbow over the trees.', note: 'Three groups. Words inside a group flow together; the beats sit between groups.' },
    tryText: ['After the rain stopped / we went outside / and saw a rainbow over the trees.'], tryTask: 'Read once at your natural pace, then read again with a small beat at the slashes. Keep the words within each group flowing.',
    rina: 'Read the sentence aloud. Listen for which words sound connected. After her spoken feedback, you can try once more.',
    learned: 'Speak at a comfortable pace and organise your ideas into groups the listener can follow.' },

  { id: 5, title: 'Express Genuine Joy', goal: 'Use a wider pitch range and a brighter tone to express genuine joy.',
    parts: [{ label: 'Share a moment of joy', text: 'I’ve been *waiting* ↑ for this moment for *so long* ↑ | and I can’t *believe* ↑ it’s *finally happening* ↓!' }],
    learn: ['Imagine that something you have been dreaming about for years is finally happening. Joy is not only in the words. It is heard in a wider pitch range, an expressive rhythm, meaningful emphasis and a brighter tone of voice.',
      'Can you hear the smile in your own voice?'],
    book: { text: 'In my book Voice Control, I explain how changes in pitch help us communicate warmth, joy and genuine interest.',
      links: [{ label: 'Read “Joy: Projecting Radiance” →', sub: 'Voice Control · Chapter 2 · Page 29', page: 29 }] },
    leader: { name: 'Oprah Winfrey', role: 'Media Entrepreneur and Philanthropist', text: 'Listen to the opening of Oprah’s speech. Notice how changes in pitch, vocal brightness and expressive rhythm convey genuine joy and create an emotional connection with her audience. Can you hear the smile in her voice?', url: yt('Oprah Winfrey Harvard commencement address 2013'), caption: 'Commencement Address · Harvard University, 2013' },
    demo: { bad: 'I’ve been waiting for this moment for so long and I can’t believe it’s finally happening.', good: 'I’ve been *waiting* ↑ for this moment for *so long* ↑ | and I can’t *believe* ↑ it’s *finally happening* ↓!', note: 'Listen to the wider pitch range, the short pause and the brighter tone.' },
    tryText: ['I’ve been waiting for this moment for so long, and I can’t believe it’s finally happening!'], tryTask: 'Imagine something you have dreamed about for years is finally happening. Let a wider pitch range and a brighter tone carry your joy.',
    rina: 'Imagine that something you have been dreaming about for years is finally happening. Share your joy with Rina. Let your voice reflect your genuine excitement. Listen to her feedback and try again.',
    learned: 'You learned how to express genuine joy through a wider pitch range, expressive rhythm, meaningful emphasis and a brighter tone of voice.' },

  { id: 6, title: 'Show Enthusiasm with Control', goal: 'Focus vocal energy on one detail and keep the rest easy to follow.',
    parts: [{ label: 'Share the good news', text: 'We’ve *finally* ↑ completed the project | and I can’t *wait* ↑ to show you what we’ve achieved ↓!' }],
    learn: ['Have you ever listened to someone speak about an idea with such enthusiasm that you wanted to become part of it?',
      'That is the power of vocal enthusiasm.',
      'When you are genuinely enthusiastic, your pitch range expands, your voice gains energy, and certain words stand out through changes in pitch, intensity and duration.',
      'The secret is knowing **where to concentrate that energy**. Too much can sound exaggerated. Too little can leave your audience indifferent.',
      'In this lesson, I will show you how to express enthusiasm naturally and inspire others to share your excitement.'],
    book: { text: 'If you are curious about the science behind vocal enthusiasm, I explore it in greater depth in my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 3 · “Enthusiasm: Theatrical Energy” · Pages 44–45', page: 44 }] },
    leader: { name: 'Brendon Burchard', role: 'Author and High Performance Coach', text: 'Listen to how Brendon communicates enthusiasm through changes in pitch, tempo and vocal intensity. Notice how he directs his energy towards the words he wants his audience to remember.', url: yt('Brendon Burchard How to Generate Energy in Your Life'), caption: 'How to Generate Energy in Your Life' },
    demo: { bad: 'We’ve finally completed the project, and I can’t wait to show you what we’ve achieved!', good: 'We’ve *finally* ↑ completed the project | and I can’t *wait* ↑ to show you what we’ve achieved ↓!', note: 'Listen to how the speaker builds enthusiasm through changes in pitch, emphasis and rhythm. Notice the short pause before sharing the excitement of the result.' },
    tryText: ['We’ve finally completed the project, and I can’t wait to show you what we’ve achieved!'], tryTask: 'Lift slightly on “finally” and “wait”, leave a short pause after “project”, and let the ending fall.',
    rina: 'Share the good news with Rina using the sentence on your screen. After her spoken feedback, you can try once more.',
    learned: 'Put your energy on the detail that excites you and keep the rest easy to follow.' },

  { id: 7, title: 'Sound Calm and Confident', goal: 'Use a measured tempo, a deliberate pause and a firm ending to sound composed under pressure.',
    parts: [{ label: 'Your decision is being challenged', text: 'Our decision is based on *facts* ↓ | and we are prepared to *stand by it* ↓.' }],
    learn: ['Have you ever noticed how some people remain calm and convincing even when everyone around them is under pressure?',
      'Their voice is steady. They take their time. They allow themselves to pause.',
      'Confidence is often heard in the way you finish your sentence. A controlled fall in pitch, combined with a measured pace and deliberate pauses, can communicate certainty and authority.',
      'In this lesson, I will show you how to sound composed even when you feel nervous.'],
    book: { text: 'Curious about the science behind vocal confidence? Explore my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 4 · “Confidence: Stage Presence” · Page 68', page: 68 }] },
    leader: { name: 'Christine Lagarde', role: 'President of the European Central Bank', text: 'Observe how Christine Lagarde responds to challenging questions during a press conference. Pay particular attention to her pauses before answering, her controlled speaking tempo, her pitch movements and sentence endings, and her ability to maintain composure under pressure. As you listen, ask yourself: What makes her sound so confident?', url: yt('Christine Lagarde ECB press conference 11 April 2024'), caption: 'Source: European Central Bank · April 11, 2024' },
    demo: { intro: 'Situation: your decision is being challenged during an important meeting.', bad: 'Our decision is based on facts, and we are prepared to stand by it. ↑', badNote: 'Rushed, hesitant, uncertain ending.',
      good: 'Our decision is based on facts ↓ | and we are prepared to stand by it ↓.', goodNote: 'Measured tempo, deliberate pause, firm falling intonation.',
      note: 'Notice how the speaker maintains authority without raising their voice. The deliberate pause gives weight to the argument, while the falling intonation communicates conviction.' },
    tryText: ['Our decision is based on facts, and we are prepared to stand by it.'], tryTask: 'Slow your tempo, pause after “facts” and let both endings fall firmly.',
    rina: 'Imagine your decision is being challenged in an important meeting. Respond calmly with the sentence on your screen. After her spoken feedback, you can try once more.',
    learned: 'A measured tempo, a deliberate pause and a firm falling ending communicate calm authority.' },

  { id: 8, title: 'Hold Attention When You Speak', goal: 'Use pauses, pitch and emphasis to hold your audience’s attention.',
    parts: [{ label: 'Launch it on stage', text: 'Today ↑ | we are introducing a *revolutionary technology* ↑ | that will change the way people communicate ↓.' }],
    learn: ['Why can some speakers hold an audience’s attention for hours?',
      'The secret lies in strategic pauses, pitch variation and emphasis. Give each idea room to breathe and create anticipation for what comes next.'],
    book: { text: 'Explore my analysis of Steve Jobs in my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 11 · Page 261', page: 261 }] },
    leader: { name: 'Steve Jobs', role: 'Stanford, 2005', text: 'Listen to how Steve Jobs uses pauses and emphasis to build curiosity and hold his audience’s attention.', url: 'https://www.youtube.com/watch?v=Hd_ptbiPoXM', caption: 'Stanford Commencement Address · 2005' },
    demo: { bad: 'Today we are introducing a revolutionary technology that will change the way people communicate.', good: 'Today ↑ | we are introducing a *revolutionary technology* ↑ | that will change the way people communicate ↓.', note: 'Three ideas. Two strategic pauses. One memorable story.',
      extra: '“At twenty-five, I lost my job. ↓ | Six months later, I started my own company. ↓ | Today, we employ a thousand people. ↓”' },
    tryText: ['Today ↑ / we are introducing a revolutionary technology ↑ / that will change the way people communicate ↓.'], tryTask: 'Pause after “Today” and after “technology”, lift on the first two ideas and let the last one fall.',
    rina: 'Imagine you are launching something important on stage. Deliver the sentence on your screen. After her spoken feedback, you can try once more.',
    learned: 'Give each idea room and make the takeaway audible.' },

  { id: 9, title: 'It’s Your Time to Speak', goal: 'Bring everything together in your own words.', final: true,
    parts: [{ label: 'Your question · 60 seconds', text: '“If you could change one thing about the world, what would it be, and why?”' }],
    learn: [], demo: { bad: '', good: '', note: '' }, tryText: [], tryTask: '',
    rina: 'Imagine you have been invited to speak at an international conference. You have 60 seconds to answer one question. Speak from your own experience, express your ideas freely and make your audience care. Rina will ask you one follow-up question and evaluate your delivery.',
    learned: '' },
];

const CORE = LESSONS;
const STEPS = ['Learn', 'Watch and Listen', 'Practise Independently', 'Practise with Rina', 'Receive Live Feedback', 'Complete the Lesson'];

/* ═══════════ SMALL PIECES ═══════════ */
function Rich({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/).map((p, i) => (p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>));
}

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
    a.src = ASSET.audio(lessonId, key);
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

/* Portrait. Put the real photo (transparent PNG, or on black) at public/sevil-velsha.png. */
function HeroPhoto() {
  const [ok, setOk] = useState(true);
  if (!ok) return <div className={s.heroPh}><span>Photo of Sevil Velsha<br />public/sevil-velsha.png</span></div>;
  return <img className={s.heroImg} src={ASSET.hero} alt="Sevil Velsha, Founder and Intonation Researcher" onError={() => setOk(false)} />;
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
  const ach = [
    ['First lesson completed', done >= 1], ['Halfway there', done >= 5], ['Knowledge quiz passed', !!A.quizPassed], ['Speaking assessment passed', !!A.speakingPassed],
    ['Certificate earned', !!me.certificate],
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
      <h2 className={s.h2}>Your lessons</h2>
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
const RUBRIC = [['pitch', 'Intonation and pitch variation'], ['tempo', 'Tempo and rhythm'], ['pauses', 'Pauses and emphasis'], ['emotion', 'Emotional expression'], ['clarity', 'Confidence and clarity']];

/* ── book (opens the PDF in a new tab at the right page; only for signed-in students) ── */
async function openBook(printedPage, setErr) {
  const w = window.open('', '_blank');   // opened first, so popup blockers allow it
  try {
    const r = await api('book-link');
    const url = `${API}${r.url}#page=${printedPage ? printedPage + BOOK_OFFSET : 1}`;
    if (w) w.location.href = url; else window.location.href = url;
  } catch (e) {
    if (w) w.close();
    setErr && setErr(e instanceof ApiError && e.code === 'book_missing' ? 'The book is being added. Please try again soon.' : `The book could not be opened: ${describe(e)}.`);
  }
}

function BookBox({ book }) {
  const [err, setErr] = useState('');
  return (
    <aside className={s.bookBox}>
      <h3 className={s.bookH}>Want to explore this further?</h3>
      <p className={s.bookText}>{book.text}</p>
      <p className={s.bookSig}>— Sevil Velsha</p>
      {book.links.map(l => (
        <div key={l.label} className={s.bookRow}>
          <svg className={s.bookIcon} viewBox="0 0 32 32" aria-hidden="true"><path d="M3 6c4-1.5 9-1 13 2 4-3 9-3.5 13-2v19c-4-1.5-9-1-13 2-4-3-9-3.5-13-2z M16 8v19" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
          <div><button type="button" className={s.bookLink} onClick={() => openBook(l.page, setErr)}>{l.label}</button><span className={s.bookSub}>{l.sub}</span></div>
        </div>
      ))}
      {err && <p className={s.err}>{err}</p>}
    </aside>
  );
}

function LeaderBox({ leader }) {
  return (
    <aside className={s.leader}>
      <h3 className={s.leaderH}>Learn from World Leaders</h3>
      <p className={s.leaderName}>{leader.name} <span>— {leader.role}</span></p>
      {leader.quote && <p className={s.leaderQuote}>{leader.quote}</p>}
      <p className={s.leaderText}>{leader.text}</p>
      <a className={s.leaderBtn} href={leader.url} target="_blank" rel="noopener noreferrer">▶ Watch {leader.name} on YouTube</a>
      <p className={s.leaderCap}>{leader.caption}</p>
    </aside>
  );
}

/* ── chat: "Contact Support" and "Talk to the Founder" (AI answers first; a person via info@voicecontrol.tech) ── */
function ChatWidget({ mode, first, onClose }) {
  const key = `academy_chat_${mode}`;
  const hello = mode === 'founder'
    ? `Hi ${first}. I’m the Academy’s AI assistant. Ask me anything about your lessons. If you would like to reach Sevil herself, press “Talk to a person” and your message will be emailed to her team.`
    : `Hi ${first}. I’m the Academy’s AI assistant. How can I help with your lessons, your microphone or your account?`;
  const [msgs, setMsgs] = useState(() => { try { const m = JSON.parse(sessionStorage.getItem(key) || 'null'); return m && m.length ? m : [{ role: 'ai', text: hello }]; } catch { return [{ role: 'ai', text: hello }]; } });
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [human, setHuman] = useState(false);
  const end = useRef(null);
  useEffect(() => { try { sessionStorage.setItem(key, JSON.stringify(msgs.slice(-30))); } catch { /* ignore */ } end.current?.scrollIntoView({ block: 'end' }); }, [msgs, key]);
  const send = async () => {
    const m = text.trim(); if (!m || busy) return;
    const history = msgs.filter(x => x.role !== 'sys');
    setMsgs(a => [...a, { role: 'user', text: m }]); setText(''); setBusy(true);
    try { const r = await api('support/chat', { method: 'POST', body: { mode, message: m, history } }); setMsgs(a => [...a, { role: 'ai', text: r.reply }]); }
    catch (e) { setMsgs(a => [...a, { role: 'ai', text: e.code === 'slow_down' ? 'You are sending messages quickly. Please wait a moment.' : 'Something went wrong. Please try again, or press “Talk to a person”.' }]); }
    setBusy(false);
  };
  const toPerson = async () => {
    setBusy(true);
    try {
      const r = await api('support/human', { method: 'POST', body: { mode, message: text.trim(), history: msgs.filter(x => x.role !== 'sys') } });
      setMsgs(a => [...a, ...(text.trim() ? [{ role: 'user', text: text.trim() }] : []), { role: 'sys', text: r.message }]); setText(''); setHuman(true);
    } catch (e) { setMsgs(a => [...a, { role: 'ai', text: e.code === 'slow_down' ? 'Your message was already sent. We will reply by email.' : 'We could not send your message just now. Please email info@voicecontrol.tech.' }]); }
    setBusy(false);
  };
  return (
    <div className={s.chat} role="dialog" aria-label={mode === 'founder' ? 'Talk to the Founder' : 'Contact Support'}>
      <div className={s.chatHead}>
        <div><b>{mode === 'founder' ? 'Talk to the Founder' : 'Academy Support'}</b><span>{mode === 'founder' ? 'Sevil Velsha · Founder & Author' : 'We’re here to help'}</span></div>
        <button type="button" onClick={onClose} aria-label="Close">×</button>
      </div>
      <div className={s.chatBody}>
        {msgs.map((m, i) => <div key={i} className={`${s.msg} ${m.role === 'user' ? s.msgMe : m.role === 'sys' ? s.msgSys : ''}`}>{m.role === 'ai' && <em>AI assistant</em>}{m.text}</div>)}
        {busy && <div className={s.msg}><em>AI assistant</em>…</div>}
        <div ref={end} />
      </div>
      <div className={s.chatFoot}>
        {!human && <button type="button" className={s.ghostSm} disabled={busy} onClick={toPerson}>Talk to a person</button>}
        <div className={s.chatRow}>
          <input value={text} maxLength={1000} placeholder="Type your message…" onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send(); }} />
          <button type="button" className={s.cta} disabled={busy || !text.trim()} onClick={send}>Send</button>
        </div>
      </div>
    </div>
  );
}

function SupportBlock({ me }) {
  const [chat, setChat] = useState(null);
  const first = (me.user.name || '').split(' ')[0] || 'there';
  return (<>
    <div className={s.support}>
      <h2 className={s.supportH}>You’re not learning alone.</h2>
      <div className={s.supportGrid}>
        <div>
          <p>Having trouble with your microphone or account?</p>
          <button type="button" className={s.supportBtn} onClick={() => setChat('support')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zm16 0h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-5 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>Contact Support
          </button>
        </div>
        <div className={s.supportDiv}>
          <p>Have a question about this lesson? Message Sevil directly.</p>
          <button type="button" className={s.supportBtn} onClick={() => setChat('founder')}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M8 9.5h8M8 12.5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>Talk to the Founder
          </button>
          <span className={s.supportSub}>Sevil Velsha · Founder &amp; Author</span>
        </div>
      </div>
    </div>
    {chat && <ChatWidget key={chat} mode={chat} first={first} onClose={() => setChat(null)} />}
  </>);
}

function Welcome({ me }) {
  const [err, setErr] = useState('');
  const [founder, setFounder] = useState(false);
  const [chat, setChat] = useState(false);
  const first = (me.user.name || '').split(' ')[0] || 'there';
  return (
    <section className={s.welcome}>
      <div className={s.welcomeText}>
        <p className={s.eyebrow}>VOICE CONTROL ACADEMY</p>
        <h1 className={s.h1s}>Welcome to Voice Control Academy</h1>
        <p className={s.welcomeLead}>The science behind how you speak.</p>
        <p>Developed by Sevil Velsha, Voice Control Academy combines eight years of scientific research into English intonation, the expressive techniques of British theatre, and AI-powered voice training.</p>
        <p>The nine lessons are based on her book, <i>Voice Control: Speak with Confidence, Influence, and Authority</i>.</p>
        <p>You will learn to control your pitch, pauses, rhythm, stress and tempo to communicate with confidence in professional and everyday situations.</p>
        <div className={s.heroBtns}>
          <button type="button" className={s.ghost} onClick={() => openBook(0, setErr)}>Explore the Book</button>
          <button type="button" className={s.ghost} onClick={() => setFounder(f => !f)}>Meet the Founder</button>
        </div>
        {err && <p className={s.err}>{err}</p>}
        {founder && (
          <div className={s.founderCard}>
            <b>Sevil Velsha</b><em>Founder &amp; Intonation Researcher · Author of Voice Control</em>
            <p>Eight years of research into English intonation, brought together with the expressive techniques of British theatre.</p>
            <button type="button" className={s.ghostSm} onClick={() => setChat(true)}>Talk to the Founder</button>
          </div>
        )}
      </div>
      <img className={s.welcomeBook} src={ASSET.cover} alt="Voice Control by Sevil Velsha" />
      {chat && <ChatWidget mode="founder" first={first} onClose={() => setChat(false)} />}
    </section>
  );
}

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
      {lesson.final && <><p className={s.exLabel}>What will be assessed</p><ul className={s.exRubric}>{RUBRIC.map(([k, tx]) => <li key={k}>{tx}</li>)}</ul></>}
      {!lesson.final && <p className={s.exKey}><mark className={s.stress}>Gold</mark> = emphasised words · ↑ rising pitch · ↓ falling pitch · <span className={s.beat}>‖</span> a short pause</p>}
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
      <button className={s.cta} disabled={attemptsLeft <= 0} onClick={start}>{lesson.final ? 'Start Speaking Assessment with Rina' : 'Start Practice with Rina'}</button>
      {attemptsLeft <= 0 && <p className={s.err}>You have used all practice attempts for this lesson.</p>}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

/* ═══════════ LESSON ═══════════ */
function FinalView({ lesson, me, refresh, go }) {
  const st = me.lessons[lesson.id];
  const A = me.assessment || {};
  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>LESSON 9 OF 9 · FINAL ASSESSMENT</p>
      <h1 className={s.h1s}>It’s Your Time to Speak</h1>
      <p className={s.lead}>Congratulations on reaching the final stage of Voice Control Academy.</p>
      <p className={s.prose}>You have learned how to control your voice, express emotions, communicate confidence and hold your audience’s attention. Now it’s time to put everything together.</p>
      <p className={s.small}>Take the assessment whenever you feel ready. Do the two parts in any order.</p>
    </header>

    <section id="step-4" className={s.block}>
      <h2 className={s.h2}>Part 1 · Knowledge Assessment</h2>
      <p className={s.prose}>Test your understanding of the principles of effective communication.</p>
      {A.quizPassed && <p className={s.done}>Passed. Best score: {A.quizBest?.score}/{A.quizBest?.total}.</p>}
      <button type="button" className={s.cta} onClick={() => go('assessment')}>{A.quizPassed ? 'Take the Knowledge Quiz again' : 'Start Knowledge Quiz'}</button>
    </section>

    <section id="step-5" className={`${s.block} ${s.rinaBlock}`}>
      <h2 className={s.h2}>Part 2 · Speaking Assessment</h2>
      <p className={s.prose}>Imagine you have been invited to speak at an international conference. You have 60 seconds to answer one question.</p>
      <p className={s.say}>If you could change one thing about the world, what would it be, and why?</p>
      <p className={s.prose}>Speak from your own experience. Express your ideas freely. Make your audience care. Rina will ask you one follow-up question and evaluate your delivery.</p>
      <Practice key={lesson.id} lesson={lesson} st={st} me={me} refresh={refresh} go={go} nextLesson={null} />
    </section>

    <section className={s.block}>
      <h2 className={s.h2}>A Personal Message from Your Instructor</h2>
      <p className={s.prose}>When you began this journey, you discovered how much your voice communicates beyond words. Now you have the knowledge and the tools to use it consciously.</p>
      <p className={s.prose}>I look forward to seeing what you do with your voice.</p>
      <p className={s.sig}>Sevil Velsha<br /><span>Founder, Voice Control Academy</span></p>
      <div className={s.heroBtns}><button className={s.ghost} onClick={() => go('learn')}>My dashboard</button></div>
      <SupportBlock me={me} />
    </section>
  </>);
}

function LessonView({ id, me, refresh, go }) {
  const lesson = LESSONS.find(l => l.id === id);
  const st = me.lessons[id];
  const demo = useDemoAudio(
    id,
    () => api('step', { method: 'POST', body: { lesson: id, step: 'demo', done: true } }).then(refresh).catch(() => {}),
    () => api('step', { method: 'POST', body: { lesson: id, step: 'watch', done: true } }).then(refresh).catch(() => {}),
  );
  if (lesson.final) return <FinalView lesson={lesson} me={me} refresh={refresh} go={go} />;
  const idx = LESSONS.findIndex(l => l.id === id);
  const nextLesson = LESSONS[idx + 1] || null;
  const jump = k => document.getElementById(`step-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumps = [1, 2, 3, 4, 4, 5];
  const d = lesson.demo;

  return (<>
    {id === 1 && <Welcome me={me} />}
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>{`LESSON ${id} OF 9`}</p>
      <h1 className={s.h1s}>{lesson.title}</h1>
      <p className={s.lead}>{lesson.goal}</p>
      <ol className={s.stepper}>
        {STEPS.map((t, i) => <li key={t}><button type="button" onClick={() => jump(jumps[i])}><span>{i + 1}</span><em>{t}</em></button></li>)}
      </ol>
      <p className={s.small}>Move through the steps in any order. You can start Rina at any time.</p>
      <div className={s.heroBtns}><button type="button" className={s.cta} onClick={() => jump(4)}>Start Practice with Rina</button></div>
    </header>

    <section id="step-1" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>1</span>Learn</h2>
      {lesson.learn.map((p, i) => (p.startsWith('## ') ? <h3 key={i} className={s.h3l}>{p.slice(3)}</h3> : <p key={i} className={s.prose}><Rich text={p} /></p>))}
      {lesson.book && <BookBox book={lesson.book} />}
      {lesson.leader && <LeaderBox leader={lesson.leader} />}
    </section>

    <section id="step-2" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>2</span>Watch and Listen</h2>
      {d.intro ? <p className={s.prose}>{d.intro}</p> : <p className={s.small}>Press play on each example. Replay as often as you like.</p>}
      <div className={s.demo}>
        <div className={s.demoBad}>
          <p className={s.kicker}>LESS EFFECTIVE</p>{d.badSub && <p className={s.demoSub}>{d.badSub}</p>}<p className={s.demoText}>{fmt(d.bad)}</p>
          {d.badNote && <p className={s.demoNote}>{d.badNote}</p>}
          <PlayButton on={demo.playing === 'flat'} onClick={() => demo.toggle('flat')} label="less effective example" />
          {demo.missing.flat && <p className={s.small}>This recording is not available yet. Please try again shortly.</p>}
        </div>
        <div className={s.demoGood}>
          <p className={s.kicker}>MORE EFFECTIVE</p>{d.goodSub && <p className={s.demoSub}>{d.goodSub}</p>}<p className={s.demoText}>{fmt(d.good)}</p>
          {d.goodNote && <p className={s.demoNote}>{d.goodNote}</p>}
          <PlayButton on={demo.playing === 'guided'} onClick={() => demo.toggle('guided')} label="more effective example" />
          {demo.missing.guided && <p className={s.small}>This recording is not available yet. Please try again shortly.</p>}
        </div>
      </div>
      <p className={s.small}>{d.note}</p>
      {d.extra && <p className={s.say}>{fmt(d.extra)}</p>}
    </section>

    <section id="step-3" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>3</span>Practise Independently</h2>
      <p className={s.small}>Microphone off. Optional: practise here first, or go straight to Rina.</p>
      {lesson.tryText.map((x, i) => <p key={i} className={s.say}>{x}</p>)}
      <p className={s.prose}>{lesson.tryTask}</p>
    </section>

    <section id="step-4" className={`${s.block} ${s.rinaBlock}`}>
      <h2 className={s.h2}><span className={s.sn}>4</span>Practise with Rina</h2>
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
      <SupportBlock me={me} />
    </section>
  </>);
}

/* ═══════════ FINAL ASSESSMENT ═══════════ */
function Assessment({ me, go, refresh }) {
  const A = me.assessment || {};
  const [qs, setQs] = useState(null);
  const [qi, setQi] = useState(0);
  const [ans, setAns] = useState({});
  const [res, setRes] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cb, setCb] = useState(false);
  const [err, setErr] = useState('');
  const load = async () => {
    setErr(''); setRes(null); setAns({}); setQi(0); setShowReview(false);
    try { setQs((await api('quiz')).questions); window.scrollTo(0, 0); } catch (e) { setErr(`Could not load the quiz: ${describe(e)}.`); }
  };
  const submit = async () => {
    setBusy(true); setErr('');
    try { const r = await api('quiz/submit', { method: 'POST', body: { answers: ans } }); setRes(r); setQs(null); refresh(); window.scrollTo(0, 0); }
    catch (e) { setErr(`Could not send your answers: ${describe(e)}.`); }
    setBusy(false);
  };
  const q = qs ? qs[qi] : null;
  const last = qs && qi === qs.length - 1;
  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>FINAL ASSESSMENT</p>
      <h1 className={s.h1s}>Pass both parts. Earn your certificate.</h1>
      <p className={s.lead}>Take the assessment whenever you feel ready, whatever your lesson progress. It has two parts, in any order. If you do not pass, go back to the lessons and try again.</p>
    </header>

    {!q && (
      <section className={s.wrap}>
        <div className={s.twoCols}>
          <div className={`${s.optCard} ${A.quizPassed ? s.optGold : ''}`}>
            <p className={s.kicker}>PART 1 · KNOWLEDGE ASSESSMENT</p>
            <h3 className={s.h3}>{A.quizPassed ? 'Passed ✓' : '10 short questions'}</h3>
            <p className={s.lead}>Test your understanding of the principles of effective communication. Pass mark {A.quizPassPercent || 80}%, unlimited retakes. {A.quizBest ? `Best score: ${A.quizBest.score}/${A.quizBest.total}.` : ''}</p>
            {!res && <button className={s.cta} onClick={load}>{A.quizBest ? 'Retake Quiz' : 'Start Knowledge Quiz'}</button>}
          </div>
          <div className={`${s.optCard} ${A.speakingPassed ? s.optGold : ''}`}>
            <p className={s.kicker}>PART 2 · SPEAKING ASSESSMENT</p>
            <h3 className={s.h3}>{A.speakingPassed ? 'Passed ✓' : 'Speak with Rina'}</h3>
            <p className={s.lead}>Sixty seconds on one question, then one follow-up from Rina.</p>
            <button className={A.speakingPassed ? s.ghost : s.cta} onClick={() => go('lesson', 9)}>{A.speakingPassed ? 'Take it again' : 'Start Speaking Assessment with Rina'}</button>
          </div>
        </div>
        {err && <p className={s.err}>{err}</p>}
      </section>
    )}

    {res && (
      <section className={s.wrap}><div className={s.summary}>
        <h3 className={s.h3}>Your score: {res.score}/{res.total} ({res.percent}%)</h3>
        {res.passed
          ? <p className={s.done}>Congratulations! You have successfully passed the Knowledge Assessment. {res.assessment?.speakingPassed ? 'Your certificate is ready below.' : 'Now complete the Speaking Assessment to earn your certificate.'}</p>
          : <p className={s.warn}>You’re making progress. Review your answers and try again when you’re ready. You need {res.passPercent}% to pass.</p>}
        <div className={s.heroBtns}>
          <button className={s.ghost} onClick={() => setShowReview(v => !v)}>{showReview ? 'Hide answers' : 'Review Answers'}</button>
          <button className={s.cta} onClick={load}>Retake Quiz</button>
        </div>
        {showReview && (
          <ul className={s.missed}>{res.review.map((m, n) => (
            <li key={m.id} className={m.correct ? s.revOk : s.revBad}>
              <span><b>{n + 1}.</b> {m.q}</span>
              <span>{m.correct ? '✓ ' : '✗ '}Your answer: {m.yourAnswer || 'No answer'}</span>
              {!m.correct && <span>Correct answer: <b>{m.correctAnswer}</b></span>}
              <em>{m.why}</em>
              {!m.correct && m.lessons.map(x => <button key={x} type="button" className={s.ghostSm} onClick={() => go('lesson', x)}>Review Lesson {x}</button>)}
            </li>))}
          </ul>
        )}
      </div></section>
    )}

    {q && (
      <section className={s.wrap}>
        <div className={s.quizCard}>
          <p className={s.kicker}>Question {qi + 1} of {qs.length}</p>
          <div className={s.qbar}><span style={{ width: `${((qi + 1) / qs.length) * 100}%` }} /></div>
          <p className={s.quizQ}>{q.q}</p>
          {q.options.map(o => (
            <label key={o.id} className={`${s.opt} ${ans[q.id] === o.id ? s.optSel : ''}`}>
              <input type="radio" name={`q${q.id}`} checked={ans[q.id] === o.id} onChange={() => setAns(a => ({ ...a, [q.id]: o.id }))} /> {o.text}
            </label>
          ))}
          <div className={s.heroBtns}>
            <button className={s.ghost} disabled={qi === 0} onClick={() => setQi(qi - 1)}>Back</button>
            {last
              ? <button className={s.cta} disabled={busy || Object.keys(ans).length < qs.length} onClick={submit}>{busy ? 'Checking…' : 'Submit answers'}</button>
              : <button className={s.cta} disabled={!ans[q.id]} onClick={() => setQi(qi + 1)}>Next</button>}
          </div>
          {last && Object.keys(ans).length < qs.length && <p className={s.small}>Please answer every question before submitting (use Back to find the ones you skipped).</p>}
          {err && <p className={s.err}>{err}</p>}
        </div>
      </section>
    )}

    {!q && (
      <section className={s.wrap}>
        <div className={`${s.optCard} ${me.certificate ? s.optGold : ''}`}>
          <h3 className={s.h3}>Certificate of Completion</h3>
          {me.certificate ? (<>
            <p className={s.lead}>Your certificate is ready. Certificate ID: <b>{me.certificate.number}</b></p>
            <button className={s.cta} disabled={cb} onClick={() => downloadCertificate(setCb, setErr)}>{cb ? 'Preparing…' : 'Download certificate (PDF)'}</button>
          </>) : <p className={s.lead}>It becomes available as soon as both the Knowledge Assessment and the Speaking Assessment have been completed successfully.</p>}
        </div>
      </section>
    )}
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
