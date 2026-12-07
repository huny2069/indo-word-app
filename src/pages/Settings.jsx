import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getWords, getFolders, addWord, addFolder } from '../db/database';
import { fetchGeminiModels, CURATED_MODELS, isDeprecatedOrUnsupportedModel, pickDefaultFastestModel } from '../api/geminiApi';
import { convertToCSV, parseCSV } from '../api/csvApi';
import { ALL_OFFLINE_WORDS } from '../data/offlineDatabase';
import { OFFLINE_CATEGORIES, getCategoryDisplayName } from '../data/categories';
import { CURRENT_VERSION, CURRENT_VERSION_DATE, CURRENT_VERSION_SUMMARY, getVersionSummary, PATCH_NOTES } from '../data/versionHistory';
import { uploadBackupToDrive, downloadBackupFromDrive, searchBackupFile, DICT_BACKUP_FILE } from '../api/driveApi';
import { useLanguage } from '../contexts/LanguageContext';
import { fetchGoogleVoices, playAudio } from '../api/ttsApi';
import { useAuth } from '../contexts/AuthContext';
import { trackActivity } from '../utils/activityLogger';
import { isAdminUser } from '../config/logConfig';
import { Sparkles, Eye, EyeOff, Volume2, BookOpen, BookMarked, CheckCircle, XCircle, Cloud, CreditCard, Key as KeyIcon, Monitor, RefreshCw, FileDown, FileUp, LogIn, Info, Coins, Calculator, RotateCcw, BarChart3, Filter } from 'lucide-react';
import TokenCostCard from '../components/TokenCostCard';
import { 
  isTokenCostVisible, 
  setTokenCostVisible, 
  getModelRates,
  getTokenUsageStats,
  resetTokenUsageStats,
  formatCost
} from '../utils/tokenCostTracker';

const Settings = () => {
  const { userLang, studyLang, changeUserLang, changeStudyLang, t } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [geminiKey, setGeminiKey] = useState('');
  const [modelList, setModelList] = useState([]);
  const [selectedGeminiModel, setSelectedGeminiModel] = useState('');
  const [loadingModels, setLoadingModels] = useState(false);
  const [loadingVoices, setLoadingVoices] = useState(false); 
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiStatus, setApiStatus] = useState('idle');
  const [showTokenCost, setShowTokenCost] = useState(isTokenCostVisible());
  const [usageStats, setUsageStats] = useState(getTokenUsageStats());
  const [selectedDictCat, setSelectedDictCat] = useState('discourse'); // 기본값: 문장 연결 & 담화 표지
  const [showPatchNotes, setShowPatchNotes] = useState(false);

  useEffect(() => {
    const handleStatsUpdate = (e) => {
      setUsageStats(e.detail?.stats || getTokenUsageStats());
    };
    window.addEventListener('token_usage_updated', handleStatsUpdate);
    return () =>window.removeEventListener('token_usage_updated', handleStatsUpdate);
  }, []);

  const handleToggleTokenCost = (checked) => {
    setTokenCostVisible(checked);
    setShowTokenCost(checked);
  };

  const handleResetTokenStats = () => {
    const confirmMsg = userLang === 'id'
      ? 'Apakah Anda yakin ingin mengatur ulang semua statistik penggunaan token dan biaya ke 0?'
      : userLang === 'en'
        ? 'Are you sure you want to reset all cumulative token usage and cost statistics to 0?'
        : '지금까지 누적된 모든 토큰 사용량과 요금 통계를 0으로 초기화하시겠습니까?';
    if (window.confirm(confirmMsg)) {
      resetTokenUsageStats();
      setUsageStats(getTokenUsageStats());
      alert(userLang === 'id' ? 'Statistik token dan biaya telah diatur ulang.' : userLang === 'en' ? 'Cumulative token and cost statistics have been reset.' : '누적 토큰 및 요금 통계가 깨끗하게 초기화되었습니다.');
    }
  };

  const [isAudioEnabled, setIsAudioEnabled] = useState(true); 
  const [ttsEngine, setTtsEngine] = useState('gemini');
  
  const defaultKrModel = 'ko-KR-Neural2-A';
  const defaultIdModel = 'id-ID-Chirp3-HD-Alnilam';
  const defaultEnModel = 'en-US-Neural2-F';
  
  const [googleTtsModelId, setGoogleTtsModelId] = useState(localStorage.getItem('google_tts_model_id') || defaultIdModel);
  const [googleTtsModelKo, setGoogleTtsModelKo] = useState(localStorage.getItem('google_tts_model_ko') || defaultKrModel);
  const [googleTtsModelEn, setGoogleTtsModelEn] = useState(localStorage.getItem('google_tts_model_en') || defaultEnModel);
  
  const [googleVoiceList, setGoogleVoiceList] = useState(JSON.parse(localStorage.getItem('google_voice_list') || '[]'));
  const [gcpAccessToken, setGcpAccessToken] = useState(localStorage.getItem('gcp_access_token') || '');
  const [userEmail, setUserEmail] = useState(localStorage.getItem('user_email') || '');
  
  const idVoices = React.useMemo(() =>googleVoiceList.filter(v =>v.languageCodes.some(lc =>lc.startsWith('id'))), [googleVoiceList]);
  const krVoices = React.useMemo(() =>googleVoiceList.filter(v =>v.languageCodes.some(lc =>lc.startsWith('ko'))), [googleVoiceList]);
  const enVoices = React.useMemo(() =>googleVoiceList.filter(v =>v.languageCodes.some(lc =>lc.startsWith('en'))), [googleVoiceList]);

  // 모델 ID를 translations.js 키 규격(예: 3_8_flash)으로 정규화하는 헬퍼
  const normalizeModelKey = (modelId) => {
    if (!modelId) return '3_8_flash';
    return modelId
      .replace('models/', '')
      .replace(/^gemini-/, '')
      .replace(/[^a-zA-Z0-9]/g, '_');
  };

  // 초보자도 쉽게 이해하는 3개국어(ko/id/en) 핵심 5종 AI 모델 가이드
  const getBeginnerModelGuide = (modelId, lang) => {
    const id = (modelId || '').toLowerCase();

    if (lang === 'id') {
      if (id.includes('3.1-flash-lite')) {
        return { badge: 'Default Tercepat', text: 'Paling ringan dan paling cepat. Cocok untuk pembuatan kosakata instan, terjemahan harian, dan penggunaan hemat.' };
      }
      if (id.includes('3.5-flash-lite')) {
        return { badge: 'Ringan & Lebih Akurat', text: 'Tetap sangat cepat seperti versi 3.1, namun lebih rapi dalam memahami kalimat dan arti kata.' };
      }
      if (id.includes('3.6-flash')) {
        return { badge: 'Standar Seimbang', text: 'Keseimbangan ideal antara kecepatan dan ketepatan tata bahasa untuk contoh kalimat dan belajar rutin.' };
      }
      if (id.includes('3.8-flash')) {
        return { badge: 'Performa Tinggi', text: 'Sangat baik untuk analisis akar kata, perbedaan nuansa, dan menyusun kuliah Guru Malo 8 tahap yang detail.' };
      }
      if (id.includes('hydrogen')) {
        return { badge: 'Penalaran Mendalam', text: 'Model generasi Gemini 4 dengan pemahaman konteks paling dalam untuk kuliah intensif dan terjemahan paling natural.' };
      }
      return { badge: 'Model AI', text: 'Cepat dan andal untuk pembuatan kosakata, terjemahan, dan pembelajaran bahasa.' };
    }

    if (lang === 'en') {
      if (id.includes('3.1-flash-lite')) {
        return { badge: 'Fastest Default', text: 'Lightest and fastest model. Best default for instant word generation, quick translations, and everyday study.' };
      }
      if (id.includes('3.5-flash-lite')) {
        return { badge: 'Light & Upgraded', text: 'Keeps ultra-fast Lite responsiveness while improving sentence comprehension and definition accuracy.' };
      }
      if (id.includes('3.6-flash')) {
        return { badge: 'Balanced Standard', text: 'Well-balanced speed and accuracy for reliable examples, grammar notes, and smooth translations.' };
      }
      if (id.includes('3.8-flash')) {
        return { badge: 'High-Performance Flash', text: 'Excels at detailed root/affix breakdowns, subtle nuance comparisons, and rich 8-step Malo Tutor lessons.' };
      }
      if (id.includes('hydrogen')) {
        return { badge: 'Flagship Reasoning', text: 'Next-gen Gemini 4 model delivering the deepest reasoning, most natural translations, and top-quality study lectures.' };
      }
      return { badge: 'AI Model', text: 'Fast and reliable for vocabulary generation, translation, and language lessons.' };
    }

    // 한국어 (기본)
    if (id.includes('3.1-flash-lite')) {
      return { badge: '초경량 기본 추천', text: '가장 빠르고 가벼운 기본 모델입니다. 부담 없이 빠른 단어 생성, 즉각적인 번역, 일상 학습에 가장 적합합니다.' };
    }
    if (id.includes('3.5-flash-lite')) {
      return { badge: '향상된 초고속 경량', text: '3.1 Flash Lite의 빠른 속도는 유지하면서 문장 이해도와 뜻·예문 정확도를 한 단계 끌어올린 경량 모델입니다.' };
    }
    if (id.includes('3.6-flash')) {
      return { badge: '균형 잡힌 표준형', text: '속도와 품질의 균형이 뛰어난 표준 Flash 모델입니다. 안정적인 단어 생성과 자연스러운 번역에 알맞습니다.' };
    }
    if (id.includes('3.8-flash')) {
      return { badge: '고성능 강의·분석형', text: '빠른 응답에 정교한 추론력을 더해 어근·접사 분해, 유사어 뉘앙스 비교, 8단계 선생님 특강에 특히 강합니다.' };
    }
    if (id.includes('hydrogen')) {
      return { badge: '차세대 심층 추론', text: 'Gemini 4 세대 플래그십 모델로, 가장 깊이 있는 문맥 이해와 최고 수준의 8단계 강의 노트·정밀 번역을 제공합니다.' };
    }
    return { badge: '표준 AI 모델', text: '단어 생성, 번역, 강의 노트에 안정적으로 사용할 수 있는 모델입니다.' };
  };

  // 모델 정보 필드를 가져오는 헬퍼 (구글 API 공식 메타데이터 우선)
  const getModelField = (model, field) => {
    if (!model) return '';
    if (model[field]) return model[field];
    const curated = CURATED_MODELS.find(c =>c.id === model.id);
    if (curated && curated[field]) return curated[field];
    return '';
  };

  // API를 통해 동적으로 가져온 modelList가 있는 경우 이를 우선 렌더링 대상으로 지정
  const displayModels = React.useMemo(() => {
    if (modelList && modelList.length >0) {
      return modelList.map(item => {
        const modelId = typeof item === 'string' ? item : item.id;
        const lowerId = modelId.toLowerCase();
        const normKey = normalizeModelKey(modelId);
        const curated = CURATED_MODELS.find(m =>m.id === modelId);

        const isPro = lowerId.includes('pro') || lowerId.includes('carbon');
        const isLite = lowerId.includes('lite') || lowerId.includes('8b');
        const cleanName = typeof item === 'object' && (item?.displayName || item?.name)
          ? (item.displayName || item.name)
          : modelId.split('-').map(part =>part.charAt(0).toUpperCase() + part.slice(1)).join(' ');

        const googleDesc = (typeof item === 'object' ? (item.googleDescription || item.description || '') : '').trim()
          || curated?.googleDescription
          || '';
        const shortDesc = (typeof item === 'object' ? item.shortDesc : '')
          || curated?.shortDesc
          || '';

        return {
          id: modelId,
          t_key: normKey,
          name: cleanName,
          shortDesc,
          googleDescription: googleDesc,
          speed: (typeof item === 'object' && item.speed) || curated?.speed || (isPro ? '느림' : isLite ? '매우 빠름' : '빠름'),
          speed_key: (typeof item === 'object' && item.speed_key) || curated?.speed_key || (isPro ? 'slow' : isLite ? 'very_fast' : 'fast'),
          tokens: (typeof item === 'object' && item.tokens) || curated?.tokens || (isPro ? '높음' : isLite ? '매우 낮음' : '낮음'),
          tokens_key: (typeof item === 'object' && item.tokens_key) || curated?.tokens_key || (isPro ? 'high' : isLite ? 'very_low' : 'low'),
          inputTokenLimit: typeof item === 'object' ? item.inputTokenLimit : undefined,
          outputTokenLimit: typeof item === 'object' ? item.outputTokenLimit : undefined
        };
      });
    }
    // API 갱신 전이거나 목록이 없는 경우 기본 폴백 목록(CURATED_MODELS) 표시
    return CURATED_MODELS;
  }, [modelList]);

  // 선택된 모델의 상세 정보를 콤팩트 카드에 바인딩하기 위해 색출하는 훅
  const selectedModelInfo = React.useMemo(() => {
    if (!displayModels || displayModels.length === 0) return null;
    return displayModels.find(m =>m.id === selectedGeminiModel) || displayModels[0];
  }, [displayModels, selectedGeminiModel]);

  const [isDriveOperating, setIsDriveOperating] = useState(false);
  const [ttsSpeed, setTtsSpeed] = useState(localStorage.getItem('tts_speed') || '1.0');

  const handleTtsSpeedChange = (value) => {
    setTtsSpeed(value);
    localStorage.setItem('tts_speed', value);
  };
  const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
  const SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/cloud-platform';

  // 팝업이 차단된 브라우저(PWA/모바일/팝업차단)에서 현재 창 이동으로 Google Cloud(드라이브+HD음성) 연동
  const redirectGoogleCloudAuth = () => {
    if (!CLIENT_ID) {
      alert('Google Client ID가 설정되어 있지 않습니다.');
      return;
    }
    const redirectUri = `${window.location.origin}/`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'token');
    authUrl.searchParams.set('scope', `openid email profile ${SCOPES}`);
    authUrl.searchParams.set('state', 'gcp_settings');
    authUrl.searchParams.set('prompt', 'select_account');
    window.location.href = authUrl.toString();
  };

  const requestFreshGoogleToken = (forcePrompt = false) => {
    return new Promise((resolve, reject) => {
      if (!window.google?.accounts?.oauth2) {
        redirectGoogleCloudAuth();
        return;
      }
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: (tokenResponse) => {
          if (tokenResponse && tokenResponse.access_token) {
            const expiresInSec = Number(tokenResponse.expires_in || 3500);
            const expiryTs = Date.now() + Math.max(60, expiresInSec - 60) * 1000;
            localStorage.setItem('gcp_access_token', tokenResponse.access_token);
            localStorage.setItem('gcp_token_expiry', String(expiryTs));
            setGcpAccessToken(tokenResponse.access_token);
            resolve(tokenResponse.access_token);
          } else {
            reject(new Error('Google 인증이 취소되었거나 토큰을 받지 못했습니다.'));
          }
        },
        error_callback: (err) => {
          if (err?.type === 'popup_failed_to_open') {
            redirectGoogleCloudAuth();
            return;
          }
          reject(new Error(err?.message || err?.type || 'Google 로그인 팝업이 차단되었거나 취소되었습니다.'));
        }
      });
      client.requestAccessToken(forcePrompt ? { prompt: 'consent' } : {});
    });
  };

  // 만료되었거나 401이 발생하면 자동으로 Google OAuth 토큰을 갱신하고 즉시 재시도하는 래퍼
  const runWithValidDriveToken = async (operation) => {
    const expiry = Number(localStorage.getItem('gcp_token_expiry') || 0);
    let token = gcpAccessToken || localStorage.getItem('gcp_access_token') || '';
    const isExpired = !token || (expiry > 0 && Date.now() >= expiry);

    if (isExpired) {
      token = await requestFreshGoogleToken(false);
    }

    try {
      return await operation(token);
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.includes('401') || msg.includes('invalid authentication') || msg.includes('UNAUTHENTICATED')) {
        localStorage.removeItem('gcp_access_token');
        localStorage.removeItem('gcp_token_expiry');
        setGcpAccessToken('');
        const refreshedToken = await requestFreshGoogleToken(false);
        return await operation(refreshedToken);
      }
      throw err;
    }
  };

  const handleGoogleLogin = (isSilent = false) => {
    if (!window.google?.accounts?.oauth2) {
      if (!isSilent) redirectGoogleCloudAuth();
      return;
    }
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: async (tokenResponse) => {
          if (tokenResponse && tokenResponse.access_token) {
            const expiresInSec = Number(tokenResponse.expires_in || 3500);
            localStorage.setItem('gcp_access_token', tokenResponse.access_token);
            localStorage.setItem('gcp_token_expiry', String(Date.now() + Math.max(60, expiresInSec - 60) * 1000));
            setGcpAccessToken(tokenResponse.access_token);
            try {
              const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
              });
              const userInfo = await userInfoRes.json();
              if (userInfo.email) {
                localStorage.setItem('user_email', userInfo.email.toLowerCase().trim());
                setUserEmail(userInfo.email.toLowerCase().trim());
              }
            } catch(e) {}
            setTtsEngine('google');
            localStorage.setItem('tts_engine', 'google');
            alert(t('msg_google_login_done'));
            window.location.reload();
          }
        },
        error_callback: (err) => {
          if (!isSilent && (err?.type === 'popup_failed_to_open' || err?.type === 'popup_closed')) {
            // 팝업 차단 시 무반응 대신 팝업 없는 현재 창 Google 연동으로 자동 전환
            redirectGoogleCloudAuth();
          }
        }
      });
      client.requestAccessToken(isSilent ? { prompt: '' } : {});
    } catch {
      if (!isSilent) redirectGoogleCloudAuth();
    }
  };

  useEffect(() => {
    const savedKey = localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY || '';
    setGeminiKey(savedKey);
    setIsAudioEnabled(localStorage.getItem('is_audio_enabled') !== 'false');
    setTtsEngine(localStorage.getItem('tts_engine') || 'gemini');

    let cleanedModels = [];
    const savedList = localStorage.getItem('geminiModelList');
    if (savedList) {
      try {
        const parsed = JSON.parse(savedList);
        // 캐시된 목록 중 사용 불가능한 구형/이미지/아르곤/스냅샷 모델 완전 삭제 및 대표 모델만 유지
        cleanedModels = parsed.filter(item => {
          const id = typeof item === 'string' ? item : item.id;
          const desc = typeof item === 'object' ? (item.googleDescription || item.description || '') : '';
          const disp = typeof item === 'object' ? (item.displayName || item.name || '') : '';
          return id && !isDeprecatedOrUnsupportedModel(id, desc, disp);
        });
        // 핵심 5종이 모두 포함되지 않은 구형 캐시는 최신 CURATED_MODELS 5종으로 정리
        if (cleanedModels.length < 5) {
          cleanedModels = CURATED_MODELS;
        }
        setModelList(cleanedModels);
        localStorage.setItem('geminiModelList', JSON.stringify(cleanedModels));
      } catch (e) {}
    }

    let savedModel = localStorage.getItem('selectedGeminiModel');
    // 초기 접속이거나 사용 불가능한 모델(아르곤·이미지·구형)이면 가장 빠르고 가벼운 기본 모델로 자동 설정
    // 사용자가 직접 선택한 유효한 모델은 그대로 유지
    if (!savedModel || isDeprecatedOrUnsupportedModel(savedModel)) {
      const candidateIds = cleanedModels.length > 0
        ? cleanedModels.map(m => typeof m === 'string' ? m : m.id)
        : CURATED_MODELS.map(m => m.id);
      savedModel = pickDefaultFastestModel(candidateIds);
      localStorage.setItem('selectedGeminiModel', savedModel);
    }
    setSelectedGeminiModel(savedModel);

    if (savedKey) {
      setApiStatus('valid');
      // 만약 모델 리스트가 아직 없으면 백그라운드에서 최신 구글 모델 자동 동기화
      if (!savedList) {
        syncModelsFromGoogle(savedKey, false);
      }
    }

    // [v19.5] 음성 리스트 자동 동기화 (토큰이 있고 리스트가 비었을 때)
    if (gcpAccessToken && (!googleVoiceList || googleVoiceList.length === 0)) {
        handleFetchGoogleVoicesList();
    }
  }, [gcpAccessToken]);

  const handleFetchGoogleVoicesList = async () => {
    const expiry = localStorage.getItem('gcp_token_expiry');
    const isExpired = expiry && (parseInt(expiry, 10) - Date.now() < 5000);

    if (!gcpAccessToken || isExpired) {
        handleGoogleLogin();
        return;
    }
    setLoadingVoices(true);
    try {
        const voices = await fetchGoogleVoices(gcpAccessToken);
        const filtered = voices.filter(v => 
            v.languageCodes.some(lc =>lc.startsWith('ko') || lc.startsWith('id') || lc.startsWith('en'))
        );
        setGoogleVoiceList(filtered);
        localStorage.setItem('google_voice_list', JSON.stringify(filtered));
        alert(t('msg_fetch_voices_done', { count: filtered.length }));
    } catch (err) { 
        alert(t('msg_fetch_voices_fail') + ": " + err.message); 
    } finally { 
        setLoadingVoices(false); 
    }
  };

  const handleTestVoice = async (lang, voiceName) => {
    const testText = lang === 'ko' ? '안녕하세요, 인코 선생님입니다.' : lang === 'id' ? 'Halo, saya guru Inko.' : 'Hello, I am Inko teacher.';
    try {
        // 프리미엄 테스트 버튼이므로 명시적으로 엔진을 google로 설정하여 재생
        localStorage.setItem('tts_engine', 'google');
        await playAudio(testText, lang, voiceName);
    } catch (e) {
      if (e.message.includes('billing')) {
          const billingUrl = `https://console.cloud.google.com/billing/enable?project=1002533566733`;
          alert(`[GCP 결제 계정 연동 필요]\n\n이 기능을 사용하려면 구글 클라우드 콘솔에서 결제 계정이 연동되어 있어야 합니다.\n\n링크: ${billingUrl}`);
          window.open(billingUrl, '_blank');
      } else {
          alert(`테스트 실패: ${e.message}`);
      }
    }
  };

  const handleExportCSV = async () => {
    try {
      const words = await getWords();
      if (words.length === 0) { alert(t('msg_export_no_words')); return; }
      const csvContent = convertToCSV(words);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Inko_Backup_${new Date().toISOString().slice(0,10)}.csv`);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackActivity('DATA_BACKUP_RESTORE', { detail: `개인 단어장 CSV 내보내기 (${words.length}개 단어)` });
    } catch (err) { alert(t('msg_export_csv_error')); }
  };

  // 1만단어 사전 단어명 정규화
  const normalizeDictWord = (str) => (str || '').split('[[')[0].trim().toLowerCase();

  // 카테고리 표시 이름 조회 헬퍼
  const getCategoryName = (catId) => {
    if (!catId || catId === 'all') {
      return userLang === 'id' ? 'Seluruh Kamus 10K Kata' : userLang === 'en' ? 'All 10K Dictionary Words' : '전체 1만 단어 사전';
    }
    const found = OFFLINE_CATEGORIES.find(c =>c.id === catId);
    return found ? `${found.icon} ${getCategoryDisplayName(found, userLang)}` : catId;
  };

  // 1만단어 사전에서 선택된 카테고리(또는 전체)에 해당하는 단어 목록 추출 헬퍼
  const getDictWordsByCategory = (catId = selectedDictCat) => {
    const overrides = JSON.parse(localStorage.getItem('inko_dict_overrides') || '{}');
    const mapped = ALL_OFFLINE_WORDS.map(item => {
      const key = normalizeDictWord(item.word);
      if (overrides[key]) return { ...item, ...overrides[key], category_id: item.category_id };
      return item;
    });
    const existingKeys = new Set(ALL_OFFLINE_WORDS.map(item =>normalizeDictWord(item.word)));
    const extraWords = Object.values(overrides).filter(w =>w && w.word && !existingKeys.has(normalizeDictWord(w.word)));
    const fullList = [...mapped, ...extraWords];

    if (!catId || catId === 'all') {
      return fullList;
    }
    return fullList.filter(item =>item.category_id === catId);
  };

  // 1만단어 사전 선택 카테고리 CSV 내보내기 (기본: 문장 연결 & 담화 표지)
  const handleExportDictCSV = () => {
    try {
      const targetWords = getDictWordsByCategory(selectedDictCat);
      if (!targetWords || targetWords.length === 0) {
        alert('선택된 카테고리에 내보낼 단어가 없습니다.');
        return;
      }
      const catName = getCategoryName(selectedDictCat);
      const csvContent = convertToCSV(targetWords);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      const safePrefix = selectedDictCat === 'all' ? '10K_All' : `10K_${selectedDictCat}`;
      link.setAttribute('download', `Inko_${safePrefix}_Export_${new Date().toISOString().slice(0,10)}.csv`);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      alert(`[${catName}] CSV 내보내기 완료!\n\n총 ${targetWords.length}개의 단어가 성공적으로 다운로드되었습니다.`);
    } catch (err) {
      alert('1만단어 사전 CSV 내보내기 실패: ' + err.message);
    }
  };

  // 1만단어 사전 CSV 가져오기 (기존 중복 단어는 자동으로 건너뜀)
  const handleImportDictCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsedWords = parseCSV(event.target.result);
        if (!parsedWords || parsedWords.length === 0) {
          alert('CSV 파일에서 유효한 단어 데이터를 찾을 수 없습니다.');
          return;
        }

        const overrides = JSON.parse(localStorage.getItem('inko_dict_overrides') || '{}');
        const existingKeys = new Set(ALL_OFFLINE_WORDS.map(item =>normalizeDictWord(item.word)));
        Object.keys(overrides).forEach(k =>existingKeys.add(k));

        let addedCount = 0;
        let skipCount = 0;

        parsedWords.forEach(w => {
          if (!w || !w.word || !w.word.trim()) return;
          const key = normalizeDictWord(w.word);
          if (existingKeys.has(key)) {
            skipCount++; // 기존에 있던 중복단어는 건너뜀!
          } else {
            overrides[key] = {
              ...w,
              isCustomAdded: true,
              addedAt: new Date().toISOString()
            };
            existingKeys.add(key);
            addedCount++;
          }
        });

        localStorage.setItem('inko_dict_overrides', JSON.stringify(overrides));
        window.dispatchEvent(new CustomEvent('dict_overrides_updated'));
        alert(`1만 단어 사전 CSV 불러오기 완료!\n\n- 전체 분석된 단어: ${parsedWords.length}개\n- 이미 존재하여 건너뜀(Skip): ${skipCount}개\n- 신규로 사전에 추가됨: ${addedCount}개\n\n1만단어 사전 메뉴에서 바로 확인하실 수 있습니다.`);
        e.target.value = ''; // 동일 파일 재선택 가능하게 리셋
      } catch (err) {
        alert('1만단어 사전 CSV 파일 불러오기 오류: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  const handleBackupToDrive = async () => {
    if (!window.confirm(t('msg_backup_confirm'))) return;
    setIsDriveOperating(true);
    try {
      const words = await getWords();
      const folders = await getFolders();
      await runWithValidDriveToken((token) =>
        uploadBackupToDrive(token, { words, folders, timestamp: new Date().toISOString() })
      );
      trackActivity('DATA_BACKUP_RESTORE', { detail: `구글 드라이브 개인 단어장 클라우드 백업 (${words.length}개 단어)` });
      alert(t('msg_backup_done'));
    } catch (err) { alert(t('msg_backup_fail') + ": " + err.message); }
    finally { setIsDriveOperating(false); }
  };

  const handleRestoreFromDrive = async () => {
    setIsDriveOperating(true);
    try {
      const backupFile = await runWithValidDriveToken((token) => searchBackupFile(token));
      if (!backupFile) { alert(t('msg_restore_no_file')); return; }
      if (!window.confirm(t('msg_restore_confirm'))) return;
      const backupData = await runWithValidDriveToken((token) => downloadBackupFromDrive(token, backupFile.id));
      let addCount = 0;
      if (backupData.words) {
        for (const w of backupData.words) {
          try {
            const { id, ...data } = w;
            await addWord(data);
            addCount++;
          } catch (e) {}
        }
      }
      trackActivity('DATA_BACKUP_RESTORE', { detail: `구글 드라이브 개인 단어장 클라우드 복원 (${addCount}개 단어)` });
      alert(t('msg_restore_done', { count: addCount }));
    } catch (e) { alert((t('msg_restore_fail') || '복원 실패') + (e?.message ? `: ${e.message}` : '')); }
    finally { setIsDriveOperating(false); }
  };

  // 1만단어 사전 선택 카테고리 Google Drive 백업
  const handleBackupDictToDrive = async () => {
    const targetWords = getDictWordsByCategory(selectedDictCat);
    const catName = getCategoryName(selectedDictCat);
    const targetFileName = selectedDictCat === 'all' 
      ? DICT_BACKUP_FILE 
      : `indo-10k-dict-${selectedDictCat}-backup.json`;

    if (!window.confirm(`[${catName}] 데이터를 구글 드라이브에 백업하시겠습니까?\n\n- 백업 대상 단어: 총 ${targetWords.length}개\n- 파일명: ${targetFileName}\n\n구글 드라이브에 안전하게 보관됩니다.`)) {
      return;
    }

    setIsDriveOperating(true);
    try {
      const overrides = JSON.parse(localStorage.getItem('inko_dict_overrides') || '{}');
      const backupPayload = {
        type: '10k_dictionary_backup',
        categoryId: selectedDictCat,
        categoryName: catName,
        version: '1.2',
        timestamp: new Date().toISOString(),
        wordsCount: targetWords.length,
        words: targetWords,
        overrides: overrides
      };
      await runWithValidDriveToken((token) => uploadBackupToDrive(token, backupPayload, targetFileName));
      alert(`[${catName}] 데이터가 구글 드라이브에 성공적으로 백업되었습니다!\n(파일명: ${targetFileName}, 총 ${targetWords.length}개 단어)`);
    } catch (err) {
      alert(`1만 단어 사전 구글 백업 실패: ${err.message}`);
    } finally {
      setIsDriveOperating(false);
    }
  };

  // 1만단어 사전 선택 카테고리 Google Drive 불러오기 (중복 단어 자동 건너뛰기)
  const handleRestoreDictFromDrive = async () => {
    setIsDriveOperating(true);
    try {
      const targetFileName = selectedDictCat === 'all' 
        ? DICT_BACKUP_FILE 
        : `indo-10k-dict-${selectedDictCat}-backup.json`;

      let backupFile = await runWithValidDriveToken((token) => searchBackupFile(token, targetFileName));

      // 카테고리 전용 백업이 없을 경우 전체 백업 파일 검색
      if (!backupFile && selectedDictCat !== 'all') {
        const allBackup = await runWithValidDriveToken((token) => searchBackupFile(token, DICT_BACKUP_FILE));
        if (allBackup) {
          if (window.confirm(`카테고리 전용 백업 파일(${targetFileName})은 없지만, [전체 1만단어 사전 백업] 파일이 있습니다.\n\n전체 백업 파일에서 [${getCategoryName(selectedDictCat)}] 단어들을 복원하시겠습니까?`)) {
            backupFile = allBackup;
          }
        }
      }

      if (!backupFile) {
        alert(`구글 드라이브에서 1만단어 사전 백업 파일(${targetFileName})을 찾을 수 없습니다.\n먼저 구글 드라이브 백업을 진행해 주세요.`);
        return;
      }

      const catName = getCategoryName(selectedDictCat);
      if (!window.confirm(`구글 드라이브에서 [${catName}] 백업을 불러오시겠습니까?\n\n- 백업 일시: ${new Date(backupFile.modifiedTime).toLocaleString()}\n- 기존에 사전에 있던 중복 단어는 건너뛰며(Skip), 신규 및 수정 단어를 안전하게 병합합니다.`)) {
        return;
      }

      const backupData = await runWithValidDriveToken((token) => downloadBackupFromDrive(token, backupFile.id));
      if (!backupData || (!backupData.overrides && !backupData.words)) {
        alert('구글 드라이브 백업 파일에 유효한 1만단어 사전 데이터가 없습니다.');
        return;
      }

      const currentOverrides = JSON.parse(localStorage.getItem('inko_dict_overrides') || '{}');
      const existingKeys = new Set(ALL_OFFLINE_WORDS.map(item =>normalizeDictWord(item.word)));
      Object.keys(currentOverrides).forEach(k =>existingKeys.add(k));

      let addedCount = 0;
      let skipCount = 0;

      // 단어 추출
      let sourceWords = [];
      if (Array.isArray(backupData.words)) {
        sourceWords = backupData.words;
      } else if (backupData.overrides && typeof backupData.overrides === 'object') {
        sourceWords = Object.values(backupData.overrides);
      }

      // 특정 카테고리만 복원할 때 카테고리 필터링
      if (selectedDictCat !== 'all') {
        sourceWords = sourceWords.filter(w => !w.category_id || w.category_id === selectedDictCat);
      }

      sourceWords.forEach(w => {
        if (!w || !w.word) return;
        const normKey = normalizeDictWord(w.word);
        if (existingKeys.has(normKey)) {
          skipCount++;
        } else {
          currentOverrides[normKey] = {
            ...w,
            category_id: w.category_id || selectedDictCat,
            isCustomAdded: true,
            restoredFromDriveAt: new Date().toISOString()
          };
          existingKeys.add(normKey);
          addedCount++;
        }
      });

      localStorage.setItem('inko_dict_overrides', JSON.stringify(currentOverrides));
      window.dispatchEvent(new CustomEvent('dict_overrides_updated'));
      alert(`[${catName}] 구글 드라이브 복원 완료!\n\n- 이미 존재하여 건너뜀(Skip): ${skipCount}개\n- 신규로 사전에 추가/반영됨: ${addedCount}개\n\n1만단어 사전 메뉴에서 바로 확인하실 수 있습니다.`);
    } catch (err) {
      alert(`1만 단어 사전 구글 복원 실패: ${err.message}`);
    } finally {
      setIsDriveOperating(false);
    }
  };

  // 구글 API로부터 현재 실제로 사용되는 최신 모델 목록을 실시간 동기화하는 함수
  const syncModelsFromGoogle = async (apiKeyToTest, showSuccessAlert = true) => {
    const key = (apiKeyToTest || geminiKey || '').trim();
    if (!key) {
      alert(t('set_ai_placeholder') || 'Gemini API 키를 입력해주세요.');
      return false;
    }

    setLoadingModels(true);
    setApiStatus('verifying');
    try {
      const fetched = await fetchGeminiModels(key);
      if (!fetched || fetched.length === 0) {
        throw new Error('구글에서 사용 가능한 텍스트 생성 AI 모델을 찾지 못했습니다.');
      }

      setModelList(fetched);
      localStorage.setItem('geminiModelList', JSON.stringify(fetched));
      localStorage.setItem('geminiApiKey', key);
      window.dispatchEvent(new Event('gemini_key_updated'));
      setApiStatus('valid');

      // 선택 모델 유효성 체크 및 최신 모델 자동 승계
      const validIds = fetched.map(m =>typeof m === 'string' ? m : m.id);
      let targetModel = selectedGeminiModel;
      
      // 구형/지원 종료/이미지/아르곤 모델이거나 현재 목록에 없는 경우에만 가장 빠르고 가벼운 모델로 자동 설정
      // 사용자가 직접 선택한 유효한 모델은 변경하지 않고 그대로 유지
      const isOutdated = !targetModel || !validIds.includes(targetModel) || isDeprecatedOrUnsupportedModel(targetModel);
      if (isOutdated) {
        targetModel = pickDefaultFastestModel(validIds);
        setSelectedGeminiModel(targetModel);
      }
      localStorage.setItem('selectedGeminiModel', targetModel);

      if (showSuccessAlert) {
        alert(`API 키가 저장되었습니다!\n구글에서 현재 실제로 사용 중인 최신 AI 모델 ${fetched.length}개를 성공적으로 불러왔습니다. \n\n적용된 모델: ${targetModel}`);
      }
      return true;
    } catch (e) {
      setApiStatus('invalid');
      alert(`최신 모델 불러오기 실패:\n${e.message || 'API 키가 유효하지 않거나 구글 서버와 통신할 수 없습니다.'}`);
      return false;
    } finally {
      setLoadingModels(false);
    }
  };

  const handleFetchModels = () =>syncModelsFromGoogle(geminiKey, true);

  const saveApiKeys = async () => {
    const cleanKey = (geminiKey || '').trim();
    if (!cleanKey) {
      localStorage.setItem('geminiApiKey', '');
      localStorage.setItem('selectedGeminiModel', '');
      setSelectedGeminiModel('');
      setModelList([]);
      localStorage.removeItem('geminiModelList');
      setApiStatus('idle');
      alert(t('set_save_success') || '설정이 저장되었습니다.');
      return;
    }

    // 설정탭에서 API 키를 넣고 저장했을 때 항상 구글에서 최신 실사용 모델을 즉시 호출하여 리스트 동기화
    await syncModelsFromGoogle(cleanKey, true);
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const words = parseCSV(event.target.result);
        let addCount = 0;
        for (const w of words) {
          try {
            const { id, created_at, ...cleanWord } = w;
            await addWord(cleanWord);
            addCount++;
          } catch (err) {}
        }
        trackActivity('DATA_BACKUP_RESTORE', { detail: `구글 드라이브 개인 단어장 클라우드 복원 (${addCount}개 단어)` });
      alert(t('msg_restore_done', { count: addCount }));
      } catch (err) { alert(t('msg_restore_fail')); }
    };
    reader.readAsText(file);
  };

  return (
    <div className="page"style={{ maxWidth: '800px', margin: '0 auto' }}>
      <header style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-color)', marginBottom: '0.5rem' }}>{t('set_title')}</h2>
        {isAdminUser(user) && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px', 
            padding: '6px 14px', 
            borderRadius: '999px', 
            background: '#f1f5f9', 
            border: '1px solid #cbd5e1'
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }}></span>
            <span style={{ fontSize: '0.78rem', color: '#1e293b', fontWeight: '700' }}>
              {userLang === 'id' ? 'Versi:' : userLang === 'en' ? 'Version:' : '버전:'} <span style={{ color: '#2563eb' }}>{CURRENT_VERSION}</span> <span style={{ color: '#64748b' }}>({CURRENT_VERSION_DATE})</span>
            </span>
            <button
              onClick={() => setShowPatchNotes(prev => !prev)}
              style={{
                background: showPatchNotes ? '#1e293b' : '#2563eb',
                color: '#fff',
                border: 'none',
                padding: '3px 10px',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {userLang === 'id' ? (showPatchNotes ? 'Tutup Catatan' : 'Catatan Patch') : userLang === 'en' ? (showPatchNotes ? 'Hide Patch Notes' : 'Patch Notes') : `패치 내역 ${showPatchNotes ? '닫기' : '보기'}`}
            </button>
          </div>

          {isAdminUser(user) && showPatchNotes && (
            <div style={{
              width: '100%',
              marginTop: '0.6rem',
              background: '#ffffff',
              border: '2px solid #cbd5e1',
              borderRadius: '24px',
              padding: '1.5rem',
              textAlign: 'left',
              boxShadow: '0 10px 25px rgba(0,0,0,0.06)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', borderBottom: '2px solid #f1f5f9', paddingBottom: '0.8rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.3rem' }}></span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '900', color: '#1e293b' }}>
                      {userLang === 'id' ? 'Catatan Pembaruan & Rilis (Release Notes)' : userLang === 'en' ? 'Update & Patch History (Release Notes)' : '업데이트 및 패치 내역 (Release Notes)'}
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b', fontWeight: '600' }}>
                      {userLang === 'id' ? 'Nomor versi dan detail perbaikan dicatat secara otomatis setiap pembaruan GitHub.' : userLang === 'en' ? 'Version numbers and detailed changelog entries are recorded with every GitHub update.' : 'GitHub 배포 시마다 버전 숫자와 상세 수정 내역이 자동으로 기록됩니다.'}
                    </p>
                  </div>
                </div>
                <span style={{ background: '#dcfce7', color: '#15803d', fontWeight: '900', fontSize: '0.75rem', padding: '4px 10px', borderRadius: '12px' }}>
                  {userLang === 'id' ? `Terbaru: ${CURRENT_VERSION}` : userLang === 'en' ? `Latest: ${CURRENT_VERSION}` : `현재 최신: ${CURRENT_VERSION}`}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                {PATCH_NOTES.map((note, idx) => {
                  const isLatest = idx === 0;
                  const noteTitle = (userLang === 'id' && note.title_id) ? note.title_id : (userLang === 'en' && note.title_en) ? note.title_en : note.title;
                  const noteHighlights = (userLang === 'id' && note.highlights_id) ? note.highlights_id : (userLang === 'en' && note.highlights_en) ? note.highlights_en : note.highlights;
                  return (
                    <div
                      key={note.version}
                      style={{
                        background: isLatest ? 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)' : '#f8fafc',
                        border: isLatest ? '2px solid #93c5fd' : '1px solid #e2e8f0',
                        borderRadius: '18px',
                        padding: '1.1rem 1.2rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{
                            background: isLatest ? '#2563eb' : '#64748b',
                            color: '#fff',
                            padding: '3px 10px',
                            borderRadius: '10px',
                            fontSize: '0.78rem',
                            fontWeight: '900'
                          }}>
                            {note.version}
                          </span>
                          {isLatest && (
                            <span style={{
                              background: '#ef4444',
                              color: '#fff',
                              padding: '2px 8px',
                              borderRadius: '8px',
                              fontSize: '0.68rem',
                              fontWeight: '900'
                            }}>
                              NEW
                            </span>
                          )}
                          <span style={{ fontWeight: '900', fontSize: '0.95rem', color: '#1e293b' }}>
                            {noteTitle}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700' }}>
                           {note.date}
                        </span>
                      </div>

                      <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                        {noteHighlights.map((item, i) => (
                          <li key={i} style={{ fontSize: '0.84rem', color: '#334155', lineHeight: '1.5', fontWeight: '600' }}>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        )}
      </header>

      {/* 1. UI 언어 설정 */}
      <div className="settings-card"style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.2rem', fontWeight: '900', marginBottom: '1.2rem' }}>
            <Monitor size={20} color="#feca57" /> {t('set_lang_title')}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.8rem' }}>
            {[
                { code: 'ko', label: '한국어 🇰🇷' },
                { code: 'id', label: 'Indonesian 🇮🇩' },
                { code: 'en', label: 'English 🇺🇸' }
            ].map(langOption => (
                <button 
                    key={langOption.code} 
                    onClick={() =>changeUserLang(langOption.code)}
                    style={{ 
                        padding: '0.8rem 0.4rem', 
                        borderRadius: '12px', 
                        fontSize: '0.85rem', 
                        fontWeight: '800',
                        border: userLang === langOption.code ? '2.5px solid var(--primary-color)' : '1px solid #eee', 
                        background: userLang === langOption.code ? '#fff9e7' : '#fff', 
                        color: userLang === langOption.code ? '#856404' : '#666',
                        cursor: 'pointer',
                        transition: '0.2s'
                    }}
                >
                    {langOption.label}
                </button>
            ))}
        </div>
      </div>

      {/* 2. 음성 설정 */}
      <div className="settings-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.2rem', fontWeight: '900' }}>
                <Volume2 size={20} color="#feca57" /> {t('set_audio_title')}
            </h3>
            <label className="switch"style={{ transform: 'scale(0.8)' }}>
                <input type="checkbox"checked={isAudioEnabled} onChange={e => {
                    localStorage.setItem('is_audio_enabled', e.target.checked);
                    setIsAudioEnabled(e.target.checked);
                }}/>
                <span className="slider round"></span>
            </label>
        </div>

        {/* [v19.40] 말하기 속도 조절 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', padding: '0.8rem 1rem', background: '#f8fafc', borderRadius: '12px', border: '1px solid #f1f5f9' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: '800', color: '#475569' }}>
                {t('set_audio_speed') || '말하기 속도 조절'}
            </span>
            <select value={ttsSpeed} onChange={e =>handleTtsSpeedChange(e.target.value)}
                style={{ padding: '0.4rem 0.8rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', fontWeight: '800', color: '#1e293b', outline: 'none', background: '#fff', cursor: 'pointer' }}>
                <option value="1.0">{t('set_audio_speed_normal')}</option>
                <option value="0.7">{t('set_audio_speed_slow')}</option>
                <option value="0.5">{t('set_audio_speed_slower')}</option>
                <option value="0.3">{t('set_audio_speed_slowest')}</option>
            </select>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.7rem', marginBottom: '1rem' }}>
            {[
                {
                  id: 'google',
                  label: userLang === 'id' ? 'Google HD Premium' : userLang === 'en' ? 'Google HD Premium' : 'Google HD 프리미엄',
                  sub: userLang === 'id' ? 'Chirp3-HD · Perlu Google' : userLang === 'en' ? 'Chirp3-HD · Google login' : 'Chirp3-HD · 구글 연동'
                },
                {
                  id: 'gemini',
                  label: userLang === 'id' ? 'Suara AI' : userLang === 'en' ? 'AI Voice' : 'AI 음성',
                  sub: userLang === 'id' ? 'Berbasis Gemini API' : userLang === 'en' ? 'Uses Gemini API key' : 'Gemini API 키 활용'
                },
                {
                  id: 'browser',
                  label: userLang === 'id' ? 'Suara Dasar' : userLang === 'en' ? 'Basic Voice' : '기기 기본 음성',
                  sub: userLang === 'id' ? 'Gratis · Langsung putar' : userLang === 'en' ? 'Free · Instant playback' : '무료 · 즉시 재생'
                }
            ].map(engine => (
                <button key={engine.id} onClick={() => { if(engine.id === 'google' && !gcpAccessToken) handleGoogleLogin(); setTtsEngine(engine.id); localStorage.setItem('tts_engine', engine.id); }}
                    style={{ 
                        padding: '0.75rem 0.5rem', borderRadius: '12px', textAlign: 'center',
                        border: ttsEngine === engine.id ? '2px solid #4f46e5' : '1px solid #e2e8f0', 
                        background: ttsEngine === engine.id ? '#eef2ff' : '#ffffff',
                        color: ttsEngine === engine.id ? '#312e81' : '#475569',
                        cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px'
                    }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: '800' }}>{engine.label}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: '600', opacity: 0.78 }}>{engine.sub}</span>
                </button>
            ))}
        </div>

        {/* 프리미엄 음성(Google HD) 듣는 방법 안내 가이드 */}
        <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '14px',
            padding: '0.9rem 1rem',
            marginBottom: '1rem'
        }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.55rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', fontWeight: '800', color: '#1e293b' }}>
                    <Info size={15} color="#4f46e5" />
                    {userLang === 'id'
                      ? 'Cara Mendengarkan Suara Premium (Google HD)'
                      : userLang === 'en'
                        ? 'How to Enable Google HD Premium Voice'
                        : '프리미엄 원어민 음성(Google HD) 듣는 방법'}
                </span>
                <span style={{
                    fontSize: '0.72rem', fontWeight: '800', padding: '2px 9px', borderRadius: '999px',
                    background: gcpAccessToken ? '#ecfdf5' : '#fef3c7',
                    color: gcpAccessToken ? '#047857' : '#b45309',
                    border: gcpAccessToken ? '1px solid #a7f3d0' : '1px solid #fde68a'
                }}>
                    {gcpAccessToken
                      ? (userLang === 'id' ? 'Google Terhubung' : userLang === 'en' ? 'Google Connected' : 'Google 연동됨')
                      : (userLang === 'id' ? 'Perlu Login Google' : userLang === 'en' ? 'Google Login Needed' : 'Google 연동 필요')}
                </span>
            </div>
            <ol style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.35rem', fontSize: '0.79rem', color: '#475569', lineHeight: '1.55' }}>
                <li>
                    {userLang === 'id'
                      ? 'Tekan tombol [Google HD Premium] di atas atau tombol hubungkan di bawah untuk masuk dengan akun Google dan menyetujui izin suara.'
                      : userLang === 'en'
                        ? 'Click [Google HD Premium] above (or the connect button below) to sign in with Google and grant Cloud TTS permission.'
                        : '위 [Google HD 프리미엄] 버튼 또는 아래 연동 버튼을 눌러 Google 계정에 로그인하고 음성 사용 권한을 허용하세요.'}
                </li>
                <li>
                    {userLang === 'id'
                      ? 'Setelah terhubung, tekan [Perbarui] untuk memuat daftar suara Chirp3-HD terbaru.'
                      : userLang === 'en'
                        ? 'Once connected, click [Update] below to load the latest Chirp3-HD native voice list.'
                        : '연동이 완료되면 아래 [목록 갱신] 버튼을 눌러 최신 Chirp3-HD 원어민 성우 목록을 불러옵니다.'}
                </li>
                <li>
                    {userLang === 'id'
                      ? 'Pilih suara favorit untuk ID / KO / EN lalu tekan ikon speaker untuk mencoba. Jika belum terhubung, suara dasar perangkat otomatis digunakan.'
                      : userLang === 'en'
                        ? 'Pick your preferred voice for ID / KO / EN and tap the speaker icon to preview. Without login, the app automatically falls back to your device voice.'
                        : '인도네시아어(ID)·한국어(KO)·영어(EN) 성우를 선택하고 스피커 아이콘으로 미리 들어보세요. 미연동 시에는 자동으로 기기 기본 음성으로 재생됩니다.'}
                </li>
            </ol>
            {!gcpAccessToken && (
                <button
                    onClick={() => handleGoogleLogin(false)}
                    style={{
                        marginTop: '0.7rem',
                        padding: '0.5rem 0.9rem',
                        borderRadius: '10px',
                        border: 'none',
                        background: '#4f46e5',
                        color: '#ffffff',
                        fontSize: '0.79rem',
                        fontWeight: '800',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                    }}
                >
                    <LogIn size={14} />
                    {userLang === 'id' ? 'Hubungkan Google untuk Suara HD' : userLang === 'en' ? 'Connect Google for HD Voice' : 'Google 계정 연동하고 프리미엄 음성 켜기'}
                </button>
            )}
        </div>

        {ttsEngine === 'google' && (
            <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#1e293b' }}>{t('set_lang_model')}</span>
                    <button onClick={handleFetchGoogleVoicesList} disabled={loadingVoices} style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '0.4rem 0.85rem', borderRadius: '10px', fontSize: '0.75rem', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        {loadingVoices ? <RefreshCw size={14} className="spin" /> : (t('set_google_update') || '목록 갱신')}
                    </button>
                </div>
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                    {[ {id: 'id', label: 'ID', val: googleTtsModelId, set: setGoogleTtsModelId, list: idVoices, key: 'google_tts_model_id'},
                       {id: 'ko', label: 'KO', val: googleTtsModelKo, set: setGoogleTtsModelKo, list: krVoices, key: 'google_tts_model_ko'},
                       {id: 'en', label: 'EN', val: googleTtsModelEn, set: setGoogleTtsModelEn, list: enVoices, key: 'google_tts_model_en'}
                    ].map(m => (
                        <div key={m.id} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.75rem', fontWeight: '800', minWidth: '32px', color: '#334155' }}>{m.label}</span>
                            <select value={m.val} onChange={e => { m.set(e.target.value); localStorage.setItem(m.key, e.target.value); }}
                                style={{ flex: 1, padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.8rem', fontWeight: '600', background: '#fff' }}>
                                {m.list.length > 0 ? m.list.map(v => (
                                    <option key={v.name} value={v.name}>
                                        {v.name.split('-').slice(2).join('-')} ({v.ssmlGender === 'FEMALE' ? (userLang === 'en' ? 'F' : userLang === 'id' ? 'W' : '여') : (userLang === 'en' ? 'M' : userLang === 'id' ? 'P' : '남')})
                                    </option>
                                )) : <option value="">{t('set_google_update_needed') || '목록 갱신 필요'}</option>}
                            </select>
                            <button onClick={() =>handleTestVoice(m.id, m.val)} style={{ padding: '0.5rem', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                                <Volume2 size={16} color="#4f46e5" />
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>

      {/* 3. API 키 설정 */}
      <div className="settings-card"style={{ border: apiStatus === 'valid' ? '2px solid #bcf0da' : '2px solid #f0f0f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.2rem', fontWeight: '900' }}>
                <Sparkles size={20} color="#feca57" /> {t('set_api_title')}
            </h3>
            {apiStatus === 'valid' && <div style={{ fontSize: '0.75rem', fontWeight: '900', color: '#059669', background: '#f0fdf4', padding: '4px 10px', borderRadius: '20px' }}>{t('set_api_status_ok')}</div>}
        </div>
        
        <div style={{ position: 'relative', marginBottom: '0.8rem' }}>
            <input type={showApiKey ? "text" : "password"} value={geminiKey} 
                onChange={e => { setGeminiKey(e.target.value); setApiStatus('changed'); }} 
                placeholder={t('set_ai_placeholder')} 
                style={{ width: '100%', padding: '0.8rem', paddingRight: '2.5rem', border: '2px solid #eee', borderRadius: '12px', fontSize: '1rem', outline: 'none' }} 
            />
            <button onClick={() =>setShowApiKey(!showApiKey)} style={{ position: 'absolute', right: '0.8rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#ccc' }}>
                {showApiKey ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>

        <button onClick={() =>navigate('/api-guide')} 
            style={{ width: '100%', padding: '0.6rem', background: '#f8f9fa', color: '#666', border: '1px solid #eee', borderRadius: '10px', marginBottom: '1.2rem', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <Info size={14} /> {t('set_guide_btn')}
        </button>

        <div style={{ background: '#f8fafc', padding: '1.2rem', borderRadius: '18px', marginBottom: '1.2rem', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <span style={{ fontSize: '0.9rem', fontWeight: '900', color: '#334155' }}>{t('set_gemini_model_select') || 'AI 모델 선택'}</span>
                <button onClick={handleFetchModels} disabled={loadingModels} style={{ background: '#feca57', color: '#fff', border: 'none', borderRadius: '8px', padding: '0.4rem 0.8rem', fontSize: '0.75rem', fontWeight: '900', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    {loadingModels ? <RefreshCw size={12} className="spin" /> : t('set_api_verify_btn')}
                </button>
            </div>
            
            {/* 1. 모델 드롭다운 셀렉터 */}
            <div style={{ marginBottom: '1rem' }}>
                <select 
                    value={selectedGeminiModel} 
                    onChange={e => { setSelectedGeminiModel(e.target.value); localStorage.setItem('selectedGeminiModel', e.target.value); }}
                    style={{ 
                        width: '100%', 
                        padding: '0.8rem 1rem', 
                        borderRadius: '12px', 
                        border: '2px solid #cbd5e1', 
                        fontSize: '0.95rem', 
                        fontWeight: '800', 
                        color: '#1e293b', 
                        outline: 'none', 
                        background: '#fff', 
                        cursor: 'pointer',
                        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.02)',
                        transition: 'border-color 0.2s'
                    }}
                >
                    {displayModels.map(m => {
                        const name = getModelField(m, 'name') || m.name;
                        const badgeText = getBeginnerModelGuide(m.id, userLang)?.badge || m.shortDesc;
                        return (
                            <option key={m.id} value={m.id}>
                                {name} {badgeText ? ` — ${badgeText}` : ''}
                            </option>
                        );
                    })}
                </select>
            </div>

            {/* 2. 선택된 단일 모델의 콤팩트 스펙/장단점 카드 */}
            {selectedModelInfo && (
                <div style={{ 
                    padding: '1.2rem', 
                    borderRadius: '15px', 
                    border: '2px solid var(--primary-color)',
                    background: '#fffcf4', 
                    boxShadow: '0 4px 12px rgba(254, 202, 87, 0.06)',
                    position: 'relative', 
                    overflow: 'hidden'
                }}>
                    <div style={{ position: 'absolute', top: 0, right: 0, background: 'var(--primary-color)', color: '#fff', padding: '3px 10px', fontSize: '0.7rem', fontWeight: '900', borderRadius: '0 0 0 10px' }}>
                        {t('model_label_selected') || 'SELECTED'}
                    </div>
                    
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <div style={{ fontWeight: '900', fontSize: '1.05rem', color: 'var(--nana-dark)' }}>
                            {getModelField(selectedModelInfo, 'name') || selectedModelInfo.name}
                        </div>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
                            ({selectedModelInfo.id})
                        </span>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.75rem', background: '#fff', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: '6px', fontWeight: '800', color: '#475569' }}>
                            {t(`model_speed_${selectedModelInfo.speed_key}`) || selectedModelInfo.speed}
                        </span>
                        <span style={{ fontSize: '0.75rem', background: '#fff', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: '6px', fontWeight: '800', color: '#475569' }}>
                            {t(`model_tokens_${selectedModelInfo.tokens_key}`) || selectedModelInfo.tokens}
                        </span>
                        {displayModels[0]?.id === selectedModelInfo.id && (
                            <span style={{ fontSize: '0.75rem', background: '#fef3c7', border: '1px solid #fde68a', padding: '3px 8px', borderRadius: '6px', fontWeight: '800', color: '#b45309' }}>
                                {t('set_model_recommended')}
                            </span>
                        )}
                        {selectedModelInfo.inputTokenLimit && (
                            <span style={{ fontSize: '0.75rem', background: '#fff', border: '1px solid #e2e8f0', padding: '3px 8px', borderRadius: '6px', fontWeight: '700', color: '#64748b' }}>
                                {t('set_model_context')} {Math.round(selectedModelInfo.inputTokenLimit / 1000).toLocaleString()}K
                            </span>
                        )}
                    </div>
                    
                    {(() => {
                      const guide = getBeginnerModelGuide(selectedModelInfo.id, userLang);
                      return (
                        <div style={{ display: 'grid', gap: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#0f172a', lineHeight: '1.55', background: '#fff', padding: '0.8rem 0.9rem', borderRadius: '10px', border: '1px solid #fde68a' }}>
                            <span style={{ display: 'inline-block', fontSize: '0.72rem', fontWeight: '800', color: '#b45309', background: '#fef3c7', padding: '2px 7px', borderRadius: '6px', marginRight: '6px' }}>
                              {guide.badge}
                            </span>
                            {guide.text}
                          </div>
                          {getModelField(selectedModelInfo, 'googleDescription') && (
                            <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: '1.5', background: '#f8fafc', padding: '0.65rem 0.85rem', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                              <strong style={{ color: '#334155', marginRight: '5px' }}>{t('set_model_official_guide')}:</strong>
                              {getModelField(selectedModelInfo, 'googleDescription')}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                </div>
            )}
        </div>

        <button onClick={saveApiKeys} style={{ width: '100%', padding: '0.9rem', background: 'var(--text-color)', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '0.95rem', cursor: 'pointer' }}>
            {t('set_btn_save')}
        </button>
      </div>

      {/* 4. 데이터 및 클라우드 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.2rem' }}>
        <div className="settings-card"style={{ marginBottom: 0 }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '900', marginBottom: '1rem' }}> {t('set_backup_title')}</h4>
            <div style={{ display: 'grid', gap: '0.6rem' }}>
                <button onClick={handleExportCSV} style={{ padding: '0.7rem', background: '#f0fdf4', color: '#166534', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}><FileDown size={14} /> {t('set_csv_export')}</button>
                <label style={{ padding: '0.7rem', background: '#fffbeb', color: '#92400e', borderRadius: '12px', fontWeight: '800', fontSize: '0.8rem', textAlign: 'center', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                    <FileUp size={14} /> {t('set_csv_import')} <input type="file"accept=".csv"onChange={handleImportCSV} style={{ display: 'none' }} />
                </label>
            </div>
        </div>
        <div className="settings-card"style={{ marginBottom: 0, background: '#e8f0fe' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '900', marginBottom: '1rem' }}> {t('set_cloud_title_label') || 'Google Cloud'}</h4>
            {gcpAccessToken ? (
                <div style={{ display: 'grid', gap: '0.6rem' }}>
                    <button onClick={handleBackupToDrive} disabled={isDriveOperating} style={{ padding: '0.7rem', background: '#4285f4', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '0.8rem' }}><FileUp size={14} /> {t('set_cloud_backup_btn')}</button>
                    <button onClick={handleRestoreFromDrive} disabled={isDriveOperating} style={{ padding: '0.7rem', background: '#34a853', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '0.8rem' }}><FileDown size={14} /> {t('set_cloud_restore_btn')}</button>
                </div>
            ) : (
                <button onClick={() =>handleGoogleLogin()} style={{ width: '100%', padding: '0.8rem', background: '#4285f4', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '900', fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    <LogIn size={18} /> {t('set_google_login') || 'Login'}
                </button>
            )}
        </div>
      </div>

      {/* 5. 1만 단어 사전 전용 데이터 관리 (CSV & 구글 드라이브 동기화) - 운영자 전용 */}
      {isAdminUser(user) && (
        <div className="settings-card"style={{ marginBottom: '2rem', border: '2px solid #feca57', background: 'linear-gradient(135deg, #fffdf8 0%, #fff9ec 100%)', boxShadow: '0 4px 15px rgba(254, 202, 87, 0.15)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.8rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h4 style={{ fontSize: '1.05rem', fontWeight: '900', margin: 0, color: 'var(--nana-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookMarked size={20} color="#f6b93b" /> {userLang === 'id' ? 'Manajemen Data Kamus 10K Kata (CSV & Google Cloud)' : userLang === 'en' ? '10K Dictionary Data Management (CSV & Google Cloud)' : '1만 단어 사전 데이터 관리 (CSV & 구글 클라우드)'}
          </h4>
          <span style={{ fontSize: '0.75rem', background: '#6c5ce7', color: '#fff', padding: '3px 10px', borderRadius: '12px', fontWeight: '800' }}>
            {userLang === 'id' ? 'Lewati Duplikat Otomatis' : userLang === 'en' ? 'Auto-Skip Duplicates' : '중복 자동 건너뛰기 지원'}
          </span>
        </div>
        
        <p style={{ margin: '0 0 1.2rem', fontSize: '0.85rem', color: '#666', lineHeight: '1.5', fontWeight: '600' }}>
          {userLang === 'id'
            ? 'Anda dapat mencadangkan atau memulihkan data Kamus 10.000 Kata per kategori melalui file CSV atau Google Drive. Kata yang sudah ada akan dilewati secara otomatis.'
            : userLang === 'en'
              ? 'Backup or restore the 10,000-word dictionary by category via CSV file or Google Drive. Existing duplicate words are automatically skipped.'
              : '개인 단어장과 별개로 1만단어 사전에 직접 신규 단어를 대량 추가하거나, 전체 사전 데이터를 CSV 파일 또는 구글 드라이브 클라우드로 안전하게 백업 및 불러오기할 수 있습니다. 불러오기 시 이미 사전에 존재하는 단어는 자동으로 건너뜁니다(Skip).'}
        </p>

        {/* [신규] 백업 및 불러오기 대상 카테고리 선택기 */}
        <div style={{ 
          background: '#ffffff', 
          padding: '0.9rem 1.1rem', 
          borderRadius: '16px', 
          border: '2px solid #fcd34d', 
          marginBottom: '1.2rem',
          boxShadow: '0 2px 8px rgba(251, 191, 36, 0.15)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '6px' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: '900', color: '#78350f', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Filter size={16} color="#d97706" /> {userLang === 'id' ? 'Pilih Kategori Cadangan / Pemulihan:' : userLang === 'en' ? 'Select Category for Backup / Restore:' : '백업 / 불러오기 대상 카테고리 선택:'}
            </label>
            <span style={{ 
              fontSize: '0.78rem', 
              background: '#fef3c7', 
              color: '#92400e', 
              padding: '3px 10px', 
              borderRadius: '10px', 
              fontWeight: '900',
              border: '1px solid #fde68a'
            }}>
              {userLang === 'id' ? `Target: ${getDictWordsByCategory(selectedDictCat).length.toLocaleString()} kata` : userLang === 'en' ? `Selected: ${getDictWordsByCategory(selectedDictCat).length.toLocaleString()} words` : `선택된 대상: ${getDictWordsByCategory(selectedDictCat).length.toLocaleString()}개 단어`}
            </span>
          </div>

          <select 
            value={selectedDictCat} 
            onChange={(e) =>setSelectedDictCat(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '12px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.92rem',
              fontWeight: '800',
              color: '#1e293b',
              background: '#fff',
              outline: 'none',
              cursor: 'pointer',
              boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.04)'
            }}
          >
            <option value="all"> {userLang === 'id' ? 'Seluruh Kamus 10K Kata (Semua Kategori)' : userLang === 'en' ? 'All 10K Dictionary Words (All Categories)' : '전체 1만 단어 사전 (전체 카테고리)'}</option>
            {OFFLINE_CATEGORIES.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.icon} {getCategoryDisplayName(cat, userLang)}</option>
            ))}
          </select>
        </div>

        {/* 1) CSV 백업 및 가져오기 */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.8rem', fontWeight: '900', color: '#475569', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
             {userLang === 'id' ? 'Cadangan File (CSV)' : userLang === 'en' ? 'File Backup (CSV)' : '파일 기반 백업 (CSV)'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem' }}>
            <label style={{ 
              padding: '0.85rem 1rem', 
              background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', 
              color: '#fff', borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', 
              textAlign: 'center', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
              boxShadow: '0 3px 8px rgba(108, 92, 231, 0.25)' 
            }}>
              <FileUp size={16} /> {userLang === 'id' ? 'Impor CSV Kamus 10K' : userLang === 'en' ? 'Import 10K Dict CSV' : '1만단어 사전 CSV 가져오기'}
              <input type="file"accept=".csv"onChange={handleImportDictCSV} style={{ display: 'none' }} />
            </label>

            <button 
              onClick={handleExportDictCSV} 
              style={{ 
                padding: '0.85rem 1rem', 
                background: '#fff', 
                color: '#6c5ce7', 
                border: '2px solid #6c5ce7', 
                borderRadius: '14px', fontWeight: '900', fontSize: '0.85rem', 
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.04)' 
              }}>
              <FileDown size={16} /> {userLang === 'id' ? 'Unduh CSV Kategori' : userLang === 'en' ? 'Export Category CSV' : (selectedDictCat === 'all' ? '전체 사전 CSV 다운로드' : '선택 카테고리 CSV 다운로드')}
            </button>
          </div>
        </div>

        {/* 2) 구글 드라이브 클라우드 백업 및 불러오기 */}
        <div style={{
          padding: '1rem',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%)',
          border: '1.5px solid #93c5fd',
          boxShadow: '0 2px 8px rgba(59, 130, 246, 0.08)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem', flexWrap: 'wrap', gap: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.88rem', fontWeight: '900', color: '#1e3a8a' }}>
              <Cloud size={18} color="#2563eb" />Google Drive ({getCategoryName(selectedDictCat)})
            </div>
            {!gcpAccessToken ? (
              <button 
                onClick={handleGoogleLogin} 
                style={{
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  padding: '3px 10px',
                  borderRadius: '10px',
                  fontSize: '0.72rem',
                  fontWeight: '800',
                  cursor: 'pointer'
                }}
              >
                {t('set_google_login')}
              </button>
            ) : (
              <span style={{ fontSize: '0.72rem', color: '#059669', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={12} /> {t('set_api_status_ok')}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginTop: '0.6rem' }}>
            <button 
              onClick={handleBackupDictToDrive}
              disabled={isDriveOperating}
              style={{
                padding: '0.85rem 1rem',
                background: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '14px',
                fontWeight: '900',
                fontSize: '0.85rem',
                cursor: isDriveOperating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 3px 8px rgba(37, 99, 235, 0.25)',
                transition: '0.2s'
              }}
            >
              <FileUp size={16} /> {userLang === 'id' ? 'Cadangkan ke Google Drive' : userLang === 'en' ? 'Backup to Google Drive' : (selectedDictCat === 'all' ? '전체 사전 구글 백업' : '선택 카테고리 구글 백업')}
            </button>

            <button 
              onClick={handleRestoreDictFromDrive}
              disabled={isDriveOperating}
              style={{
                padding: '0.85rem 1rem',
                background: '#059669',
                color: '#fff',
                border: 'none',
                borderRadius: '14px',
                fontWeight: '900',
                fontSize: '0.85rem',
                cursor: isDriveOperating ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 3px 8px rgba(5, 150, 105, 0.25)',
                transition: '0.2s'
              }}
            >
              <FileDown size={16} /> {userLang === 'id' ? 'Pulihkan dari Google Drive' : userLang === 'en' ? 'Restore from Google Drive' : (selectedDictCat === 'all' ? '전체 사전 구글 불러오기' : '선택 카테고리 구글 불러오기')}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* 관리자 전용: 중앙 통계 및 접속/활동 로그 백업 센터 바로가기 */}
      {isAdminUser(user) && (
        <div
          className="settings-card"
          style={{
            marginBottom: '1.5rem',
            border: '2px solid #3b82f6',
            background: 'linear-gradient(135deg, #eff6ff 0%, #f8fafc 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div>
            <h4 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem', fontWeight: '900', color: '#1e3a8a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={20} color="#2563eb" />
              {userLang === 'id' ? 'Pusat Statistik & Log Aktivitas (Admin)' : userLang === 'en' ? 'Central Statistics & Activity Logs (Admin)' : '중앙 통계 및 실시간 접속·활동 로그 센터 (관리자)'}
            </h4>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569', fontWeight: '600' }}>
              {userLang === 'id'
                ? 'Pantau IP, negara, waktu login, semua aktivitas pengguna, dan cadangan server PC gratis.'
                : userLang === 'en'
                  ? 'Monitor visitor IPs, countries, login times, full user activity logs, and free PC server backups.'
                  : '접속 국가·IP·로그인 시간, 사용자별 모든 행동 로그 조회 및 내 PC 무료 로그 서버 백업을 관리합니다.'}
            </p>
          </div>
          <button
            onClick={() =>navigate('/statistics')}
            style={{
              padding: '0.8rem 1.3rem',
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: '14px',
              fontWeight: '900',
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.25)'
            }}
          >
            <BarChart3 size={16} /> {t('nav_stats')}
          </button>
        </div>
      )}

      {/* 진단 버튼 */}
      <div style={{ textAlign: 'center', padding: '1rem', display: 'flex', justifyContent: 'center', gap: '1.2rem', flexWrap: 'wrap' }}>
        <button onClick={() => { localStorage.clear(); window.location.reload(); }} style={{ background: 'none', border: 'none', color: '#ff4d4d', fontSize: '0.75rem', fontWeight: '700', textDecoration: 'underline', cursor: 'pointer' }}>
            {t('set_diagnosa')} (Full Reset)
        </button>
      </div>
    </div>
  );
};

export default Settings;
