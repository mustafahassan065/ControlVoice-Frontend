import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import styles from '../styles/Exercises.module.css';
import today from '../styles/TodayPractice.module.css';

const CATEGORY_LABELS = {
  pause_control:  { label: 'Pause Control',   color: 'var(--teal)',   icon: '⏸️' },
  strong_endings: { label: 'Strong Endings',  color: 'var(--gold)',   icon: '⬇️' },
  pitch_movement: { label: 'Pitch Movement',  color: 'var(--purple)', icon: '🎵' },
  pace_control:   { label: 'Pace Control',    color: 'var(--green)',  icon: '🎯' },
};

// Today's Practice flow (listen -> shadow -> record)
const TODAY_STEPS = [
  { key: 'listen', label: 'Listen to Rina', hint: 'Play the example. Notice her pauses and pace.' },
  { key: 'shadow', label: 'Shadow Rina',    hint: 'Play it again and speak along, matching her pauses and pace.' },
  { key: 'record', label: 'Record and improve', hint: 'Say it in your own voice and get feedback.' },
];

// Audio link comes from the email URL, so only accept https audio from our storage/CDN
function getSafeAudioUrl(value) {
  if (typeof value !== 'string' || !value) return null;
  try {
    const u = new URL(value);
    const ok = u.protocol === 'https:' &&
      (u.hostname.endsWith('.amazonaws.com') || u.hostname.endsWith('.cloudfront.net'));
    return ok ? u.toString() : null;
  } catch (e) {
    return null;
  }
}

export default function Exercises() {
  const router = useRouter();
  const { report_id, s: sentenceParam, a: audioParam } = router.query;

  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeEx, setActiveEx] = useState(null);
  const [sentences, setSentences] = useState([]);
  const [loadingSentences, setLoadingSentences] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [todayStep, setTodayStep] = useState(0);
  const [todayEx, setTodayEx] = useState(null);
  const scrolledRef = useRef(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    if (report_id) {
      fetchRecommended(token, report_id);
    } else {
      fetchAll(token);
    }
  }, [report_id]);

  async function fetchRecommended(token, id) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/exercises/recommended/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setExercises(data.exercises);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchAll(token) {
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/exercises/all`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setExercises(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadSentences(exerciseId) {
    if (activeEx?.id === exerciseId && sentences.length > 0) return;
    setLoadingSentences(true);
    setSentences([]);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/exercises/practice-sentences/${exerciseId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok) setSentences(data.sentences);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSentences(false);
    }
  }

  function toggleExercise(ex) {
    if (activeEx?.id === ex.id) {
      setActiveEx(null);
      setSentences([]);
    } else {
      setActiveEx(ex);
      loadSentences(ex.id);
    }
  }

  // ── Today's Practice (from email link, or top recommended exercise) ──
  const emailSentence = typeof sentenceParam === 'string' ? sentenceParam.trim().slice(0, 300) : '';
  const emailAudio = getSafeAudioUrl(audioParam);
  const fallbackEx = emailSentence ? null : (todayEx || exercises[0] || null);
  const todaySentence = emailSentence || fallbackEx?.practice_template || '';
  const todayAudio = emailSentence ? emailAudio : (fallbackEx?.correct_audio_url || null);

  // Coming from the email: jump straight to Today's Practice once the page has loaded
  useEffect(() => {
    if (!router.isReady || loading || !emailSentence || scrolledRef.current) return;
    scrolledRef.current = true;
    setTimeout(() => {
      const el = document.getElementById('today-practice');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  }, [router.isReady, loading, emailSentence]);

  // Opened directly (no email link, no report_id): use top recommended exercise of the latest report
  useEffect(() => {
    if (!router.isReady || report_id || emailSentence) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    (async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const recRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/audio/my-recordings`, { headers });
        const recs = await recRes.json();
        if (!recRes.ok || !Array.isArray(recs)) return;
        const ids = recs.map(r => r?.report?.id).filter(Boolean);
        if (!ids.length) return;
        const latestId = Math.max(...ids);
        const exRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/exercises/recommended/${latestId}`, { headers });
        const exData = await exRes.json();
        if (exRes.ok && exData.exercises?.length) setTodayEx(exData.exercises[0]);
      } catch (err) {
        console.error(err);
      }
    })();
  }, [router.isReady, report_id, emailSentence]);

  function goRecord() {
    router.push(`/record?prompt=${encodeURIComponent(todaySentence)}`);
  }

  const categories = ['all', ...Object.keys(CATEGORY_LABELS)];
  const filtered = activeCategory === 'all'
    ? exercises
    : exercises.filter(ex => ex.category === activeCategory);

  return (
    <div className={styles.page}>
      <nav className={styles.navbar}>
        <div className={styles.navInner}>
          <div className={styles.logo} onClick={() => router.push('/')}>
            <div className={styles.logoIcon}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12h2M6 8v8M10 5v14M14 9v6M18 7v10M22 12h-2"/>
              </svg>
            </div>
            <span className={styles.logoText}>Voice<span>Control</span> AI</span>
          </div>
          <div className={styles.navRight}>
            <button className={styles.btnGhost} onClick={() => router.push('/dashboard')}>Dashboard</button>
            <button className={styles.btnGhost} onClick={() => router.push('/record')}>Record</button>
          </div>
        </div>
      </nav>

      <main className={styles.main}>
        <div className={styles.header}>
          <p className={styles.eyebrow}>
            {report_id ? 'Recommended For You' : 'Exercise Library'}
          </p>
          <h1 className={styles.heading}>
            {report_id ? 'Your Training Exercises' : 'All Exercises'}
          </h1>
          <p className={styles.sub}>
            {report_id
              ? 'These exercises target your weakest areas based on your latest assessment.'
              : 'Browse all 40 exercises across 4 categories.'}
          </p>
        </div>

        {/* TODAY'S PRACTICE */}
        {todaySentence && (
          <section id="today-practice" className={today.section}>
            <p className={today.eyebrow}>Today's Practice</p>
            <h2 className={today.title}>Your practice for today</h2>
            <p className={today.sentence}>&ldquo;{todaySentence}&rdquo;</p>

            <div className={today.steps}>
              {TODAY_STEPS.map((st, i) => (
                <button
                  key={st.key}
                  type="button"
                  className={`${today.stepBtn} ${todayStep === i ? today.stepBtnActive : ''} ${i < todayStep ? today.stepBtnDone : ''}`}
                  onClick={() => setTodayStep(i)}
                >
                  <span className={today.stepNum}>{i + 1}</span>
                  <span>{st.label}</span>
                </button>
              ))}
            </div>

            <div className={today.panel}>
              <h3 className={today.panelTitle}>{TODAY_STEPS[todayStep].label}</h3>
              <p className={today.panelHint}>{TODAY_STEPS[todayStep].hint}</p>

              {todayStep < 2 && (
                todayAudio ? (
                  <audio
                    key={todayStep}
                    controls
                    src={todayAudio}
                    className={today.audio}
                    preload="none"
                  />
                ) : (
                  <p className={today.noAudio}>Audio isn't available right now. Read the sentence aloud at a calm pace.</p>
                )
              )}

              {todayStep === 2 && (
                <button type="button" className={today.recordBtn} onClick={goRecord}>
                  Start recording
                </button>
              )}
            </div>

            <div className={today.nav}>
              <button
                type="button"
                className={today.navBtn}
                onClick={() => setTodayStep(s => Math.max(0, s - 1))}
                disabled={todayStep === 0}
              >
                Back
              </button>
              {todayStep < 2 && (
                <button type="button" className={today.navBtnPrimary} onClick={() => setTodayStep(s => Math.min(2, s + 1))}>
                  Next
                </button>
              )}
            </div>
          </section>
        )}

        {/* CATEGORY FILTER */}
        <div className={styles.filterRow}>
          {categories.map(cat => (
            <button
              key={cat}
              className={`${styles.filterBtn} ${activeCategory === cat ? styles.filterBtnActive : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat === 'all' ? 'All' : CATEGORY_LABELS[cat]?.label}
            </button>
          ))}
        </div>

        {/* EXERCISES */}
        {loading ? (
          <div className={styles.loadingBox}>
            <div className={styles.spinner}></div>
            <p>Loading exercises...</p>
          </div>
        ) : (
          <div className={styles.exercisesList}>
            {filtered.map((ex) => {
              const meta = CATEGORY_LABELS[ex.category];
              const isActive = activeEx?.id === ex.id;

              return (
                <div
                  key={ex.id}
                  className={`${styles.exerciseCard} ${isActive ? styles.exerciseCardActive : ''}`}
                >
                  {/* CARD HEADER */}
                  <div className={styles.cardHeader} onClick={() => toggleExercise(ex)}>
                    <div className={styles.cardLeft}>
                      <span className={styles.cardIcon}>{meta?.icon}</span>
                      <div>
                        <div className={styles.cardMeta}>
                          <span
                            className={styles.categoryBadge}
                            style={{ color: meta?.color, borderColor: `${meta?.color}44`, background: `${meta?.color}11` }}
                          >
                            {meta?.label}
                          </span>
                          {ex.priority && (
                            <span className={styles.priorityBadge}>
                              Priority #{ex.priority}
                            </span>
                          )}
                        </div>
                        <h3 className={styles.cardTitle}>{ex.title}</h3>
                      </div>
                    </div>
                    <div className={styles.cardArrow} style={{ transform: isActive ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6 9 12 15 18 9"/>
                      </svg>
                    </div>
                  </div>

                  {/* EXPANDED CONTENT */}
                  {isActive && (
                    <div className={styles.cardBody}>

                      {/* INSTRUCTION */}
                      <div className={styles.instructionBox}>
                        <p className={styles.instructionLabel}>How to practice</p>
                        <p className={styles.instructionText}>{ex.instruction}</p>
                      </div>

                      {/* WRONG / CORRECT AUDIO */}
                      {(ex.wrong_audio_url || ex.correct_audio_url) && (
                        <div className={styles.audioExamples}>
                          {ex.wrong_audio_url && (
                            <div className={styles.audioExample}>
                              <div className={styles.audioExampleHeader}>
                                <span className={styles.wrongDot}></span>
                                <p className={styles.audioExampleLabel}>Wrong Example</p>
                              </div>
                              <audio
                                controls
                                src={ex.wrong_audio_url}
                                className={styles.audioExamplePlayer}
                                preload="none"
                              />
                            </div>
                          )}
                          {ex.correct_audio_url && (
                            <div className={styles.audioExample}>
                              <div className={styles.audioExampleHeader}>
                                <span className={styles.correctDot}></span>
                                <p className={styles.audioExampleLabel}>Correct Example</p>
                              </div>
                              <audio
                                controls
                                src={ex.correct_audio_url}
                                className={styles.audioExamplePlayer}
                                preload="none"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* PRACTICE TEMPLATE */}
                      <div className={styles.templateBox}>
                        <p className={styles.templateLabel}>Practice Template</p>
                        <p className={styles.templateText}>"{ex.practice_template}"</p>
                      </div>

                      {/* GPT-4 PRACTICE SENTENCES */}
                      <div className={styles.sentencesBox}>
                        <p className={styles.sentencesLabel}>
                          Voice Control AI Practice Sentences
                          <span className={styles.aiTag}>AI</span>
                        </p>
                        {loadingSentences ? (
                          <div className={styles.sentencesLoading}>
                            <div className={styles.spinnerSmall}></div>
                            <span>Generating practice sentences...</span>
                          </div>
                        ) : (
                          <div className={styles.sentencesList}>
                            {sentences.map((s, i) => (
                              <div key={i} className={styles.sentenceItem}>
                                <span className={styles.sentenceNum}>{i + 1}</span>
                                <p className={styles.sentenceText}>"{s}"</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={styles.practiceNote}>
                        <span>🎯</span>
                        <p>Repeat each sentence 5 times. Focus on the technique described above. Record yourself and compare.</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
}