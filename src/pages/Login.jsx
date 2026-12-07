import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

const UI_TEXT = {
  ko: {
    googleBtn: 'Google 계정으로 계속하기',
    signingIn: 'Google 로그인 중...',
    loadingSdk: 'Google 로그인 준비 중...',
    errorPopup: 'Google 로그인 창이 닫혔거나 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.',
    errorConfig: 'Google 로그인 클라이언트 설정(VITE_GOOGLE_CLIENT_ID)이 비어 있습니다.'
  },
  id: {
    googleBtn: 'Lanjutkan dengan Google',
    signingIn: 'Masuk dengan Google...',
    loadingSdk: 'Menyiapkan login Google...',
    errorPopup: 'Jendela login Google ditutup atau diblokir. Izinkan pop-up lalu coba lagi.',
    errorConfig: 'Konfigurasi Google Client ID belum diatur.'
  },
  en: {
    googleBtn: 'Continue with Google',
    signingIn: 'Signing in with Google...',
    loadingSdk: 'Preparing Google Sign-In...',
    errorPopup: 'Google sign-in popup was closed or blocked. Please allow popups and try again.',
    errorConfig: 'Google Client ID is not configured.'
  }
};

const Login = () => {
  const { login } = useAuth();
  const { t, userLang, changeUserLang } = useLanguage();
  const ui = UI_TEXT[userLang] || UI_TEXT.ko;

  const [sdkReady, setSdkReady] = useState(() => Boolean(window.google?.accounts?.oauth2));
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (window.google?.accounts?.oauth2) {
      setSdkReady(true);
      return;
    }

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (window.google?.accounts?.oauth2) {
        setSdkReady(true);
        clearInterval(interval);
      } else if (attempts > 30) {
        clearInterval(interval);
      }
    }, 300);

    return () => clearInterval(interval);
  }, []);

  const handleGoogleLogin = () => {
    setErrorMsg('');
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      setErrorMsg(ui.errorConfig);
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      setErrorMsg(ui.loadingSdk);
      return;
    }

    try {
      setIsSigningIn(true);
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          try {
            if (!tokenResponse || !tokenResponse.access_token) {
              setIsSigningIn(false);
              setErrorMsg(ui.errorPopup);
              return;
            }

            const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
            });
            if (!res.ok) {
              throw new Error(`UserInfo HTTP ${res.status}`);
            }
            const profile = await res.json();
            if (!profile || !profile.email) {
              throw new Error('Missing user email from Google profile');
            }

            login({
              name: profile.name || profile.email.split('@')[0],
              email: profile.email,
              picture: profile.picture || '',
              token: tokenResponse.access_token
            });
          } catch (err) {
            console.error('Google OAuth Profile Error:', err);
            setErrorMsg(ui.errorPopup);
          } finally {
            setIsSigningIn(false);
          }
        },
        error_callback: (err) => {
          console.error('Google OAuth Popup Error:', err);
          setIsSigningIn(false);
          setErrorMsg(ui.errorPopup);
        }
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      console.error('Google Login Init Error:', err);
      setIsSigningIn(false);
      setErrorMsg(ui.errorPopup);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--bg-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1.25rem'
      }}
    >
      <div
        style={{
          maxWidth: '400px',
          width: '100%',
          background: '#ffffff',
          borderRadius: '24px',
          padding: '2rem 1.75rem 2.2rem',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}
      >
        {/* 1. 언어 선택 세그먼트 (상단 정중앙) */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--surface-subtle)',
            padding: '3px',
            borderRadius: '11px',
            marginBottom: '1.5rem',
            gap: '3px'
          }}
        >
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
                padding: '6px 13px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: userLang === l.code ? '800' : '600',
                background: userLang === l.code ? '#ffffff' : 'transparent',
                color: userLang === l.code ? 'var(--text-color)' : 'var(--text-muted)',
                boxShadow: userLang === l.code ? '0 1px 3px rgba(15,23,42,0.08)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              {l.label}
            </button>
          ))}
        </div>

        {/* 2. Malo 마스코트 이미지 (정중앙) */}
        <img
          src="/images/malo/mascot-duo.jpg"
          alt="Malo"
          style={{
            display: 'block',
            width: '124px',
            height: '124px',
            objectFit: 'cover',
            borderRadius: '24px',
            marginBottom: '1.1rem',
            border: '1px solid var(--border-color)',
            boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)'
          }}
        />

        {/* 3. 브랜드명 & 서브타이틀 */}
        <h1
          style={{
            fontSize: '1.85rem',
            fontWeight: '900',
            color: 'var(--text-color)',
            margin: '0 0 0.35rem 0',
            letterSpacing: '-0.5px'
          }}
        >
          Malo
        </h1>
        <p
          style={{
            color: 'var(--text-muted)',
            fontSize: '0.9rem',
            margin: '0 0 1.65rem 0',
            lineHeight: '1.5'
          }}
        >
          {t('login_subtitle_1')}
        </p>

        {/* 4. 즉시 반응하는 Google OAuth 로그인 버튼 */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isSigningIn || !sdkReady}
          style={{
            width: '100%',
            height: '48px',
            borderRadius: '999px',
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '0.93rem',
            fontWeight: '800',
            cursor: isSigningIn || !sdkReady ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            boxShadow: '0 2px 8px rgba(15, 23, 42, 0.06)',
            transition: 'all 0.15s ease',
            opacity: isSigningIn || !sdkReady ? 0.72 : 1
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z" />
          </svg>
          <span>{isSigningIn ? ui.signingIn : (!sdkReady ? ui.loadingSdk : ui.googleBtn)}</span>
        </button>

        {errorMsg && (
          <p
            style={{
              margin: '0.85rem 0 0',
              fontSize: '0.8rem',
              color: '#dc2626',
              fontWeight: '700',
              lineHeight: '1.45'
            }}
          >
            {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
};

export default Login;
