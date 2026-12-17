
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
    read: 'Voice Control: “Why British Theatre?” (p. 11) and “Pausing” (p. 16).',
    learn: ['Actors performing Marlowe, Webster or Shakespeare are not just reciting lines. They control every breath, every pause, every flicker of tone. They can move you to tears with silence or win a crowd with a single shift in pitch.', 'A pause gives the listener time to absorb an idea and can create anticipation.'],
    demo: { bad: 'I thought I’d missed my chance. Then the phone rang.', good: 'I thought I’d missed my *chance.* | Then the phone rang.', note: 'Notice how the silence after “chance” makes you wait for what comes next.' },
    tryText: ['I thought I’d missed my chance. Then the phone rang.'], tryTask: 'Read it once straight through, then pause after “chance.” What did the silence give you time to expect?',
    rina: 'Read both thoughts aloud. Listen for where Rina heard the pause. After her spoken feedback, you can try once more.',
    learned: 'Finish one thought, leave a brief beat, then say what comes next.' },
  { id: 2, title: 'How Pitch Changes Meaning', goal: 'Use a falling and rising ending to express different intentions.',
    read: 'Voice Control: Chapter 1, “Pitch” (p. 15).',
    learn: ['Pitch is how high or low your voice moves.', 'The same words can confirm a plan or check it. In this exercise, change only how your pitch moves at the end.'],
    demo: { bad: 'You’re coming tomorrow. → You’re coming tomorrow. (the same flat ending both times)', good: 'Confirm: You’re coming tomorrow. ↓   Check: You’re coming tomorrow? ↑', note: 'Only the pitch at the end changes. The meaning changes with it.' },
    tryText: ['Confirm: “You’re coming tomorrow.” (fall)', 'Check: “You’re coming tomorrow?” (rise)'], tryTask: 'Say both versions. Keep pace and loudness similar. Which version sounds like you’re waiting for an answer?',
    rina: 'Say the statement and the question. Listen for how the endings differ. After her spoken feedback, you can try once more.',
    learned: 'Pitch helps listeners hear what you mean even when the words stay the same.' },
  { id: 3, title: 'Stress the Word That Matters', goal: 'Use stress to direct attention to the detail that answers the question.',
    read: 'Voice Control: Chapter 10, “Rehearsal Room Exercises” (p. 210).',
    learn: ['Add a slight pitch rise on “carefully” to emphasise detail.', 'Stress can make a word stand out through pitch, timing, or energy. Choose the word that carries the information your listener needs.'],
    demo: { bad: 'I wanted the blue one. (every word equal, whatever the question)', good: 'Who wanted it?  →  *I* wanted the blue one.\nDid you want the red one?  →  I wanted the *blue* one.', note: 'The stressed word answers the question.' },
    tryText: ['I wanted the blue one.'], tryTask: 'Answer “Who wanted it?” by stressing “I.” Answer “Did you want the red one?” by stressing “blue.”',
    rina: 'Answer each of Rina’s questions in turn. Make the word that answers her question stand out. After her spoken feedback, you can try once more.',
    learned: 'Moving the stress changes which part of the message the listener pays attention to.' },
  { id: 4, title: 'Pace and Rhythm', goal: 'Keep related words together so the listener can follow your thoughts.',
    read: 'Voice Control: Chapter 10, “Rehearsal Room Exercises” (p. 210).',
    learn: ['Then say it faster while keeping clarity. Speed tests whether your articulation holds under pressure.', 'Pace is how quickly you speak. Rhythm shapes how phrases flow and how listeners hear their boundaries.'],
    demo: { bad: 'After the rain stopped we went outside and saw a rainbow over the trees. (one rushed stream)', good: 'After the rain stopped | we went outside | and saw a rainbow over the trees.', note: 'Three groups. Words inside a group flow together; the beats sit between groups.' },
    tryText: ['After the rain stopped / we went outside / and saw a rainbow over the trees.'], tryTask: 'Read once at your natural pace, then read again with a small beat at the slashes. Keep the words within each group flowing.',
    rina: 'Read the sentence aloud. Listen for which words sound connected. After her spoken feedback, you can try once more.',
    learned: 'Speak at a comfortable pace and organise your ideas into groups the listener can follow.' },
  { id: 5, title: 'Express Warmth and Joy', goal: 'Use a gentle pitch lift to make a greeting feel personal.',
    read: 'Voice Control: Chapter 2, “Joy: Projecting Radiance” (p. 29).',
    learn: ['It is about connection. The voice is used to welcome, acknowledge and include.', 'Imagine greeting someone you’re glad to see. A small lift can make their name stand out.'],
    demo: { bad: 'Hey Maya. I’m glad you’re here. (even, flat)', good: 'Hey, *Maya*↑. I’m glad you’re here. ↓', note: 'A gentle lift on the name and a relaxed ending make it personal.' },
    tryText: ['Hey, Maya. I’m glad you’re here.'], tryTask: 'Read it evenly, then try again with a gentle lift on “Maya” and a relaxed ending.',
    rina: 'Greet Maya as if she just walked into the room. After her spoken feedback, you can try once more.',
    learned: 'A small change in pitch can make a greeting feel more personal.' },
  { id: 6, title: 'Show Enthusiasm with Control', goal: 'Focus vocal energy on one detail and keep the rest easy to follow.',
    read: 'Voice Control: Chapter 3, “Enthusiasm: Theatrical Energy” (pp. 44–45).',
    learn: ['Enthusiasm is not emotion alone. It is controlled energy in motion.', 'In Audio 3.1, Slender gives the repeated “Armigero” a noticeable surge in pitch and intensity. Use the book QR code if the clip is available.'],
    demo: { bad: 'We finally finished it and I can show you how it works. (one quick burst)', good: 'We ↑*finally* finished it, | and I can show you how it works.', note: 'One detail carries the energy. The ending stays at a conversational pace.' },
    tryText: ['We finally finished it, and I can show you how it works.'], tryTask: 'Try it as one quick burst, then lift slightly on “finally” and say the ending at a conversational pace.',
    rina: 'Tell Rina the good news. Give the last few words as much time as they need. After her spoken feedback, you can try once more.',
    learned: 'Put your energy on the detail that excites you and keep the rest easy to follow.' },
  { id: 7, title: 'Sound Calm and Confident', goal: 'Take a beat before answering and finish your thought clearly.',
    read: 'Voice Control: Chapter 4, “Confidence: Stage Presence” (p. 68).',
    learn: ['If enthusiasm bursts outward, confidence stands firm. It doesn’t rush, it doesn’t wobble. It holds steady, from the first breath to the last word.', 'A brief beat gives you room to decide what to say. Continue at a steady pace through the final phrase.'],
    demo: { bad: 'Yes I’ll start with the main point then give an example. (answered instantly, rushed)', good: '[brief pause] Yes. | I’ll start with the *main point,* | then give an example.', note: 'The beat before answering sounds calm; the ending is carried to the last word.' },
    tryText: ['[Brief pause] Yes. I’ll start with the main point, then give an example.'], tryTask: 'Imagine someone asks whether you’re ready to share your idea. Answer immediately once, then try again after a brief beat.',
    rina: 'Wait a beat after Rina’s question, then answer. After her spoken feedback, you can try once more.',
    learned: 'Take a moment to think, then carry your answer clearly through the last word.' },
  { id: 8, title: 'Hold Attention When You Speak', goal: 'Use phrasing, pitch, and stress to make your takeaway stand out.',
    read: 'Voice Control: Chapter 11, “The Entrepreneur: Steve Jobs and the Voice of Vision” (p. 261).',
    learn: ['There are three clearly separated thought groups, each followed by a substantial pause. No rushing. No overlapping ideas. No compressed delivery.', 'Give each idea room, then use pitch or stress to bring the most important detail forward.'],
    demo: { bad: 'I almost gave up on learning to swim then I tried practicing for ten minutes at a time by the end of the summer I could swim a full length of the pool.', good: 'I almost gave up on learning to swim. | Then I tried practicing for ten minutes at a time. | By the end of the summer, I could swim a *full length* of the pool.', note: 'Three ideas, each with room. The takeaway stands out.' },
    tryText: ['I almost gave up on learning to swim. / Then I tried practicing for ten minutes at a time. / By the end of the summer, I could swim a full length of the pool.'], tryTask: 'Read once naturally, then pause at the slashes and emphasise “full length.” What should the listener remember?',
    rina: 'Tell Rina the story as you would tell a friend. After her spoken feedback, you can try once more.',
    learned: 'Give each idea room and make the takeaway audible.' },
  { id: 9, title: 'Speak in Your Own Words', goal: 'Use pace, phrasing, pauses, pitch, and stress in an unscripted answer and follow-up.', final: true,
    read: 'Voice Control, p. 10: after you practise, take it to your world: meetings, interviews, dates, negotiations. The faster you apply, the faster it sticks.',
    learn: ['This is your final assessment. You will speak in your own words, with no script.', 'Group your ideas at a pace a listener can follow. Use a pause to separate thoughts. Let pitch or emphasis bring out a key word. Make your main point clear enough for someone to repeat.'],
    demo: { bad: 'My point is practice helps because last month I tried it and it worked so remember to practise. (everything squeezed together)', good: 'The best way to learn a skill is to practise in small pieces. | Last month I tried *ten minutes* a day. | So remember: ten focused minutes beat an hour of rushing.', note: 'A model answer: point, one example, takeaway, each with room.' },
    tryText: ['Choose any topic you care about. Jot down three notes: your point, one example, and the takeaway. Rehearse once without reading a script.'], tryTask: 'Prepare privately, then rehearse once aloud without a script.',
    rina: 'Select Start final assessment. Speak for about one minute, then answer one question from Rina about your example. Listen for one strength and one next step. You can try again with the same topic or a new one.',
    learned: 'You can use your voice deliberately while speaking in your own words. Choose what you want the listener to remember, give it room, and let the key words stand out.' },
  { id: 10, bonus: true, title: 'Rehearse a Real Conversation', goal: 'Practise the first 20–30 seconds of a conversation you want to have.',
    read: 'Voice Control, p. 10.', learn: ['After you practise, take it to your world: meetings, interviews, dates, negotiations. The faster you apply, the faster it sticks.'],
    demo: { bad: 'I understand the assignment but I’m stuck on how to start could we look at one example together', good: 'I understand the assignment, | but I’m stuck on how to *start.* | Could we look at one example together?', note: 'A clear opening with the main point brought forward.' },
    tryText: ['I understand the assignment, but I’m stuck on how to start. Could we look at one example together?'], tryTask: 'Read the example once, then try it again using a pause or emphasis to clarify the main point. Bring your own example if you prefer.',
    rina: 'Tell Rina who to play, then begin the conversation. After her spoken feedback, you can try once more.', learned: 'Take your opening into the real conversation and say it in your own words.' },
  { id: 11, bonus: true, title: 'Disagree Without Losing Your Composure', goal: 'Acknowledge another view and state your position at a steady pace.',
    read: 'Voice Control, p. 68.', learn: ['It doesn’t rush, it doesn’t wobble. It holds steady, from the first breath to the last word.'],
    demo: { bad: 'I see why you’d want to decide today but I’d prefer to wait until tomorrow so we have time to think it through.', good: 'I see why you’d want to decide today. | I’d prefer to *wait* until tomorrow | so we have time to think it through.', note: 'Both views get room, then the reason is carried through.' },
    tryText: ['I see why you’d want to decide today. / I’d prefer to wait until tomorrow so we have time to think it through.'], tryTask: 'Read the example once, then try it again using a pause or emphasis to clarify the main point.',
    rina: 'Listen to Rina’s opinion, then explain why you would prefer to wait. After her spoken feedback, you can try once more.', learned: 'Give both views room to be heard, then carry your reason through clearly.' },
  { id: 12, bonus: true, title: 'Make a Clear Request', goal: 'Make the action and timing easy to hear.',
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

function Clip({ src, label }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return <div className={s.clip}><span>{label}</span><audio controls preload="none" src={src} onError={() => setOk(false)} /></div>;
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
function Landing({ onStart }) {
  const scrollTo = id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  return (<>
    <section className={s.hero}>
      <div className={s.heroGlow} />
      <div className={s.heroIn}>
        <p className={s.eyebrow}>VOICE CONTROL AI ACADEMY</p>
        <h1 className={s.h1}>Voice Control AI Academy<em>Master the Way You Speak</em></h1>
        <p className={s.sub}>A structured voice training program based on eight years of intonation and phonetics research by Sevil Velsha, combining scientific knowledge, practical exercises and personalised AI coaching.</p>
        <div className={s.heroBtns}>
          <button className={s.cta} onClick={onStart}>Start Learning</button>
          <button className={s.ghost} onClick={() => scrollTo('curriculum')}>Explore the Curriculum</button>
        </div>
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
      <p className={s.lead}>Read, listen and practise on your own first. Rina joins only when you press <b>Start Practice with Rina</b>, and she already knows your lesson, your sentence and what to listen for.</p>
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
        <h2 className={s.h2}>Finish all nine lessons. Earn your certificate.</h2>
        <p className={s.lead}>Complete the nine core lessons and pass the spoken assessment in Lesson 9, and your personalised certificate is created automatically, ready to download as a PDF.</p>
        <button className={s.cta} onClick={onStart}>Start Learning</button>
      </div>
    </section>
  </>);
}

/* ═══════════ DASHBOARD ═══════════ */
const STATUS = { completed: 'Completed', in_progress: 'In progress', not_started: 'Not started' };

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
  const current = CORE.find(l => !L[l.id].locked && L[l.id].status !== 'completed') || CORE[CORE.length - 1];
  const bonusDone = BONUS.some(b => L[b.id].status === 'completed');
  const ach = [
    ['First lesson completed', done >= 1], ['Halfway there', done >= 5], ['Final assessment passed', L[9].status === 'completed'],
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
          <button className={s.cta} onClick={() => go('lesson', current.id)}>{done === 0 ? 'Start Learning' : done === 9 ? 'Review lessons' : 'Continue Learning'}</button>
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
          const st = L[l.id]; const status = st.locked ? 'locked' : st.status;
          return (
            <article key={l.id} className={`${s.lcard} ${s[`st_${status}`]} ${current.id === l.id && !st.locked && st.status !== 'completed' ? s.lcardCur : ''}`} style={{ '--i': i }}>
              <div className={s.lcardTop}><span className={s.lno}>{String(l.id).padStart(2, '0')}</span><span className={s.badge}>{st.locked ? 'Locked' : STATUS[st.status]}</span></div>
              <h3>{l.title}</h3>
              <p>{l.goal}</p>
              <div className={s.lbar}><span style={{ width: st.status === 'completed' ? '100%' : st.practised ? '66%' : st.watched ? '40%' : st.status === 'in_progress' ? '15%' : '0%' }} /></div>
              <button className={st.status === 'completed' ? s.ghost : s.cta} disabled={st.locked} onClick={() => go('lesson', l.id)}>
                {st.locked ? 'Complete the previous lesson' : st.status === 'completed' ? 'Review' : st.status === 'in_progress' ? 'Resume' : 'Start'}
              </button>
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
            <article key={l.id} className={`${s.lcard} ${st.locked ? s.st_locked : ''}`} style={{ '--i': i }}>
              <div className={s.lcardTop}><span className={s.lno}>B{l.id - 9}</span><span className={s.badge}>{st.locked ? 'Unlocks after Lesson 9' : STATUS[st.status]}</span></div>
              <h3>{l.title}</h3><p>{l.goal}</p>
              <button className={s.ghost} disabled={st.locked} onClick={() => go('lesson', l.id)}>{st.status === 'completed' ? 'Review' : 'Start'}</button>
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
          </>) : <p className={s.lead}>Complete all nine lessons and pass the spoken assessment in Lesson 9. Your certificate is created automatically.</p>}
          {err && <p className={s.err}>{err}</p>}
        </div>
      </div>
    </section>
  </>);
}

/* ═══════════ LIVE PRACTICE WITH RINA ═══════════ */
const ERR = {
  locked: 'Complete the previous lesson first.', steps_required: 'Watch the demo and practise on your own first, then tick both steps.',
  session_active: 'You already have a practice open (maybe in another tab). End it first.',
  no_attempts: 'You have used all practice attempts for this lesson.', avatar_unavailable: 'Rina could not connect just now. Your attempt was not used. Please try again in a minute.',
};
const RUBRIC = [['pace', 'A pace a listener can follow'], ['phrasing', 'Ideas grouped into clear phrases'], ['pauses', 'Pauses that separate thoughts'], ['emphasis', 'A key word brought out'], ['mainPoint', 'A main point someone could repeat']];

function Practice({ lesson, st, me, refresh, go, nextLesson }) {
  const [phase, setPhase] = useState('idle'); // idle | starting | live | ending | summary
  const [sess, setSess] = useState(null);
  const [left, setLeft] = useState(0);
  const [out, setOut] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef({});
  const ready = !me.requireSteps || (st.watched && st.practised);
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
      <iframe className={s.frame} src={sess.url} title="Live practice with Rina" allow="camera; microphone; autoplay; fullscreen; display-capture" />
      <p className={s.small}>Allow your microphone when asked. Rina will guide you through this lesson only, and the practice ends automatically when the time is up.</p>
    </div>
  );
  if (phase === 'starting') return <div className={s.center}><div className={s.spinner} /><p className={s.lead}>Connecting you to Rina…</p></div>;
  if (phase === 'ending') return <div className={s.center}><div className={s.spinner} /><p className={s.lead}>Rina is preparing your feedback…</p><p className={s.small}>About 30 seconds. Please keep this page open.</p></div>;

  if (phase === 'summary') return (
    <div className={s.summary}>
      <h3 className={s.h3}>Step 5. Your live feedback</h3>
      {sum.empty ? <p className={s.lead}>{sum.note}</p> : (<>
        {out.completedLesson
          ? <p className={s.done}>Lesson {out.completedLesson} completed. Your progress is saved.</p>
          : lesson.final && sum.passed === false && <p className={s.warn}>You have not passed the assessment yet. Read the next step below and try again with the same topic or a new one.</p>}
        <div className={s.fbGrid}>
          <div><h4>{lesson.final ? 'Your strength' : 'What you did well'}</h4><ul>{sum.didWell.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4>{lesson.final ? 'Your next step' : 'What to improve'}</h4><ul>{sum.improve.map(x => <li key={x}>{x}</li>)}</ul></div>
        </div>
        {lesson.final && sum.rubric && <ul className={s.rubric}>{RUBRIC.map(([k, t]) => <li key={k} className={sum.rubric[k] ? s.achOn : ''}><span>{sum.rubric[k] ? '✓' : '–'}</span>{t}</li>)}</ul>}
        {sum.next && <p className={s.small}><b>Next challenge:</b> {sum.next}</p>}
      </>)}
      <div className={s.heroBtns}>
        {out.certificate && out.completedLesson === 9 && <button className={s.cta} disabled={busy} onClick={() => downloadCertificate(setBusy, setErr)}>{busy ? 'Preparing…' : 'Download your certificate'}</button>}
        {out.completedLesson && nextLesson && <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next: {nextLesson.title}</button>}
        {attemptsLeft > 1 && !out.completedLesson && <button className={s.ghost} onClick={() => { setPhase('idle'); setOut(null); }}>Try again</button>}
        <button className={s.ghost} onClick={() => go('learn')}>My dashboard</button>
      </div>
      {err && <p className={s.err}>{err}</p>}
    </div>
  );

  return (
    <div className={s.startBox}>
      <p className={s.rinaSays}>{lesson.rina}</p>
      <div className={s.allow}>
        <span>Up to <b>{Math.round(st.maxSeconds / 60)} min</b></span>
        <span>Attempt <b>{Math.min(st.sessionsUsed + 1, st.sessionsMax)}</b> of <b>{st.sessionsMax}</b></span>
      </div>
      {!ready && <p className={s.nudge}>Finish steps 2 and 3 first: watch and listen to the demo and practise on your own, then tick both boxes.</p>}
      <p className={s.small}>Rina may listen to our live conversation to give you feedback, and a short summary of each practice is saved so she can remember your progress.</p>
      <button className={s.cta} disabled={!ready || attemptsLeft <= 0} onClick={start}>{lesson.final ? 'Start final assessment' : 'Start Practice with Rina'}</button>
      {attemptsLeft <= 0 && <p className={s.err}>You have used all practice attempts for this lesson.</p>}
      {err && <p className={s.err}>{err}</p>}
    </div>
  );
}

/* ═══════════ LESSON ═══════════ */
function LessonView({ id, me, refresh, go }) {
  const lesson = LESSONS.find(l => l.id === id);
  const st = me.lessons[id];
  const [local, setLocal] = useState({ watched: st.watched, practised: st.practised });
  useEffect(() => { setLocal({ watched: st.watched, practised: st.practised }); }, [id, st.watched, st.practised]);
  if (st.locked) return (
    <section className={s.wrapNarrow}><h1 className={s.h1s}>Lesson {id} is locked</h1>
      <p className={s.lead}>{lesson.bonus ? 'Bonus lessons unlock after you complete the nine core lessons.' : 'Complete the previous lesson to unlock this one.'}</p>
      <button className={s.cta} onClick={() => go('learn')}>Back to my dashboard</button></section>
  );
  const mark = (step, key, done) => { setLocal(l => ({ ...l, [key]: done })); api('step', { method: 'POST', body: { lesson: id, step, done } }).then(refresh).catch(() => {}); };
  const idx = LESSONS.findIndex(l => l.id === id);
  const nextLesson = LESSONS.slice(idx + 1).find(l => !(l.bonus && !me.lessons[l.id] ) && !me.lessons[l.id].locked) || null;
  const stepState = [true, local.watched, local.practised, st.status === 'completed', st.status === 'completed', st.status === 'completed'];

  return (<>
    <header className={s.lessonHead}>
      <p className={s.eyebrow}>{lesson.bonus ? `OPTIONAL BONUS ${id - 9}` : `LESSON ${id} OF 9`}{lesson.final ? ' · FINAL ASSESSMENT' : ''}</p>
      <h1 className={s.h1s}>{lesson.title}</h1>
      <p className={s.lead}>{lesson.goal}</p>
      <ol className={s.stepper}>
        {STEPS.map((t, i) => <li key={t} className={stepState[i] ? s.stepDone : ''}><span>{stepState[i] ? '✓' : i + 1}</span><em>{t}</em></li>)}
      </ol>
    </header>

    <section className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>1</span>Learn</h2>
      <p className={s.small}>{lesson.read}</p>
      {lesson.learn.map((p, i) => <p key={i} className={s.prose}>{p}</p>)}
    </section>

    <section className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>2</span>Watch and Listen</h2>
      <div className={s.demo}>
        <div className={s.demoBad}><p className={s.kicker}>LESS EFFECTIVE</p><p className={s.demoText}>{fmt(lesson.demo.bad)}</p><Clip src={`/audio/academy/lesson-${id}-flat.mp3`} label="Hear it" /></div>
        <div className={s.demoGood}><p className={s.kicker}>MORE EFFECTIVE</p><p className={s.demoText}>{fmt(lesson.demo.good)}</p><Clip src={`/audio/academy/lesson-${id}-guided.mp3`} label="Hear it" /></div>
      </div>
      <p className={s.small}>{lesson.demo.note}</p>
      <label className={s.tick}><input type="checkbox" checked={local.watched} onChange={e => mark('watch', 'watched', e.target.checked)} /> I have watched and listened to the demonstration</label>
    </section>

    <section className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>3</span>Practise Independently</h2>
      <p className={s.small}>Microphone off. Practise before you activate Rina.</p>
      {lesson.tryText.map((t, i) => <p key={i} className={s.say}>{t}</p>)}
      <p className={s.prose}>{lesson.tryTask}</p>
      <label className={s.tick}><input type="checkbox" checked={local.practised} onChange={e => mark('practise', 'practised', e.target.checked)} /> I have practised this on my own</label>
    </section>

    <section className={`${s.block} ${s.rinaBlock}`}>
      <h2 className={s.h2}><span className={s.sn}>4</span>Practise with Rina</h2>
      <Practice key={id} lesson={lesson} st={{ ...st, watched: local.watched, practised: local.practised }} me={me} refresh={refresh} go={go} nextLesson={nextLesson} />
    </section>

    <section className={s.block}>
      <h2 className={s.h2}><span className={s.sn}>6</span>What you learned</h2>
      <p className={s.learned}>{lesson.learned}</p>
      {st.status === 'completed' && <p className={s.done}>Lesson completed. Your progress is saved.</p>}
      <div className={s.heroBtns}>
        <button className={s.ghost} onClick={() => go('learn')}>My dashboard</button>
        {nextLesson && st.status === 'completed' && <button className={s.cta} onClick={() => go('lesson', nextLesson.id)}>Next: {nextLesson.title}</button>}
      </div>
    </section>
  </>);
}

/* ═══════════ PAGE ═══════════ */
const parseHash = h => { const m = /^#lesson-(\d+)$/.exec(h || ''); return m ? { v: 'lesson', id: +m[1] } : h === '#learn' ? { v: 'learn' } : { v: 'landing' }; };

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
    const hash = v === 'lesson' ? `#lesson-${id}` : v === 'learn' ? '#learn' : '';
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