import React, { useState, useRef, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Home, BookOpen, BookMarked, GraduationCap, Settings as SettingsIcon,
  Sparkles, AlertCircle, Info, Languages, ChevronDown, BarChart3,
  LogOut, ArrowRight, MessageCircleHeart
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { isAdminUser } from '../config/logConfig';
import { trackActivity } from '../utils/activityLogger';

const Layout = () => {
  const location = useLocation();
  const { userLang, studyLang, changeUserLang, changeStudyLang, t } = useLanguage();
  const { user, logout } = useAuth();

  const [isUserLangOpen, setIsUserLangOpen] = useState(false);
  const [isStudyLangOpen, setIsStudyLangOpen] = useState(false);
  const [isUserOpen, setIsUserOpen] = useState(false);

  const userLangRef = useRef(null);
  const studyLangRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userLangRef.current && !userLangRef.current.contains(event.target)) {
        setIsUserLangOpen(false);
      }
      if (studyLangRef.current && !studyLangRef.current.contains(event.target)) {
        setIsStudyLangOpen(false);
      }
      if (userRef.current && !userRef.current.contains(event.target)) {
        setIsUserOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isAdmin = isAdminUser(user);
  const lastLoggedPathRef = useRef('');

  useEffect(() => {
    const pathNames = {
      '/': 'Dashboard',
      '/dictionary': '10K Dictionary',
      '/generate': 'Word Generate',
      '/translate': 'AI Translate',
      '/words': 'My Wordbook',
      '/learn': 'Learn',
      '/incorrect': 'Incorrect Notes',
      '/guide': 'Guide',
      '/community': 'Malo Lounge',
      '/api-guide': 'API Guide',
      '/settings': 'Settings',
      '/statistics': 'Statistics'
    };
    if (location.pathname && lastLoggedPathRef.current !== location.pathname) {
      lastLoggedPathRef.current = location.pathname;
      const pageLabel = pathNames[location.pathname] || location.pathname;
      trackActivity('PAGE_VIEW', {
        path: location.pathname,
        topic: pageLabel,
        detail: `[${pageLabel}] (${location.pathname})`
      });
    }
  }, [location.pathname]);

  const communityLabel = userLang === 'id' ? 'Lounge' : userLang === 'en' ? 'Lounge' : '라운지';

  const navItems = [
    { path: '/', label: t('nav_dashboard'), icon: <Home size={20} /> },
    { path: '/generate', label: t('nav_generate'), icon: <Sparkles size={20} /> },
    { path: '/translate', label: t('nav_translate'), icon: <Languages size={20} /> },
    { path: '/words', label: t('nav_words'), icon: <BookOpen size={20} /> },
    { path: '/learn', label: t('nav_learn'), icon: <GraduationCap size={20} /> },
    { path: '/community', label: communityLabel, icon: <MessageCircleHeart size={20} /> },
    { path: '/incorrect', label: t('nav_incorrect'), icon: <AlertCircle size={20} /> },
    { path: '/guide', label: t('nav_guide'), icon: <Info size={20} /> },
    { path: '/settings', label: t('nav_settings'), icon: <SettingsIcon size={20} /> },
    ...(isAdmin ? [{ path: '/statistics', label: t('nav_stats'), icon: <BarChart3 size={20} /> }] : [])
  ];

  const languages = [
    { code: 'ko', short: 'KR', name: '한국어' },
    { code: 'id', short: 'ID', name: 'Bahasa Indonesia' },
    { code: 'en', short: 'EN', name: 'English' }
  ];

  const currentUserLang = languages.find(l => l.code === userLang) || languages[0];
  const currentStudyLang = languages.find(l => l.code === studyLang) || languages[1];

  return (
    <div className="app-container">
      <header className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', textDecoration: 'none' }}>
            <img
              src="/images/malo/mascot-duo.jpg"
              alt="Malo"
              style={{ width: '30px', height: '30px', borderRadius: '9px', objectFit: 'cover', border: '1px solid var(--border-color)' }}
            />
            <span style={{ fontWeight: '800', letterSpacing: '-0.5px', fontSize: '1.15rem', color: 'var(--text-color)' }}>
              Malo
            </span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            {/* 모국어(UI 언어) 선택 */}
            <div className="lang-selector-container" ref={userLangRef}>
              <button
                className="lang-selector-btn"
                onClick={() => { setIsUserLangOpen(!isUserLangOpen); setIsStudyLangOpen(false); }}
                title={t('onboarding_native')}
              >
                <span>{currentUserLang.short}</span>
                <ChevronDown size={12} style={{ opacity: 0.6, transform: isUserLangOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </button>

              {isUserLangOpen && (
                <div className="lang-dropdown">
                  <div style={{ padding: '6px 10px', fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', marginBottom: '4px' }}>
                    {t('onboarding_native')}
                  </div>
                  {languages.map(l => (
                    <button
                      key={l.code}
                      className={`lang-option ${userLang === l.code ? 'active' : ''}`}
                      onClick={() => {
                        changeUserLang(l.code);
                        setIsUserLangOpen(false);
                        trackActivity('LANGUAGE_CHANGE', { detail: `UI Lang -> ${l.code}` });
                      }}
                    >
                      <span>{l.name}</span>
                      <span style={{ fontSize: '0.72rem', opacity: 0.65 }}>{l.short}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <ArrowRight size={13} color="#94a3b8" />

            {/* 학습 대상 언어 선택 */}
            <div className="lang-selector-container" ref={studyLangRef}>
              <button
                className="lang-selector-btn"
                onClick={() => { setIsStudyLangOpen(!isStudyLangOpen); setIsUserLangOpen(false); }}
                style={{ borderColor: 'var(--primary-color)', background: '#fffbeb', color: 'var(--primary-hover)' }}
                title={t('onboarding_study')}
              >
                <span>{currentStudyLang.short}</span>
                <ChevronDown size={12} style={{ opacity: 0.7, transform: isStudyLangOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
              </button>

              {isStudyLangOpen && (
                <div className="lang-dropdown">
                  <div style={{ padding: '6px 10px', fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', marginBottom: '4px' }}>
                    {t('onboarding_study')}
                  </div>
                  {languages.map(l => (
                    <button
                      key={l.code}
                      className={`lang-option ${studyLang === l.code ? 'active' : ''}`}
                      disabled={userLang === l.code}
                      onClick={() => {
                        changeStudyLang(l.code);
                        setIsStudyLangOpen(false);
                        trackActivity('LANGUAGE_CHANGE', { detail: `Study Lang -> ${l.code}` });
                      }}
                    >
                      <span>{l.name}</span>
                      <span style={{ fontSize: '0.72rem', opacity: 0.65 }}>{l.short}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <nav className="desktop-only">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={location.pathname === item.path ? 'active' : ''}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div style={{ position: 'relative' }} ref={userRef}>
          <button
            onClick={() => setIsUserOpen(!isUserOpen)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              background: 'var(--surface-subtle)',
              border: '1px solid var(--border-color)',
              padding: '3px 10px 3px 4px',
              borderRadius: '999px',
              cursor: 'pointer'
            }}
          >
            <img
              src={user?.picture || '/pwa-192x192.png'}
              alt="Profile"
              style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <span className="desktop-only" style={{ fontWeight: '600', fontSize: '0.82rem', color: 'var(--text-color)' }}>
              {user?.name?.split(' ')[0]}
            </span>
          </button>

          {isUserOpen && (
            <div style={{
              position: 'absolute',
              top: 'calc(100% + 8px)',
              right: 0,
              background: '#fff',
              minWidth: '210px',
              borderRadius: '14px',
              boxShadow: '0 12px 32px rgba(15, 23, 42, 0.12)',
              padding: '10px',
              zIndex: 2000,
              border: '1px solid var(--border-color)'
            }}>
              <div style={{ padding: '8px', borderBottom: '1px solid var(--border-color)', marginBottom: '6px' }}>
                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-color)' }}>{user?.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', wordBreak: 'break-all' }}>{user?.email}</div>
              </div>
              <button
                onClick={() => {
                  setIsUserOpen(false);
                  logout();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  border: 'none',
                  background: '#fef2f2',
                  color: '#dc2626',
                  borderRadius: '8px',
                  fontSize: '0.82rem',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                <LogOut size={15} />
                <span>{t('btn_logout') || 'Logout'}</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <nav className="bottom-nav mobile-only">
        {navItems.map(item => (
          <Link
            key={item.path}
            to={item.path}
            className={location.pathname === item.path ? 'active' : ''}
          >
            {item.icon}
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default Layout;
