import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

const UI_TEXT = {
  ko: {
    altBtn: '다른 Google 계정으로 로그인 (팝업)',
    signingIn: 'Google 로그인 중...',
    loadingSdk: 'Google 로그인 버튼 불러오는 중...',
    errorPopup: 'Google 로그인 팝업이 닫혔거나 차단되었습니다. 위 공식 Google 버튼을 눌러 로그인해 보세요.',
    errorConfig: 'Google 로그인 클라이언트 설정(VITE_GOOGLE_CLIENT_ID)이 비어 있습니다.'
  },
  id: {
    altBtn: 'Masuk dengan akun Google lain (Pop-up)',
    signingIn: 'Masuk dengan Google...',
    loadingSdk: 'Memuat tombol login Google...',
    errorPopup: 'Pop-up login Google ditutup atau diblokir. Silakan gunakan tombol Google resmi di atas.',
    errorConfig: 'Konfigurasi Google Client ID belum diatur.'
  },
  en: {
    altBtn: 'Use another Google account (Pop-up)',
    signingIn: 'Signing in with Google...',
    loadingSdk: 'Loading Google Sign-In...',
    errorPopup: 'Google login popup was closed or blocked. Please use the official Google button above.',
    errorConfig: 'Google Client ID is not configured.'
  }
};

const decodeGoogleJwt = (token) => {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
};

const Login = () => {
  const { login } = useAuth();
  const { t, userLang, changeUserLang } = useLanguage();
  const ui = UI_TEXT[userLang] || UI_TEXT.ko;

  const loginRef = useRef(login);
  const tokenClientRef = useRef(null);
  const signInDivRef = useRef(null);

  const [sdkReady, setSdkReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    loginRef.current = login;
  }, [login]);

  useEffect(() => {
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      setErrorMsg(ui.errorConfig);
      return;
    }

    const setupGoogleAuth = () => {
      if (!window.google?.accounts) return false;

      // 1. 공식 Google Identity Services 버튼 (팝업 차단 환경/FedCM에서도 안정 동작)
      if (window.google.accounts.id && signInDivRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => {
              try {
                if (!response?.credential) {
                  setErrorMsg(ui.errorPopup);
                  return;
                }
                const userObject = decodeGoogleJwt(response.credential);
                loginRef.current({
                  name: userObject.name || userObject.email?.split('@')[0] || 'User',
                  email: userObject.email,
                  picture: userObject.picture || '',
                  token: response.credential
                });
              } catch (err) {
                console.error('Google JWT Decode Error:', err);
                setErrorMsg(`${ui.errorPopup} (${err.message || 'decode'})`);
              }
            },
            auto_select: false,
            cancel_on_tap_outside: true,
            use_fedcm_for_prompt: true
          });

          signInDivRef.current.innerHTML = '';
          window.google.accounts.id.renderButton(signInDivRef.current, {
            theme: 'outline',
            size: 'large',
            width: 300,
            shape: 'pill',
            text: 'continue_with',
            locale: userLang || 'ko'
          });
        } catch (err) {
          console.error('GSI Render Error:', err);
        }
      }

      // 2. OAuth2 팝업 클라이언트를 미리 초기화 (클릭 시 동기 호출로 Safari/Chrome 팝업 차단 회피)
      if (window.google.accounts.oauth2) {
        try {
          tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            callback: async (tokenResponse) => {
              try {
                if (!tokenResponse?.access_token) {
                  setIsSigningIn(false);
                  setErrorMsg(ui.errorPopup);
                  return;
                }
                const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
                });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const profile = await res.json();
                if (!profile?.email) throw new Error('No email');
                loginRef.current({
                  name: profile.name || profile.email.split('@')[0],
                  email: profile.email,
                  picture: profile.picture || '',
                  token: tokenResponse.access_token
                });
              } catch (err) {
                console.error('OAuth UserInfo Error:', err);
                setErrorMsg(`${ui.errorPopup} (${err.message || 'userinfo'})`);
              } finally {
                setIsSigningIn(false);
              }
            },
            error_callback: (err) => {
              console.error('OAuth Popup Error:', err);
              setIsSigningIn(false);
              const code = err?.type || err?.message || 'popup';
              setErrorMsg(`${ui.errorPopup} [${code}]`);
            }
          });
        } catch (err) {
          console.error('OAuth2 Init Error:', err);
        }
      }

      setSdkReady(true);
      return true;
    };

    if (setupGoogleAuth()) return;

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      if (setupGoogleAuth() || attempts > 35) {
        clearInterval(interval);
      }
    }, 300);

    return () => clearInterval(interval);
  }, [userLang]);

  const handlePopupFallback = () => {
    setErrorMsg('');
    if (!tokenClientRef.current) {
      setErrorMsg(ui.loadingSdk);
      return;
    }
    setIsSigningIn(true);
    try {
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      setIsSigningIn(false);
      setErrorMsg(`${ui.errorPopup} (${err.message || 'init'})`);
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
          padding: '2rem 1.75rem 2.1rem',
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
            margin: '0 0 1.5rem 0',
            lineHeight: '1.5'
          }}
        >
          {t('login_subtitle_1')}
        </p>

        {/* 4. 공식 Google 로그인 버튼 (React 자식과 완전 분리해 removeChild 충돌 방지) */}
        <div style={{ width: '100%', minHeight: '44px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          {!sdkReady && (
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: '600', marginBottom: '4px' }}>
              {ui.loadingSdk}
            </span>
          )}
          <div
            ref={signInDivRef}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          />
        </div>

        {/* 5. 보조: 팝업으로 다른 Google 계정 선택 (사전 초기화된 OAuth2 클라이언트 사용) */}
        {sdkReady && (
          <button
            type="button"
            onClick={handlePopupFallback}
            disabled={isSigningIn}
            style={{
              marginTop: '0.85rem',
              background: 'none',
              border: 'none',
              color: '#64748b',
              fontSize: '0.79rem',
              fontWeight: '700',
              cursor: isSigningIn ? 'wait' : 'pointer',
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
              padding: '4px 8px'
            }}
          >
            {isSigningIn ? ui.signingIn : ui.altBtn}
          </button>
        )}

        {errorMsg && (
          <p
            style={{
              margin: '0.75rem 0 0',
              fontSize: '0.78rem',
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
