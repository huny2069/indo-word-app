import React, { useEffect, useState, useMemo } from 'react';
import { getWords, clearCart, addWordsToCart, getCartItemIds } from '../db/database';
import { playAudio } from '../api/ttsApi';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import {
  AlertTriangle, Flame, BookOpen, GraduationCap, Sparkles,
  Volume2, Target, TrendingUp, RotateCcw, ArrowRight, CheckCircle2
} from 'lucide-react';

const Dashboard = () => {
  const navigate = useNavigate();
  const { t, userLang, studyLang } = useLanguage();

  const [words, setWords] = useState([]);
  const [streak, setStreak] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(() => {
    const saved = parseInt(localStorage.getItem('inko_daily_goal') || '20', 10);
    return [10, 20, 30].includes(saved) ? saved : 20;
  });
  const [error, setError] = useState(null);

  const ui = useMemo(() => {
    if (userLang === 'id') {
      return {
        dailyGoalTitle: 'Target Belajar Hari Ini',
        weeklyTitle: 'Aktivitas 7 Hari Terakhir',
        masteryTitle: 'Distribusi Penguasaan Kata',
        masteryRate: 'Tingkat Hafal',
        weakTitle: 'Kata Prioritas untuk Diulang',
        weakBtn: 'Latih Kata Ini',
        weakEmpty: 'Belum ada kata yang sering salah. Pertahankan!',
        reviewStart: 'Mulai Ulasan',
        todayCountUnit: 'kata hari ini',
        goalDone: 'Target tercapai',
        daysLabel: 'hari berturut-turut'
      };
    }
    if (userLang === 'en') {
      return {
        dailyGoalTitle: 'Daily Study Goal',
        weeklyTitle: 'Last 7 Days Activity',
        masteryTitle: 'Vocabulary Mastery Overview',
        masteryRate: 'Mastery',
        weakTitle: 'Priority Words to Review',
        weakBtn: 'Practice These',
        weakEmpty: 'No weak words recorded yet. Keep going.',
        reviewStart: 'Review Due',
        todayCountUnit: 'today',
        goalDone: 'Goal reached',
        daysLabel: 'day streak'
      };
    }
    return {
      dailyGoalTitle: '오늘의 학습 목표',
      weeklyTitle: '최근 7일 학습 추이',
      masteryTitle: '전체 단어 숙지도 현황',
      masteryRate: '암기율',
      weakTitle: '우선 복습이 필요한 취약 단어',
      weakBtn: '취약 단어 바로 학습',
      weakEmpty: '아직 오답이 누적된 취약 단어가 없습니다.',
      reviewStart: '복습 시작',
      todayCountUnit: '오늘 학습',
      goalDone: '목표 달성',
      daysLabel: '일 연속 학습'
    };
  }, [userLang]);

  useEffect(() => {
    let active = true;
    const fetchStats = async () => {
      try {
        const list = await getWords();
        if (!active || !Array.isArray(list)) return;
        setWords(list);
        const s = localStorage.getItem('study_streak');
        setStreak(s ? parseInt(s, 10) : 0);
      } catch (err) {
        if (active) setError(err.message);
      }
    };
    fetchStats();
    return () => { active = false; };
  }, []);

  const handleGoalChange = (val) => {
    setDailyGoal(val);
    localStorage.setItem('inko_daily_goal', String(val));
  };

  const { stats, todayStudied, weeklyData, weakWords } = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    let memorized = 0;
    let reviewNeeded = 0;
    let learning = 0;
    let todayCount = 0;

    // 최근 7일 날짜 버킷 생성
    const dayBuckets = [];
    const dayMap = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${d.getMonth() + 1}/${d.getDate()}`;
      const entry = { iso, label, count: 0, isToday: i === 0 };
      dayBuckets.push(entry);
      dayMap[iso] = entry;
    }

    words.forEach((w) => {
      if (!w) return;
      const levelValue = typeof w.level === 'number' ? w.level : 0;
      const nextReviewDate = w.next_review_date ? new Date(w.next_review_date) : new Date(0);
      const isMastered = w.memory_status === 'long_term' || levelValue >= 5;
      const isReviewNeeded = nextReviewDate <= now && levelValue > 0 && !isMastered;

      if (isMastered) memorized++;
      else if (isReviewNeeded) reviewNeeded++;
      else learning++;

      const touchedDate = (w.last_reviewed_at || w.created_at || '').slice(0, 10);
      if (touchedDate === todayStr) todayCount++;
      if (dayMap[touchedDate]) dayMap[touchedDate].count++;
    });

    const weak = [...words]
      .filter(w => w && typeof w.incorrectCount === 'number' && w.incorrectCount > 0)
      .sort((a, b) => (b.incorrectCount || 0) - (a.incorrectCount || 0))
      .slice(0, 5);

    return {
      stats: { total: words.length, memorized, learning, reviewNeeded },
      todayStudied: todayCount,
      weeklyData: dayBuckets,
      weakWords: weak
    };
  }, [words]);

  const startCartWithWords = async (targetList) => {
    if (!targetList || targetList.length === 0) return;
    try {
      const cartItems = await getCartItemIds();
      if (Array.isArray(cartItems) && cartItems.length > 0) {
        if (!window.confirm(t('msg_clear_cart_confirm'))) return;
      }
      await clearCart();
      await addWordsToCart(targetList.map(w => w.id));
      navigate('/learn');
    } catch (err) {
      console.error('Dashboard Start Study Error:', err);
    }
  };

  const handleReviewNow = () => {
    const now = new Date();
    const reviewWords = words.filter(w => {
      const nextReview = w.next_review_date ? new Date(w.next_review_date) : new Date(0);
      return nextReview <= now && (w.level || 0) > 0 && (w.level || 0) < 5;
    });
    startCartWithWords(reviewWords);
  };

  if (error) {
    return (
      <div className="page" style={{ padding: '2rem', textAlign: 'center' }}>
        <AlertTriangle size={36} color="#dc2626" />
        <h3 style={{ marginTop: '0.75rem' }}>{t('dash_error_title')}</h3>
        <p style={{ color: 'var(--text-muted)', margin: '0.4rem 0 1rem' }}>{error}</p>
        <button
          onClick={() => window.location.reload()}
          style={{ padding: '0.6rem 1.2rem', background: 'var(--primary-color)', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: 'pointer' }}
        >
          {t('dash_error_reload')}
        </button>
      </div>
    );
  }

  const goalPct = Math.min(100, Math.round((todayStudied / Math.max(1, dailyGoal)) * 100));
  const masteryPct = stats.total > 0 ? Math.round((stats.memorized / stats.total) * 100) : 0;
  const learningPct = stats.total > 0 ? Math.round((stats.learning / stats.total) * 100) : 0;
  const reviewPct = stats.total > 0 ? Math.max(0, 100 - masteryPct - learningPct) : 0;
  const maxWeekly = Math.max(5, ...weeklyData.map(d => d.count));

  return (
    <div className="page">
      {/* 상단 히어로 배너 */}
      <section className="ui-hero">
        <div style={{ textAlign: 'left' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'var(--primary-soft)', color: 'var(--primary-hover)', fontSize: '0.76rem', fontWeight: '700', marginBottom: '0.6rem' }}>
            <Flame size={14} /> {streak} {ui.daysLabel}
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--text-color)', marginBottom: '0.35rem', letterSpacing: '-0.3px' }}>
            {t('dash_title')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            {t('dash_desc')}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button
              onClick={() => navigate('/learn')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '0.58rem 1.05rem', borderRadius: '10px', border: 'none',
                background: 'var(--primary-color)', color: '#fff',
                fontWeight: '700', fontSize: '0.86rem', cursor: 'pointer'
              }}
            >
              <GraduationCap size={16} /> {t('nav_learn')}
            </button>
            <button
              onClick={() => navigate('/generate')}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '6px',
                padding: '0.58rem 1.05rem', borderRadius: '10px',
                border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-color)',
                fontWeight: '700', fontSize: '0.86rem', cursor: 'pointer'
              }}
            >
              <Sparkles size={15} /> {t('nav_generate')}
            </button>
            {stats.reviewNeeded > 0 && (
              <button
                onClick={handleReviewNow}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '6px',
                  padding: '0.58rem 1.05rem', borderRadius: '10px',
                  border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626',
                  fontWeight: '700', fontSize: '0.86rem', cursor: 'pointer'
                }}
              >
                <RotateCcw size={15} /> {ui.reviewStart} ({stats.reviewNeeded})
              </button>
            )}
          </div>
        </div>
        <img src="/images/hero-study.jpg" alt="" className="ui-hero-img" />
      </section>

      {/* 학습 상태 도구 2열: 오늘의 목표 + 최근 7일 추이 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
        {/* 오늘의 학습 목표 */}
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800', fontSize: '0.95rem', color: 'var(--text-color)' }}>
              <Target size={17} color="var(--primary-color)" /> {ui.dailyGoalTitle}
            </div>
            <div style={{ display: 'inline-flex', gap: '3px', background: 'var(--surface-subtle)', padding: '2px', borderRadius: '8px' }}>
              {[10, 20, 30].map(g => (
                <button
                  key={g}
                  onClick={() => handleGoalChange(g)}
                  style={{
                    padding: '3px 8px', border: 'none', borderRadius: '6px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer',
                    background: dailyGoal === g ? '#fff' : 'transparent',
                    color: dailyGoal === g ? 'var(--text-color)' : 'var(--text-muted)',
                    boxShadow: dailyGoal === g ? 'var(--shadow-sm)' : 'none'
                  }}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.45rem' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                <span style={{ fontSize: '2rem', fontWeight: '800', color: goalPct >= 100 ? '#059669' : 'var(--text-color)' }}>
                  {todayStudied}
                </span>
                <span style={{ fontSize: '0.88rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                  / {dailyGoal} {t('dash_word_unit')}
                </span>
              </div>
              <span style={{ fontSize: '0.8rem', fontWeight: '700', color: goalPct >= 100 ? '#059669' : 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                {goalPct >= 100 ? <><CheckCircle2 size={14} /> {ui.goalDone}</> : `${goalPct}%`}
              </span>
            </div>
            <div style={{ width: '100%', height: '8px', background: 'var(--surface-subtle)', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{
                width: `${goalPct}%`,
                height: '100%',
                background: goalPct >= 100 ? '#059669' : 'var(--primary-color)',
                borderRadius: '999px',
                transition: 'width 0.35s ease'
              }} />
            </div>
          </div>
        </div>

        {/* 최근 7일 학습 추이 */}
        <div className="ui-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800', fontSize: '0.95rem', color: 'var(--text-color)' }}>
              <TrendingUp size={17} color="#2563eb" /> {ui.weeklyTitle}
            </div>
            <span style={{ fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-muted)' }}>
              {stats.total.toLocaleString()} {t('dash_word_unit')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '88px', paddingTop: '10px' }}>
            {weeklyData.map((d) => {
              const barH = d.count > 0 ? Math.max(16, Math.round((d.count / maxWeekly) * 100)) : 6;
              return (
                <div key={d.iso} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', height: '100%', justifyContent: 'flex-end' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: '700', color: d.count > 0 ? 'var(--text-color)' : '#cbd5e1' }}>
                    {d.count > 0 ? d.count : ''}
                  </span>
                  <div style={{
                    width: '100%',
                    maxWidth: '28px',
                    height: `${barH}%`,
                    background: d.isToday ? 'var(--primary-color)' : d.count > 0 ? '#93c5fd' : '#e2e8f0',
                    borderRadius: '6px 6px 2px 2px',
                    transition: 'height 0.3s ease'
                  }} />
                  <span style={{ fontSize: '0.68rem', fontWeight: d.isToday ? '800' : '600', color: d.isToday ? 'var(--primary-hover)' : 'var(--text-muted)' }}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 전체 단어 숙지도 현황 (통합 세그먼트 바) */}
      <div className="ui-card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800', fontSize: '0.95rem', color: 'var(--text-color)' }}>
            <BookOpen size={17} color="var(--text-color)" /> {ui.masteryTitle}
          </div>
          <span style={{ fontSize: '0.84rem', fontWeight: '800', color: '#059669' }}>
            {ui.masteryRate} {masteryPct}%
          </span>
        </div>

        <div style={{ display: 'flex', width: '100%', height: '10px', borderRadius: '999px', overflow: 'hidden', background: 'var(--surface-subtle)', marginBottom: '0.85rem' }}>
          {stats.memorized > 0 && <div style={{ width: `${masteryPct}%`, background: '#059669' }} />}
          {stats.learning > 0 && <div style={{ width: `${learningPct}%`, background: '#3b82f6' }} />}
          {stats.reviewNeeded > 0 && <div style={{ width: `${reviewPct}%`, background: '#dc2626' }} />}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
          <div style={{ padding: '0.65rem 0.8rem', borderRadius: '10px', background: '#ecfdf5' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: '700', color: '#047857' }}>{t('dash_status_master')}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#065f46' }}>{stats.memorized}</div>
          </div>
          <div style={{ padding: '0.65rem 0.8rem', borderRadius: '10px', background: '#eff6ff' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: '700', color: '#1d4ed8' }}>{t('dash_status_learning')}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#1e3a8a' }}>{stats.learning}</div>
          </div>
          <div style={{ padding: '0.65rem 0.8rem', borderRadius: '10px', background: '#fef2f2' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: '700', color: '#b91c1c' }}>{t('dash_status_review')}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: '800', color: '#991b1b' }}>{stats.reviewNeeded}</div>
          </div>
        </div>
      </div>

      {/* 우선 복습 취약 단어 Top 5 */}
      <div className="ui-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ fontWeight: '800', fontSize: '0.95rem', color: 'var(--text-color)' }}>
            {ui.weakTitle}
          </div>
          {weakWords.length > 0 && (
            <button
              onClick={() => startCartWithWords(weakWords)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: '4px',
                padding: '0.4rem 0.85rem', borderRadius: '8px', border: 'none',
                background: 'var(--text-color)', color: '#fff',
                fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer'
              }}
            >
              {ui.weakBtn} <ArrowRight size={13} />
            </button>
          )}
        </div>

        {weakWords.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem 0', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            <img src="/images/empty-vocab.jpg" alt="" style={{ width: '56px', height: '56px', borderRadius: '10px', objectFit: 'cover' }} />
            <span>{ui.weakEmpty}</span>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {weakWords.map((w) => (
              <div
                key={w.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem',
                  padding: '0.65rem 0.85rem', borderRadius: '10px',
                  background: 'var(--surface-subtle)'
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: '800', fontSize: '0.94rem', color: 'var(--text-color)' }}>{w.word}</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: '700', color: '#dc2626', background: '#fef2f2', padding: '1px 6px', borderRadius: '6px' }}>
                      {w.incorrectCount}{t('inc_suffix')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{w.meaning}</div>
                </div>
                <button
                  onClick={() => playAudio(w.word, w.study_lang || studyLang)}
                  className="icon-btn"
                  style={{
                    width: '34px', height: '34px', borderRadius: '8px',
                    border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-color)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0
                  }}
                  title={t('btn_pronunciation')}
                >
                  <Volume2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
