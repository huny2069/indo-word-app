import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { ChevronRight, ArrowLeft } from 'lucide-react';

const Onboarding = () => {
  const { completeOnboarding } = useAuth();
  const { t, changeUserLang, changeStudyLang, userLang } = useLanguage();
  const [step, setStep] = useState(1);

  const languages = [
    { code: 'ko', name: '한국어', sub: 'Korean', short: 'KR' },
    { code: 'id', name: 'Bahasa Indonesia', sub: 'Indonesian', short: 'ID' },
    { code: 'en', name: 'English', sub: 'English', short: 'EN' }
  ];

  const handleSelectNative = (code) => {
    changeUserLang(code);
    setStep(2);
  };

  const handleSelectStudy = (code) => {
    changeStudyLang(code);
    completeOnboarding(code);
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
        maxWidth: '460px',
        width: '100%',
        background: '#fff',
        borderRadius: '20px',
        padding: '2rem 1.75rem',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-md)',
        textAlign: 'center'
      }}>
        <img
          src="/images/hero-study.jpg"
          alt=""
          style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '12px', marginBottom: '1.25rem' }}
        />

        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '1rem' }}>
          <div style={{ width: '32px', height: '4px', borderRadius: '4px', background: step === 1 ? 'var(--primary-color)' : 'var(--border-color)' }} />
          <div style={{ width: '32px', height: '4px', borderRadius: '4px', background: step === 2 ? 'var(--primary-color)' : 'var(--border-color)' }} />
        </div>

        <h2 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-color)', margin: '0 0 0.35rem 0' }}>
          {step === 1 ? t('onboarding_native') : t('onboarding_study')}
        </h2>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0 0 1.25rem 0' }}>
          {t('onboarding_title')}
        </p>

        <div style={{ display: 'grid', gap: '0.65rem' }}>
          {languages.map((lang) => {
            if (step === 2 && lang.code === userLang) return null;
            return (
              <button
                key={lang.code}
                onClick={() => step === 1 ? handleSelectNative(lang.code) : handleSelectStudy(lang.code)}
                style={{
                  padding: '0.9rem 1.1rem',
                  background: '#fff',
                  border: '1px solid var(--border-color)',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.9rem',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'border-color 0.15s, background-color 0.15s'
                }}
              >
                <span style={{
                  width: '36px', height: '36px', borderRadius: '8px',
                  background: 'var(--surface-subtle)', color: 'var(--text-color)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '0.8rem', fontWeight: '800'
                }}>
                  {lang.short}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.98rem', fontWeight: '700', color: 'var(--text-color)' }}>{lang.name}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{lang.sub}</div>
                </div>
                <ChevronRight size={18} color="#94a3b8" />
              </button>
            );
          })}
        </div>

        {step === 2 && (
          <button
            onClick={() => setStep(1)}
            style={{
              marginTop: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)',
              fontWeight: '700', cursor: 'pointer', fontSize: '0.85rem',
              display: 'inline-flex', alignItems: 'center', gap: '4px'
            }}
          >
            <ArrowLeft size={14} /> {t('btn_back')}
          </button>
        )}
      </div>
    </div>
  );
};

export default Onboarding;
