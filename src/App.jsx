import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import { logAccess } from './api/supabase';
import { trackActivity, flushPendingLogs, isBotOrCrawler } from './utils/activityLogger';
import { useAuth } from './contexts/AuthContext';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';

import Dashboard from './pages/Dashboard';
import Dictionary from './pages/Dictionary';
import WordGenerate from './pages/WordGenerate';
import WordList from './pages/WordList';
import Learn from './pages/Learn';
import Settings from './pages/Settings';
import IncorrectNotes from './pages/IncorrectNotes';
import Translate from './pages/Translate';
import Guide from './pages/Guide';
import ApiKeyGuide from './pages/ApiKeyGuide';
import AdminStats from './pages/AdminStats';
import Community from './pages/Community';
import MyPage from './pages/MyPage';

function App() {
  const { user, isOnboarded, loading } = useAuth();

  useEffect(() => {
    // -1. [v20.56] 설정(Google Drive / Cloud TTS) 팝업 없는 리다이렉트 OAuth 복귀 처리
    try {
      const hash = window.location.hash || '';
      if (hash.includes('access_token=') && hash.includes('state=gcp_settings')) {
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const accessToken = params.get('access_token');
        const expiresInSec = Number(params.get('expires_in') || 3500);
        if (accessToken) {
          localStorage.setItem('gcp_access_token', accessToken);
          localStorage.setItem('gcp_token_expiry', String(Date.now() + Math.max(60, expiresInSec - 60) * 1000));
          localStorage.setItem('tts_engine', 'google');
          window.location.replace('/settings');
          return;
        }
      }
    } catch {}

    // 0. [v19.15] localStorage 오염 데이터 빈틈없는 자동 정리
    // 이전 버전에서 잘못 저장된 'gemini-...' 모델명을 TTS 음성으로 사용하던 문제를 완전히 소거합니다.
    ['google_tts_model_ko', 'google_tts_model_id', 'google_tts_model_en'].forEach(key => {
      const val = localStorage.getItem(key);
      if (val) {
        const isGemini = val.toLowerCase().includes('gemini');
        const hasHyphen = val.includes('-');
        // 언어코드 형식으로 시작하는지 체크 (ko-KR-, id-ID- 등)
        const isCorrectPrefix = /^[a-z]{2}-[A-Z]{2}-/.test(val);
        
        if (isGemini || !hasHyphen || !isCorrectPrefix) {
          console.warn(`[앱 시작] ⚠️ 오염된 TTS 모델 감지되어 자동 제거함: "${val}" (키: ${key})`);
          localStorage.removeItem(key);
        }
      }
    });

    // 1. 기기 식별 및 접속 로그 전송 (세션당 1회 기록 + 미전송 대기 로그 자동 동기화)
    let deviceId = localStorage.getItem('user_device_id');
    if (!deviceId) {
      deviceId = 'user_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
      localStorage.setItem('user_device_id', deviceId);
    }
    if (!sessionStorage.getItem('inko_session_started')) {
      sessionStorage.setItem('inko_session_started', 'true');
      if (!isBotOrCrawler()) {
        logAccess(deviceId, user?.email);
        trackActivity('SESSION_START', {
          email: user?.email,
          userName: user?.name,
          detail: user?.email ? `앱 접속 및 자동 로그인 세션 시작 (${user.email})` : '앱 접속 (로그인 전 방문)'
        });
      }
    } else {
      if (!isBotOrCrawler()) {
        flushPendingLogs();
      }
    }

    // 2. [v7.8] 전역 구글 세션 관리 (Silent Refresh)
    const handleSilentRefresh = () => {
      if (!window.google) return;
      const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      const SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/cloud-platform';
      
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: (res) => {
          if (res.access_token) {
            localStorage.setItem('gcp_access_token', res.access_token);
            const expiry = Date.now() + (res.expires_in || 3600) * 1000;
            localStorage.setItem('gcp_token_expiry', expiry.toString());
            console.log("Global session refreshed successfully.");
          }
        },
        error_callback: () => {} // Silent mode이므로 에러 무시
      });
      client.requestAccessToken({ prompt: '' });
    };

    const checkInterval = setInterval(() => {
      const expiry = localStorage.getItem('gcp_token_expiry');
      if (expiry) {
        const remaining = parseInt(expiry, 10) - Date.now();
        // 만료 10분 전이면 백그라운드 갱신
        if (remaining > 0 && remaining < 600000) {
          handleSilentRefresh();
        }
      }
    }, 60000); // 1분마다 체크

    return () => clearInterval(checkInterval);
  }, []);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#fffcf0' }}>Loading...</div>;

  return (
    <BrowserRouter>
      {!user ? (
        <Login />
      ) : !isOnboarded ? (
        <Onboarding />
      ) : (
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="dictionary" element={<Dictionary />} />
            <Route path="generate" element={<WordGenerate />} />
            <Route path="words" element={<WordList />} />
            <Route path="learn" element={<Learn />} />
            <Route path="translate" element={<Translate />} />
            <Route path="incorrect" element={<IncorrectNotes />} />
            <Route path="settings" element={<Settings />} />
            <Route path="api-guide" element={<ApiKeyGuide />} />
            <Route path="guide" element={<Guide />} />
            <Route path="community" element={<Community />} />
            <Route path="mypage" element={<MyPage />} />
            <Route path="statistics" element={<AdminStats />} />
          </Route>
        </Routes>
      )}
    </BrowserRouter>
  )
}

export default App;
