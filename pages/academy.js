import Head from 'next/head';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/Academy.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
/* Static files live directly in the public/ folder (no sub-folders).
   Change a name here if your file is called something else. */
const ASSET = {
  audio: (lessonId, key) => `/lesson-${lessonId}${lessonId === 4 ? '-proposal' : ''}-${key}.mp3`,   // e.g. public/lesson-5-guided.mp3 (lesson 4 has a new sentence: public/lesson-4-proposal-guided.mp3)
  cover: '/voice-control-cover.jpg',                              // public/voice-control-cover.jpg
  hero: '/sevil-velsha.png',                                      // public/sevil-velsha.png
  rina: '/Reha.jpeg',                                              // public/rina.jpg : the same still image as the Rina avatar (optional)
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

/* ═══════════ CURRICULUM (Voice Control Academy) ═══════════
   markup in texts:  *word* = stressed word   ↑ ↓ = pitch movement   | = pause
   rina = { intro, scenario, question, task, bullets?, after? }  (the student answers in his own words: no scripted answers) */

const yt = q => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;   // replace any of these with the exact video link if you like

const LESSONS = [
  { id: 1, title: 'The Power of a Pause', goal: 'Hear where one thought ends and give the next idea room.',
    learn: ['## Why British Theatre?',
      'What can Shakespearean actors teach you about succeeding in a job interview, delivering a presentation or leading a business meeting?',
      'They understand how to command attention through silence, pitch, rhythm and emphasis.',
      'These are the same vocal techniques you will master throughout this Academy.',
      '## The Power of a Pause',
      'A well-placed pause gives your listener time to absorb an idea, creates anticipation and helps you sound composed and confident.'],
    book: { text: 'In my book Voice Control, I explain how British stage actors use silence to command attention, and how you can do the same.',
      links: [{ label: 'Read “Why British Theatre?” →', sub: 'Voice Control · Introduction · Page 11', page: 11 }, { label: 'Read “Pausing” →', sub: 'Voice Control · Chapter 1 · Page 16', page: 16 }] },
    leader: { name: 'Brian Tracy', role: 'Author and International Speaker', text: 'Listen carefully to where Brian Tracy pauses and how long he remains silent. Notice how those moments of silence give greater significance to his words.', url: yt('Brian Tracy Public Speaking Tip The Power of the Pause'), caption: 'Public Speaking Tip: The Power of the Pause' },
    demo: { bad: 'I thought I’d missed my chance. Then the phone rang.', good: 'I thought I’d missed my *chance.* ↓ | Then the phone rang. ↓', note: 'Notice how a moment of silence creates anticipation. Your listener wants to know what happens next.' },
    tryIntro: 'Imagine you are standing in front of an audience, sharing the most important lesson of your career.',
    tryText: ['The biggest mistake I ever *made* | was believing I wasn’t good enough.'],
    tryTask: ['Pause deliberately after “made.” Hold the silence for one to two seconds before revealing the rest of your thought.', 'Now repeat the sentence without the pause. Notice how the emotional impact changes.', 'Silence gives your words weight.'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on the timing and duration of your pauses.',
      scenario: 'Imagine you are delivering the opening of a motivational speech.', question: 'What is one lesson you learned the hard way that you wish you had known earlier?',
      task: 'Answer in your own words. Build anticipation by pausing just before revealing your most important message.' },
    learned: 'Finish one thought, leave a brief beat, then say what comes next.' },

  { id: 2, title: 'How Pitch Changes Meaning', goal: 'Use a falling or rising ending to change how confident you sound.',
    learn: ['Pitch is how high or low your voice moves.',
      'The same words can sound uncertain or authoritative. Only the movement at the end changes: a rising ending invites reassurance, a falling ending communicates conviction.',
      'In a meeting, an interview or a negotiation, that small movement decides whether you sound hesitant or convincing.'],
    book: { text: 'In my book Voice Control, I explain how the movement of pitch shapes what your listener hears in your words.',
      links: [{ label: 'Read “Pitch” →', sub: 'Voice Control · Chapter 1 · Page 15', page: 15 }] },
    leader: { name: 'Julian Treasure', role: 'Sound and Communication Expert', text: 'Listen to how Julian changes the pitch of his voice. Notice how a rising ending can turn a statement into a question and completely change the listener’s interpretation.', url: yt('Julian Treasure How to Speak So That People Want to Listen TED'), caption: 'How to Speak So That People Want to Listen · TED' },
    demo: { bad: 'I believe we have the right *solution.* ↑', badSub: 'Uncertainty', badNote: 'Your voice rises, inviting reassurance.',
      good: 'I believe we have the right *solution.* ↓', goodSub: 'Confidence and authority', goodNote: 'Your voice falls, communicating conviction.', note: 'Notice how changing the direction of your pitch at the end can change how confident you sound.' },
    tryIntro: 'Imagine you are negotiating your salary with a potential employer.',
    tryText: ['“I believe my experience justifies a higher salary.” ↑', '“I believe my experience justifies a higher salary.” ↓'],
    tryTask: ['Say both versions aloud. Keep your pace and loudness consistent. Change only the direction of your pitch at the end.', 'Which version communicates greater conviction?'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on your intonation.',
      scenario: 'Imagine you are being interviewed for a leadership position.', question: 'Why do you believe you’re ready to take on a leadership role?',
      task: 'Answer in your own words. Use a controlled falling intonation at the end of your key statements to communicate confidence and conviction.' },
    learned: 'Pitch changes how your words are heard. A falling ending sounds convinced; a rising ending asks for reassurance.' },

  { id: 3, title: 'Stress the Word That Matters', goal: 'Use stress to direct attention to the detail that matters most.',
    learn: ['Stress can make a word stand out through pitch, duration and intensity.',
      'In plain words: pitch is how high or low your voice is, duration is how long you hold a word, and intensity is how strongly you say it.',
      'Choose the word that carries the information your listener needs, and give that word more weight than the words around it.'],
    book: { title: 'Explore the Science Behind Sentence Stress',
      text: 'In my book Voice Control, I demonstrate how subtle changes in pitch and intensity draw the listener’s attention to specific words and strengthen the persuasive power of speech.',
      note: 'Listen to Audio 4.4 and follow the diagram. The blue line represents pitch, and the green line represents intensity.',
      links: [{ label: 'Read “When Confidence Gets Specific” →', sub: 'Voice Control · Chapter 4 · Pages 76–77', page: 76 }] },
    leader: { name: 'Simon Sinek', role: 'Author and Leadership Expert', text: 'Listen carefully to how Simon emphasises WHAT and WHY. Notice how stressing two words creates a powerful contrast and makes his message memorable.', url: yt('Simon Sinek How great leaders inspire action TEDxPugetSound'), quote: '“People don’t buy WHAT you do. They buy WHY you do it.”', caption: 'Start With Why · TEDxPugetSound · 04:39' },
    demo: { bad: 'We increased revenue by thirty percent in six months.', badNote: 'The key achievement is lost through insufficient emphasis.',
      good: 'We increased revenue by *THIRTY PERCENT* in six months.', goodNote: 'Emphasise the magnitude of your achievement.', note: 'Notice how emphasising the key achievement directs your listener’s attention to the information you want them to remember.' },
    tryIntro: 'Imagine you are presenting your team’s achievements to senior management.',
    tryText: ['We completed the project *THREE WEEKS* ahead of schedule.'],
    tryTask: ['Make the time saved stand out through changes in pitch, duration and intensity.'],
    rina: { intro: 'Rina will provide feedback on your use of sentence stress and emphasis.',
      scenario: 'Imagine you are attending a job interview.', question: 'What is your greatest professional achievement, and what made it particularly significant?',
      task: 'Answer in your own words. Identify the most important information you want the interviewer to remember and give it greater vocal prominence.' },
    learned: 'Moving the stress changes which part of the message the listener pays attention to.' },

  { id: 4, title: 'Pace and Rhythm', goal: 'Keep related words together so the listener can follow your thoughts.',
    learn: ['Pace is how quickly you speak. Rhythm shapes how phrases flow and how listeners hear their boundaries.',
      'Speaking in thought groups, a few words that belong together, makes your message easy to follow.',
      'Then say it faster while keeping clarity. Speed tests whether your articulation holds under pressure.'],
    book: { text: 'In my book Voice Control, I explain how pace and rhythm give your thoughts shape, and how to practise them like an actor.',
      links: [{ label: 'Read “Rehearsal Room Exercises” →', sub: 'Voice Control · Chapter 10 · Page 210', page: 210 }] },
    leader: { name: 'Denzel Washington', role: 'Academy Award-Winning Actor and Director', text: 'Listen to how Denzel Washington varies his speaking pace, stretches important words and uses pauses to create a powerful rhythm. Notice when he speeds up, when he slows down and how these changes hold your attention.', url: yt('Denzel Washington Fall Forward University of Pennsylvania commencement 2011'), caption: 'Fall Forward · University of Pennsylvania, 2011' },
    demo: { bad: 'We reviewed the proposal, discussed the risks and agreed on the next steps.', good: 'We reviewed the proposal | discussed the risks | and agreed on the next steps.', note: 'Notice how grouping related words creates a clear, natural rhythm.' },
    tryIntro: 'Imagine you are opening a business presentation.',
    tryText: ['Today, I’ll explain our strategy | share our latest results | and outline our priorities for next year.'],
    tryTask: ['Keep the words within each thought group connected. Pause briefly between groups and maintain a natural flow.'],
    rina: { intro: 'Rina will provide immediate feedback on your pace, rhythm and pauses.',
      scenario: 'Imagine you are attending a job interview.', question: 'How do you approach a challenging project?',
      task: 'Answer in your own words. Organise your thoughts into meaningful groups, maintain a natural rhythm and pause briefly between ideas.' },
    learned: 'Speak at a comfortable pace and organise your ideas into groups the listener can follow.' },

  { id: 5, title: 'Express Genuine Joy', goal: 'Use a wider pitch range and a brighter tone to express genuine joy.',
    learn: ['Imagine that something you have been dreaming about for years is finally happening. Joy is not only in the words. It is heard in a wider pitch range, an expressive rhythm, meaningful emphasis and a brighter tone of voice.',
      'In plain words: a wider pitch range means your voice travels higher and lower than usual, instead of staying on one note.',
      'Can you hear the smile in your own voice?'],
    book: { title: 'Explore the Science Behind Joy', noSig: true, text: 'Discover how small changes in your voice create warmth, sincerity and genuine emotional connection.',
      note: 'Listen to the audio and follow the diagram to see how the voice changes. The blue line represents pitch, and the green line represents intensity.',
      links: [{ label: 'Read “Joy: Projecting Radiance” →', sub: 'Voice Control · Chapter 2 · Pages 28–30', page: 28 }] },
    leader: { name: 'Oprah Winfrey', role: 'Media Entrepreneur and Philanthropist', text: 'Listen to the opening of Oprah’s speech. Notice how changes in pitch, vocal brightness and expressive rhythm convey genuine joy and create an emotional connection with her audience. Can you hear the smile in her voice?', url: yt('Oprah Winfrey Harvard commencement address 2013'), caption: 'Commencement Address · Harvard University, 2013' },
    demo: { bad: 'I’ve been waiting for this moment for so long, and I can’t believe it’s finally happening!', good: 'I’ve been *waiting* ↑ for this moment for *so long* ↑ | and I can’t *believe* ↑ it’s *finally happening* ↓!', note: 'Listen to the wider pitch range, the short pause and the brighter tone.' },
    tryIntro: 'Imagine your team has just achieved something extraordinary after months of hard work.',
    tryText: ['“We did it! After all those months of hard work, we finally made it!”'],
    tryTask: ['Let your voice rise naturally on “We did it!” Pause briefly, then allow warmth and excitement to build towards “finally made it!”'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on how naturally you express joy.',
      scenario: 'Think of a moment in your life when you received wonderful news.', question: 'Can you tell me about a moment when something you had been hoping for finally came true?',
      task: 'Share your experience in your own words. Allow your pitch to vary naturally and let your voice reflect the joy you felt at that moment.' },
    learned: 'You learned how to express genuine joy through a wider pitch range, expressive rhythm, meaningful emphasis and a brighter tone of voice.' },

  { id: 6, title: 'Show Enthusiasm with Control', goal: 'Focus vocal energy on one detail and keep the rest easy to follow.',
    learn: ['Have you ever listened to someone speak about an idea with such enthusiasm that you wanted to become part of it?',
      'That is the power of vocal enthusiasm. Enthusiasm is different from joy: it communicates energy, conviction and excitement about an idea or an opportunity.',
      'When you are genuinely enthusiastic, your pitch range expands, your voice gains energy, and certain words stand out through changes in pitch, intensity and duration.',
      'The secret is knowing **where to concentrate that energy**. Too much can sound exaggerated. Too little can leave your audience indifferent.',
      'In this lesson, I will show you how to express enthusiasm naturally and inspire others to share your excitement.'],
    book: { text: 'If you are curious about the science behind vocal enthusiasm, I explore it in greater depth in my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 3 · “Enthusiasm: Theatrical Energy” · Pages 44–45', page: 44 }] },
    leader: { name: 'Brendon Burchard', role: 'Author and High Performance Coach', text: 'Listen to how Brendon communicates enthusiasm through changes in pitch, tempo and vocal intensity. Notice how he directs his energy towards the words he wants his audience to remember.', url: yt('Brendon Burchard How to Generate Energy in Your Life'), caption: 'How to Generate Energy in Your Life' },
    demo: { bad: 'We’ve finally completed the project, and I can’t wait to show you what we’ve achieved!', good: 'We’ve *finally* ↑ completed the project | and I can’t *wait* ↑ to show you what we’ve achieved ↓!', note: 'Listen to how the speaker builds enthusiasm through changes in pitch, emphasis and rhythm. Notice the short pause before sharing the excitement of the result.' },
    tryIntro: 'Imagine you are introducing a breakthrough innovation to potential investors.',
    tryText: ['“What *excites me most* about this technology is its *potential* to change *millions of lives.*”'],
    tryTask: ['Build energy on “excites me most,” slightly increase your pitch on “potential,” and deliver “millions of lives” with controlled intensity and conviction.', 'Maintain a natural pace. Avoid excessive volume.'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on your pitch, rhythm and vocal energy.',
      scenario: 'Imagine you have an opportunity to present an idea you genuinely believe in.', question: 'What is one idea or project you are passionate about, and why should others be excited about it?',
      task: 'Answer in your own words. Communicate your enthusiasm through purposeful changes in pitch, rhythm and intensity while maintaining clarity and control.' },
    learned: 'Put your energy on the detail that excites you and keep the rest easy to follow.' },

  { id: 7, title: 'Sound Calm and Confident', goal: 'Use a measured tempo, a deliberate pause and a firm ending to sound composed under pressure.',
    learn: ['Have you ever noticed how some people remain calm and convincing even when everyone around them is under pressure?',
      'Their voice is steady. They take their time. They allow themselves to pause.',
      'Confidence is often heard in the way you finish your sentence. A controlled fall in pitch (your voice settling downwards at the end), combined with a measured pace and deliberate pauses, can communicate certainty and authority.',
      'In this lesson, I will show you how to sound composed even when you feel nervous.'],
    book: { text: 'Curious about the science behind vocal confidence? Explore my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 4 · “Confidence: Stage Presence” · Page 68', page: 68 }] },
    leader: { name: 'Christine Lagarde', role: 'President of the European Central Bank', text: 'Observe how Christine Lagarde responds to challenging questions during a press conference. Pay particular attention to her pauses before answering, her controlled speaking tempo, her pitch movements and sentence endings, and her ability to maintain composure under pressure. As you listen, ask yourself: What makes her sound so confident?', url: 'https://www.youtube.com/watch?v=yc_zOgQOfVw', caption: 'Source: European Central Bank · April 11, 2024' },
    demo: { intro: 'Situation: your decision is being challenged during an important meeting.', bad: 'Our decision is based on facts, and we are prepared to stand by it. ↑', badNote: 'Rushed, hesitant, uncertain ending.',
      good: 'Our decision is based on facts ↓ | and we are prepared to stand by it ↓.', goodNote: 'Measured tempo, deliberate pause, firm falling intonation.',
      note: 'Notice how the speaker maintains authority without raising their voice. The deliberate pause gives weight to the argument, while the falling intonation communicates conviction.' },
    tryIntro: 'Imagine a client is pressuring you to accept unreasonable conditions.',
    tryText: ['“I understand your concerns ↓ | but I cannot agree to those terms ↓.”'],
    tryTask: ['Maintain a measured pace. Pause briefly after “concerns” and finish with firm, falling intonation. Remain calm and respectful without sounding apologetic or aggressive.'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on your pace, pauses and intonation.',
      scenario: 'Imagine you are in a job interview. The interviewer questions your qualifications for the position.', question: 'Other candidates have more experience than you. Why should we choose you?',
      task: 'Respond in your own words. Take a moment before answering, maintain a steady pace and finish your statements with confident, falling intonation.' },
    learned: 'A measured tempo, a deliberate pause and a firm falling ending communicate calm authority, even when someone challenges you.' },

  { id: 8, title: 'Hold Attention When You Speak', goal: 'Use pauses, pitch and emphasis to hold your audience’s attention.',
    learn: ['Why can some speakers hold an audience’s attention for hours?',
      'The secret lies in strategic pauses, pitch variation and emphasis. Give each idea room to breathe and create anticipation for what comes next.'],
    book: { text: 'Explore my analysis of Steve Jobs in my book, Voice Control.',
      links: [{ label: 'Explore Voice Control →', sub: 'Voice Control · Chapter 11 · Pages 260–263', page: 260 }] },
    leader: { name: 'Steve Jobs', role: 'Stanford, 2005', text: 'Listen to how Steve Jobs uses pauses and emphasis to build curiosity and hold his audience’s attention.', url: 'https://www.youtube.com/watch?v=Hd_ptbiPoXM', caption: 'Stanford Commencement Address · 2005' },
    demo: { bad: 'Today, we are introducing a revolutionary technology that will change the way people communicate.', good: 'Today, ↑ | we are introducing a *revolutionary technology* ↑ | that will change the way people communicate ↓.', note: 'Notice how the speaker uses strategic pauses, pitch variation and emphasis to build anticipation and hold the audience’s attention.' },
    tryIntro: 'Imagine you are sharing your entrepreneurial journey with an audience.',
    tryText: ['“At twenty-five, I lost my job. ↓ | Six months later, I started my own company. ↓ | Today, we employ *a thousand people.* ↓”'],
    tryTask: ['Begin with a measured, serious tone. Pause after each turning point. Build energy towards the final statement and emphasise “a thousand people.”', 'Three ideas. Two strategic pauses. One memorable story.'],
    rina: { intro: 'Rina listens to your delivery and provides immediate feedback on your ability to maintain your listener’s attention.',
      scenario: 'Imagine you have been invited to speak at a conference.', question: 'Can you tell me about a turning point in your life that changed the direction of your career?',
      task: 'Tell your story in your own words. Structure it around three moments:', bullets: ['The challenge you faced.', 'The decision you made.', 'The result that followed.'],
      after: 'Use strategic pauses, changes in pitch and deliberate emphasis to keep your listener engaged.' },
    learned: 'Give each idea room and make the takeaway audible.' },

  { id: 9, title: 'It’s Your Time to Speak', goal: 'Bring everything together in your own words.', final: true,
    learn: [], demo: { bad: '', good: '', note: '' }, tryText: [], tryTask: [],
    rina: { intro: 'Imagine you have been invited to speak at an international conference. You have 60 seconds to answer one question. Speak from your own experience, express your ideas freely and make your audience care. Rina will ask you one follow-up question and evaluate your delivery.',
      question: 'If you could change one thing about the world, what would it be, and why?' },
    learned: '' },
];

const INCLUDED = ['All nine interactive lessons.', 'Live practice and feedback with Rina.', 'Complimentary Voice Control book ($39 value).', 'Direct access to Sevil Velsha via WhatsApp.', 'Final assessment and certificate of completion.'];
const WHATSAPP = process.env.NEXT_PUBLIC_SEVIL_WHATSAPP || '17786366633';   // digits only, with country code
const RINA_DEMO = process.env.NEXT_PUBLIC_RINA_DEMO_URL || '/rina-demo.mp4';   // the prerecorded "Watch Rina in Action" video (public/rina-demo.mp4)

const CORE = LESSONS;
const STEPS = ['Learn', 'Watch and Listen', 'Practise Independently', 'Practise with Your AI Coach, Rina', 'Complete the Lesson'];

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
   Each clip is looked up as a static file first (public/lesson-N-flat.mp3, public/lesson-N-guided.mp3). If that file is missing the page asks
   the server (/academy/demo/N/flat.mp3), which serves or creates-and-caches the recording. Replaying never costs anything. */
const SERVER_ONLY_AUDIO = new Set([7]);   // lesson 7: always the server's recording (matches the text word for word)
function useDemoAudio(lessonId, onFirst, onBoth) {
  const audio = useRef(null);
  const heard = useRef({});
  const src = useRef({});
  const [playing, setPlaying] = useState(null);
  const [missing, setMissing] = useState({});
  const apiUrl = key => `${API}/academy/demo/${lessonId}/${key}.mp3`;
  useEffect(() => {
    let dead = false;
    heard.current = {};
    ['flat', 'guided'].forEach(key => {
      if (SERVER_ONLY_AUDIO.has(lessonId)) { src.current[key] = apiUrl(key); return; }
      const st = ASSET.audio(lessonId, key);
      src.current[key] = st;
      fetch(st, { method: 'HEAD' })
        .then(r => { if (!dead && !(r.ok && /audio|octet/i.test(r.headers.get('content-type') || ''))) src.current[key] = apiUrl(key); })
        .catch(() => { if (!dead) src.current[key] = apiUrl(key); });
    });
    return () => { dead = true; try { audio.current?.pause(); } catch { /* ignore */ } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);
  const toggle = (key) => {
    if (!audio.current) audio.current = new Audio();
    const a = audio.current;
    if (playing === key) { a.pause(); setPlaying(null); return; }
    a.pause();
    a.onended = () => setPlaying(p => (p === key ? null : p));
    a.onerror = null;
    setMissing(m => ({ ...m, [key]: false }));
    setPlaying(key);
    const ok = () => {
      if (!Object.keys(heard.current).length) onFirst();
      heard.current[key] = true;
      if (heard.current.flat && heard.current.guided) onBoth();
    };
    const fail = () => { setPlaying(null); setMissing(m => ({ ...m, [key]: true })); };
    const tryUrl = (url, more) => {
      a.src = url; a.currentTime = 0;
      const p = a.play();
      (p && p.then ? p : Promise.resolve()).then(ok).catch(() => { if (more) tryUrl(more); else fail(); });
    };
    const first = src.current[key] || (SERVER_ONLY_AUDIO.has(lessonId) ? apiUrl(key) : ASSET.audio(lessonId, key));
    tryUrl(first, first === apiUrl(key) ? null : apiUrl(key));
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

function Nav({ go, authed, me, onLogin, onSignOut }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = e => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const esc = e => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const paid = !!me?.access?.paid;
  return (
    <nav className={s.nav}>
      <div className={s.navInner}>
        <a className={s.navLogo} href="/academy" onClick={e => { e.preventDefault(); go('landing'); }}>Voice Control<br /><span>Academy</span></a>
        {authed ? (
          <div className={s.navAuth} ref={box}>
            <a className={s.navLink} href="/academy#learn" onClick={e => { e.preventDefault(); setOpen(false); go('learn'); }}>My Learning</a>
            <button type="button" className={s.navRight} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(o => !o)}>My Account ▾</button>
            {open && (
              <div className={s.acctMenu} role="menu">
                <p className={s.acctLabel}>Registered name</p><p className={s.acctVal}>{me?.user?.name || '…'}</p>
                <p className={s.acctLabel}>Email address</p><p className={s.acctVal}>{me?.user?.email || '…'}</p>
                <p className={s.acctLabel}>Access</p><p className={s.acctVal}>{me ? (paid ? 'Full Access' : 'Free') : '…'}</p>
                <button type="button" className={s.acctOut} role="menuitem" onClick={() => { setOpen(false); onSignOut(); }}>Sign Out</button>
              </div>
            )}
          </div>
        ) : <a className={s.navRight} href="/login?next=%2Facademy" onClick={e => { e.preventDefault(); onLogin(); }}>Student Login</a>}
      </div>
    </nav>
  );
}

/* Registration: name + email only. A visitor already signed in (for example through SAYIT) is recognised and may continue or switch account. */
function RegisterModal({ me, onClose, onDone, onSwitch, onSignin }) {
  const has = typeof window !== 'undefined' && !!localStorage.getItem('token');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [exists, setExists] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(e) {
    e.preventDefault(); if (busy) return;
    setErr(''); setExists(false);
    if (!name.trim()) { setErr('Please enter your first name.'); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.trim())) { setErr('Please enter a valid email address.'); return; }
    setBusy(true);
    try {
      localStorage.removeItem('token');
      const r = await api('register', { method: 'POST', body: { name: name.trim(), email: email.trim() } });
      localStorage.setItem('token', r.access_token);
      onDone();
    } catch (x) {
      if (x instanceof ApiError && x.code === 'exists') setExists(true);
      else if (x instanceof ApiError && x.code === 'too_many') setErr('Too many attempts. Please try again in a little while.');
      else setErr('We could not create your account just now. Please try again.');
    }
    setBusy(false);
  }
  async function link() {
    setBusy(true);
    try { await api('signin-link', { method: 'POST', body: { email: email.trim() } }); setSent(true); } catch { setErr('We could not send the link. Please try again.'); }
    setBusy(false);
  }
  return (
    <div className={s.modal} role="dialog" aria-modal="true" aria-label="Join Voice Control Academy" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={s.regBox}>
        <button type="button" className={s.modalX} aria-label="Close" onClick={onClose}>×</button>
        <h2 className={s.regH}>Welcome to Voice Control Academy</h2>
        {has && me?.user?.email ? (<>
          <p className={s.lead}>You are signed in as</p>
          <p className={s.regWho}>{me.user.name}<br /><span>{me.user.email}</span></p>
          <button type="button" className={s.cta} onClick={onDone}>Continue as {String(me.user.name).split(' ')[0]}</button>
          <p className={s.regAlt}><button type="button" className={s.linkBtn} onClick={onSwitch}>Switch account</button></p>
        </>) : (<>
          <p className={s.lead}>Enter your details to start your first lesson free.</p>
          <form onSubmit={submit} className={s.regForm} noValidate>
            <input className={s.regInput} type="text" autoComplete="given-name" placeholder="First name" aria-label="First name" value={name} onChange={e => setName(e.target.value)} maxLength={60} />
            <input className={s.regInput} type="email" autoComplete="email" placeholder="Email address" aria-label="Email address" value={email} onChange={e => setEmail(e.target.value)} />
            <button type="submit" className={s.cta} disabled={busy}>{busy ? 'Please wait…' : 'Start My Free Lesson'}</button>
          </form>
          {err && <p className={s.err}>{err}</p>}
          {exists && !sent && <p className={s.err}>This email is already registered. <button type="button" className={s.linkBtn} onClick={onSignin}>Sign in</button> or <button type="button" className={s.linkBtn} onClick={link}>email me a sign-in link</button>.</p>}
          {sent && <p className={s.done}>Done. Check your inbox (and spam folder) for your sign-in link.</p>}
          <p className={s.regAlt}>Already have an account? <button type="button" className={s.linkBtn} onClick={onSignin}>Sign in</button></p>
        </>)}
      </div>
    </div>
  );
}

function Footer() {
  const y = new Date().getFullYear();
  return (
    <footer className={s.footer}>
      <p>© {y > 2026 ? `2026–${y}` : '2026'} Voice Control Academy</p>
      <p className={s.footSmall}>Based on Voice Control by Sevil Velsha</p>
      <p className={s.footLinks}><a href="/">Voice Control AI</a><span aria-hidden="true">·</span><a href="https://sayitai.tech" target="_blank" rel="noopener noreferrer">SAYIT</a></p>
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
      {WAVE.map((h, k) => <rect key={k} x={k * 10 + 2.5} y={80 - h / 2} width="2" height={h} rx="1" fill="url(#wg)" opacity={0.12 + 0.24 * (h / 130)} />)}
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

function Landing({ onFree, onUnlock, busy, err, paid }) {
  const items = [
    ['01', '9 Professional Video Lessons', 'Master pitch, tempo, rhythm, pauses, emphasis and emotional expression through a structured, research-based training program.'],
    ['02', '18 Interactive AI Coaching Sessions', 'Practise what you learn with your AI voice coach. Receive personalized feedback and discover exactly what to improve.'],
    ['03', 'Voice Control Book — FREE', 'Receive your complimentary copy of Voice Control: Speak with Confidence, Influence, and Authority, featuring scientific diagrams and over 70 audio demonstrations.', '$39 value included'],
    ['04', 'Direct Access to the Author & Founder', 'Ask Sevil Velsha questions about your training directly through WhatsApp. Receive personal guidance from the researcher behind the methodology.'],
    ['05', 'Lifetime Access', 'Revisit all nine lessons and educational materials whenever you need to refresh your skills.'],
  ];
  const checks = ['9 professional video lessons', '18 AI coaching sessions', 'Personalized voice feedback', 'Complimentary $39 book', 'Direct WhatsApp access to the author & founder', 'Lifetime access to learning materials'];
  return (<>
    <section className={s.hero}>
      <div className={s.heroGlow} />
      <div className={s.heroGrid}>
        <div className={s.heroText}>
          <p className={s.heroEyebrow}>VOICE CONTROL ACADEMY</p>
          <h1 className={s.heroH1}>Speak with Confidence,<em>Influence and Authority.</em></h1>
          <p className={s.heroLead}>8 Years of Scientific Research. 9 Practical Lessons.</p>
          <p className={s.heroSub}>Developed by Sevil Velsha, phonetic researcher, author of Voice Control and founder of SAYIT.</p>
          <p className={s.heroSub}>Learn to eliminate monotonous delivery, control nervous speech, hold attention and communicate with confidence in meetings, presentations and everyday conversations.</p>
          <div className={s.heroBtns}>
            <button className={s.heroCta} onClick={onFree}>{paid ? 'Continue Learning' : 'Start Your Free Lesson'}</button>
          </div>
          {!paid && <p className={s.small}>No credit card required.</p>}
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
      <h2 className={s.h2}>What’s Included in Your Academy Access</h2>
      <div className={s.curGrid}>
        {items.map(([n, t, d, extra], i) => (
          <article key={n} className={s.curCard} style={{ '--i': i }}>
            <span className={s.curNo}>{n}</span>
            <h3>{t}</h3>
            {extra && <p className={s.valueTag}>{extra}</p>}
            <p>{d}</p>
          </article>
        ))}
      </div>
    </section>

    {!paid && (
      <section id="investment" className={s.wrap}>
        <div className={`${s.optCard} ${s.optGold} ${s.invest}`}>
          <p className={s.kicker}>YOUR INVESTMENT</p>
          <p className={s.price}>$69 <span>USD</span></p>
          <p className={s.lead}>One-time payment. No subscription.</p>
          <ul className={s.ticks}>{checks.map(c => <li key={c}>{c}</li>)}</ul>
          <div className={s.heroBtns}>
            <button className={s.cta} disabled={busy} onClick={onUnlock}>{busy ? 'Opening secure payment…' : 'Unlock Full Academy — $69'}</button>
          </div>
          <p className={s.small}>AI coaching sessions are valid for 90 days.</p>
          <div className={s.heroBtns}><button className={s.ghost} onClick={onFree}>Try Lesson 1 Free</button></div>
          {err && <p className={s.err}>{err}</p>}
        </div>
      </section>
    )}

    <section className={s.wrap}>
      <div className={s.closing}>
        <p>Eight years of scientific research.</p>
        <p>The expertise of an author.</p>
        <p>The power of AI.</p>
        <p className={s.closingEm}>All dedicated to developing your voice.</p>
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

function Dashboard({ me, go, pay }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const first = (me.user.name || '').split(' ')[0];
  const paid = me.access?.paid;
  const done = me.coreDone, pct = Math.round((done / CORE.length) * 100);
  const L = me.lessons;
  const current = CORE.find(l => !L[l.id].locked && L[l.id].status === 'in_progress') || CORE.find(l => !L[l.id].locked && L[l.id].status !== 'completed') || CORE.find(l => !L[l.id].locked) || CORE[0];
  const A = me.assessment || {};
  const ach = [
    ['First lesson completed', done >= 1], ['Halfway there', done >= 5], ['Knowledge quiz passed', !!A.quizPassed], ['Speaking assessment passed', !!A.speakingPassed],
    ['Certificate earned', !!me.certificate],
  ];
  const fb = me.lastFeedback;
  const until = me.access?.coachingUntil ? new Date(me.access.coachingUntil).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  return (<>
    <section className={s.dashHero}>
      <div className={s.dashText}>
        <p className={s.eyebrow}>MY LEARNING</p>
        <h1 className={s.h1s}>Welcome, {first}</h1>
        <p className={s.lead}>{!paid ? 'Lesson 1 is free. Unlock the full Academy whenever you are ready.' : done === 9 ? 'You have completed the programme.' : `${done} of ${CORE.length} lessons completed. ${CORE.length - done} remaining.`}</p>
        {paid && until && !me.access.coachingExpired && <p className={s.small}>Live practice with Rina is available until {until}. Your lessons stay open for life.</p>}
        {paid && me.access.coachingExpired && <p className={s.warn}>Your 90 days of live practice with Rina have ended. Your lessons stay open for life.</p>}
        <div className={s.heroBtns}>
          <button className={s.cta} onClick={() => go('lesson', current.id)}>{done === 0 && current.id === 1 && L[1].status === 'not_started' ? (paid ? 'Start Learning' : 'Start Lesson 1 Free') : done === 9 ? 'Review lessons' : 'Continue Learning'}</button>
          {paid && <button className={s.ghost} onClick={() => go('assessment')}>Final assessment</button>}
        </div>
      </div>
      <Ring pct={pct} />
    </section>

    {!paid && (
      <section className={s.wrap}>
        <div className={`${s.optCard} ${s.optGold}`}>
          <h3 className={s.h3}>Unlock Full Academy Access</h3>
          <UnlockCard onUnlock={pay.start} busy={pay.busy} err={pay.err} />
        </div>
      </section>
    )}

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
            <article key={l.id} className={`${s.lcard} ${s[`st_${st.status}`]} ${current.id === l.id && st.status !== 'completed' && !st.locked ? s.lcardCur : ''}`} style={{ '--i': i }}>
              <div className={s.lcardTop}><span className={s.lno}>{String(l.id).padStart(2, '0')}</span><span className={s.badge}>{st.locked ? 'Full access' : l.id === 1 && !paid ? 'Free' : STATUS[st.status]}</span></div>
              <h3>{l.title}</h3>
              <p>{l.goal}</p>
              <div className={s.lbar}><span style={{ width: st.locked ? '0%' : st.status === 'completed' ? '100%' : st.practised ? '66%' : st.watched ? '40%' : st.status === 'in_progress' ? '15%' : '0%' }} /></div>
              <button className={st.status === 'completed' || st.locked ? s.ghost : s.cta} onClick={() => go('lesson', l.id)}>{st.locked ? 'Unlock' : BTN[st.status]}</button>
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
          </>) : <><p className={s.lead}>{paid ? 'Pass the final assessment, a knowledge quiz and a spoken assessment, whenever you feel ready. Your certificate is created automatically.' : 'The final assessment and your certificate of completion are part of the full Academy.'}</p>
            {paid && <button className={s.cta} onClick={() => go('assessment')}>Go to the final assessment</button>}</>}
          {err && <p className={s.err}>{err}</p>}
        </div>
      </div>
    </section>
  </>);
}

/* ═══════════ LIVE PRACTICE WITH RINA ═══════════ */
const ERR = {
  session_active: 'Rina is still being set up. Please wait a few seconds.',
  no_attempts: 'You have used all practice attempts for this lesson.', payment_required: 'Live practice with Rina is part of the full Academy.', coaching_expired: 'Your 90 days of live practice with Rina have ended. Your lessons stay open for life.', avatar_unavailable: 'Rina could not connect just now. Your attempt was not used. Please try again in a minute.',
};
const RUBRIC = [['pitch', 'Intonation and pitch variation'], ['tempo', 'Tempo and rhythm'], ['pauses', 'Pauses and emphasis'], ['emotion', 'Emotional expression'], ['clarity', 'Confidence and clarity']];

/* ── book (opens the PDF in a new tab at the right page). Free students get ONLY the Lesson 1 excerpt: the server decides. ── */
async function openBook(printedPage, setErr) {
  const w = window.open('', '_blank');   // opened first, so popup blockers allow it
  try {
    const r = await api(`book-link?page=${printedPage || 0}`);
    const url = `${API}${r.url}#page=${r.page || 1}`;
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
      <h3 className={s.bookH}>{book.title || 'Want to explore this further?'}</h3>
      <p className={s.bookText}>{book.text}</p>
      {!book.noSig && <p className={s.bookSig}>— Sevil Velsha</p>}
      {book.note && <p className={s.bookText}>{book.note}</p>}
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

/* "You're not learning alone." Same text in all nine lessons. Support = AI assistant (a person by email); Sevil = WhatsApp (no second chat box). */
function SupportBlock({ me }) {
  const [chat, setChat] = useState(false);
  const first = (me.user.name || '').split(' ')[0] || 'there';
  return (<>
    <div className={s.support}>
      <h2 className={s.supportH}>You’re not learning alone.</h2>
      <div className={s.supportGrid}>
        <div>
          <p className={s.supportT}>Technical Support</p>
          <p>Having trouble with your microphone, account or lesson access?</p>
          <button type="button" className={s.supportBtn} onClick={() => setChat(true)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zm16 0h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-5 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>Contact Support
          </button>
        </div>
        <div className={s.supportDiv}>
          <p className={s.supportT}>Ask the Author</p>
          <p>Have a question? Message Sevil</p>
          <a className={s.supportBtn} href={`https://wa.me/${WHATSAPP}`} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M9 8.5c.3 2.8 3.2 5.7 6 6l1.2-1.3-2.1-1-.9.8c-.9-.3-2-1.4-2.3-2.3l.8-.9-1-2.1z" fill="currentColor" /></svg>Sevil Velsha
          </a>
          <span className={s.supportSub}>Intonation Researcher &amp; Author of Voice Control</span>
        </div>
      </div>
    </div>
    {chat && <ChatWidget key="support" mode="support" first={first} onClose={() => setChat(false)} />}
  </>);
}

function RinaAvatar({ size = 72 }) {
  const [ok, setOk] = useState(true);
  return ok
    ? <img className={s.rinaImg} style={{ width: size, height: size }} src={ASSET.rina} alt="Rina, your AI voice coach" onError={() => setOk(false)} />
    : <span className={s.rinaImg} style={{ width: size, height: size }} aria-hidden="true">R</span>;
}

/* What Rina will ask: the scenario, the question and the task. No scripted answers. */
function RinaBrief({ rina }) {
  return (<>
    {rina.scenario && <><p className={s.exLabel}>Your speaking challenge</p><p className={s.prose}>{rina.scenario}</p></>}
    <p className={s.exLabel}>Rina asks</p>
    <p className={s.say}>“{rina.question}”</p>
    {rina.task && <><p className={s.exLabel}>Your task</p><p className={s.prose}>{rina.task}</p></>}
    {rina.bullets && <ul className={s.taskList}>{rina.bullets.map(b => <li key={b}>{b}</li>)}</ul>}
    {rina.after && <p className={s.prose}>{rina.after}</p>}
  </>);
}

/* beside Rina while the session is live (question + task stay on screen) */
function ScenarioPanel({ lesson }) {
  const r = lesson.rina;
  return (
    <aside className={`${s.exercise} ${s.exerciseLive}`} aria-label="Your speaking challenge">
      <p className={s.kicker}>{lesson.final ? 'YOUR ASSESSMENT QUESTION' : 'YOUR SPEAKING CHALLENGE'}</p>
      <p className={s.exTitle}>{lesson.title}</p>
      {r.scenario && <p className={s.exScen}>{r.scenario}</p>}
      <p className={s.exText}>“{r.question}”</p>
      {r.task && <p className={s.exScen}>{r.task}</p>}
      {r.bullets && <ul className={s.exRubric}>{r.bullets.map(b => <li key={b}>{b}</li>)}</ul>}
      {lesson.final && <><p className={s.exLabel}>What will be assessed</p><ul className={s.exRubric}>{RUBRIC.map(([k, tx]) => <li key={k}>{tx}</li>)}</ul></>}
    </aside>
  );
}

/* The same offer everywhere it is needed. */
function UnlockCard({ onUnlock, busy, err }) {
  return (
    <div className={s.unlock}>
      <p className={s.unlockH}>Your full access includes:</p>
      <ul className={s.ticks}>{INCLUDED.map(t => <li key={t}>{t}</li>)}</ul>
      <button type="button" className={s.cta} disabled={busy} onClick={onUnlock}>{busy ? 'Opening secure payment…' : 'Unlock Full Academy Access — $69'}</button>
      <p className={s.small}>One-time payment. No subscription. Lifetime access to the lessons.</p>
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

/* Lesson 1, free students: Rina stays visible, but the live session is for paying students only (and never starts a paid Tavus session). */
function RinaFree({ lesson, pay }) {
  const [demo, setDemo] = useState(false);
  const [bad, setBad] = useState(false);
  return (
    <div className={s.rinaCard}>
      <div className={s.rinaHead}>
        <RinaAvatar />
        <div>
          <h3 className={s.h3}>Meet Rina, Your AI Voice Coach</h3>
          <p className={s.prose}>You have learned the technique. Now discover how effectively you apply it.</p>
          <p className={s.prose}>Rina listens to your delivery, analyses your voice and provides immediate spoken feedback to help you improve.</p>
        </div>
      </div>
      <RinaBrief rina={lesson.rina} />
      <div className={s.heroBtns}>
        <button type="button" className={s.ghost} onClick={() => { setBad(false); setDemo(true); }}>Watch Rina in Action</button>
      </div>
      <p className={s.small}>Prerecorded demonstration. Experience a demonstration of a live coaching session.</p>
      <UnlockCard onUnlock={pay.start} busy={pay.busy} err={pay.err} />
      {demo && (
        <div className={s.modal} role="dialog" aria-label="Rina in action" onClick={() => setDemo(false)}>
          <div className={s.modalBox} onClick={e => e.stopPropagation()}>
            <button type="button" className={s.modalX} onClick={() => setDemo(false)} aria-label="Close">×</button>
            {bad
              ? <p className={s.lead}>The demonstration is being added. Please try again soon.</p>
              : <video className={s.modalVideo} src={RINA_DEMO} controls autoPlay playsInline onError={() => setBad(true)} />}
          </div>
        </div>
      )}
    </div>
  );
}

function Practice({ lesson, st, me, refresh, go, nextLesson }) {
  /* idle -> connecting (Rina is joining, clock NOT running) -> live (clock runs) -> ending -> summary | recover.
     The coaching window is a full-screen panel, so Rina is always in view and the page never scrolls. An attempt is used only when Rina really took part. */
  const [phase, setPhase] = useState('idle');
  const [sess, setSess] = useState(null);
  const [left, setLeft] = useState(0);
  const [slow, setSlow] = useState(false);
  const [out, setOut] = useState(null);
  const [msg, setMsg] = useState('');
  const ref = useRef({});
  const runId = useRef(0);
  const [busy, setBusy] = useState(false);
  const [dlErr, setDlErr] = useState('');
  const attemptsLeft = st.sessionsMax - st.sessionsUsed;
  const minWords = me.access?.minWords || 8;
  const minSec = me.access?.minSeconds || 45;
  const open = phase !== 'idle';

  const poll = useCallback(async sid => {
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, i ? 3500 : 1200));
      if (ref.current.sid !== sid) return;
      try {
        const r = await api(`session/status?id=${sid}`);
        if (r.summary) { setOut(r); setPhase('summary'); refresh(); return; }
      } catch { /* keep polling */ }
    }
    if (ref.current.sid === sid) setPhase('recover');
  }, [refresh]);

  const end = useCallback(() => {
    const sid = ref.current.sid;
    if (!sid || ref.current.ending) return;
    ref.current.ending = true; setPhase('ending');            // the video disappears at once: no exit screen, no extra click
    api('session/end', { method: 'POST', body: { sessionId: sid } }).catch(() => { /* the server also ends it */ });
    poll(sid);
  }, [poll]);

  async function cancel() {                                     // before Rina joined: nothing is used
    const sid = ref.current.sid;
    runId.current += 1; ref.current = {}; setPhase('idle'); setSess(null); setSlow(false);
    setMsg('Practice cancelled. Your attempt has not been used.');
    if (sid) api('session/end', { method: 'POST', body: { sessionId: sid } }).catch(() => {});
    refresh();
  }

  async function start() {
    if (phase !== 'idle' || ref.current.starting) return;      // repeated clicks do nothing
    ref.current = { starting: true }; const myRun = ++runId.current;
    setMsg(''); setSlow(false); setOut(null); setPhase('connecting');
    try {
      const d = await api('session/start', { method: 'POST', body: { lesson: lesson.id } });
      if (myRun !== runId.current) { api('session/end', { method: 'POST', body: { sessionId: d.sessionId } }).catch(() => {}); return; }   // cancelled while it was starting
      ref.current = { sid: d.sessionId };
      setSess(d); setLeft(d.maxSeconds);
    } catch (e) {
      if (myRun !== runId.current) return;
      ref.current = {}; setPhase('idle'); setMsg(ERR[e.code] || 'Something went wrong. Your attempt has not been used. Please try again.'); refresh();
    }
  }

  useEffect(() => {                                              // the clock starts only when Rina has joined
    if (phase !== 'connecting' || !sess) return undefined;
    let dead = false; const t0 = Date.now();
    const tick = async () => {
      if (dead) return;
      let ready = false;
      if (sess.webhook) { try { const r = await api(`session/status?id=${sess.sessionId}`); ready = !!r.joined; if (r.summary) { setOut(r); setPhase('summary'); return; } } catch { /* retry */ } }
      else ready = !!ref.current.framedAt && Date.now() - ref.current.framedAt > 4000;
      if (ready) { ref.current.endsAt = Date.now() + sess.maxSeconds * 1000; setLeft(sess.maxSeconds); setPhase('live'); return; }
      if (Date.now() - t0 > 40000) setSlow(true);
      setTimeout(tick, 1500);
    };
    tick();
    return () => { dead = true; };
  }, [phase, sess]);

  useEffect(() => {
    if (phase !== 'live') return undefined;
    const t = setInterval(() => {
      const l = Math.ceil((ref.current.endsAt - Date.now()) / 1000);
      setLeft(Math.max(0, l)); if (l <= 0) end();
    }, 1000);
    const w = setInterval(async () => {                          // the student left from inside the video: switch to the feedback screen at once
      try { const r = await api(`session/status?id=${ref.current.sid}`); if (r.status && r.status !== 'active') end(); } catch { /* ignore */ }
    }, 2500);
    return () => { clearInterval(t); clearInterval(w); };
  }, [phase, end]);

  useEffect(() => {                                              // the coaching window covers the screen; the page behind stays where it is
    if (!open) return undefined;
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  useEffect(() => {                                              // disconnect Rina if the student leaves the page or the lesson
    const bye = () => { const sid = ref.current.sid; if (sid && !ref.current.ending) api('session/end', { method: 'POST', body: { sessionId: sid }, keepalive: true }).catch(() => {}); };
    window.addEventListener('pagehide', bye);
    return () => { window.removeEventListener('pagehide', bye); bye(); };
  }, []);

  function closePanel() { ref.current = {}; setPhase('idle'); setOut(null); setSess(null); refresh(); }
  const sum = out?.summary;
  const expired = !!me.access?.coachingExpired;
  const mins = Math.round(st.maxSeconds / 60);
  const second = st.sessionsUsed > 0;
  const label = lesson.final ? 'Start Speaking Assessment with Rina' : (second ? 'Start Second Practice' : 'Start Live Practice');
  const warn = attemptsLeft <= 0 ? ERR.no_attempts : expired ? ERR.coaching_expired : msg;

  return (
    <div className={s.startBox}>
      <div className={s.rinaHead}>
        <RinaAvatar />
        <div>
          <h3 className={s.h3}>{lesson.final ? 'Your final speaking assessment with Rina' : 'Meet Rina, Your AI Voice Coach'}</h3>
          <p className={s.prose}>{lesson.final ? 'Rina is your AI voice coach. She listens to your voice, analyses your delivery and gives you spoken feedback.' : 'Apply what you’ve learned in a live conversation and receive personalised feedback on your speaking.'}</p>
        </div>
      </div>
      {!lesson.final && <RinaBrief rina={lesson.rina} />}
      <div className={s.sessionBox} aria-label="Session details">
        <div><span>Session duration</span><b>Up to {mins} minutes</b></div>
        <div><span>Attempts available</span><b>{Math.max(0, attemptsLeft)} of {st.sessionsMax} remaining</b></div>
        <div><span>Time on the clock</span><b>{mmss(st.maxSeconds)}</b></div>
      </div>
      <p className={s.small}>The clock starts only when Rina has joined, and an attempt is used only once your session has really begun. To receive feedback, speak for at least {minSec} seconds (about {minWords} words or more). Rina may listen to our live conversation to give you feedback, and a short summary of each practice is saved so she can remember your progress.</p>
      <button className={s.cta} disabled={attemptsLeft <= 0 || expired || open} onClick={start}>{open && phase === 'connecting' ? 'Connecting to Rina…' : label}</button>
      {warn && <p className={s.err}>{warn}</p>}

      {open && (
        <div className={s.coach} role="dialog" aria-modal="true" aria-label="Live coaching with Rina">
          {(phase === 'connecting' || phase === 'live') && (
            <div className={s.coachIn}>
              <div className={s.liveBar}>
                <span className={s.dot} /><b>Live with Rina</b>
                <span className={s.clock}>{phase === 'live' ? `${mmss(left)} left` : 'Connecting…'}</span>
                <button className={s.ghost} onClick={phase === 'live' ? end : cancel}>{phase === 'live' ? (lesson.final ? 'Finish assessment' : 'End Session') : 'Cancel'}</button>
              </div>
              <div className={s.liveGrid}>
                <ScenarioPanel lesson={lesson} />
                <div className={s.frameWrap}>
                  {sess && <iframe className={s.frame} src={sess.url} title="Live practice with Rina" allow="camera; microphone; autoplay; fullscreen; display-capture" onLoad={() => { ref.current.framedAt = Date.now(); }} />}
                  {phase === 'connecting' && (
                    <div className={s.veil}>
                      <div className={s.spinner} /><p className={s.lead}>Connecting to Rina…</p>
                      <p className={s.small}>{slow ? 'This is taking longer than usual. You can keep waiting or cancel. Nothing has been used.' : 'Allow your microphone when asked. Your clock starts when Rina is ready.'}</p>
                    </div>
                  )}
                </div>
              </div>
              <p className={s.small}>{phase === 'live' ? `Speak for at least ${minSec} seconds to receive feedback. Press End Session when you have finished.` : 'Your sentence is already on screen.'}</p>
            </div>
          )}

          {phase === 'ending' && (
            <div className={s.coachCard}>
              <p className={s.tick}>✓ Practice Session Complete</p>
              <div className={s.goldLoader} aria-hidden="true"><i /><i /><i /></div>
              <h3 className={s.h3}>Rina is preparing your personal feedback…</h3>
              <p className={s.lead}>Your feedback will appear here automatically.</p>
              <p className={s.small}>Please wait while your speaking performance is analysed.</p>
            </div>
          )}

          {phase === 'recover' && (
            <div className={s.coachCard}>
              <h3 className={s.h3}>Your feedback is taking longer than usual</h3>
              <p className={s.lead}>Your session is saved. You can check again, or practise once more.</p>
              <div className={s.heroBtns}>
                <button className={s.cta} onClick={() => { setPhase('ending'); poll(ref.current.sid); }}>Check again</button>
                {attemptsLeft > 0 && <button className={s.ghost} onClick={closePanel}>Practise Again</button>}
                <button className={s.ghost} onClick={closePanel}>Close</button>
              </div>
            </div>
          )}

          {phase === 'summary' && sum && (
            <div className={s.coachCard}>
              <button type="button" className={s.coachX} aria-label="Close" onClick={closePanel}>×</button>
              <p className={s.tick}>✓ Practice Session Complete</p>
              <h3 className={s.h3}>Your Personal Feedback</h3>
              {sum.empty ? (
                <><p className={s.lead}>{sum.note}</p>{sum.void && <p className={s.small}>Your attempt has been restored.</p>}</>
              ) : (<>
                {out.completedLesson
                  ? <p className={s.done}>Lesson {out.completedLesson} completed. Your progress is saved.</p>
                  : lesson.final && sum.passed === false && <p className={s.warn}>You have not passed the speaking assessment yet. Revisit the lessons if you like, then try again.</p>}
                <div className={s.fbGrid3}>
                  <div><h4>{lesson.final ? 'Your strength' : 'What you did well'}</h4><ul>{sum.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
                  <div><h4>{lesson.final ? 'Your next step' : 'What to improve'}</h4><ul>{sum.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
                  <div><h4>Rina’s recommendation</h4><p>{sum.next || 'Practise this sentence once more, out loud, before moving on.'}</p></div>
                </div>
                {lesson.final && sum.rubric && <ul className={s.rubric}>{RUBRIC.map(([k, t]) => <li key={k} className={sum.rubric[k] ? s.achOn : ''}><span>{sum.rubric[k] ? '✓' : '–'}</span>{t}</li>)}</ul>}
              </>)}
              <p className={s.small}>Practice attempts remaining: {Math.max(0, attemptsLeft)} of {st.sessionsMax}</p>
              <div className={s.heroBtns}>
                {out.certificate && <button className={s.cta} disabled={busy} onClick={() => downloadCertificate(setBusy, setDlErr)}>{busy ? 'Preparing…' : 'Download your certificate'}</button>}
                {lesson.final && out.completedLesson === 9 && !out.assessment?.quizPassed && <button className={s.cta} onClick={() => go('assessment')}>Next: take the knowledge quiz</button>}
                {!lesson.final && nextLesson && <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next Lesson →</button>}
                {attemptsLeft > 0 && !(out.completedLesson && lesson.final) && <button className={s.ghost} onClick={closePanel}>Practise Again</button>}
                {!(nextLesson && !lesson.final) && !(lesson.final && out.completedLesson === 9) && <button className={s.ghost} onClick={closePanel}>Close</button>}
              </div>
              {dlErr && <p className={s.err}>{dlErr}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ═══════════ LESSON ═══════════ */
function LockedLesson({ lesson, pay, go }) {
  return (
    <section className={s.lessonHead}>
      <p className={s.eyebrow}>{`LESSON ${lesson.id} OF 9`}</p>
      <h1 className={s.h1s}>{lesson.title}</h1>
      <p className={s.lead}>{lesson.goal}</p>
      <p className={s.prose}>This lesson is part of the full Academy. Lesson 1 is free, so you can try the method before you decide.</p>
      <div className={s.rinaCard}><UnlockCard onUnlock={pay.start} busy={pay.busy} err={pay.err} /></div>
      <div className={s.heroBtns}><button className={s.ghost} onClick={() => go('lesson', 1)}>Go to free Lesson 1</button><button className={s.ghost} onClick={() => go('learn')}>My dashboard</button></div>
    </section>
  );
}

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

function LessonView({ id, me, refresh, go, pay }) {
  const lesson = LESSONS.find(l => l.id === id);
  const st = me.lessons[id];
  const demo = useDemoAudio(
    id,
    () => !st.locked && api('step', { method: 'POST', body: { lesson: id, step: 'demo', done: true } }).then(refresh).catch(() => {}),
    () => !st.locked && api('step', { method: 'POST', body: { lesson: id, step: 'watch', done: true } }).then(refresh).catch(() => {}),
  );
  if (st.locked) return <LockedLesson lesson={lesson} pay={pay} go={go} />;
  if (lesson.final) return <FinalView lesson={lesson} me={me} refresh={refresh} go={go} />;
  const idx = LESSONS.findIndex(l => l.id === id);
  const nextLesson = LESSONS[idx + 1] || null;
  const jump = k => document.getElementById(`step-${k}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const jumps = [1, 2, 3, 4, 5];
  const d = lesson.demo;
  const paid = me.access?.paid;

  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>{`LESSON ${id} OF 9`}{id === 1 ? ' · FREE' : ''}</p>
      <h1 className={s.h1s}>{lesson.title}</h1>
      <p className={s.lead}>{lesson.goal}</p>
      <ol className={s.stepper}>
        {STEPS.map((t, i) => <li key={t}><button type="button" onClick={() => jump(jumps[i])}><span>{i + 1}</span><em>{t}</em></button></li>)}
      </ol>
      <p className={s.small}>Move through the steps at your own pace. When you’re ready, practise with Rina, your AI voice coach.</p>
    </header>

    <section id="step-1" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>1</span>Learn</h2>
      {lesson.learn.map((p, i) => (p.startsWith('## ') ? <h3 key={i} className={s.h3l}>{p.slice(3)}</h3> : <p key={i} className={s.prose}><Rich text={p} /></p>))}
      {lesson.book && <BookBox book={lesson.book} />}
    </section>

    <section id="step-2" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>2</span>Watch and Listen</h2>
      {d.intro ? <p className={s.prose}>{d.intro}</p> : <p className={s.small}>Press play on each example. Replay as often as you like.</p>}
      <div className={s.demo}>
        <div className={s.demoBad}>
          <p className={s.kicker}>LESS EFFECTIVE</p>{d.badSub && <p className={s.demoSub}>{d.badSub}</p>}<p className={s.demoText}>{fmt(d.bad)}</p>
          {d.badNote && <p className={s.demoNote}>{d.badNote}</p>}
          <PlayButton on={demo.playing === 'flat'} onClick={() => demo.toggle('flat')} label="less effective example" />
          {demo.missing.flat && <p className={s.small}>This recording could not be played. Please check your connection and try again.</p>}
        </div>
        <div className={s.demoGood}>
          <p className={s.kicker}>MORE EFFECTIVE</p>{d.goodSub && <p className={s.demoSub}>{d.goodSub}</p>}<p className={s.demoText}>{fmt(d.good)}</p>
          {d.goodNote && <p className={s.demoNote}>{d.goodNote}</p>}
          <PlayButton on={demo.playing === 'guided'} onClick={() => demo.toggle('guided')} label="more effective example" />
          {demo.missing.guided && <p className={s.small}>This recording could not be played. Please check your connection and try again.</p>}
        </div>
      </div>
      <p className={s.small}>{d.note}</p>
    </section>

    <section id="step-3" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>3</span>Practise Independently</h2>
      <p className={s.prose}>{lesson.tryIntro}</p>
      {lesson.tryText.map((x, i) => <p key={i} className={s.say}>{fmt(x)}</p>)}
      {lesson.tryTask.map((x, i) => <p key={i} className={s.prose}>{x}</p>)}
    </section>

    <section id="step-4" className={`${s.block} ${s.rinaBlock}`}>
      <h2 className={s.h2}><span className={s.sn}>4</span>Practise with Your AI Coach, Rina</h2>
      {paid
        ? <Practice key={id} lesson={lesson} st={st} me={me} refresh={refresh} go={go} nextLesson={nextLesson} />
        : <RinaFree lesson={lesson} pay={pay} />}
    </section>

    <section id="step-5" className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>5</span>What you learned</h2>
      <p className={s.learned}>{lesson.learned}</p>
      {st.status === 'completed' && <p className={s.done}>Lesson completed. Your progress is saved.</p>}
      <div className={s.heroBtns}>
        {nextLesson ? <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next: {nextLesson.title}</button> : <button className={s.ghost} onClick={() => go('learn')}>My dashboard</button>}
      </div>
    </section>

    <section className={s.block}><SupportBlock me={me} /></section>
  </>);
}

/* ═══════════ FINAL ASSESSMENT ═══════════ */
const QUIZ_KEY = 'academy_quiz_result';
function Assessment({ me, go, refresh, pay }) {
  const A = me.assessment || {};
  const [qs, setQs] = useState(null);
  const [qi, setQi] = useState(0);
  const [ans, setAns] = useState({});
  const [res, setRes] = useState(() => { try { return JSON.parse(sessionStorage.getItem(QUIZ_KEY) || 'null'); } catch { return null; } });
  const [showReview, setShowReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cb, setCb] = useState(false);
  const [err, setErr] = useState('');
  if (!me.access?.paid) return (
    <>
      <header className={s.lessonHead}>
        <p className={s.eyebrow}>FINAL ASSESSMENT</p>
        <h1 className={s.h1s}>Pass both parts. Earn your certificate.</h1>
        <p className={s.lead}>The final assessment and the certificate of completion are part of the full Academy.</p>
      </header>
      <section className={s.wrap}><div className={s.optCard}><UnlockCard onUnlock={pay.start} busy={pay.busy} err={pay.err} /></div></section>
    </>
  );
  const load = async () => {
    setErr(''); setRes(null); setAns({}); setQi(0); setShowReview(false);
    try { sessionStorage.removeItem(QUIZ_KEY); } catch { /* ignore */ }
    try { setQs((await api('quiz')).questions); window.scrollTo(0, 0); } catch (e) { setErr(`Could not load the quiz: ${describe(e)}.`); }
  };
  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const r = await api('quiz/submit', { method: 'POST', body: { answers: ans, order: qs.map(x => x.id) } });
      setRes(r); setQs(null); refresh(); window.scrollTo(0, 0);
      try { sessionStorage.setItem(QUIZ_KEY, JSON.stringify(r)); } catch { /* ignore */ }
    } catch (e) { setErr(`Could not send your answers: ${describe(e)}.`); }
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
            <p className={s.lead}>Sixty seconds on one question, then one follow-up from Rina. Up to {me.lessons[9].maxSeconds / 60} minutes per attempt.</p>
            <button className={A.speakingPassed ? s.ghost : s.cta} onClick={() => go('lesson', 9)}>{A.speakingPassed ? 'Take it again' : 'Start Speaking Assessment with Rina'}</button>
          </div>
        </div>
        {err && <p className={s.err}>{err}</p>}
      </section>
    )}

    {res && !q && (
      <section className={s.wrap}><div className={s.summary}>
        <h3 className={s.h3}>Your score: {res.score}/{res.total} ({res.percent}%)</h3>
        {res.passed
          ? <p className={s.done}>Congratulations! You have successfully passed the Knowledge Assessment. {res.assessment?.speakingPassed ? 'Your certificate is ready below.' : 'Now complete the Speaking Assessment to earn your certificate.'}</p>
          : <p className={s.warn}>Every mistake is an opportunity to improve. Review your answers, revisit the relevant lessons and try again when you’re ready.</p>}
        <div className={s.heroBtns}>
          <button className={res.passed ? s.ghost : s.cta} onClick={() => setShowReview(v => !v)}>{showReview ? 'Hide answers' : 'Review Answers'}</button>
          <button className={s.ghost} onClick={load}>Retake Quiz</button>
        </div>
        {showReview && (
          <ol className={s.review}>{res.review.map((m, n) => (
            <li key={m.id} className={s.revCard}>
              <p className={s.kicker}>Question {n + 1} of {res.review.length}</p>
              <p className={s.revQ}>{m.q}</p>
              {m.correct
                ? <p className={`${s.revLine} ${s.revGood}`}>✅ Your answer: {m.yourAnswer}</p>
                : <>
                    <p className={`${s.revLine} ${s.revWrong}`}>❌ Your answer: {m.yourAnswer || 'No answer'}</p>
                    <p className={`${s.revLine} ${s.revGood}`}>✅ Correct answer: {m.correctAnswer}</p>
                  </>}
              <p className={s.revWhy}><b>Why?</b> {m.why}</p>
              <div className={s.heroBtns}>{(m.lessonTitles || m.lessons.map(x => ({ id: x, title: LESSONS.find(l => l.id === x)?.title }))).map(x => (
                <button key={x.id} type="button" className={s.ghostSm} onClick={() => go('lesson', x.id)}>Review Lesson {x.id} — {x.title}</button>))}
              </div>
            </li>))}
          </ol>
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
const sleep = ms => new Promise(r => setTimeout(r, ms));

export default function Academy() {
  const router = useRouter();
  const [view, setView] = useState({ v: 'landing' });
  const [me, setMe] = useState(null);
  const [error, setError] = useState('');
  const [authed, setAuthed] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [note, setNote] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [payErr, setPayErr] = useState('');
  const [reg, setReg] = useState(false);
  const pending = useRef(null);

  const refresh = useCallback(async () => {
    try { const m = await api('me'); setMe(m); setError(''); return m; }
    catch (e) {
      if (e.status === 401) { localStorage.removeItem('token'); setAuthed(false); setMe(null); return null; }
      setError(`We could not load your Academy: ${describe(e)}. Please refresh the page.`);
      return null;
    }
  }, [router]);

  /* Unlock: the server creates the $69 Stripe Checkout. Not signed in yet -> sign in first, then come straight back to the payment. */
  const startCheckout = useCallback(async () => {
    if (!localStorage.getItem('token')) { pending.current = { pay: true }; setReg(true); return; }
    setPayBusy(true); setPayErr('');
    try {
      const r = await api('checkout', { method: 'POST' });
      if (!r.url) throw new Error('no url');
      window.location.href = r.url;
      return;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'already_paid') { await refresh(); setNote('Your full Academy access is already active.'); }
      else setPayErr('We could not open the secure payment page. Please try again in a moment.');
    }
    setPayBusy(false);
  }, [router, refresh]);

  useEffect(() => {
    const has = !!localStorage.getItem('token');
    setAuthed(has);
    setView(parseHash(window.location.hash));
    const qp = new URLSearchParams(window.location.search);
    const magic = qp.get('magic');
    const sid = qp.get('session_id');
    const cleanUrl = () => { try { window.history.replaceState(null, '', window.location.pathname + (window.location.hash || '')); } catch { /* ignore */ } };
    if (magic) {
      (async () => {
        try {
          const r = await api('magic', { method: 'POST', body: { token: magic } });
          localStorage.setItem('token', r.access_token); setAuthed(true); cleanUrl();
          await refresh(); window.location.hash = '#learn'; setView({ v: 'learn' });
        } catch { cleanUrl(); setNote('This sign-in link has expired. Please press Student Login and request a new one.'); }
      })();
    } else if (sid) {
      if (!has) { router.push(`/login?next=${encodeURIComponent('/academy?session_id=' + sid)}`); return undefined; }
      setVerifying(true);
      (async () => {   /* we ask the server, which asks Stripe: the page never decides by itself that a payment happened */
        let paid = false;
        for (let i = 0; i < 10 && !paid; i++) {
          try { await api('claim', { method: 'POST', body: { sessionId: sid } }); paid = true; }
          catch (e) {
            if (e.status === 401) { localStorage.removeItem('token'); router.push(`/login?next=${encodeURIComponent('/academy?session_id=' + sid)}`); return; }
            if (e.status === 403 || e.status === 400) break;
            await sleep(2000);
          }
        }
        if (!paid) { try { const m0 = await api('me'); paid = !!m0.access?.paid; } catch { /* ignore */ } }   // the webhook may have been faster
        await refresh();
        cleanUrl();
        setVerifying(false);
        if (paid) { setNote('Payment received. Your full Academy access is now active.'); window.location.hash = '#learn'; setView({ v: 'learn' }); }
        else setError('We could not confirm your payment yet. If you were charged, your access will activate automatically within a few minutes. Please refresh this page.');
      })();
    } else if (has) {
      refresh().then(m => {
        if (qp.get('unlock') === '1') { cleanUrl(); if (m && !m.access?.paid) startCheckout(); }
      });
    }
    const pop = () => { setView(parseHash(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', pop);
    return () => window.removeEventListener('hashchange', pop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (v, id) => {
    const hash = v === 'lesson' ? `#lesson-${id}` : v === 'learn' ? '#learn' : v === 'assessment' ? '#assessment' : '';
    if (v !== 'landing' && !localStorage.getItem('token')) { pending.current = { v, id }; setReg(true); return; }
    if (hash) window.location.hash = hash; else history.pushState(null, '', window.location.pathname);
    setView(v === 'lesson' ? { v, id } : { v }); window.scrollTo(0, 0);
    if (!me && localStorage.getItem('token')) refresh();
  };
  const regDone = async () => {
    setReg(false); setAuthed(true);
    const m = await refresh();
    const t = pending.current; pending.current = null;
    if (t?.pay) { if (m && !m.access?.paid) startCheckout(); else go('learn'); }
    else if (t?.v) go(t.v, t.id); else go('learn');
  };
  const signOut = () => { localStorage.removeItem('token'); setAuthed(false); setMe(null); pending.current = null; history.pushState(null, '', window.location.pathname); setView({ v: 'landing' }); window.scrollTo(0, 0); };
  const toLogin = () => router.push('/login?next=%2Facademy');
  const start = () => go('learn');
  const pay = { start: startCheckout, busy: payBusy, err: payErr };

  let body;
  if (verifying) body = <div className={s.center}><div className={s.spinner} /><p className={s.lead}>We’re confirming your payment. Please wait a moment.</p></div>;
  else if (view.v === 'landing') body = <Landing paid={!!me?.access?.paid} onFree={() => go('lesson', 1)} onUnlock={startCheckout} busy={payBusy} err={payErr} />;
  else if (error) body = <p className={s.err} style={{ padding: 40 }}>{error}</p>;
  else if (!me) body = <div className={s.center}><div className={s.spinner} /></div>;
  else if (view.v === 'lesson' && LESSONS.some(l => l.id === view.id)) body = <LessonView key={view.id} id={view.id} me={me} refresh={refresh} go={go} pay={pay} />;
  else if (view.v === 'assessment') body = <Assessment me={me} go={go} refresh={refresh} pay={pay} />;
  else body = <Dashboard me={me} go={go} pay={pay} />;

  return (
    <div className={s.page}>
      <Head>
        <title>Voice Control Academy · Speak with Confidence, Influence and Authority</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="description" content="A structured voice training program based on eight years of intonation and phonetics research by Sevil Velsha." />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </Head>
      <Nav go={go} authed={authed} me={me} onLogin={toLogin} onSignOut={signOut} />
      {reg && <RegisterModal me={me} onClose={() => { setReg(false); pending.current = null; }} onDone={regDone} onSwitch={() => { localStorage.removeItem('token'); setAuthed(false); setMe(null); }} onSignin={toLogin} />}
      {note && !verifying && <p className={`${s.done} ${s.noteBar}`} role="status">{note}</p>}
      <main>{body}</main>
      <Footer />
    </div>
  );
}
