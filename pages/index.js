import { useRouter } from 'next/router';
import { useState, useEffect, useRef } from 'react';
import styles from '../styles/Home.module.css';

function useAutoUnmute(ref) {
  useEffect(() => {
    if (!ref.current) return;
    const video = ref.current;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6) {
          video.muted = false;
          video.play().catch(() => { video.muted = true; video.play(); });
        } else {
          video.muted = true;
        }
      },
      { threshold: 0.6 }
    );
    obs.observe(video);
    return () => obs.disconnect();
  }, []);
}

function AutoUnmuteVideo({ src, className }) {
  const ref = useRef(null);
  useAutoUnmute(ref);
  return (
    <video
      ref={ref}
      className={className}
      autoPlay
      muted
      loop
      playsInline
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}

export default function Home() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Mobile only: video fits full width (no crop). Hero = nav space + video.
  // Eyebrow, button and caption are compact and sit INSIDE the video's lower part (like the other videos).
  const heroSectionStyle = isMobile
    ? {
        position: 'relative',
        height: 'auto',
        minHeight: 0,
        display: 'block',
        padding: '56px 0 0',
        background: '#000',
        overflow: 'hidden',
      }
    : undefined;
  const heroVideoStyle = isMobile
    ? { position: 'static', display: 'block', width: '100%', height: 'auto', objectFit: 'contain' }
    : undefined;
  const heroOverlayStyle = isMobile
    ? { top: '56px', background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0) 70%)' }
    : undefined;
  const heroContentStyle = isMobile
    ? {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: '26px',
        width: '100%',
        padding: '0 14px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 2,
      }
    : undefined;
  const heroEyebrowStyle = isMobile
    ? { fontSize: '10px', letterSpacing: '0.3em', marginBottom: '10px' }
    : undefined;
  const heroBtnStyle = isMobile
    ? { padding: '9px 12px', fontSize: '10.5px', letterSpacing: '0.08em', whiteSpace: 'nowrap', lineHeight: 1.3, width: '100%', maxWidth: '340px' }
    : undefined;
  const heroCaptionStyle = isMobile
    ? { position: 'relative', bottom: 'auto', left: 'auto', right: 'auto', marginTop: '14px', padding: '0 6px' }
    : undefined;
  const heroCaptionTextStyle = isMobile
    ? { fontSize: '19px', lineHeight: 1.15 }
    : undefined;

  return (
    <div className={styles.page}>

      {/* ── NAV ── */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.navLogo} onClick={() => router.push('/')}>
            Voice<span>Control</span> AI
          </div>
          <div className={styles.navLinks}>
            <a href="/pricing">Pricing</a>
            <a href="/programs">Programs</a>
            <a href="/academy">Academy</a>
            <a href="/login">Sign In</a>
          </div>
          <button className={styles.navCtaGold} onClick={() => router.push('/signup')}>
            Start Free
          </button>
          <button className={styles.burger} onClick={() => setMenuOpen(!menuOpen)}>
            <span /><span /><span />
          </button>
        </div>
        {menuOpen && (
          <div className={styles.mobileNav}>
            <a href="/pricing" onClick={() => setMenuOpen(false)}>Pricing</a>
            <a href="/programs" onClick={() => setMenuOpen(false)}>Programs</a>
            <a href="/academy" onClick={() => setMenuOpen(false)}>Academy</a>
            <a href="/login" onClick={() => setMenuOpen(false)}>Sign In</a>
            <a href="/signup" onClick={() => setMenuOpen(false)}>Start Free</a>
          </div>
        )}
      </nav>

      {/* ── HERO — UNTOUCHED ── */}
      {/* ── HERO SECTION ── */}
      <section className={styles.hero} style={heroSectionStyle}>
        <video className={styles.heroBgVideo} style={heroVideoStyle} autoPlay muted loop playsInline>
          <source src="/hero4.mp4" type="video/mp4" />
        </video>
        <div className={styles.heroOverlay} style={heroOverlayStyle} />
        
        <div className={styles.heroContent} style={heroContentStyle}>
          <p className={styles.heroEyebrow} style={heroEyebrowStyle}>
            VOICE CONTROL
          </p>
          <button
            className={styles.heroMainBtn}
            style={heroBtnStyle}
            onClick={() => router.push('/signup')}
          >
            MEET RINA, YOUR AI VOICE COACH →
          </button>
          <div className={`${styles.videoStoryCaption} ${styles.heroStoryCaption}`} style={heroCaptionStyle}>
            
            <p style={heroCaptionTextStyle}>She struggled to make her voice heard.</p>
          </div>
        </div>
      </section>

      {/* ── PROBLEM & SOLUTION SECTION ── */}
      <section className={styles.statementSection} style={{ height: 'auto', padding: '120px 40px' }}>
        <p className={styles.statementText}>
          Master Your Voice.<br />
          <span>Command Any Room.</span>
        </p>

        <p style={{
          maxWidth: '720px',
          margin: '24px auto 0',
          color: 'var(--muted)',
          fontSize: '18px',
          lineHeight: '1.7',
          textAlign: 'center',
          fontWeight: '400'
        }}>
          Public speaking anxiety, filler words, shaky pitch, and weak delivery silent your true potential. 
          <strong> VoiceControl AI</strong> is your 24/7 personal speech coach—giving you real-time AI feedback 
          to refine your tone, eliminate vocal flaws, and help you speak with undeniable authority.
        </p>

        {/* 3 Key Benefits Grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '32px',
          maxWidth: '1100px',
          width: '100%',
          marginTop: '60px'
        }}>
          <div style={{ padding: '24px', textAlign: 'center', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-display)', marginBottom: '12px', color: 'var(--text)' }}>
              Real-Time AI Feedback
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6', margin: 0 }}>
              Practice speeches, presentations, or daily conversations while AI analyzes your pitch, pace, and vocal clarity instantly.
            </p>
          </div>

          <div style={{ padding: '24px', textAlign: 'center', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-display)', marginBottom: '12px', color: 'var(--text)' }}>
              Eliminate Filler Words
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6', margin: 0 }}>
              Say goodbye to &ldquo;umms,&rdquo; &ldquo;ahhs,&rdquo; and nervous pauses. Build smooth, persuasive speech habits effortlessly.
            </p>
          </div>

          <div style={{ padding: '24px', textAlign: 'center', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: '20px', fontFamily: 'var(--font-display)', marginBottom: '12px', color: 'var(--text)' }}>
              Tailored Coaching Sessions
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6', margin: 0 }}>
              Work with <strong>Rina</strong>, your AI voice coach, through custom drills tailored to your specific communication goals.
            </p>
          </div>
        </div>

        <button className={styles.statementBtn} style={{ marginTop: '50px' }} onClick={() => router.push('/signup')}>
          START FREE TRAINING →
        </button>
      </section>

      {/* ── VIDEO 1 ── */}
      <section className={styles.videoFull}>
        <AutoUnmuteVideo src="/middle1.mp4" className={styles.videoFullEl} />
        <div className={`${styles.videoStoryCaption} ${styles.challengeStoryCaption}`}>
          
          <p>Then she met Rina, her AI Voice Coach.</p>
        </div>
      </section>

      {/* ── HOW IT WORKS SECTION ── */}
      <section className={styles.textMoment} style={{ height: 'auto', padding: '120px 40px' }}>
        <p className={styles.textMomentLine}>How VoiceControl Works</p>
        <p className={styles.textMomentLineSub}><span>3 Steps to Vocal Excellence</span></p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: '40px',
          maxWidth: '1100px',
          width: '100%',
          marginTop: '60px'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '36px', color: 'var(--gold)', fontWeight: '700', fontFamily: 'var(--font-display)', marginBottom: '12px' }}>01</div>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: 'var(--text)' }}>Record or Speak Live</h4>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6' }}>
              Speak naturally into your device during practice drills, meeting prep, or presentation rehearsals.
            </p>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '36px', color: 'var(--gold)', fontWeight: '700', fontFamily: 'var(--font-display)', marginBottom: '12px' }}>02</div>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: 'var(--text)' }}>Instant AI Diagnostics</h4>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6' }}>
              Get detailed metrics on tone, projection, cadence, filler words, and audience engagement impact.
            </p>
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '36px', color: 'var(--gold)', fontWeight: '700', fontFamily: 'var(--font-display)', marginBottom: '12px' }}>03</div>
            <h4 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px', color: 'var(--text)' }}>Transform &amp; Own The Room</h4>
            <p style={{ fontSize: '14px', color: 'var(--muted)', lineHeight: '1.6' }}>
              Apply AI insights to continuously refine your voice and deliver high-impact presentations every time.
            </p>
          </div>
        </div>
      </section>

      {/* ── VIDEO 2 ── */}
      <section className={styles.videoFull}>
        <AutoUnmuteVideo src="/last1.mp4" className={styles.videoFullEl} />
        <div className={styles.videoStoryCaption}>
          
          <p>Now she speaks. And the room listens.</p>
        </div>
      </section>

      {/* ── FINAL CTA SECTION ── */}
      <section className={styles.ctaSection} style={{ height: 'auto', padding: '120px 40px' }}>
        <p className={styles.ctaLine}>Ready to elevate<br /><span>your voice?</span></p>
        <p style={{
          maxWidth: '600px',
          margin: '20px auto 0',
          color: 'var(--muted)',
          fontSize: '16px',
          lineHeight: '1.6',
          textAlign: 'center'
        }}>
          Join thousands of executives, creators, and public speakers using VoiceControl AI to turn their speech into their greatest asset.
        </p>
        <button className={styles.ctaBtn} onClick={() => router.push('/signup')}>
          BEGIN YOUR FREE JOURNEY →
        </button>
      </section>

      {/* ── FOOTER ── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerLogo}>Voice<span>Control</span> AI</div>
          <div className={styles.footerCols}>
            <div className={styles.footerCol}>
              <p className={styles.footerColHead}>Product</p>
              <a href="/pricing">Pricing</a>
              <a href="/programs">Programs</a>
              <a href="/academy">Academy</a>
              <a href="#">Voice Control Method</a>
            </div>
            <div className={styles.footerCol}>
              <p className={styles.footerColHead}>Company</p>
              <a href="#">About</a>
              <a href="/login">Sign In</a>
              <a href="/signup">Start Free</a>
            </div>
            <div className={styles.footerCol}>
              <p className={styles.footerColHead}>Follow</p>
              <a href="#">Instagram</a>
              <a href="#">YouTube</a>
              <a href="#">LinkedIn</a>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <p>© 2025 Voice Control AI</p>
            <div className={styles.footerLegal}>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}