/* Say It AI: sign in / sign up   pages/sayit-auth.js   (styles/SayItAuth.module.css, public/say-it-ai-seals.png)
   Uses the site's existing accounts (/auth/login, /auth/register, Google), but looks and sounds like Say It AI,
   and sends the Say It welcome email (not the Voice Control one). Opens as /sayit-auth?mode=login|signup&next=/how-to-say-it */
import Head from 'next/head';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import s from '../styles/SayItAuth.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || '';
const HOME = '/how-to-say-it';

function safeNext(n) {                       // internal paths only (no open redirects)
  if (typeof n !== 'string' || !n.startsWith('/') || n.startsWith('//') || n.includes('\\')) return HOME;
  return n;
}
async function post(path, body) {
  const r = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const det = d.detail;
    throw new Error(typeof det === 'string' ? det : Array.isArray(det) ? (det[0]?.msg || 'Please check your details.') : 'Something went wrong. Please try again.');
  }
  return d;
}

export default function SayItAuth() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [gBusy, setGBusy] = useState(false);

  useEffect(() => {
    if (!router.isReady) return;
    setMode(router.query.mode === 'signup' ? 'signup' : 'login');
    if (router.query.error) setErr('Google sign-in did not work. Please try again or use your email.');
  }, [router.isReady, router.query.mode, router.query.error]);
  const signup = mode === 'signup';
  const next = () => safeNext(router.query.next);
  const set = k => e => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const email = form.email.trim();
      let d;
      if (signup) {
        if (form.password.length < 8) throw new Error('Please choose a password with at least 8 characters.');
        const name = form.name.trim();
        d = await post('/auth/register?source=sayit', { name, full_name: name, email, password: form.password });
        if (!d.access_token) d = await post('/auth/login', { email, password: form.password });   // register did not sign in by itself
      } else {
        d = await post('/auth/login', { email, password: form.password });
      }
      localStorage.setItem('token', d.access_token);
      if (d.user) localStorage.setItem('user', JSON.stringify(d.user));
      router.push(next());
    } catch (x) { setErr(x.message || 'Something went wrong. Please try again.'); }
    setBusy(false);
  }
  function google() {
    setGBusy(true);
    try { sessionStorage.setItem('post_login_next', next()); } catch {}
    window.location.href = `${API}/auth/google?source=sayit`;
  }
  function swap(m) { setMode(m); setErr(''); router.replace({ pathname: '/sayit-auth', query: { ...router.query, mode: m } }, undefined, { shallow: true }); }

  return (
    <div className={s.page}>
      <Head>
        <title>{signup ? 'Sign up' : 'Log in'} | Say It AI</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;0,8..60,700;1,8..60,600&display=swap" rel="stylesheet" />
      </Head>

      <header className={s.header}>
        <a href={HOME} aria-label="Say It AI" className={s.logo}>
          <img className={s.seals} src="images/say-it-ai-seals.png" alt="" width="130" height="82" />
          <span className={s.logoDiv} aria-hidden="true" />
          <span className={s.logoText}><b>Say It AI</b><em>Every voice matters.</em></span>
        </a>
      </header>

      <main className={s.main}>
        <div className={s.card}>
          <h1 className={s.h1}>{signup ? 'Create your free account' : 'Welcome back'}</h1>
          <p className={s.sub}>{signup ? 'Hear your next sentence. It takes a minute.' : 'Log in to keep hearing how to say it.'}</p>

          <div className={s.tabs} role="tablist">
            <button type="button" role="tab" aria-selected={!signup} className={`${s.tab} ${!signup ? s.tabOn : ''}`} onClick={() => swap('login')}>Log In</button>
            <button type="button" role="tab" aria-selected={signup} className={`${s.tab} ${signup ? s.tabOn : ''}`} onClick={() => swap('signup')}>Sign Up</button>
          </div>

          {err && <div className={s.error} role="alert">{err}</div>}

          <button type="button" className={s.google} onClick={google} disabled={gBusy}>
            {gBusy ? 'Connecting…' : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                {signup ? 'Sign up with Google' : 'Continue with Google'}
              </>
            )}
          </button>
          <div className={s.divider}><span>or use your email</span></div>

          <form onSubmit={submit} className={s.form}>
            {signup && (
              <label className={s.field}><span>Name</span>
                <input type="text" autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} required />
              </label>
            )}
            <label className={s.field}><span>Email</span>
              <input type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
            </label>
            <label className={s.field}><span>Password</span>
              <span className={s.pw}>
                <input type={show ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} placeholder={signup ? 'At least 8 characters' : 'Your password'} value={form.password} onChange={set('password')} required />
                <button type="button" className={s.eye} onClick={() => setShow(o => !o)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
              </span>
            </label>
            <button type="submit" className={s.go} disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log In'}</button>
          </form>

          <p className={s.switch}>
            {signup ? 'Already have an account? ' : 'New to Say It AI? '}
            <button type="button" onClick={() => swap(signup ? 'login' : 'signup')}>{signup ? 'Log in' : 'Sign up free'}</button>
          </p>
        </div>
        <a href={HOME} className={s.back}>← Back to Say It AI</a>
      </main>
    </div>
  );
}
