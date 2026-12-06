import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles, Languages, AlertCircle, Info, Settings as SettingsIcon,
  BarChart3, BookMarked, ChevronRight, LogOut, Flame, BookOpen, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { isAdminUser } from '../config/logConfig';
import { getWords } from '../db/database';

const MyPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { userLang, t } = useLanguage();
  const isAdmin = isAdminUser(user);

  const [summary, setSummary] = useState({ total: 0, mastered: 0, incorrect: 0, streak: 0 });

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const list = await getWords();
        if (!active || !Array.isArray(list)) return;
        const mastered = list.filter((w) => w && (w.memory_status === 'long_term' || (w.level || 0) >= 5)).length;
        const incorrect = list.filter((w) => w && (w.incorrectCount || 0) > 0).length;
        const streak = parseInt(localStorage.getItem('study_streak') || '0', 10) || 0;
        setSummary({ total: list.length, mastered, incorrect, streak });
      } catch {}
    };
    load();
    return () => { active = false; };
  }, []);

  const ui = useMemo(() => {
    if (userLang === 'id') {
      return {
        title: 'Halaman Saya',
        toolsGroup: 'Alat Belajar',
        accountGroup: 'Pengaturan & Panduan',
        adminGroup: 'Menu Admin',
        wordsLabel: 'Total Kata',
        masteredLabel: 'Hafal',
        streakLabel: 'Hari Berturut'
      };
    }
    if (userLang === 'en') {
      return {
        title: 'My Page',
        toolsGroup: 'Study Tools',
        accountGroup: 'Settings & Help',
        adminGroup: 'Admin',
        wordsLabel: 'Words',
        masteredLabel: 'Mastered',
        streakLabel: 'Day Streak'
      };
    }
    return {
      title: '마이페이지',
      toolsGroup: '학습 도구',
      accountGroup: '설정 및 안내',
      adminGroup: '관리자 메뉴',
      wordsLabel: '전체 단어',
      masteredLabel: '암기 완료',
      streakLabel: '연속 학습'
    };
  }, [userLang]);

  const toolItems = [
    { path: '/generate', label: t('nav_generate'), icon: <Sparkles size={18} color="#d97706" />, bg: '#fef3c7' },
    { path: '/translate', label: t('nav_translate'), icon: <Languages size={18} color="#0d9488" />, bg: '#ccfbf1' },
    {
      path: '/incorrect',
      label: t('nav_incorrect'),
      icon: <AlertCircle size={18} color="#dc2626" />,
      bg: '#fee2e2',
      badge: summary.incorrect > 0 ? summary.incorrect : null
    }
  ];

  const accountItems = [
    { path: '/guide', label: t('nav_guide'), icon: <Info size={18} color="#2563eb" />, bg: '#dbeafe' },
    { path: '/settings', label: t('nav_settings'), icon: <SettingsIcon size={18} color="#475569" />, bg: '#f1f5f9' }
  ];

  const adminItems = [
    { path: '/statistics', label: t('nav_stats'), icon: <BarChart3 size={18} color="#7c3aed" />, bg: '#ede9fe' },
    { path: '/dictionary', label: t('nav_dictionary'), icon: <BookMarked size={18} color="#4f46e5" />, bg: '#e0e7ff' }
  ];

  const renderGroup = (title, items) => (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ fontSize: '0.76rem', fontWeight: '700', color: 'var(--text-muted)', padding: '0 0.25rem 0.45rem' }}>
        {title}
      </div>
      <div className="ui-card" style={{ padding: '0.35rem', display: 'grid', gap: '2px' }}>
        {items.map((item) => (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '0.75rem 0.85rem', border: 'none', background: 'transparent',
              borderRadius: '10px', cursor: 'pointer', textAlign: 'left'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{
                width: '34px', height: '34px', borderRadius: '9px',
                background: item.bg, display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                {item.icon}
              </span>
              <span style={{ fontSize: '0.92rem', fontWeight: '700', color: 'var(--text-color)' }}>{item.label}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {item.badge && (
                <span style={{ fontSize: '0.74rem', fontWeight: '800', color: '#dc2626', background: '#fef2f2', padding: '2px 8px', borderRadius: '999px' }}>
                  {item.badge}
                </span>
              )}
              <ChevronRight size={16} color="#94a3b8" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="page" style={{ maxWidth: '640px', margin: '0 auto' }}>
      {/* 프로필 + Malo 마스코트 요약 카드 */}
      <div className="ui-card" style={{ marginBottom: '1.1rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
            <img
              src={user?.picture || '/images/malo/mascot-duo.jpg'}
              alt="Profile"
              style={{ width: '52px', height: '52px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)', flexShrink: 0 }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: '800', fontSize: '1.05rem', color: 'var(--text-color)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.name || 'Malo User'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user?.email || ''}
              </div>
            </div>
          </div>
          <img
            src="/images/malo/mascot-duo.jpg"
            alt="Malo"
            style={{ width: '48px', height: '48px', borderRadius: '12px', objectFit: 'cover', flexShrink: 0 }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.6rem' }}>
          <div style={{ background: 'var(--surface-subtle)', padding: '0.65rem', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
              <BookOpen size={12} /> {ui.wordsLabel}
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-color)', marginTop: '2px' }}>{summary.total}</div>
          </div>
          <div style={{ background: '#ecfdf5', padding: '0.65rem', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', color: '#047857', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
              <CheckCircle2 size={12} /> {ui.masteredLabel}
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#059669', marginTop: '2px' }}>{summary.mastered}</div>
          </div>
          <div style={{ background: '#fffbeb', padding: '0.65rem', borderRadius: '10px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.72rem', color: '#b45309', fontWeight: '600', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
              <Flame size={12} /> {ui.streakLabel}
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: '800', color: '#d97706', marginTop: '2px' }}>{summary.streak}</div>
          </div>
        </div>
      </div>

      {renderGroup(ui.toolsGroup, toolItems)}
      {renderGroup(ui.accountGroup, accountItems)}
      {isAdmin && renderGroup(ui.adminGroup, adminItems)}

      <button
        onClick={logout}
        style={{
          width: '100%', padding: '0.8rem', borderRadius: '12px',
          border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626',
          fontWeight: '700', fontSize: '0.88rem', cursor: 'pointer',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
        }}
      >
        <LogOut size={16} /> {t('btn_logout')}
      </button>
    </div>
  );
};

export default MyPage;
