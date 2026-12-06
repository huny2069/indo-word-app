import React, { useState, useEffect } from 'react';
import { getWords, getCartItemIds, toggleCartItem } from '../db/database';
import { playAudio } from '../api/ttsApi';
import { AlertCircle, Volume2, ShoppingCart } from 'lucide-react';
import InteractiveSentence from '../components/InteractiveSentence';
import { useLanguage } from '../contexts/LanguageContext';

const IncorrectNotes = () => {
  const { t } = useLanguage();
  const [incorrectWords, setIncorrectWords] = useState([]);
  const [sortBy, setSortBy] = useState('countDesc');
  const [loading, setLoading] = useState(true);
  const [cartIds, setCartIds] = useState(new Set());
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const allWords = await getWords();
        let filtered = allWords.filter(w => w.incorrectCount && w.incorrectCount > 0);

        if (sortBy === 'countDesc') {
          filtered.sort((a, b) => b.incorrectCount - a.incorrectCount);
        } else if (sortBy === 'countAsc') {
          filtered.sort((a, b) => a.incorrectCount - b.incorrectCount);
        } else if (sortBy === 'dateDesc') {
          filtered.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
        }

        const currentCart = await getCartItemIds();
        if (active) {
          setIncorrectWords(filtered);
          setCartIds(new Set(currentCart));
        }
      } catch (e) {
        console.error('IncorrectNotes load error:', e);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, [sortBy]);

  const handleToggleCart = async (e, id) => {
    e.stopPropagation();
    const isAdded = await toggleCartItem(id);
    setCartIds(prev => {
      const next = new Set(prev);
      if (isAdded) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  if (loading) {
    return (
      <div className="page" style={{ textAlign: 'center', marginTop: '4rem', color: 'var(--text-muted)' }}>
        {t('inc_loading_msg')}
      </div>
    );
  }

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertCircle size={22} color="#dc2626" />
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '800', color: 'var(--text-color)' }}>
            {t('inc_title')}
          </h2>
          <span style={{ fontSize: '0.82rem', fontWeight: '700', color: '#dc2626', background: '#fef2f2', padding: '2px 8px', borderRadius: '999px' }}>
            {incorrectWords.length}
          </span>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          style={{
            padding: '0.45rem 0.75rem', borderRadius: '8px',
            border: '1px solid var(--border-color)', background: '#fff',
            fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-color)'
          }}
        >
          <option value="countDesc">{t('inc_sort_more')}</option>
          <option value="countAsc">{t('inc_sort_less')}</option>
          <option value="dateDesc">{t('inc_sort_recent')}</option>
        </select>
      </div>

      {incorrectWords.length === 0 ? (
        <div className="ui-empty-state">
          <img src="/images/empty-vocab.jpg" alt="" className="ui-empty-img" />
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '800', color: 'var(--text-color)' }}>{t('inc_empty_title')}</h3>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>{t('inc_empty_desc')}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {incorrectWords.map((word) => (
            <div
              key={word.id}
              className="ui-card"
              onClick={() => setExpandedId(expandedId === word.id ? null : word.id)}
              style={{ cursor: 'pointer', borderLeft: '4px solid #dc2626', padding: '1rem 1.1rem' }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.25rem' }}>
                    {word.pos && (
                      <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-muted)', background: 'var(--surface-subtle)', padding: '2px 7px', borderRadius: '6px' }}>
                        {word.pos}
                      </span>
                    )}
                    <span style={{ fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-color)' }}>{word.word}</span>
                    <span style={{ background: '#fef2f2', color: '#dc2626', padding: '2px 7px', borderRadius: '6px', fontWeight: '700', fontSize: '0.75rem' }}>
                      {word.incorrectCount}{t('inc_suffix')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.92rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                    {word.meaning}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                  <button
                    className="icon-btn"
                    onClick={(e) => handleToggleCart(e, word.id)}
                    title={t('btn_cart_add')}
                    style={{
                      width: '34px', height: '34px', borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: cartIds.has(word.id) ? 'var(--primary-soft)' : '#fff',
                      color: cartIds.has(word.id) ? 'var(--primary-hover)' : 'var(--text-muted)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                    }}
                  >
                    <ShoppingCart size={16} fill={cartIds.has(word.id) ? 'currentColor' : 'none'} />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={(e) => { e.stopPropagation(); playAudio(word.word, word.study_lang); }}
                    title={t('btn_pronunciation')}
                    style={{
                      width: '34px', height: '34px', borderRadius: '8px',
                      border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-color)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                    }}
                  >
                    <Volume2 size={16} />
                  </button>
                </div>
              </div>

              {expandedId === word.id && (
                <div style={{ marginTop: '0.9rem', paddingTop: '0.9rem', borderTop: '1px solid var(--border-color)', display: 'grid', gap: '0.75rem' }}>
                  {word.example_formal && (
                    <div style={{ background: 'var(--surface-subtle)', padding: '0.85rem', borderRadius: '10px' }}>
                      <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>
                        {t('label_formal')}
                      </div>
                      <InteractiveSentence sentence={word.example_formal} breakdown={word.word_breakdown} />
                      <p style={{ margin: '0.35rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                        {word.example_formal_kr}
                      </p>
                    </div>
                  )}

                  {(word.synonym || word.antonym) && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '0.6rem' }}>
                      {word.synonym && (
                        <div style={{ background: 'var(--surface-subtle)', padding: '0.65rem 0.8rem', borderRadius: '8px' }}>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>{t('label_synonym')}</span>
                          <strong style={{ fontSize: '0.88rem' }}>{word.synonym}</strong>
                        </div>
                      )}
                      {word.antonym && (
                        <div style={{ background: 'var(--surface-subtle)', padding: '0.65rem 0.8rem', borderRadius: '8px' }}>
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block' }}>{t('label_antonym')}</span>
                          <strong style={{ fontSize: '0.88rem' }}>{word.antonym}</strong>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default IncorrectNotes;
