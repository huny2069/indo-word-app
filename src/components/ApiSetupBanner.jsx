import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Key, Sparkles, ArrowRight, ExternalLink, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const TEXT = {
  ko: {
    badge: '시작 전 필수 설정',
    title: 'Gemini API 키를 연결하면 모든 AI 학습 기능이 열립니다',
    desc: '무료 API 키를 발급받아 설정에 입력하면 단어 생성·실시간 번역·8단계 선생님 특강을 바로 사용할 수 있습니다.',
    step1: '1. 무료 API 키 발급 및 입력',
    step2: '2. AI 모델 선택 (기본: 3.1 Flash Lite)',
    btnGetKey: '무료 키 발급',
    btnGoSettings: '설정에서 연결하기'
  },
  id: {
    badge: 'Pengaturan Awal Wajib',
    title: 'Hubungkan Gemini API Key untuk membuka semua fitur belajar AI',
    desc: 'Buat API key gratis dan masukkan di Pengaturan agar fitur buat kosakata, terjemahan, dan kuliah Guru Malo aktif.',
    step1: '1. Buat & masukkan API Key gratis',
    step2: '2. Pilih Model AI (Default: 3.1 Flash Lite)',
    btnGetKey: 'Ambil Key Gratis',
    btnGoSettings: 'Atur Sekarang'
  },
  en: {
    badge: 'Quick Start Required',
    title: 'Connect your Gemini API key to unlock all AI study features',
    desc: 'Get a free API key and paste it in Settings to activate AI word generation, live translation, and 8-step Malo Tutor lessons.',
    step1: '1. Get & paste free API key',
    step2: '2. Pick AI model (Default: 3.1 Flash Lite)',
    btnGetKey: 'Get Free Key',
    btnGoSettings: 'Open Settings'
  }
};

const ApiSetupBanner = () => {
  const { userLang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [hasKey, setHasKey] = useState(true);
  const [hasModel, setHasModel] = useState(true);

  const checkSetup = () => {
    const key = (localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY || '').trim();
    const model = (localStorage.getItem('selectedGeminiModel') || '').trim();
    setHasKey(Boolean(key));
    setHasModel(Boolean(model));
  };

  useEffect(() => {
    checkSetup();
    window.addEventListener('gemini_key_updated', checkSetup);
    window.addEventListener('storage', checkSetup);
    return () => {
      window.removeEventListener('gemini_key_updated', checkSetup);
      window.removeEventListener('storage', checkSetup);
    };
  }, [location.pathname]);

  // 이미 API 키가 설정되었거나 설정/가이드 페이지에 있으면 숨김
  if (hasKey) return null;
  if (location.pathname === '/settings' || location.pathname === '/api-guide') return null;

  const ui = TEXT[userLang] || TEXT.ko;

  return (
    <div
      className="malo-api-setup-banner"
      style={{
        maxWidth: '1040px',
        margin: '0 auto 1rem',
        background: '#ffffff',
        border: '1.5px solid #c7d2fe',
        borderRadius: '16px',
        padding: '0.95rem 1.15rem',
        boxShadow: '0 4px 16px rgba(79, 70, 229, 0.08)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.85rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: '1 1 280px', minWidth: 0 }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '11px',
              background: '#eef2ff',
              color: '#4f46e5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '2px'
            }}
          >
            <Key size={19} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: '800', color: '#4338ca', background: '#eef2ff', padding: '2px 8px', borderRadius: '999px', marginBottom: '0.3rem' }}>
              <Sparkles size={11} />
              {ui.badge}
            </div>
            <div style={{ fontSize: '0.95rem', fontWeight: '800', color: '#0f172a', lineHeight: '1.35' }}>
              {ui.title}
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b', lineHeight: '1.45' }}>
              {ui.desc}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', alignSelf: 'center' }}>
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              padding: '0.52rem 0.85rem',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              color: '#334155',
              fontSize: '0.8rem',
              fontWeight: '700',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap'
            }}
          >
            {ui.btnGetKey} <ExternalLink size={13} />
          </a>
          <button
            onClick={() => navigate('/settings')}
            style={{
              padding: '0.54rem 0.95rem',
              borderRadius: '10px',
              border: 'none',
              background: '#4f46e5',
              color: '#ffffff',
              fontSize: '0.8rem',
              fontWeight: '800',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 8px rgba(79, 70, 229, 0.22)'
            }}
          >
            {ui.btnGoSettings} <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* 2단계 체크리스트 요약 바 */}
      <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', paddingTop: '0.6rem', borderTop: '1px solid #f1f5f9' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.76rem',
            fontWeight: '700',
            padding: '4px 10px',
            borderRadius: '8px',
            background: '#fef3c7',
            color: '#92400e',
            border: '1px solid #fde68a'
          }}
        >
          <Key size={12} /> {ui.step1}
        </span>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.76rem',
            fontWeight: '700',
            padding: '4px 10px',
            borderRadius: '8px',
            background: hasModel ? '#ecfdf5' : '#f1f5f9',
            color: hasModel ? '#047857' : '#475569',
            border: hasModel ? '1px solid #a7f3d0' : '1px solid #e2e8f0'
          }}
        >
          <CheckCircle2 size={12} /> {ui.step2}
        </span>
      </div>
    </div>
  );
};

export default ApiSetupBanner;
