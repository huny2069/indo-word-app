import React, { useEffect, useState } from 'react';
import { getWords, clearCart, addWordsToCart, getCartItemIds } from '../db/database';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { BarChart, AlertTriangle, Clock, X, ChevronRight, Award, Activity, Flame, BookOpen, GraduationCap } from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    total: 0,
    memorized: 0,
    learning: 0,
    reviewNeeded: 0
  });

  const [streak, setStreak] = useState(0);
  const [showDetail, setShowDetail] = useState(false);
  const [levelMap, setLevelMap] = useState({ 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
  const [hardWords, setHardWords] = useState([]);
  const [recentWords, setRecentWords] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      try {
        const words = await getWords();
        if (!active || !Array.isArray(words)) return;

        const now = new Date();
        let memorized = 0;
        let reviewNeeded = 0;
        let learning = 0;
        const levels = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

        words.forEach(w => {
          if (!w) return;
          const levelValue = typeof w.level === 'number' ? w.level : 0;
          const nextReviewDate = w.next_review_date ? new Date(w.next_review_date) : new Date(0);

          const isMastered = w.memory_status === 'long_term' || levelValue >= 5;
          const isReviewNeeded = nextReviewDate <= now && levelValue > 0 && !isMastered;

          if (isMastered) memorized++;
          else if (isReviewNeeded) reviewNeeded++;
          else learning++;

          const lv = Math.min(levelValue, 5);
          levels[lv] = (levels[lv] || 0) + 1;
        });

        setStats({ total: words.length, memorized, learning, reviewNeeded });
        setLevelMap(levels);

        const s = localStorage.getItem('study_streak');
        setStreak(s ? parseInt(s, 10) : 0);

        const hard = [...words]
          .filter(w => w && typeof w.incorrectCount === 'number' && w.incorrectCount > 0)
          .sort((a, b) => (b.incorrectCount || 0) - (a.incorrectCount || 0))
          .slice(0, 5);
        setHardWords(hard);

        const recent = [...words].slice(-5).reverse();
        setRecentWords(recent);
      } catch (err) {
        if (active) setError(err.message);
      }
    };

    fetchStats();
    return () => { active = false; };
  }, []);

  const handleReviewNow = async () => {
    try {
      const words = await getWords();
      const now = new Date();
      const reviewWords = words.filter(w => {
        const nextReview = w.next_review_date ? new Date(w.next_review_date) : new Date(0);
        return nextReview <= now && w.level > 0 && w.level < 4;
      });

      if (reviewWords.length > 0) {
        const cartItems = await getCartItemIds();
        if (Array.isArray(cartItems) && cartItems.length > 0) {
          if (!window.confirm(t('msg_clear_cart_confirm'))) return;
        }
        await clearCart();
        await addWordsToCart(reviewWords.map(w => w.id));
        navigate('/learn');
      }
    } catch (err) {
      console.error('Dashboard Review Error:', err);
    }
  };

  if (error) {
    return (
      <div className="page" style={{ padding: '2rem', textAlign: 'center' }}>
        <AlertTriangle size={40} color="#dc2626" />
        <h3 style={{ marginTop: '0.75rem' }}>{t('dash_error_title')}</h3>
        <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 1rem' }}>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{ padding: '0.65rem 1.25rem', background: 'var(--primary-color)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
        >
          {t('dash_error_reload')}
        </button>
      </div>
    );
  }

  return (
    <div className="page">
      {/* 히어로 배너 (커스텀 일러스트 이미지 UI) */}
      <section className="ui-hero">
        <div style={{ textAlign: 'left' }}>
          <h2 style={{ fontSize: '1.55rem', fontWeight: '800', color: 'var(--text-color)', marginBottom: '0.35rem', letterSpacing: '-0.3px' }}>
            {t('dash_title')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1rem' }}>
            {t('dash_desc')}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              onClick={() => navigate('/learn')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '0.6rem 1.1rem', borderRadius: '10px', border: 'none',
                background: 'var(--primary-color)', color: '#fff',
                fontWeight: '700', fontSize: '0.88rem', cursor: 'pointer'
              }}
            >
              <GraduationCap size={16} /> {t('nav_learn')}
            </button>
            <button
              onClick={() => navigate('/words')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '0.6rem 1.1rem', borderRadius: '10px',
                border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-color)',
                fontWeight: '700', fontSize: '0.88rem', cursor: 'pointer'
              }}
            >
              <BookOpen size={16} /> {t('nav_words')}
            </button>
          </div>
        </div>
        <img src="/images/hero-study.jpg" alt="" className="ui-hero-img" />
      </section>

      {/* 핵심 지표 2열 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem', marginBottom: '1.5rem' }}>
        <div className="ui-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
              {t('dash_streak_title')}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--primary-color)' }}>{streak}</span>
              <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-muted)' }}>{t('dash_streak_suffix')}</span>
            </div>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)' }}>
            <Flame size={22} />
          </div>
        </div>

        <div className="ui-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
              {t('dash_wordbook_size')}
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
              <span style={{ fontSize: '2.2rem', fontWeight: '800', color: 'var(--text-color)' }}>{stats.total.toLocaleString()}</span>
              <span style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-muted)' }}>{t('dash_word_unit')}</span>
            </div>
          </div>
          <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: 'var(--surface-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-color)' }}>
            <BookOpen size={22} />
          </div>
        </div>
      </div>

      {/* 학습 현황 헤더 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: 'var(--text-color)' }}>
          {t('dash_report_title')}
        </h3>
        <button
          onClick={() => setShowDetail(true)}
          style={{
            background: '#fff', color: 'var(--text-muted)', border: '1px solid var(--border-color)',
            padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.82rem', fontWeight: '700',
            cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px'
          }}
        >
          {t('dash_report_detail_btn')} <ChevronRight size={14} />
        </button>
      </div>

      {/* 3단 상태 카드 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
        <div className="ui-card" style={{ borderTop: '3px solid #2563eb', textAlign: 'center' }}>
          <div style={{ fontSize: '1.9rem', fontWeight: '800', color: '#2563eb' }}>{stats.learning}</div>
          <div style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontWeight: '700', fontSize: '0.85rem' }}>{t('dash_status_learning')}</div>
        </div>

        <div className="ui-card" style={{ borderTop: '3px solid #dc2626', textAlign: 'center' }}>
          <div style={{ fontSize: '1.9rem', fontWeight: '800', color: '#dc2626' }}>{stats.reviewNeeded}</div>
          <div style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontWeight: '700', fontSize: '0.85rem' }}>{t('dash_status_review')}</div>
          {stats.reviewNeeded > 0 && (
            <button
              onClick={handleReviewNow}
              style={{
                marginTop: '0.65rem', background: '#dc2626', color: '#fff', border: 'none',
                padding: '0.35rem 0.8rem', borderRadius: '8px', fontSize: '0.76rem', fontWeight: '700', cursor: 'pointer'
              }}
            >
              {(t('dash_review_btn') || 'Review').split(' ')[0]}
            </button>
          )}
        </div>

        <div className="ui-card" style={{ borderTop: '3px solid #059669', textAlign: 'center' }}>
          <div style={{ fontSize: '1.9rem', fontWeight: '800', color: '#059669' }}>{stats.memorized}</div>
          <div style={{ color: 'var(--text-muted)', marginTop: '0.25rem', fontWeight: '700', fontSize: '0.85rem' }}>{t('dash_status_master')}</div>
        </div>
      </div>

      {/* 상세 통계 모달 */}
      {showDetail && (
        <div
          onClick={() => setShowDetail(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000, padding: '1rem' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: '#fff', width: '100%', maxWidth: '500px', borderRadius: '18px', maxHeight: '88vh', overflowY: 'auto', border: '1px solid var(--border-color)' }}
          >
            <div style={{ position: 'sticky', top: 0, background: '#fff', padding: '1.1rem 1.25rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10 }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <BarChart size={18} color="#2563eb" /> {t('dash_report_detail_btn')}
              </h3>
              <button onClick={() => setShowDetail(false)} style={{ background: 'var(--surface-subtle)', border: 'none', padding: '6px', borderRadius: '8px', cursor: 'pointer', display: 'flex' }}>
                <X size={18} color="#64748b" />
              </button>
            </div>

            <div style={{ padding: '1.25rem' }}>
              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ textAlign: 'left', marginBottom: '0.8rem', fontSize: '0.92rem', fontWeight: '800', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Activity size={16} color="#2563eb" /> {t('dash_detail_level_stat')}
                </h4>
                <div style={{ display: 'flex', alignItems: 'flex-end', height: '110px', gap: '8px', padding: '0 6px' }}>
                  {[0, 1, 2, 3, 4, 5].map(lv => {
                    const count = levelMap[lv] || 0;
                    const height = stats.total > 0 ? (count / stats.total) * 100 : 0;
                    return (
                      <div key={lv} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)' }}>{count}</div>
                        <div style={{
                          width: '100%',
                          height: `${Math.max(height, 6)}%`,
                          background: lv >= 5 ? '#059669' : lv === 0 ? '#e2e8f0' : '#f59e0b',
                          borderRadius: '6px 6px 0 0'
                        }} />
                        <div style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)' }}>Lv.{lv}{lv === 5 ? '+' : ''}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <h4 style={{ textAlign: 'left', marginBottom: '0.75rem', fontSize: '0.92rem', fontWeight: '800', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <AlertTriangle size={16} color="#dc2626" /> {t('dash_detail_hard_words')}
                </h4>
                <div style={{ display: 'grid', gap: '0.5rem' }}>
                  {hardWords.length > 0 ? hardWords.map((w) => (
                    <div key={w.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0.9rem', background: '#fef2f2', borderRadius: '10px', border: '1px solid #fecaca' }}>
                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontWeight: '700', color: '#b91c1c', fontSize: '0.92rem' }}>{w.word}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{w.meaning}</div>
                      </div>
                      <span style={{ background: '#dc2626', color: '#fff', padding: '2px 8px', borderRadius: '6px', fontSize: '0.74rem', fontWeight: '700' }}>
                        {w.incorrectCount}{t('inc_suffix')}
                      </span>
                    </div>
                  )) : (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0.5rem 0' }}>{t('dash_no_records')}</div>
                  )}
                </div>
              </div>

              <div>
                <h4 style={{ textAlign: 'left', marginBottom: '0.75rem', fontSize: '0.92rem', fontWeight: '800', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} color="#6366f1" /> {t('dash_detail_recent_activity')}
                </h4>
                <div style={{ display: 'grid', gap: '0.45rem' }}>
                  {recentWords.map(w => (
                    <div key={w.id} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0.65rem 0.85rem', background: 'var(--surface-subtle)', borderRadius: '10px', textAlign: 'left' }}>
                      <Award size={15} color={w.level >= 5 ? '#059669' : '#94a3b8'} />
                      <span style={{ fontWeight: '700', fontSize: '0.88rem' }}>{w.word}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{w.meaning}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
