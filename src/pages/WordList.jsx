import React, { useState, useEffect, useMemo, useRef } from 'react';
import { getWords, getCartWords, toggleCartItem, addWordsToCart, removeWordsFromCart, updateWord, deleteWords, getFolders, moveWordsToFolder, clearCart } from '../db/database';
import { playAudio } from '../api/ttsApi';
import { regenerateWordData } from '../api/geminiApi';
import { Filter, Search, Plus, Trash2, FolderPlus, Folder, Move, MoreVertical, Volume2, CheckSquare, Square, ShoppingCart, ChevronDown, ChevronUp, Sparkles, HelpCircle, List, X, ChevronLeft, CornerUpRight, ArrowRight, FileText, GraduationCap, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import InteractiveSentence from '../components/InteractiveSentence';
import AiTeacherModal from '../components/AiTeacherModal';
import { 
  confirmActionWithTokenEstimate, 
  alertActualTokenCost, 
  recordTokenUsage,
  calculateActualTokenCost
} from '../utils/tokenCostTracker';
import { trackActivity } from '../utils/activityLogger';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const WordList = () => {
  const { userLang, studyLang, t } = useLanguage();
  const [words, setWords] = useState([]);
  const [cartIds, setCartIds] = useState(new Set());
  const [viewMode, setViewMode] = useState('folder'); 
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedPos, setSelectedPos] = useState(null);
  const [sortOption, setSortOption] = useState('latest');
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [moveFolderId, setMoveFolderId] = useState('');
  const [folders, setFolders] = useState([]);
  const [editingWord, setEditingWord] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [filterLang, setFilterLang] = useState('all'); // 'all', 'id', 'en', 'ko'

  // AI 재생성 State
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenStatus, setRegenStatus] = useState({ current: 0, total: 0, currentWord: '' });

  const [searchTerm, setSearchTerm] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  
  const [hideWords, setHideWords] = useState(false);
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedIds, setRevealedIds] = useState(new Set()); 
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTeacherWord, setSelectedTeacherWord] = useState(null);
  const [selectedLecturePlaylist, setSelectedLecturePlaylist] = useState(null);
  const itemsPerPage = 20;

  const navigate = useNavigate();

  useEffect(() => {
    setCurrentPage(1);
    setRevealedIds(new Set());
  }, [viewMode, selectedDate, selectedTopic, selectedPos, sortOption, searchTerm]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [w, cw, f] = await Promise.all([getWords(), getCartWords(), getFolders()]);
    setWords(w);
    setCartIds(new Set(cw.map(item =>item.id)));
    setFolders(f);
  };

  const handleClearCart = async () => {
    if (window.confirm(t('msg_clear_cart_confirm'))) {
      await clearCart();
      setCartIds(new Set());
      alert(t('msg_clear_cart_done'));
    }
  };

  // 선택한 단어들의 특강 연속 재생 핸들러
  const handlePlaySelectedLectures = () => {
    if (selectedIds.size === 0) return;
    const targetWords = words.filter(w =>selectedIds.has(w.id));
    if (targetWords.length === 0) return;

    // 이미 특강이 생성되어 있는 단어들 우선 추출
    const wordsWithLecture = targetWords.filter(w =>w.ai_lecture && Array.isArray(w.ai_lecture) && w.ai_lecture.length >0);

    if (wordsWithLecture.length >0) {
      if (wordsWithLecture.length < targetWords.length) {
        alert(`선택한 ${targetWords.length}개 단어 중 이미 특강이 생성되어 있는 ${wordsWithLecture.length}개 단어의 특강을 연속 재생합니다! `);
      }
      setSelectedLecturePlaylist(wordsWithLecture);
    } else {
      setSelectedLecturePlaylist(targetWords);
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (value.trim().length >0) {
      const filtered = words.filter(w => 
        w.word.toLowerCase().includes(value.toLowerCase()) || 
        w.meaning.toLowerCase().includes(value.toLowerCase())
      ).slice(0, 8);
      setSuggestions(filtered);
    } else {
      setSuggestions([]);
    }
  };

  const handleSelectSuggestion = (word) => {
    setSearchTerm('');
    setSuggestions([]);
    setViewMode('list');
    setExpandedId(word.id);
    setTimeout(() => {
      const element = document.getElementById(`word-card-${word.id}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const handleToggleCart = async (word) => {
    const isAdded = await toggleCartItem(word.id);
    setCartIds(prev => {
        const next = new Set(prev);
        if (isAdded) next.add(word.id);
        else next.delete(word.id);
        return next;
    });
  };

  const normalizePos = (posValue, wordObj = null) => {
    if (posValue && typeof posValue === 'string' && posValue.trim()) {
      const clean = posValue.trim().toLowerCase();
      if (/(동사|verb|verba|kata kerja|타동사|자동사)/i.test(clean)) return '동사';
      if (/(형용사|adjective|adjektiva|kata sifat)/i.test(clean)) return '형용사';
      if (/(명사|noun|nomina|kata benda)/i.test(clean)) return '명사';
      if (/(부사|adverb|adverbia|kata keterangan)/i.test(clean)) return '부사';
      if (/(대명사|pronoun|pronomina|kata ganti)/i.test(clean)) return '대명사';
      if (/(전치사|preposition|preposisi|kata depan)/i.test(clean)) return '전치사';
      if (/(접속사|conjunction|konjungsi|kata sambung)/i.test(clean)) return '접속사';
      if (/(수사|numeral|numeralia|kata bilangan)/i.test(clean)) return '수사';
      if (/(감탄사|interjection|interjeksi|kata seru)/i.test(clean)) return '감탄사';
      if (/(관형사|한정사|determiner)/i.test(clean)) return '한정사';
      return posValue.trim();
    }
    // 품사가 비어 있을 때 한국어 뜻/어미로 기본 추론 (동사 오표기 방지)
    if (wordObj) {
      const text = `${wordObj.meaning || ''} ${wordObj.word || ''}`;
      if (/[가-힣]+(하다|되다|시키다)\b/.test(text)) return '동사';
    }
    return '표현';
  };

  const getPosTranslation = (posValue, wordObj = null) => {
    const p = normalizePos(posValue, wordObj);
    const map = {
      '명사': 'pos_noun',
      '동사': 'pos_verb',
      '형용사': 'pos_adj',
      '부사': 'pos_adv',
      '대명사': 'pos_pronoun',
      '수사': 'pos_numeral',
      '전치사': 'pos_preposition',
      '접속사': 'pos_conjunction',
      '감탄사': 'pos_interjection',
      '관형사': 'pos_determiner',
      '한정사': 'pos_determiner'
    };
    if (p === '표현') {
      return userLang === 'id' ? 'Ungkapan' : userLang === 'en' ? 'Expr' : '표현';
    }
    return map[p] ? t(map[p]) : p;
  };

  const filteredWords = useMemo(() => {
    if (filterLang === 'all') return words;
    return words.filter(w =>w.study_lang === filterLang);
  }, [words, filterLang]);

  const groupedByDate = useMemo(() => {
    const groups = {};
    filteredWords.forEach(w => {
      const date = w.created_at ? w.created_at.substring(0, 10) : (t('list_no_date') || '이전 단어');
      if (!groups[date]) groups[date] = [];
      groups[date].push(w);
    });
    return Object.fromEntries(Object.entries(groups).sort((a,b) =>b[0].localeCompare(a[0])));
  }, [filteredWords, t]);

  const groupedByTopic = useMemo(() => {
    const groups = {};
    filteredWords.forEach(w => {
      const tp = (w.topic && typeof w.topic === 'string' && w.topic.trim()) ? w.topic.trim() : (t('list_no_topic') || '기본 단어');
      if (!groups[tp]) groups[tp] = [];
      groups[tp].push(w);
    });
    return Object.fromEntries(Object.entries(groups).sort((a,b) =>a[0].localeCompare(b[0])));
  }, [filteredWords, t]);

  const groupedByPos = useMemo(() => {
    const groups = {};
    filteredWords.forEach(w => {
      const p = getPosTranslation(w.pos);
      if (!groups[p]) groups[p] = [];
      groups[p].push(w);
    });
    return Object.fromEntries(Object.entries(groups).sort((a,b) =>a[0].localeCompare(b[0])));
  }, [filteredWords, t]);

  const displayedWords = useMemo(() => {
    let list = [];
    if (viewMode === 'folder' && selectedDate) {
      list = groupedByDate[selectedDate] || [];
    } else if (viewMode === 'topic' && selectedTopic) {
      list = groupedByTopic[selectedTopic] || [];
    } else if (viewMode === 'pos' && selectedPos) {
      list = groupedByPos[selectedPos] || [];
    } else if (viewMode === 'list') {
      list = [...filteredWords];
    }

    if (sortOption === 'latest') {
      list.sort((a, b) =>new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } else if (sortOption === 'oldest') {
      list.sort((a, b) =>new Date(a.created_at || 0) - new Date(b.created_at || 0));
    } else if (sortOption === 'alphabetical') {
      list.sort((a, b) =>a.word.localeCompare(b.word));
    } else if (sortOption === 'pos') {
      list.sort((a, b) => (getPosTranslation(a.pos) || '').localeCompare(getPosTranslation(b.pos) || ''));
    }
    return list;
  }, [filteredWords, viewMode, selectedDate, selectedTopic, selectedPos, sortOption, groupedByDate, groupedByTopic, groupedByPos]);

  const paginatedWords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return displayedWords.slice(start, start + itemsPerPage);
  }, [displayedWords, currentPage]);

  const totalPages = Math.ceil(displayedWords.length / itemsPerPage);

  const allDisplayedIds = displayedWords.map(w =>w.id);
  const isAllSelected = allDisplayedIds.length >0 && allDisplayedIds.every(id =>selectedIds.has(id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allDisplayedIds));
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (window.confirm(t('msg_delete_confirm_single'))) {
      await deleteWords([id]);
      await removeWordsFromCart([id]);
      loadData();
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingWord) return;
    await updateWord(editingWord);
    setEditingWord(null);
    loadData();
  };

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (window.confirm(t('msg_delete_confirm_multi', { count: selectedIds.size }))) {
      try {
        const deletedCount = selectedIds.size;
        await deleteWords(Array.from(selectedIds));
        await removeWordsFromCart(Array.from(selectedIds));
        setSelectedIds(new Set());
        loadData();
        trackActivity('WORD_DELETE', {
          detail: `내 단어장에서 단어 ${deletedCount}개 선택 삭제`
        });
        alert(t('msg_delete_done'));
      } catch (err) {
        alert(t('msg_delete_error'));
      }
    }
  };

  const handleAddToCart = async () => {
    if (selectedIds.size === 0) return;
    await addWordsToCart(Array.from(selectedIds));
    setCartIds(prev => {
      const next = new Set(prev);
      selectedIds.forEach(id =>next.add(id));
      return next;
    });
    setSelectedIds(new Set());
    alert(t('msg_cart_added', { count: selectedIds.size }));
  };

  const handleToggleExpand = (id) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const handleToggleReveal = (e, id, type) => {
    e.stopPropagation();
    setRevealedIds(prev => {
        const next = new Set(prev);
        const key = `${id}-${type}`;
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
    });
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleSelect = (id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRegenerateSelected = async () => {
    if (selectedIds.size === 0 || isRegenerating) return;
    const apiKey = localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      alert(t('msg_ai_key_missing') || 'Gemini API 키가 필요합니다. 설정에서 입력해주세요.');
      navigate('/settings');
      return;
    }

    const targetWords = words.filter(w =>selectedIds.has(w.id));
    if (targetWords.length === 0) return;

    const modelName = localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash';
    if (!confirmActionWithTokenEstimate('regenerate', modelName, { count: targetWords.length })) return;

    setIsRegenerating(true);
    let successCount = 0;
    let lastRegenUsage = null;

    try {
      for (let i = 0; i < targetWords.length; i++) {
        const current = targetWords[i];
        setRegenStatus({ current: i + 1, total: targetWords.length, currentWord: current.word });
        try {
          const regenerated = await regenerateWordData(current, apiKey, modelName, userLang, current.study_lang || studyLang);
          await updateWord(regenerated);
          if (regenerated._usageMetadata) {
            recordTokenUsage('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
            lastRegenUsage = regenerated._usageMetadata;
          }
          successCount++;
        } catch (wordErr) {
          console.error(`단어 ${current.word} 재생성 실패:`, wordErr);
        }
      }
      const regenCost = lastRegenUsage ? calculateActualTokenCost(lastRegenUsage, modelName) : null;
      trackActivity('WORD_REGENERATE', {
        tokens: regenCost?.totalTokens || 0,
        costUsd: regenCost?.rawUsd || 0,
        detail: `내 단어장 AI 일괄 재생성 ${successCount}개 완료 [모델: ${modelName}]`
      });
      if (lastRegenUsage) {
        alertActualTokenCost('regenerate', lastRegenUsage, modelName);
      } else {
        alert(t('msg_regenerate_done', { count: successCount }));
      }
      setSelectedIds(new Set());
      await loadData();
    } catch (err) {
      alert(t('msg_regenerate_error') + (err.message || ''));
    } finally {
      setIsRegenerating(false);
      setRegenStatus({ current: 0, total: 0, currentWord: '' });
    }
  };

  const handleRegenerateSingle = async (wordItem, e) => {
    if (e) e.stopPropagation();
    if (isRegenerating) return;
    const apiKey = localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      alert(t('msg_ai_key_missing') || 'Gemini API 키가 필요합니다. 설정에서 입력해주세요.');
      navigate('/settings');
      return;
    }

    const modelName = localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash';
    if (!confirmActionWithTokenEstimate('regenerate', modelName, { count: 1 })) return;

    setIsRegenerating(true);
    setRegenStatus({ current: 1, total: 1, currentWord: wordItem.word });

    try {
      const regenerated = await regenerateWordData(wordItem, apiKey, modelName, userLang, wordItem.study_lang || studyLang);
      await updateWord(regenerated);
      if (regenerated._usageMetadata) {
        const cInfo = calculateActualTokenCost(regenerated._usageMetadata, regenerated._modelUsed || modelName);
        trackActivity('WORD_REGENERATE', {
          topic: wordItem.word,
          tokens: cInfo?.totalTokens || 0,
          costUsd: cInfo?.rawUsd || 0,
          detail: `단어 AI 재생성: "${wordItem.word}"[모델: ${regenerated._modelUsed || modelName}]`
        });
        recordTokenUsage('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
        alertActualTokenCost('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
      } else {
        alert(t('msg_regenerate_done', { count: 1 }));
      }
      await loadData();
    } catch (err) {
      alert(t('msg_regenerate_error') + (err.message || ''));
    } finally {
      setIsRegenerating(false);
      setRegenStatus({ current: 0, total: 0, currentWord: '' });
    }
  };

  const handleMoveSelected = async () => {
    if (!moveFolderId) {
      alert(t('msg_move_no_folder'));
      return;
    }
    try {
      await moveWordsToFolder(Array.from(selectedIds), moveFolderId);
      setSelectedIds(new Set());
      setIsMoveModalOpen(false);
      loadData();
      alert(t('msg_move_done'));
    } catch (err) {
      alert(t('msg_move_error'));
    }
  };

  const handleExportPDF = async () => {
    if (selectedIds.size === 0) return;

    const selectedWordsList = words.filter(w => selectedIds.has(w.id));
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 9;
    const imgWidth = pageWidth - (margin * 2);
    let currentY = margin;

    const HAS_HANGUL = /[가-힣]/;
    const escapeHtml = (str = '') =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const safeStudyLang = (studyLang && studyLang !== userLang) ? studyLang : (userLang === 'ko' ? 'id' : 'ko');
    const langTagMap = { ko: 'KO', id: 'ID', en: 'EN' };
    const directionBadge = `${langTagMap[safeStudyLang] || 'ID'} → ${langTagMap[userLang] || 'KO'}`;

    const pdfLabels = {
      ko: { total: `총 ${selectedWordsList.length}단어`, formal: '격식', casual: '구어', root: '어근', syn: '유사', ant: '반대', tip: '팁' },
      id: { total: `Total ${selectedWordsList.length} kata`, formal: 'Formal', casual: 'Santai', root: 'Akar', syn: 'Sinonim', ant: 'Antonim', tip: 'Tips' },
      en: { total: `${selectedWordsList.length} words`, formal: 'Formal', casual: 'Casual', root: 'Root', syn: 'Syn', ant: 'Ant', tip: 'Tip' }
    }[userLang] || { total: `총 ${selectedWordsList.length}단어`, formal: '격식', casual: '구어', root: '어근', syn: '유사', ant: '반대', tip: '팁' };

    const getPosColor = (posNorm) => {
      const palette = {
        '동사': { bg: '#eef2ff', color: '#3730a3', border: '#c7d2fe' },
        '명사': { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
        '형용사': { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
        '부사': { bg: '#f0fdfa', color: '#0f766e', border: '#99f6e4' },
        '전치사': { bg: '#fdf2f8', color: '#be185d', border: '#fbcfe8' },
        '접속사': { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' }
      };
      return palette[posNorm] || { bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' };
    };

    // 학습 대상 언어가 항상 크고 굵게 강조되도록 역방향 저장 단어 자동 정규화
    const resolvePair = (primary, secondary) => {
      let target = (primary || '').trim();
      let native = (secondary || '').trim();
      if (userLang === 'ko' && safeStudyLang !== 'ko') {
        if (HAS_HANGUL.test(target) && native && !HAS_HANGUL.test(native)) {
          return { target: native, native: target };
        }
      } else if (userLang !== 'ko' && safeStudyLang === 'ko') {
        if (!HAS_HANGUL.test(target) && native && HAS_HANGUL.test(native)) {
          return { target: native, native: target };
        }
      }
      return { target, native };
    };

    // 1. Malo 전용 클린 헤더 생성
    const headerElement = document.createElement('div');
    headerElement.style.cssText = `
      width: 760px; padding: 10px 14px; position: fixed; top: 0; left: -2400px; z-index: -999;
      background: #ffffff; border-bottom: 2px solid #4f46e5;
      display: flex; justify-content: space-between; align-items: center;
      font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', Arial, sans-serif;
    `;
    headerElement.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <img src="/images/malo/mascot-duo.jpg" style="width: 30px; height: 30px; border-radius: 8px; object-fit: cover; border: 1px solid #e2e8f0;" />
        <div>
          <div style="display: flex; align-items: center; gap: 7px;">
            <span style="font-size: 15px; font-weight: 900; color: #0f172a; letter-spacing: -0.3px;">${escapeHtml(t('list_pdf_title'))}</span>
            <span style="font-size: 10px; font-weight: 800; background: #eef2ff; color: #4338ca; padding: 2px 7px; border-radius: 999px; border: 1px solid #c7d2fe;">${directionBadge}</span>
          </div>
        </div>
      </div>
      <div style="font-size: 11px; color: #64748b; font-weight: 700;">
        ${new Date().toISOString().slice(0, 10)} · ${pdfLabels.total}
      </div>
    `;
    document.body.appendChild(headerElement);

    const headerCanvas = await html2canvas(headerElement, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
    const headerHeightMm = (headerCanvas.height * imgWidth) / headerCanvas.width;
    pdf.addImage(headerCanvas.toDataURL('image/png'), 'PNG', margin, currentY, imgWidth, headerHeightMm);
    currentY += headerHeightMm + 3.5;
    document.body.removeChild(headerElement);

    // 2. 고밀도 실용 단어 카드 렌더링 (A4 1장당 8~10단어 알차게 배치)
    for (let i = 0; i < selectedWordsList.length; i++) {
      const w = selectedWordsList[i];
      const wordPair = resolvePair(w.word, w.meaning);
      const formalPair = resolvePair(w.example_formal, w.example_formal_kr);
      const casualPair = resolvePair(w.example_casual, w.example_casual_kr);

      const rawPos = w.pos || w.part_of_speech || w.partOfSpeech || '';
      const posNorm = normalizePos(rawPos, { word: wordPair.target, meaning: wordPair.native });
      const posLabel = getPosTranslation(rawPos, { word: wordPair.target, meaning: wordPair.native });
      const posColor = getPosColor(posNorm);

      const rootVal = (w.root || w.kata_dasar || '').trim();
      const pronVal = (w.pronunciation || '').trim();
      const synVal = (w.synonym || w.synonyms || '').trim();
      const antVal = (w.antonym || w.antonyms || '').trim();
      const tipVal = (w.memory_tip || w.tip || '').trim();
      const hasMetaRow = Boolean(synVal || antVal || tipVal);
      const hasExamples = Boolean(formalPair.target || casualPair.target);

      const element = document.createElement('div');
      element.style.cssText = `
        width: 760px; padding: 8px 12px; position: fixed; top: 0; left: -2400px; z-index: -999;
        background: #ffffff; border: 1px solid #e2e8f0; border-left: 3.5px solid #4f46e5;
        border-radius: 7px; box-sizing: border-box;
        font-family: 'Pretendard', 'Apple SD Gothic Neo', 'Malgun Gothic', Arial, sans-serif;
      `;

      element.innerHTML = `
        <!-- 1행: 번호 + 체크박스 + [학습언어 크게 강조] + 발음 + 품사 + 어근 | [모국어 뜻] -->
        <div style="display: flex; justify-content: space-between; align-items: baseline; gap: 10px;">
          <div style="display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; min-width: 0; flex: 1;">
            <span style="display: inline-block; width: 11px; height: 11px; border: 1.5px solid #94a3b8; border-radius: 2.5px; transform: translateY(1px); flex-shrink: 0;"></span>
            <span style="font-size: 10px; font-weight: 800; color: #94a3b8; min-width: 16px;">${String(i + 1).padStart(2, '0')}</span>
            <span style="font-size: 16px; font-weight: 900; color: #1e1b4b; letter-spacing: -0.2px;">${escapeHtml(wordPair.target)}</span>
            ${pronVal ? `<span style="font-size: 11px; font-weight: 600; color: #64748b;">[${escapeHtml(pronVal)}]</span>` : ''}
            <span style="font-size: 10px; font-weight: 800; padding: 1.5px 6px; border-radius: 4px; background: ${posColor.bg}; color: ${posColor.color}; border: 1px solid ${posColor.border};">${escapeHtml(posLabel)}</span>
            ${rootVal ? `<span style="font-size: 10px; font-weight: 700; color: #475569; background: #f8fafc; padding: 1.5px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">${pdfLabels.root}: ${escapeHtml(rootVal)}</span>` : ''}
          </div>
          <div style="font-size: 13px; font-weight: 800; color: #334155; text-align: right; max-width: 36%; line-height: 1.35;">
            ${escapeHtml(wordPair.native)}
          </div>
        </div>

        ${hasExamples ? `
        <!-- 2행: 실전 예문 (학습언어 문장을 진하게 강조, 모국어 해석은 아래에 깔끔하게) -->
        <div style="display: grid; grid-template-columns: ${formalPair.target && casualPair.target ? '1fr 1fr' : '1fr'}; gap: 10px; margin-top: 6px; padding-top: 5px; border-top: 1px dashed #e2e8f0;">
          ${formalPair.target ? `
            <div style="line-height: 1.38;">
              <div style="font-size: 11.5px; font-weight: 700; color: #0f172a;">
                <span style="display: inline-block; font-size: 9.5px; font-weight: 800; color: #4338ca; background: #eef2ff; padding: 0.5px 5px; border-radius: 3px; margin-right: 4px;">${pdfLabels.formal}</span>${escapeHtml(formalPair.target)}
              </div>
              ${formalPair.native ? `<div style="font-size: 10.5px; color: #64748b; margin-top: 1.5px; padding-left: 2px;">${escapeHtml(formalPair.native)}</div>` : ''}
            </div>
          ` : ''}
          ${casualPair.target ? `
            <div style="line-height: 1.38;">
              <div style="font-size: 11.5px; font-weight: 700; color: #0f172a;">
                <span style="display: inline-block; font-size: 9.5px; font-weight: 800; color: #0f766e; background: #f0fdfa; padding: 0.5px 5px; border-radius: 3px; margin-right: 4px;">${pdfLabels.casual}</span>${escapeHtml(casualPair.target)}
              </div>
              ${casualPair.native ? `<div style="font-size: 10.5px; color: #64748b; margin-top: 1.5px; padding-left: 2px;">${escapeHtml(casualPair.native)}</div>` : ''}
            </div>
          ` : ''}
        </div>
        ` : ''}

        ${hasMetaRow ? `
        <!-- 3행: 유사어 · 반대어 · 암기 팁 고밀도 요약 바 -->
        <div style="margin-top: 5px; padding: 3.5px 7px; background: #f8fafc; border-radius: 4px; font-size: 10px; color: #475569; line-height: 1.4; display: flex; flex-wrap: wrap; gap: 10px;">
          ${synVal ? `<span><b style="color: #0284c7;">${pdfLabels.syn}:</b> ${escapeHtml(synVal)}</span>` : ''}
          ${antVal ? `<span><b style="color: #e11d48;">${pdfLabels.ant}:</b> ${escapeHtml(antVal)}</span>` : ''}
          ${tipVal ? `<span><b style="color: #d97706;">${pdfLabels.tip}:</b> ${escapeHtml(tipVal)}</span>` : ''}
        </div>
        ` : ''}
      `;
      document.body.appendChild(element);

      const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const cardHeightMm = (canvas.height * imgWidth) / canvas.width;

      if (currentY + cardHeightMm > (pageHeight - margin)) {
        pdf.addPage();
        currentY = margin;
      }

      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', margin, currentY, imgWidth, cardHeightMm);
      currentY += cardHeightMm + 2.4;
      document.body.removeChild(element);
    }

    pdf.save(`Malo_Wordbook_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="page" style={{ position: 'relative' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        {/* 1행: 제목 + 보기 모드 스위처 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.45rem', color: 'var(--text-color)', margin: 0, fontWeight: '800', letterSpacing: '-0.3px' }}>{t('list_title')}</h2>
            <span style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-muted)', background: 'var(--surface-subtle)', padding: '2px 8px', borderRadius: '999px' }}>
              {words.length}
            </span>
            <button
              onClick={() => navigate('/generate')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.44rem 0.85rem',
                borderRadius: '999px',
                border: 'none',
                background: '#4f46e5',
                color: '#ffffff',
                fontSize: '0.8rem',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(79, 70, 229, 0.22)',
                whiteSpace: 'nowrap'
              }}
            >
              <Sparkles size={14} />
              <span>{userLang === 'id' ? 'Buat Kata AI' : userLang === 'en' ? 'AI Word Gen' : 'AI 단어 생성'}</span>
            </button>
          </div>

          <div style={{ display: 'inline-flex', background: 'var(--surface-subtle)', padding: '3px', borderRadius: '10px', gap: '2px', flexWrap: 'wrap' }}>
            {[
              { id: 'folder', icon: <Folder size={14} />, label: t('list_sort_date') },
              { id: 'topic', icon: <Folder size={14} />, label: t('list_sort_topic') },
              { id: 'pos', icon: <Folder size={14} />, label: t('list_sort_pos') },
              { id: 'list', icon: <List size={14} />, label: t('list_all_view') }
            ].map(mode => (
              <button
                key={mode.id}
                onClick={() => { setViewMode(mode.id); setSelectedDate(null); setSelectedTopic(null); setSelectedPos(null); setExpandedId(null); }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.42rem 0.75rem',
                  background: viewMode === mode.id ? '#fff' : 'transparent',
                  color: viewMode === mode.id ? 'var(--text-color)' : 'var(--text-muted)',
                  boxShadow: viewMode === mode.id ? 'var(--shadow-sm)' : 'none',
                  border: 'none', borderRadius: '7px', cursor: 'pointer', fontWeight: '700', fontSize: '0.8rem'
                }}
              >
                {mode.icon} {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* 2행: 검색창 + 언어 필터 + 가리기 토글 통합 툴바 */}
        <div className="ui-card" style={{ padding: '0.85rem 1rem', marginBottom: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex', alignItems: 'center', background: 'var(--surface-subtle)', padding: '0.55rem 0.85rem',
              borderRadius: suggestions.length > 0 ? '10px 10px 0 0' : '10px',
              border: '1px solid var(--border-color)'
            }}>
              <Search size={17} color="#94a3b8" style={{ marginRight: '0.6rem', flexShrink: 0 }} />
              <input
                type="text"
                placeholder={t('search_placeholder')}
                value={searchTerm}
                onChange={handleSearchChange}
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.92rem', fontWeight: '600', background: 'transparent', color: 'var(--text-color)' }}
              />
              {searchTerm && (
                <X size={16} color="#94a3b8" style={{ cursor: 'pointer' }} onClick={() => { setSearchTerm(''); setSuggestions([]); }} />
              )}
            </div>

            {suggestions.length > 0 && (
              <ul style={{
                position: 'absolute', top: '100%', left: 0, right: 0, background: '#fff', margin: 0, padding: '0.35rem 0',
                listStyle: 'none', borderRadius: '0 0 10px 10px', boxShadow: '0 10px 24px rgba(15, 23, 42, 0.1)',
                border: '1px solid var(--border-color)', borderTop: 'none', zIndex: 1000
              }}>
                {suggestions.map((s) => (
                  <li key={s.id} onClick={() => handleSelectSuggestion(s)} style={{ padding: '0.55rem 0.9rem', display: 'flex', justifyContent: 'space-between', cursor: 'pointer', borderBottom: '1px solid var(--surface-subtle)' }}>
                    <div>
                      <span style={{ fontWeight: '700', color: 'var(--primary-color)', fontSize: '0.9rem' }}>{s.word}</span>
                      <span style={{ marginLeft: '0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{s.meaning}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'inline-flex', gap: '4px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: t('lang_all') },
                { id: 'id', label: t('lang_id') },
                { id: 'en', label: t('lang_en') },
                { id: 'ko', label: t('lang_ko') }
              ].map(lang => (
                <button
                  key={lang.id}
                  onClick={() => setFilterLang(lang.id)}
                  style={{
                    padding: '0.32rem 0.7rem', borderRadius: '7px', cursor: 'pointer', fontWeight: '700', fontSize: '0.78rem',
                    border: filterLang === lang.id ? '1px solid var(--text-color)' : '1px solid var(--border-color)',
                    background: filterLang === lang.id ? 'var(--text-color)' : '#fff',
                    color: filterLang === lang.id ? '#fff' : 'var(--text-muted)'
                  }}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'inline-flex', gap: '4px' }}>
              <button
                onClick={() => setHideWords(!hideWords)}
                style={{
                  padding: '0.32rem 0.7rem', borderRadius: '7px', cursor: 'pointer', fontWeight: '700', fontSize: '0.78rem',
                  border: hideWords ? '1px solid #dc2626' : '1px solid var(--border-color)',
                  background: hideWords ? '#fef2f2' : '#fff',
                  color: hideWords ? '#dc2626' : 'var(--text-muted)'
                }}
              >
                {t('list_hide_word')}
              </button>
              <button
                onClick={() => setHideMeanings(!hideMeanings)}
                style={{
                  padding: '0.32rem 0.7rem', borderRadius: '7px', cursor: 'pointer', fontWeight: '700', fontSize: '0.78rem',
                  border: hideMeanings ? '1px solid #dc2626' : '1px solid var(--border-color)',
                  background: hideMeanings ? '#fef2f2' : '#fff',
                  color: hideMeanings ? '#dc2626' : 'var(--text-muted)'
                }}
              >
                {t('list_hide_meaning')}
              </button>
            </div>
          </div>
        </div>

        {/* 학습 장바구니 바 (담긴 단어가 있을 때만 표시) */}
        {cartIds.size > 0 && (
          <div style={{
            background: '#fffbeb', padding: '0.75rem 1rem', borderRadius: '12px',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem',
            border: '1px solid #fde68a', marginBottom: '0.9rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <span style={{ color: '#92400e', fontWeight: '700', fontSize: '0.88rem' }}>{t('list_cart_summary', { count: cartIds.size })}</span>
              <button
                onClick={handleClearCart}
                style={{ background: '#fff', border: '1px solid #fcd34d', padding: '0.28rem 0.65rem', borderRadius: '7px', fontSize: '0.76rem', cursor: 'pointer', color: '#92400e', fontWeight: '700' }}>
                {t('learn_cart_clear_btn')}
              </button>
            </div>
            <button
              onClick={() => navigate('/learn')}
              style={{ background: 'var(--primary-color)', color: '#fff', border: 'none', padding: '0.48rem 1rem', borderRadius: '9px', fontWeight: '700', fontSize: '0.84rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              {t('dash_review_btn')} <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* 선택 일괄 작업 바 (체크된 단어가 있을 때만 깔끔하게 노출) */}
        {selectedIds.size > 0 && (
          <div style={{
            display: 'flex', gap: '0.45rem', flexWrap: 'wrap', alignItems: 'center',
            padding: '0.65rem 0.85rem', borderRadius: '12px', background: '#fff',
            border: '1px solid var(--border-color)', marginBottom: '0.9rem'
          }}>
            <button
              disabled={isRegenerating}
              onClick={handleRegenerateSelected}
              style={{ background: '#4f46e5', color: '#fff', border: 'none', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Sparkles size={14} /> {t('btn_regenerate_selected')} ({selectedIds.size})
            </button>
            <button
              disabled={isRegenerating}
              onClick={handlePlaySelectedLectures}
              style={{ background: '#059669', color: '#fff', border: 'none', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <GraduationCap size={14} /> {t('btn_play_selected_lectures')} ({selectedIds.size})
            </button>
            <button
              disabled={isRegenerating}
              onClick={handleAddToCart}
              style={{ background: 'var(--primary-color)', color: '#fff', border: 'none', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShoppingCart size={14} /> {t('btn_add_to_cart')}
            </button>
            <button
              disabled={isRegenerating}
              onClick={() => setIsMoveModalOpen(true)}
              style={{ background: 'var(--surface-subtle)', color: 'var(--text-color)', border: '1px solid var(--border-color)', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Move size={14} /> {t('btn_move_folder')}
            </button>
            <button
              disabled={isRegenerating}
              onClick={handleExportPDF}
              style={{ background: 'var(--surface-subtle)', color: 'var(--text-color)', border: '1px solid var(--border-color)', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <FileText size={14} /> {t('btn_export_pdf')}
            </button>
            <button
              disabled={isRegenerating}
              onClick={handleDeleteSelected}
              style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', padding: '0.45rem 0.8rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Trash2 size={14} /> {t('btn_delete_selected')} ({selectedIds.size})
            </button>
          </div>
        )}
      </header>

      {words.length === 0 ? (
        <div
          className="ui-empty-state"
          style={{
            background: '#ffffff',
            border: '1px solid var(--border-color)',
            borderRadius: '20px',
            padding: '2.4rem 1.5rem',
            maxWidth: '520px',
            margin: '1.2rem auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '0.65rem'
          }}
        >
          <img
            src="/images/malo/mascot-duo.jpg"
            alt="Malo"
            style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '22px', border: '1px solid #e2e8f0', marginBottom: '0.25rem' }}
          />
          <div style={{ fontWeight: '800', fontSize: '1.08rem', color: 'var(--text-color)' }}>
            {t('list_no_words_msg')}
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: '1.55', maxWidth: '380px' }}>
            {userLang === 'id'
              ? 'Masukkan topik favoritmu dan biarkan AI membuat hingga 30 kosakata baru lengkap dengan contoh kalimat & tips hafalan.'
              : userLang === 'en'
                ? 'Enter any topic and let AI generate up to 30 tailored words with examples, roots, and memory tips.'
                : '원하는 주제를 입력하면 AI가 최대 30개의 맞춤 단어와 예문, 암기 팁을 바로 만들어 드립니다.'}
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', justifyContent: 'center', marginTop: '0.65rem' }}>
            <button
              onClick={() => navigate('/generate')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '0.72rem 1.3rem',
                borderRadius: '12px',
                border: 'none',
                background: '#4f46e5',
                color: '#ffffff',
                fontSize: '0.9rem',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(79, 70, 229, 0.25)'
              }}
            >
              <Sparkles size={16} />
              <span>{userLang === 'id' ? 'Buat Kosakata Pertama dengan AI' : userLang === 'en' ? 'Create First Words with AI' : 'AI로 첫 단어장 만들기'}</span>
              <ArrowRight size={15} />
            </button>
            <button
              onClick={() => navigate('/translate')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0.72rem 1.05rem',
                borderRadius: '12px',
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#334155',
                fontSize: '0.86rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <span>{userLang === 'id' ? 'Buka Penerjemah' : userLang === 'en' ? 'Open Translator' : '번역기 열기'}</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {viewMode === 'folder' && !selectedDate && (
            <div className="folder-grid">
              {Object.keys(groupedByDate).map(dateStr => (
                 <div key={dateStr} onClick={() => setSelectedDate(dateStr)} className="folder-card">
                    <div className="folder-icon-wrap"><Folder size={20} /></div>
                    <div className="folder-meta">
                      <h3 className="folder-name">{dateStr}</h3>
                      <p className="folder-count">{t('list_word_count', { count: groupedByDate[dateStr].length })}</p>
                    </div>
                 </div>
              ))}
            </div>
          )}

          {(viewMode === 'topic' && !selectedTopic) && (
            <div className="folder-grid">
              {Object.keys(groupedByTopic).map(topicStr => (
                 <div key={topicStr} onClick={() => setSelectedTopic(topicStr)} className="folder-card topic">
                    <div className="folder-icon-wrap topic"><Folder size={20} /></div>
                    <div className="folder-meta">
                      <h3 className="folder-name">{topicStr}</h3>
                      <p className="folder-count topic">{t('list_word_count', { count: groupedByTopic[topicStr].length })}</p>
                    </div>
                 </div>
              ))}
            </div>
          )}

          {(viewMode === 'pos' && !selectedPos) && (
            <div className="folder-grid">
              {Object.keys(groupedByPos).map(posStr => (
                 <div key={posStr} onClick={() => setSelectedPos(posStr)} className="folder-card pos">
                    <div className="folder-icon-wrap pos"><Folder size={20} /></div>
                    <div className="folder-meta">
                      <h3 className="folder-name">{posStr}</h3>
                      <p className="folder-count pos">{t('list_word_count', { count: groupedByPos[posStr].length })}</p>
                    </div>
                 </div>
              ))}
            </div>
          )}

          {((viewMode === 'folder' && selectedDate) || (viewMode === 'topic' && selectedTopic) || (viewMode === 'pos' && selectedPos) || viewMode === 'list') && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1.2rem' }}>
                 <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
                   {viewMode !== 'list' && (
                     <button onClick={() => { setSelectedDate(null); setSelectedTopic(null); setSelectedPos(null); }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#eee', border: 'none', cursor: 'pointer', color: '#555', fontWeight: '900', padding: '0.6rem 1.2rem', borderRadius: '20px' }}>
                         <ChevronLeft size={20} /> {t('list_back') || '전체 폴더'}
                     </button>
                   )}
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', background: '#f8f9fa', padding: '0.5rem 1rem', borderRadius: '20px', border: '1.5px solid #eee' }}>
                     <span style={{ fontWeight: '900', fontSize: '1rem', color: 'var(--nana-dark)' }}>
                       {viewMode === 'folder' && t('list_bc_date', { value: selectedDate })}
                       {viewMode === 'topic' && t('list_bc_topic', { value: selectedTopic })}
                       {viewMode === 'pos' && t('list_bc_pos', { value: selectedPos })}
                       {viewMode === 'list' && t('list_bc_all')}
                     </span>
                     <span style={{ fontSize: '0.8rem', background: 'var(--primary-color)', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontWeight: '800' }}>
                       {t('list_count_badge', { count: displayedWords.length })}
                     </span>
                   </div>
                 </div>
                 
                 <button onClick={handleToggleSelectAll}
                    style={{ background: '#fff', border: '2.5px solid #eee', padding: '0.6rem 1.2rem', borderRadius: '30px', cursor: 'pointer', fontWeight: '900', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#333' }}>
                    {isAllSelected ? <CheckSquare size={20} color="var(--primary-color)" /> : <Square size={20} color="#ccc" />} 
                    {isAllSelected ? t('list_all_deselect') : t('list_all_select')}
                 </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {paginatedWords.map(w => {
                  const isCarted = cartIds.has(w.id);
                  const isExpanded = expandedId === w.id;
                  
                  return (
                    <div id={`word-card-${w.id}`} key={w.id} style={{ 
                        background: '#fff', border: isExpanded ? '3px solid var(--primary-color)' : (isCarted ? '1px solid #ffeaa7' : '1.5px solid #eee'),
                        borderRadius: '25px', overflow: 'hidden', boxShadow: '0 4px 15px rgba(0,0,0,0.02)',
                        transition: 'all 0.3s'
                    }}>
                      <div onClick={() =>handleToggleExpand(w.id)} style={{ padding: '1.2rem 1.5rem', display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '1.2rem', background: isExpanded ? '#fbfbfb' : '#fff' }}>
                         <div onClick={(e) => { e.stopPropagation(); handleToggleSelect(w.id); }} style={{ color: selectedIds.has(w.id) ? 'var(--primary-color)' : '#eee' }}>
                             {selectedIds.has(w.id) ? <CheckSquare size={26} /> : <Square size={26} />}
                         </div>
                         <div onClick={(e) => { e.stopPropagation(); handleToggleCart(w); }} style={{ background: isCarted ? '#fff9db' : 'none', padding: '0.4rem', borderRadius: '10px', color: isCarted ? '#f39c12' : '#eee' }}>
                             <ShoppingCart size={20} />
                         </div>
                        <div style={{ display: 'flex', flex: 1, flexDirection: 'column', minWidth: '120px', justifyContent: 'center' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                {hideWords && !revealedIds.has(`${w.id}-word`) ? (
                                    <span 
                                        onClick={(e) =>handleToggleReveal(e, w.id, 'word')}
                                        style={{ 
                                            fontWeight: '900', fontSize: '1.2rem', color: 'var(--primary-color)', lineHeight: '1.2',
                                            filter: 'blur(6px)', opacity: 0.6, cursor: 'pointer', userSelect: 'none', transition: 'all 0.3s'
                                        }}>
                                        {w.word}
                                    </span>
                                ) : (
                                    <span 
                                        onClick={(e) => { if (hideWords) handleToggleReveal(e, w.id, 'word'); }}
                                        style={{ fontWeight: '900', fontSize: '1.2rem', color: 'var(--primary-color)', lineHeight: '1.2', cursor: hideWords ? 'pointer' : 'default', transition: 'all 0.3s' }}>
                                        {w.word}
                                    </span>
                                )}
                                {w.pronunciation && <span style={{ color: '#aaa', fontSize: '0.85rem', fontWeight: '600' }}>[{w.pronunciation}]</span>}
                            </div>

                            {hideMeanings && !revealedIds.has(`${w.id}-meaning`) ? (
                                <span 
                                    onClick={(e) =>handleToggleReveal(e, w.id, 'meaning')}
                                    style={{ 
                                        fontWeight: '700', fontSize: '1rem', color: '#444', lineHeight: '1.4', wordBreak: 'keep-all',
                                        filter: 'blur(5px)', opacity: 0.6, cursor: 'pointer', userSelect: 'none', transition: 'all 0.3s', marginTop: '4px'
                                    }}>
                                    {w.meaning}
                                </span>
                            ) : (
                                <span 
                                    onClick={(e) => { if (hideMeanings) handleToggleReveal(e, w.id, 'meaning'); }}
                                    style={{ fontWeight: '700', fontSize: '1rem', color: '#444', lineHeight: '1.4', wordBreak: 'keep-all', cursor: hideMeanings ? 'pointer' : 'default', marginTop: '4px', transition: 'all 0.3s' }}>
                                    {w.meaning}
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', paddingRight: '0.8rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                           {w.topic && (
                             <span style={{ fontSize: '0.75rem', background: '#e6fffa', color: '#00b894', padding: '3px 8px', borderRadius: '50px', fontWeight: '800', border: '1px solid #b2f5ea', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={`주제: ${w.topic}`}>
                                {w.topic}
                             </span>
                           )}
                           <button
                             onClick={(e) => { e.stopPropagation(); setSelectedTeacherWord(w); }}
                             style={{
                               background: (Array.isArray(w.ai_lecture) && w.ai_lecture.length > 0) ? '#eef2ff' : '#ffffff',
                               border: (Array.isArray(w.ai_lecture) && w.ai_lecture.length > 0) ? '1px solid #c7d2fe' : '1px solid #cbd5e1',
                               borderRadius: '999px',
                               cursor: 'pointer',
                               color: (Array.isArray(w.ai_lecture) && w.ai_lecture.length > 0) ? '#4338ca' : '#334155',
                               padding: '6px 11px',
                               display: 'inline-flex',
                               alignItems: 'center',
                               gap: '5px',
                               fontSize: '0.78rem',
                               fontWeight: '800',
                               whiteSpace: 'nowrap'
                             }}
                             title={userLang === 'id' ? 'Buka Kuliah Guru Malo (8 Tahap)' : userLang === 'en' ? 'Open 8-Step Malo AI Tutor Lesson' : 'Malo 선생님 8단계 AI 특강 열기'}
                           >
                              <GraduationCap size={15} color="#4f46e5" />
                              <span>{userLang === 'id' ? 'Kuliah AI' : userLang === 'en' ? 'AI Lesson' : 'AI 특강'}</span>
                           </button>
                           <button onClick={(e) => { e.stopPropagation(); playAudio(w.word, w.study_lang); }} style={{ background: '#f0f7ff', border: 'none', borderRadius: '50%', cursor: 'pointer', color: '#1976d2', padding: '9px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }} title={t('btn_listen') || '듣기'}>
                              <Volume2 size={18} />
                           </button>
                           <span style={{ fontSize: '0.75rem', background: '#f5f5f5', padding: '4px 10px', borderRadius: '50px', color: '#666', minWidth: '40px', textAlign: 'center', fontWeight: '800' }}>{getPosTranslation(w.pos, w)}</span>
                        </div>
                      </div>

                      {isExpanded && (
                        <div style={{ padding: '2rem', background: '#fff', borderTop: '2px solid #f0f0f0' }}>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.8rem' }}>
                             <div style={{ 
                                  display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '1rem', 
                                  background: '#fff', padding: '1.8rem', borderRadius: '25px', 
                                  border: '2px solid #feca57', position: 'relative', boxShadow: 'inset 0 0 20px rgba(254, 202, 87, 0.05)'
                              }}>
                                <div style={{ position: 'absolute', top: '-12px', left: '20px', background: '#feca57', color: '#fff', padding: '4px 12px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: '900' }}>
                                    {t('list_teacher_secret_note')}
                                </div>
                                {w.etymology && <div><b style={{ color: '#e67e22' }}>{t('label_etymology')}:</b> {w.etymology}</div>}
                                {w.nuance && <div><b style={{ color: '#8e44ad' }}>{t('label_nuance')}:</b> {w.nuance}</div>}
                                {w.honorifics && <div><b style={{ color: '#2980b9' }}>{t('label_honorifics')}:</b> {w.honorifics}</div>}
                                {w.hanja_info && <div><b style={{ color: '#c2410c' }}>{t('label_hanja')}:</b> {w.hanja_info}</div>}
                                {w.root && <div><b style={{ color: '#27ae60' }}>{t('label_root')}:</b> {w.root}</div>}
                                {w.grammar_rule && <div><b style={{ color: '#c0392b' }}>{t('label_grammar')}:</b> {w.grammar_rule}</div>}
                                {w.synonym && <div><b style={{ color: '#00b894' }}>{t('label_synonym')}:</b> {w.synonym}</div>}
                                {w.antonym && <div><b style={{ color: '#d63031' }}>{t('label_antonym')}:</b> {w.antonym}</div>}
                                {w.context && <div><b style={{ color: '#1565c0' }}>{t('label_context')}:</b> {w.context}</div>}
                                {w.caution && (
                                    <div style={{ background: '#fff0f0', padding: '10px', borderRadius: '12px', borderLeft: '4px solid #ff4d4f', marginTop: '5px' }}>
                                        <b style={{ color: '#ff4d4f' }}>{t('label_caution')} ({t('label_note_attention')}):</b> {w.caution}
                                    </div>
                                )}
                                {w.related && (
                                    <div style={{ background: '#f0f9ff', padding: '10px', borderRadius: '12px', borderLeft: '4px solid #1890ff', marginTop: '5px' }}>
                                        <b style={{ color: '#1890ff' }}>{t('list_teacher_tip')}</b> {w.related}
                                    </div>
                                )}
                                <div style={{ alignSelf: 'flex-end', fontSize: '0.75rem', color: '#bbb', marginTop: 'auto', fontWeight: '700' }}>
                                    {getPosTranslation(w.pos)} | {new Date(w.created_at).toLocaleDateString()}
                                </div>
                             </div>

                             <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                                {w.example_formal && (
                                    <div style={{ background: '#fdfcfe', padding: '1.5rem', borderRadius: '20px', border: '1px solid #eee' }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem', marginBottom: '0.6rem' }}>
                                            <span style={{ color: '#2c3e50', fontWeight: '900', minWidth: '70px' }}>{t('label_formal')}</span>
                                            <div style={{ flex: 1, fontSize: '1rem', color: '#1a1a1a', lineHeight: '1.5' }}>
                                                <InteractiveSentence sentence={w.example_formal} wordBreakdown={w.word_breakdown} />
                                            </div>
                                            <button onClick={() =>playAudio(w.example_formal, w.study_lang)} style={{ color: '#777', border: 'none', background: 'none' }}><Volume2 size={18} /></button>
                                        </div>
                                        <p style={{ margin: '0 0 0 4.8rem', fontSize: '0.9rem', color: '#888', fontWeight: '700' }} onClick={() =>playAudio(w.example_formal_kr, w.user_lang)}>{w.example_formal_kr}</p>
                                    </div>
                                )}
                                {w.example_casual && (
                                    <div style={{ background: '#fff9f0', padding: '1.5rem', borderRadius: '20px', border: '1px solid #fff3e0' }}>
                                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem', marginBottom: '0.6rem' }}>
                                            <span style={{ color: '#d35400', fontWeight: '900', minWidth: '70px' }}>{t('label_casual')}</span>
                                            <div style={{ flex: 1, fontSize: '1rem', color: '#1a1a1a', lineHeight: '1.5' }}>
                                                <InteractiveSentence sentence={w.example_casual} wordBreakdown={w.word_breakdown} />
                                            </div>
                                            <button onClick={() =>playAudio(w.example_casual, w.study_lang)} style={{ color: '#777', border: 'none', background: 'none' }}><Volume2 size={18} /></button>
                                        </div>
                                        <p style={{ margin: '0 0 0 4.8rem', fontSize: '0.9rem', color: '#888', fontWeight: '700' }} onClick={() =>playAudio(w.example_casual_kr, w.user_lang)}>{w.example_casual_kr}</p>
                                    </div>
                                )}
                             </div>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem', paddingTop: '1.2rem', borderTop: '2px solid #f0f0f0', flexWrap: 'wrap' }}>
                             <button 
                                disabled={isRegenerating}
                                onClick={(e) =>handleRegenerateSingle(w, e)} 
                                style={{ 
                                  background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', 
                                  border: 'none', borderRadius: '20px', color: '#fff', 
                                  padding: '0.5rem 1rem', cursor: isRegenerating ? 'default' : 'pointer', 
                                  display: 'flex', alignItems: 'center', gap: '0.4rem', 
                                  fontWeight: '900', fontSize: '0.9rem', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.2)' 
                                }}>
                                <Sparkles size={16} /> {t('btn_regenerate_single')}
                             </button>
                             <button onClick={(e) =>handleDelete(w.id, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ff4d4f', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '900', fontSize: '1rem' }}><Trash2 size={18} /> {t('btn_delete')}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {totalPages >1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.6rem', marginTop: '2.5rem' }}>
                    <button onClick={() =>setCurrentPage(prev =>Math.max(prev - 1, 1))} disabled={currentPage === 1} style={{ padding: '0.8rem 1.2rem', borderRadius: '15px', border: '2px solid #eee', background: '#fff', cursor: 'pointer', fontWeight: '800' }}>{t('list_prev_page')}</button>
                    <span style={{ fontWeight: '900', color: '#666' }}>{currentPage} / {totalPages}</span>
                    <button onClick={() =>setCurrentPage(prev =>Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} style={{ padding: '0.8rem 1.2rem', borderRadius: '15px', border: '2px solid #eee', background: '#fff', cursor: 'pointer', fontWeight: '800' }}>{t('list_next_page')}</button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      <button onClick={scrollToTop} style={{ position: 'fixed', bottom: '6.5rem', right: '2rem', width: '60px', height: '60px', borderRadius: '50%', background: 'var(--primary-color)', color: '#fff', border: 'none', boxShadow: '0 8px 20px rgba(0,0,0,0.15)', cursor: 'pointer', zIndex: 1000, fontWeight: '900', fontSize: '1rem' }}>TOP</button>

      {isMoveModalOpen && (
        <div className="modal-overlay"style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 }}>
          <div className="modal-content"style={{ background: '#fff', padding: '2.5rem', borderRadius: '35px', width: '90%', maxWidth: '450px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, textAlign: 'center', fontWeight: '900', fontSize: '1.4rem' }}>{t('list_move_modal_title')}</h3>
            <p style={{ textAlign: 'center', color: '#666', marginBottom: '1.5rem', fontWeight: '600' }}>{t('list_move_modal_desc')}</p>
            <select value={moveFolderId} onChange={e =>setMoveFolderId(e.target.value)} style={{ width: '100%', padding: '1rem', borderRadius: '18px', border: '2.5px solid #eee', marginBottom: '2rem', outline: 'none', fontWeight: '700', fontSize: '1rem' }}>
              <option value="">{t('list_move_select_folder')}</option>
              {folders.map(f => (<option key={f.id} value={f.id}>{f.name}</option>))}
            </select>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button onClick={handleMoveSelected} style={{ flex: 2, padding: '1.2rem', background: 'var(--primary-color)', color: '#fff', border: 'none', borderRadius: '20px', fontWeight: '900', fontSize: '1.1rem', cursor: 'pointer', boxShadow: '0 5px 0 #e67e22' }}>{t('btn_move_folder')}</button>
              <button onClick={() =>setIsMoveModalOpen(false)} style={{ flex: 1, padding: '1.2rem', background: '#f5f5f5', color: '#666', border: 'none', borderRadius: '20px', fontWeight: '900', fontSize: '1.1rem', cursor: 'pointer' }}>{t('btn_cancel')}</button>
            </div>
          </div>
        </div>
      )}

      {selectedTeacherWord && (
        <AiTeacherModal
          wordData={selectedTeacherWord}
          onClose={() =>setSelectedTeacherWord(null)}
          apiKey={localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY}
          modelName={localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash'}
          userLang={userLang}
          studyLang={selectedTeacherWord.study_lang}
          onUpdateWord={(updatedWord) => {
            setWords(prev =>prev.map(w =>w.id === updatedWord.id ? updatedWord : w));
            setSelectedTeacherWord(updatedWord);
          }}
        />
      )}

      {selectedLecturePlaylist && selectedLecturePlaylist.length >0 && (
        <AiTeacherModal
          wordData={selectedLecturePlaylist[0]}
          wordList={selectedLecturePlaylist}
          initialAutoPlay={true}
          onClose={() =>setSelectedLecturePlaylist(null)}
          apiKey={localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY}
          modelName={localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash'}
          userLang={userLang}
          studyLang={selectedLecturePlaylist[0]?.study_lang}
          onUpdateWord={(updatedWord) => {
            setWords(prev =>prev.map(w =>w.id === updatedWord.id ? updatedWord : w));
            setSelectedLecturePlaylist(prev =>prev ? prev.map(w =>w.id === updatedWord.id ? updatedWord : w) : null);
          }}
        />
      )}

      {/* AI 단어 정밀 재생성 실시간 모달 */}
      {isRegenerating && (
        <div className="modal-overlay"style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          background: 'rgba(15, 23, 42, 0.75)', backdropFilter: 'blur(8px)', 
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 4000 
        }}>
          <div style={{ 
            background: '#fff', padding: '2.5rem 2rem', borderRadius: '32px', 
            width: '90%', maxWidth: '460px', textAlign: 'center',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
            border: '2px solid #6c5ce7'
          }}>
            <div style={{ 
              display: 'inline-flex', padding: '16px', borderRadius: '50%', 
              background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', color: '#fff', 
              marginBottom: '1.2rem', boxShadow: '0 8px 16px rgba(108, 92, 231, 0.3)' 
            }}>
              <Loader2 size={36} className="spin-animation"style={{ animation: 'spin 1.5s linear infinite' }} />
            </div>

            <h3 style={{ margin: '0 0 0.5rem', fontWeight: '900', fontSize: '1.35rem', color: '#2d3436' }}>
              {t('regen_modal_title')}
            </h3>
            <p style={{ margin: '0 0 1.5rem', color: '#636e72', fontWeight: '700', fontSize: '0.95rem' }}>
              {t('regen_modal_desc')}
            </p>

            <div style={{ 
              background: '#f8f9fa', padding: '1rem', borderRadius: '18px', 
              marginBottom: '1.2rem', border: '1.5px solid #edf2f7' 
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontWeight: '800', fontSize: '0.9rem', color: '#4a5568' }}>
                <span>{t('regen_modal_progress')}</span>
                <span style={{ color: '#6c5ce7' }}>{regenStatus.current} / {regenStatus.total}</span>
              </div>
              <div style={{ width: '100%', height: '8px', background: '#e2e8f0', borderRadius: '8px', overflow: 'hidden' }}>
                <div style={{ 
                  height: '100%', 
                  width: `${regenStatus.total >0 ? (regenStatus.current / regenStatus.total) * 100 : 0}%`, 
                  background: 'linear-gradient(90deg, #6c5ce7, #a29bfe)', 
                  transition: 'width 0.4s ease' 
                }} />
              </div>
              {regenStatus.currentWord && (
                <div style={{ marginTop: '0.8rem', fontWeight: '900', color: '#2d3436', fontSize: '1.05rem' }}>
                  {t('regen_modal_current')} <span style={{ color: '#6c5ce7' }}>{regenStatus.currentWord}</span>
                </div>
              )}
            </div>

            <p style={{ margin: 0, fontSize: '0.8rem', color: '#a0aec0', fontWeight: '600' }}>
              {t('regen_modal_wait')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default WordList;
