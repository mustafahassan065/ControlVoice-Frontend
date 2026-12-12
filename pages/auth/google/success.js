// pages/auth/google/success.js
// Google OAuth callback handler — saves token and redirects
import { useEffect } from 'react';
import { useRouter } from 'next/router';

// Only allow internal paths (blocks open-redirects like //evil.com)
function getSafeNext(next) {
  if (typeof next !== 'string') return '/dashboard';
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/dashboard';
  return next;
}

export default function GoogleSuccess() {
  const router = useRouter();

  useEffect(() => {
    const { token, onboarding, name } = router.query;
    if (!token) return;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ name: name || 'User' }));

    if (onboarding === 'true') {
      router.push('/onboarding');
    } else {
      // login.js saves where the user was heading (e.g. Today's Practice from an email)
      let next = '/dashboard';
      try {
        next = getSafeNext(sessionStorage.getItem('post_login_next'));
        sessionStorage.removeItem('post_login_next');
      } catch (e) {}
      router.push(next);
    }
  }, [router.query]);

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#080808', color: '#fff',
      fontFamily: 'Inter, sans-serif'
    }}>
      <p style={{ letterSpacing: '0.1em', opacity: 0.6 }}>Signing you in...</p>
    </div>
  );
}