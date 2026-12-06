import React, { useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

const Login = () => {
  const { login } = useAuth();
  const { t, userLang, changeUserLang } = useLanguage();

  useEffect(() => {
    /* global google */
    const initGoogle = () => {
      try {
        if (window.google?.accounts?.id) {
          google.accounts.id.initialize({
            client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
            callback: handleCallbackResponse,
            auto_select: false,
            cancel_on_tap_outside: false
          });
          const signInDiv = document.getElementById('signInDiv');
          if (signInDiv) {
            signInDiv.innerHTML = '';
            google.accounts.id.renderButton(signInDiv, {
              theme: 'outline',
              size: 'large',
              width: '100%',
              shape: 'pill'
            });
          }
        }
      } catch (err) {
        console.error('Google Init Error:', err);
      }
    };

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (window.google?.accounts?.id) {
        initGoogle();
        clearInterval(interval);
      } else if (attempts > 20) {
        clearInterval(interval);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [userLang]);

  const decodeGoogleJwt = (token) => {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  };

  const handleCallbackResponse = (response) => {
    try {
      const userObject = decodeGoogleJwt(response.credential);
      login({
        name: userObject.name,
        email: userObject.email,
        picture: userObject.picture,
        token: response.credential
      });
    } catch (err) {
      console.error('Google Login Decode Error:', err);
      alert('Google login failed. Please try again.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-color)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1.25rem'
    }}>
      <div style={{
        maxWidth: '420px',
        width: '100%',
        background: '#fff',
        borderRadius: '20px',
        padding: '2rem 1.75rem',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-md)',
        textAlign: 'center'
      }}>
        {/* 언어 즉시 선택 */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: 'var(--surface-subtle)',
          padding: '3px',
          borderRadius: '10px',
          marginBottom: '1.25rem',
          gap: '3px'
        }}>
          {[
            { code: 'ko', label: '한국어' },
            { code: 'id', label: 'Indonesia' },
            { code: 'en', label: 'English' }
          ].map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => changeUserLang(l.code)}
              style={{
                padding: '5px 12px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.78rem',
                fontWeight: userLang === l.code ? '700' : '600',
                background: userLang === l.code ? '#fff' : 'transparent',
                color: userLang === l.code ? 'var(--text-color)' : 'var(--text-muted)',
                boxShadow: userLang === l.code ? 'var(--shadow-sm)' : 'none'
              }}
            >
              {l.label}
            </button>
          ))}
        </div>

        <img
          src="/images/malo/mascot-duo.jpg"
          alt="Malo"
          style={{ width: '132px', height: '132px', objectFit: 'cover', borderRadius: '24px', marginBottom: '1rem', border: '1px solid var(--border-color)' }}
        />

        <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: 'var(--text-color)', margin: '0 0 0.4rem 0', letterSpacing: '-0.5px' }}>
          Malo
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '0 0 1.5rem 0', lineHeight: '1.5' }}>
          {t('login_subtitle_1')}
        </p>

        <div id="signInDiv" style={{ display: 'flex', justifyContent: 'center', minHeight: '44px' }} />
      </div>
    </div>
  );
};

export default Login;
