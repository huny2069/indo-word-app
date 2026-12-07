import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

const UI_TEXT = {
  ko: {
    noPopupBtn: '팝업 없이 현재 창에서 Google 로그인',
    altPopupBtn: '팝업으로 다른 Google 계정 선택',
    signingIn: 'Google 로그인 처리 중...',
    loadingSdk: 'Google 로그인 준비 중...',
    popupBlockedHint: '브라우저에서 팝업이 차단되어 있습니다. 아래 [팝업 없이 현재 창에서 Google 로그인] 버튼을 눌러 로그인하거나, 주소창 우측에서 팝업을 허용해 주세요.',
    errorConfig: 'Google 로그인 클라이언트 설정(VITE_GOOGLE_CLIENT_ID)이 비어 있습니다.'
  },
  id: {
    noPopupBtn: 'Masuk Google Tanpa Pop-up (Halaman Ini)',
    altPopupBtn: 'Pilih akun Google lain (Pop-up)',
    signingIn: 'Memproses login Google...',
    loadingSdk: 'Menyiapkan login Google...',
    popupBlockedHint: 'Pop-up diblokir oleh browser Anda. Gunakan tombol [Masuk Google Tanpa Pop-up] di bawah ini atau izinkan pop-up di browser.',
    errorConfig: 'Konfigurasi Google Client ID belum diatur.'
  },
  en: {
    noPopupBtn: 'Sign in with Google (No Pop-up)',
    altPopupBtn: 'Choose another Google account (Pop-up)',
    signingIn: 'Signing in with Google...',
    loadingSdk: 'Preparing Google Sign-In...',
    popupBlockedHint: 'Pop-ups are blocked by your browser. Tap [Sign in with Google (No Pop-up)] below, or allow pop-ups for this site.',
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

  // 0. 팝업 없는 리다이렉트 로그인 복귀 처리 (#access_token=...)
  useEffect(() => {
    const hash = window.location.hash || '';
    if (!hash.includes('access_token=')) return;

    const params = new URLSearchParams(hash.replace(/^#/, ''));
    const accessToken = params.get('access_token');
    if (!accessToken) return;

    // 주소창에서 토큰 즉시 제거
    try {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } catch {}

    setIsSigningIn(true);
    fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` }
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((profile) => {
        if (!profile?.email) throw new Error('No email');
        loginRef.current({
          name: profile.name || profile.email.split('@')[0],
          email: profile.email,
          picture: profile.picture || '',
          token: accessToken
        });
      })
      .catch((err) => {
        console.error('Google Redirect Login Error:', err);
        setErrorMsg(`${ui.popupBlockedHint} (${err.message})`);
      })
      .finally(() => {
        setIsSigningIn(false);
      });
  }, []);

  useEffect(() => {
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      setErrorMsg(ui.errorConfig);
      return;
    }

    const setupGoogleAuth = () => {
      if (!window.google?.accounts) return false;

      // 1. 공식 Google Identity Services 버튼 + 팝업 없는 One Tap / FedCM 자동 호출
      if (window.google.accounts.id && signInDivRef.current) {
        try {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => {
              try {
                if (!response?.credential) return;
                const userObject = decodeGoogleJwt(response.credential);
                loginRef.current({
                  name: userObject.name || userObject.email?.split('@')[0] || 'User',
                  email: userObject.email,
                  picture: userObject.picture || '',
                  token: response.credential
                });
              } catch (err) {
                console.error('Google JWT Decode Error:', err);
                setErrorMsg(`로그인 처리 오류 (${err.message})`);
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

          // 팝업 없이 브라우저 네이티브로 뜨는 Google One Tap 자동 표시 시도
          try {
            window.google.accounts.id.prompt();
          } catch {}
        } catch (err) {
          console.error('GSI Render Error:', err);
        }
      }

      // 2. OAuth2 팝업 클라이언트 사전 초기화
      if (window.google.accounts.oauth2) {
        try {
          tokenClientRef.current = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            callback: async (tokenResponse) => {
              try {
                if (!tokenResponse?.access_token) {
                  setIsSigningIn(false);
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
                setErrorMsg(`${ui.popupBlockedHint} (${err.message})`);
              } finally {
                setIsSigningIn(false);
              }
            },
            error_callback: (err) => {
              console.error('OAuth Popup Error:', err);
              setIsSigningIn(false);
              if (err?.type === 'popup_failed_to_open') {
                // 팝업이 차단된 환경이면 즉시 팝업 없는 리다이렉트 로그인으로 자동 전환!
                handleNoPopupRedirectLogin();
                return;
              }
              setErrorMsg(ui.popupBlockedHint);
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

  // 팝업 없이 현재 창 이동(Redirect)으로 Google OAuth 로그인
  const handleNoPopupRedirectLogin = () => {
    setErrorMsg('');
    const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      setErrorMsg(ui.errorConfig);
      return;
    }
    setIsSigningIn(true);
    const redirectUri = `${window.location.origin}/`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('prompt', 'select_account');
    window.location.href = authUrl.toString();
  };

  const handlePopupFallback = () => {
    setErrorMsg('');
    if (!tokenClientRef.current) {
      handleNoPopupRedirectLogin();
      return;
    }
    setIsSigningIn(true);
    try {
      tokenClientRef.current.requestAccessToken({ prompt: 'select_account' });
    } catch {
      handleNoPopupRedirectLogin();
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
            margin: '0 0 1.4rem 0',
            lineHeight: '1.5'
          }}
        >
          {t('login_subtitle_1')}
        </p>

        {/* 4. 공식 Google 로그인 버튼 (React 자식과 완전 분리) */}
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

        {/* 5. 팝업 차단 환경 전용: 현재 창에서 바로 Google 로그인 (팝업 0%) */}
        <button
          type="button"
          onClick={handleNoPopupRedirectLogin}
          disabled={isSigningIn}
          style={{
            marginTop: '0.75rem',
            width: '300px',
            maxWidth: '100%',
            height: '42px',
            borderRadius: '999px',
            border: '1.5px solid #c7d2fe',
            background: '#eef2ff',
            color: '#3730a3',
            fontSize: '0.83rem',
            fontWeight: '800',
            cursor: isSigningIn ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          {isSigningIn ? ui.signingIn : ui.noPopupBtn}
        </button>

        {sdkReady && (
          <button
            type="button"
            onClick={handlePopupFallback}
            disabled={isSigningIn}
            style={{
              marginTop: '0.55rem',
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              fontSize: '0.75rem',
              fontWeight: '600',
              cursor: isSigningIn ? 'wait' : 'pointer',
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
              padding: '3px 6px'
            }}
          >
            {ui.altPopupBtn}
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
