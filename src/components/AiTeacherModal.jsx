import React, { useState, useEffect, useRef } from 'react';
import {
  X, ChevronRight, ChevronLeft, Volume2,
  Loader2, RefreshCw, Play, Square, SkipForward, SkipBack,
  BookOpen, HelpCircle, CheckCircle2, Sparkles
} from 'lucide-react';
import { generateWordLecture } from '../api/geminiApi';
import { playMixedAudio, stopTTS } from '../api/ttsApi';
import { updateWord } from '../db/database';
import { useLanguage } from '../contexts/LanguageContext';
import {
  recordTokenUsage,
  calculateActualTokenCost,
  recordTtsUsage
} from '../utils/tokenCostTracker';
import { trackActivity } from '../utils/activityLogger';

const UI_TEXT = {
  ko: {
    tutorTitle: 'Malo 선생님 특강',
    prevWord: '이전 단어',
    nextWord: '다음 단어',
    wordCount: '단어',
    engineBrowser: '기본 음성',
    engineGoogle: 'Google HD',
    hdTip: 'Google HD 프리미엄 음성은 [설정 > 오디오 및 음성]에서 Google 계정을 연동하면 사용할 수 있습니다. 미연동 시 기기 기본 음성으로 자동 재생됩니다.',
    regenerateTitle: '새 커리큘럼으로 다시 생성',
    preparing: 'Malo 선생님이 8단계 맞춤 강의를 준비하고 있습니다',
    wait: '어근 분석, 단짝 표현, 실전 예문과 퀴즈를 정리하는 중입니다...',
    playingAll: '전체 강의 연속 재생 중',
    playingSingle: '현재 슬라이드 재생 중',
    summaryLabel: '핵심 요약',
    nextChapterBadge: '다음 챕터 · 클릭하여 이동',
    lessonDoneTitle: '8단계 특강을 모두 확인했습니다',
    lessonDoneBtn: '1단계부터 다시 보기',
    nextWordBtn: '다음 단어 특강 보기',
    prevSlide: '이전',
    nextSlide: '다음',
    playSingle: '이 슬라이드 듣기',
    stopSingle: '정지',
    playAll: '전체 연속 듣기',
    stopAll: '재생 멈춤',
    types: {
      intro: '핵심 이미지',
      grammar: '어근·문법',
      collocation: '단짝 표현',
      usage: '실전 예문',
      spoken: '구어체 팁',
      nuance: '뉘앙스 비교',
      question: '돌발 퀴즈',
      answer: '정답·요약',
      default: '강의'
    }
  },
  id: {
    tutorTitle: 'Kuliah Guru Malo',
    prevWord: 'Kata Sebelumnya',
    nextWord: 'Kata Berikutnya',
    wordCount: 'Kata',
    engineBrowser: 'Suara Dasar',
    engineGoogle: 'Google HD',
    hdTip: 'Suara Premium Google HD dapat diaktifkan dengan menghubungkan akun Google di [Pengaturan > Audio & Suara]. Jika belum terhubung, suara dasar perangkat digunakan otomatis.',
    regenerateTitle: 'Buat ulang dengan kurikulum baru',
    preparing: 'Guru Malo sedang menyiapkan kuliah 8 tahap untuk Anda',
    wait: 'Menyusun analisis akar kata, kolokasi, contoh kalimat, dan kuis...',
    playingAll: 'Memutar seluruh kuliah',
    playingSingle: 'Memutar slide ini',
    summaryLabel: 'Inti Materi',
    nextChapterBadge: 'Bab Berikutnya · Klik untuk pindah',
    lessonDoneTitle: 'Semua 8 tahap kuliah selesai',
    lessonDoneBtn: 'Ulangi dari Tahap 1',
    nextWordBtn: 'Lanjut ke Kata Berikutnya',
    prevSlide: 'Sebelumnya',
    nextSlide: 'Berikutnya',
    playSingle: 'Putar Slide',
    stopSingle: 'Berhenti',
    playAll: 'Putar Semua',
    stopAll: 'Hentikan',
    types: {
      intro: 'Gambaran Inti',
      grammar: 'Akar & Tata Bahasa',
      collocation: 'Pasangan Kata',
      usage: 'Contoh Nyata',
      spoken: 'Gaya Lisan',
      nuance: 'Nuansa & Jebakan',
      question: 'Kuis Cepat',
      answer: 'Jawaban & Ringkasan',
      default: 'Materi'
    }
  },
  en: {
    tutorTitle: 'Malo Tutor Lesson',
    prevWord: 'Previous word',
    nextWord: 'Next word',
    wordCount: 'Word',
    engineBrowser: 'Basic TTS',
    engineGoogle: 'Google HD',
    hdTip: 'Enable Google HD Premium voice by connecting your Google account in [Settings > Audio & Voice]. If not connected, your device default voice is used automatically.',
    regenerateTitle: 'Regenerate with updated curriculum',
    preparing: 'Malo Tutor is preparing your 8-step lesson',
    wait: 'Organizing root breakdown, collocations, real examples, and quiz...',
    playingAll: 'Playing full lesson',
    playingSingle: 'Playing slide',
    summaryLabel: 'Key Takeaway',
    nextChapterBadge: 'Next Chapter · Click to jump',
    lessonDoneTitle: 'All 8 lesson steps complete',
    lessonDoneBtn: 'Restart from Step 1',
    nextWordBtn: 'Next Word Lesson',
    prevSlide: 'Prev',
    nextSlide: 'Next',
    playSingle: 'Listen Slide',
    stopSingle: 'Stop',
    playAll: 'Play Full Lesson',
    stopAll: 'Stop',
    types: {
      intro: 'Core Image',
      grammar: 'Root & Grammar',
      collocation: 'Collocations',
      usage: 'Real Examples',
      spoken: 'Spoken Tips',
      nuance: 'Nuance & Traps',
      question: 'Quick Quiz',
      answer: 'Answer & Recap',
      default: 'Lesson'
    }
  }
};

const TYPE_ACCENT = {
  intro: { bg: '#eef2ff', color: '#4338ca', border: '#c7d2fe' },
  grammar: { bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' },
  collocation: { bg: '#ecfeff', color: '#0e7490', border: '#a5f3fc' },
  usage: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  spoken: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  nuance: { bg: '#fdf2f8', color: '#be185d', border: '#fbcfe8' },
  question: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  answer: { bg: '#f0fdfa', color: '#0f766e', border: '#99f6e4' }
};

const HAS_HANGUL = /[가-힣]/;

const resolveLectureTarget = (wordObj, userLang, studyLang) => {
  const effectiveStudyLang = (studyLang && studyLang !== userLang)
    ? studyLang
    : (userLang === 'ko' ? 'id' : 'ko');

  if (!wordObj) {
    return { targetWord: '', nativeMeaning: '', effectiveStudyLang };
  }

  let targetWord = (wordObj.word || '').trim();
  let nativeMeaning = (wordObj.meaning || '').trim();

  // 한국어 사용자가 외국어(인도네시아어/영어)를 배울 때, word에 한국어가 들어가고 meaning에 외국어가 들어간 역방향 단어 자동 교정
  if (userLang === 'ko' && effectiveStudyLang !== 'ko') {
    if (HAS_HANGUL.test(targetWord) && nativeMeaning && !HAS_HANGUL.test(nativeMeaning)) {
      const tmp = targetWord;
      targetWord = nativeMeaning;
      nativeMeaning = tmp;
    }
  }
  // 외국인 사용자가 한국어를 배울 때, word에 외국어가 들어가고 meaning에 한국어가 들어간 역방향 단어 자동 교정
  if (userLang !== 'ko' && effectiveStudyLang === 'ko') {
    if (!HAS_HANGUL.test(targetWord) && nativeMeaning && HAS_HANGUL.test(nativeMeaning)) {
      const tmp = targetWord;
      targetWord = nativeMeaning;
      nativeMeaning = tmp;
    }
  }

  return { targetWord, nativeMeaning, effectiveStudyLang };
};

const isWrongLanguageCachedLecture = (lectureSlides, userLang, effectiveStudyLang) => {
  if (!Array.isArray(lectureSlides) || lectureSlides.length === 0) return true;
  const fullText = lectureSlides.map(s => (s?.content || '')).join(' ');
  const narrationOnly = fullText.replace(/<target>.*?<\/target>/gi, ' ');

  // 1. 인도네시아어/영어 사용자에게 해설(narration) 자체가 한국어로 쓰여 있으면 잘못된 캐시 → 즉시 재생성
  if (userLang !== 'ko') {
    const hangulMatches = narrationOnly.match(/[가-힣]/g) || [];
    if (hangulMatches.length >= 6) {
      return true;
    }
  }

  // 2. 한국어 사용자가 인도네시아어/영어를 배우는데 <target> 안에 한글이 들어가 있으면 잘못된 캐시 → 즉시 재생성
  const allTargets = fullText.match(/<target>(.*?)<\/target>/gi) || [];
  if (allTargets.length > 0 && userLang === 'ko' && effectiveStudyLang !== 'ko') {
    const innerTexts = allTargets.map(t => t.replace(/<\/?target>/gi, '').trim()).filter(Boolean);
    const hangulTargets = innerTexts.filter(txt => HAS_HANGUL.test(txt));
    if (hangulTargets.length > 0 && hangulTargets.length >= innerTexts.length * 0.5) {
      return true;
    }
  }
  return false;
};

const AiTeacherModal = ({
  wordData,
  wordList = null,
  initialWordIndex = 0,
  initialAutoPlay = false,
  onClose,
  apiKey,
  modelName,
  userLang,
  studyLang,
  onUpdateWord
}) => {
  const { t } = useLanguage();
  const ui = UI_TEXT[userLang] || UI_TEXT.ko;

  const playlist = Array.isArray(wordList) && wordList.length > 0 ? wordList : (wordData ? [wordData] : []);
  const [currentWordIdx, setCurrentWordIdx] = useState(initialWordIndex);
  const activeWord = playlist[currentWordIdx] || wordData;
  const activeResolved = resolveLectureTarget(activeWord, userLang, studyLang);

  const [slides, setSlides] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showHdHelp, setShowHdHelp] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isAutoPlayAll, setIsAutoPlayAll] = useState(false);
  const [currentEngine, setCurrentEngine] = useState(() => localStorage.getItem('tts_engine') || 'google');

  const userStoppedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const currentWordIdxRef = useRef(currentWordIdx);

  useEffect(() => {
    currentWordIdxRef.current = currentWordIdx;
  }, [currentWordIdx]);

  const stripForTTS = (str) => {
    if (!str) return '';
    return str
      .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
      .replace(/<target>(.*?)<\/target>/gi, '$1')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const stripEmojis = (str) => {
    if (!str) return '';
    return str.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '');
  };

  const fetchLecture = async (targetWord, forceRegenerate = false) => {
    if (!targetWord) return null;
    try {
      setIsLoading(true);
      setError(null);

      const resolved = resolveLectureTarget(targetWord, userLang, studyLang);
      const cachedValid =
        !forceRegenerate &&
        targetWord.ai_lecture &&
        Array.isArray(targetWord.ai_lecture) &&
        targetWord.ai_lecture.length > 0 &&
        (!targetWord._lectureUserLang || targetWord._lectureUserLang === userLang) &&
        (!targetWord._lectureStudyLang || targetWord._lectureStudyLang === resolved.effectiveStudyLang) &&
        !isWrongLanguageCachedLecture(targetWord.ai_lecture, userLang, resolved.effectiveStudyLang);

      if (cachedValid) {
        setSlides(targetWord.ai_lecture);
        setIsLoading(false);
        return targetWord.ai_lecture;
      }

      const normalizedWordForLecture = {
        ...targetWord,
        word: resolved.targetWord,
        meaning: resolved.nativeMeaning
      };

      const data = await generateWordLecture(normalizedWordForLecture, apiKey, modelName, userLang, resolved.effectiveStudyLang);
      if (data && Array.isArray(data)) {
        setSlides(data);
        setCurrentIndex(0);
        const usageObj = data._usageMetadata ? {
          usageMetadata: data._usageMetadata,
          modelUsed: data._modelUsed || modelName
        } : null;
        const updatedWord = {
          ...targetWord,
          ai_lecture: data,
          _lectureUsage: usageObj,
          _lectureUserLang: userLang,
          _lectureStudyLang: resolved.effectiveStudyLang
        };
        await updateWord(updatedWord);
        if (onUpdateWord) onUpdateWord(updatedWord);

        if (usageObj && usageObj.usageMetadata) {
          const cData = calculateActualTokenCost(usageObj.usageMetadata, usageObj.modelUsed);
          trackActivity('AI_LECTURE', {
            topic: targetWord.word,
            tokens: cData?.totalTokens || 0,
            costUsd: cData?.rawUsd || 0,
            detail: `Malo AI 특강 대본 생성: "${targetWord.word}" (${targetWord.meaning || ''}) [모델: ${usageObj.modelUsed}]`
          });
          recordTokenUsage('lecture', usageObj.usageMetadata, usageObj.modelUsed);
        }

        setIsLoading(false);
        return data;
      } else {
        throw new Error(t('ai_teacher_error') || 'AI로부터 올바른 강의 데이터를 받지 못했습니다.');
      }
    } catch (err) {
      setError(err.message || t('ai_teacher_error'));
      setIsLoading(false);
      return null;
    }
  };

  const stopPlayback = () => {
    userStoppedRef.current = true;
    isPlayingRef.current = false;
    stopTTS();
    setIsPlaying(false);
    setIsAutoPlayAll(false);
  };

  const startContinuousSequence = async (startWordIndex = 0, startSlideIndex = 0) => {
    userStoppedRef.current = false;
    isPlayingRef.current = true;
    setIsPlaying(true);
    setIsAutoPlayAll(true);
    let actualTotalChars = 0;

    for (let wIdx = startWordIndex; wIdx < playlist.length; wIdx++) {
      if (userStoppedRef.current) break;

      setCurrentWordIdx(wIdx);
      currentWordIdxRef.current = wIdx;
      const targetWord = playlist[wIdx];

      let wordSlides = targetWord.ai_lecture;
      if (!wordSlides || !Array.isArray(wordSlides) || wordSlides.length === 0) {
        wordSlides = await fetchLecture(targetWord, false);
      } else {
        setSlides(wordSlides);
        setIsLoading(false);
      }

      if (!wordSlides || wordSlides.length === 0 || userStoppedRef.current) {
        break;
      }

      const sStart = (wIdx === startWordIndex) ? startSlideIndex : 0;
      for (let sIdx = sStart; sIdx < wordSlides.length; sIdx++) {
        if (userStoppedRef.current) break;

        setCurrentIndex(sIdx);
        const slide = wordSlides[sIdx];
        if (slide && slide.content) {
          const ttsText = stripForTTS(slide.content);
          if (ttsText) {
            actualTotalChars += ttsText.length;
            await playMixedAudio(ttsText, currentEngine);
          }
        }

        if (userStoppedRef.current) break;
        await new Promise(r => setTimeout(r, 550));
      }

      if (userStoppedRef.current) break;
      if (wIdx + 1 < playlist.length) {
        await new Promise(r => setTimeout(r, 900));
      }
    }

    if (actualTotalChars > 0) {
      recordTtsUsage(actualTotalChars, currentEngine);
    }

    isPlayingRef.current = false;
    setIsPlaying(false);
    setIsAutoPlayAll(false);
  };

  useEffect(() => {
    let isMounted = true;
    const init = async () => {
      const initialWord = playlist[initialWordIndex] || wordData;
      await fetchLecture(initialWord, false);

      if (isMounted && initialAutoPlay) {
        setTimeout(() => {
          if (isMounted && !userStoppedRef.current) {
            startContinuousSequence(initialWordIndex, 0);
          }
        }, 150);
      }
    };

    init();

    return () => {
      isMounted = false;
      stopPlayback();
    };
  }, []);

  const handlePlaySingle = async () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    const currentSlide = slides[currentIndex];
    if (!currentSlide || !currentSlide.content) return;

    userStoppedRef.current = false;
    isPlayingRef.current = true;
    setIsPlaying(true);
    setIsAutoPlayAll(false);

    try {
      await playMixedAudio(stripForTTS(currentSlide.content), currentEngine);
    } finally {
      if (!isAutoPlayAll) {
        isPlayingRef.current = false;
        setIsPlaying(false);
      }
    }
  };

  const handleToggleAutoPlayAll = () => {
    if (isPlaying && isAutoPlayAll) {
      stopPlayback();
    } else {
      stopPlayback();
      setTimeout(() => {
        startContinuousSequence(currentWordIdx, currentIndex);
      }, 50);
    }
  };

  const handleNextSlide = () => {
    if (currentIndex < slides.length - 1) {
      stopPlayback();
      setCurrentIndex(prev => prev + 1);
    }
  };

  const handlePrevSlide = () => {
    if (currentIndex > 0) {
      stopPlayback();
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleSelectWord = async (newIdx) => {
    if (newIdx < 0 || newIdx >= playlist.length) return;
    const wasPlaying = isPlaying && isAutoPlayAll;
    stopPlayback();
    setCurrentWordIdx(newIdx);
    setCurrentIndex(0);
    const newWord = playlist[newIdx];
    await fetchLecture(newWord, false);
    if (wasPlaying) {
      startContinuousSequence(newIdx, 0);
    }
  };

  const handleSwitchEngine = (newEngine) => {
    setCurrentEngine(newEngine);
    localStorage.setItem('tts_engine', newEngine);
    if (isPlaying) {
      stopPlayback();
    }
  };

  const handleRegenerate = () => {
    stopPlayback();
    fetchLecture(activeWord, true);
  };

  const currentSlide = slides[currentIndex];
  const nextSlide = currentIndex + 1 < slides.length ? slides[currentIndex + 1] : null;
  const getTypeLabel = (type) => ui.types[type] || ui.types.default;
  const currentAccent = TYPE_ACCENT[currentSlide?.type] || TYPE_ACCENT.intro;
  const nextAccent = TYPE_ACCENT[nextSlide?.type] || TYPE_ACCENT.intro;

  const renderTextWithTarget = (text) => {
    const parts = text.split(/(<target>.*?<\/target>)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('<target>') && part.endsWith('</target>')) {
        const innerText = part.replace(/<\/?target>/g, '');
        return (
          <span
            key={idx}
            style={{
              color: '#3730a3',
              fontWeight: '800',
              background: '#eef2ff',
              border: '1px solid #c7d2fe',
              padding: '1px 7px',
              borderRadius: '7px',
              margin: '0 2px',
              display: 'inline-block',
              lineHeight: '1.45'
            }}
          >
            {innerText}
          </span>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '0.75rem'
      }}
    >
      <div
        className="malo-lecture-modal"
        style={{
          background: '#f8fafc',
          width: '100%',
          maxWidth: '820px',
          maxHeight: '92vh',
          height: '90vh',
          borderRadius: '24px',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 56px -12px rgba(15, 23, 42, 0.28)',
          overflow: 'hidden',
          border: '1px solid #e2e8f0'
        }}
      >
        {/* Top Header */}
        <div
          className="malo-lec-header"
          style={{
            padding: '0.85rem 1.2rem',
            background: '#ffffff',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.6rem'
          }}
        >
          {/* Left: Malo Bunny Mascot + Word */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: '1 1 200px' }}>
            <img
              src="/images/malo/sticker-study.jpg"
              alt="Malo Tutor"
              className="malo-lec-avatar"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                objectFit: 'cover',
                border: '1px solid #e2e8f0',
                flexShrink: 0
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span className="malo-lec-brand-badge" style={{ fontSize: '0.7rem', fontWeight: '800', color: '#4f46e5', background: '#eef2ff', padding: '2px 7px', borderRadius: '999px' }}>
                  {ui.tutorTitle}
                </span>
                <h2 className="malo-lec-word" style={{ margin: 0, fontSize: '1.12rem', color: '#0f172a', fontWeight: '800', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeResolved.targetWord || activeWord?.word}
                </h2>
              </div>
              <p className="malo-lec-meaning" style={{ margin: '0.1rem 0 0', color: '#64748b', fontSize: '0.82rem', fontWeight: '600', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeResolved.nativeMeaning || activeWord?.meaning}
              </p>
            </div>
          </div>

          {/* Right: Playlist, TTS Toggle, Help, Regenerate, Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {playlist.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  background: '#f1f5f9',
                  padding: '3px 6px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0'
                }}
              >
                <button
                  onClick={() => handleSelectWord(currentWordIdx - 1)}
                  disabled={currentWordIdx === 0}
                  style={{
                    background: 'none', border: 'none', cursor: currentWordIdx === 0 ? 'not-allowed' : 'pointer',
                    color: currentWordIdx === 0 ? '#cbd5e1' : '#334155', padding: '4px', display: 'flex'
                  }}
                  title={ui.prevWord}
                >
                  <SkipBack size={15} />
                </button>
                <span style={{ fontSize: '0.75rem', fontWeight: '800', color: '#334155', padding: '0 4px', whiteSpace: 'nowrap' }}>
                  {ui.wordCount} {currentWordIdx + 1}/{playlist.length}
                </span>
                <button
                  onClick={() => handleSelectWord(currentWordIdx + 1)}
                  disabled={currentWordIdx === playlist.length - 1}
                  style={{
                    background: 'none', border: 'none', cursor: currentWordIdx === playlist.length - 1 ? 'not-allowed' : 'pointer',
                    color: currentWordIdx === playlist.length - 1 ? '#cbd5e1' : '#334155', padding: '4px', display: 'flex'
                  }}
                  title={ui.nextWord}
                >
                  <SkipForward size={15} />
                </button>
              </div>
            )}

            {/* TTS Engine Segmented Control */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: '#f1f5f9',
                padding: '3px',
                borderRadius: '11px',
                border: '1px solid #e2e8f0'
              }}
            >
              <button
                onClick={() => handleSwitchEngine('browser')}
                style={{
                  padding: '5px 9px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.74rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  background: currentEngine === 'browser' ? '#ffffff' : 'transparent',
                  color: currentEngine === 'browser' ? '#0f172a' : '#64748b',
                  boxShadow: currentEngine === 'browser' ? '0 1px 3px rgba(15,23,42,0.1)' : 'none'
                }}
              >
                {ui.engineBrowser}
              </button>
              <button
                onClick={() => handleSwitchEngine('google')}
                style={{
                  padding: '5px 9px',
                  borderRadius: '8px',
                  border: 'none',
                  fontSize: '0.74rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  background: currentEngine === 'google' ? '#4f46e5' : 'transparent',
                  color: currentEngine === 'google' ? '#ffffff' : '#64748b',
                  boxShadow: currentEngine === 'google' ? '0 1px 4px rgba(79,70,229,0.28)' : 'none'
                }}
              >
                {ui.engineGoogle}
              </button>
            </div>

            <button
              onClick={() => setShowHdHelp(prev => !prev)}
              title={ui.hdTip}
              style={{
                width: '34px', height: '34px', borderRadius: '10px',
                border: '1px solid #e2e8f0', background: showHdHelp ? '#eef2ff' : '#ffffff',
                color: showHdHelp ? '#4f46e5' : '#64748b', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <HelpCircle size={16} />
            </button>

            <button
              onClick={handleRegenerate}
              title={ui.regenerateTitle}
              style={{
                width: '34px', height: '34px', borderRadius: '10px',
                border: '1px solid #e2e8f0', background: '#ffffff',
                color: '#475569', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <RefreshCw size={16} />
            </button>

            <button
              onClick={onClose}
              style={{
                width: '34px', height: '34px', borderRadius: '10px',
                border: '1px solid #fee2e2', background: '#fef2f2',
                color: '#dc2626', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Optional Google HD Help Banner */}
        {showHdHelp && (
          <div
            style={{
              padding: '0.65rem 1.25rem',
              background: '#eef2ff',
              borderBottom: '1px solid #c7d2fe',
              fontSize: '0.8rem',
              color: '#3730a3',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem'
            }}
          >
            <span>{ui.hdTip}</span>
            <button
              onClick={() => setShowHdHelp(false)}
              style={{ background: 'none', border: 'none', color: '#4f46e5', cursor: 'pointer', padding: '2px', display: 'flex' }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Curriculum Step Tabs */}
        {!isLoading && !error && slides.length > 0 && (
          <div
            className="malo-lec-tabs"
            style={{
              padding: '0.55rem 1.2rem',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              gap: '0.35rem',
              overflowX: 'auto',
              scrollbarWidth: 'none'
            }}
          >
            {slides.map((s, idx) => {
              const active = idx === currentIndex;
              const passed = idx < currentIndex;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    stopPlayback();
                    setCurrentIndex(idx);
                  }}
                  style={{
                    padding: '0.38rem 0.72rem',
                    borderRadius: '999px',
                    border: active ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                    background: active ? '#4f46e5' : passed ? '#f1f5f9' : '#ffffff',
                    color: active ? '#ffffff' : passed ? '#334155' : '#64748b',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span style={{ opacity: active ? 0.9 : 0.6 }}>{idx + 1}.</span>
                  <span>{getTypeLabel(s.type)}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Main Lecture Content Area */}
        <div
          className="malo-lec-scroll"
          style={{
            flex: 1,
            padding: '1rem 1.2rem',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: isLoading || error ? 'center' : 'flex-start',
            alignItems: 'center',
            overflowY: 'auto'
          }}
        >
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.9rem', textAlign: 'center', padding: '2rem 1rem' }}>
              <img
                src="/images/malo/sticker-study.jpg"
                alt="Malo Loading"
                style={{ width: '88px', height: '88px', borderRadius: '22px', objectFit: 'cover', border: '1px solid #e2e8f0' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#4f46e5' }}>
                <Loader2 size={20} className="spin" />
                <span style={{ fontWeight: '800', fontSize: '1.05rem', color: '#0f172a' }}>{ui.preparing}</span>
              </div>
              <p style={{ margin: 0, color: '#64748b', fontSize: '0.88rem', maxWidth: '420px' }}>{ui.wait}</p>
            </div>
          ) : error ? (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '1.2rem 1.5rem',
                borderRadius: '16px',
                fontWeight: '700',
                fontSize: '0.95rem',
                maxWidth: '520px',
                textAlign: 'center'
              }}
            >
              {error}
            </div>
          ) : currentSlide ? (
            <div style={{ width: '100%', maxWidth: '760px', display: 'flex', flexDirection: 'column', gap: '0.85rem', margin: '0 auto' }}>
              {/* 현재 활성 챕터 카드 */}
              <div
                key={`${currentWordIdx}-${currentIndex}`}
                className="malo-lec-card"
                style={{
                  width: '100%',
                  background: '#ffffff',
                  borderRadius: '18px',
                  border: isPlaying ? '1.5px solid #4f46e5' : '1.5px solid #c7d2fe',
                  boxShadow: isPlaying ? '0 8px 24px rgba(79, 70, 229, 0.12)' : '0 2px 10px rgba(15, 23, 42, 0.04)',
                  padding: '1.25rem 1.4rem',
                  animation: 'fadeInUp 0.22s ease-out',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.85rem'
                }}
              >
                {/* Slide Header Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.45rem' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: currentAccent.bg,
                      color: currentAccent.color,
                      border: `1px solid ${currentAccent.border}`,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontWeight: '800',
                      fontSize: '0.78rem'
                    }}
                  >
                    <BookOpen size={13} />
                    {currentIndex + 1} / {slides.length} · {getTypeLabel(currentSlide.type)}
                  </span>

                  {isPlaying && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        background: '#ecfdf5',
                        color: '#047857',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontWeight: '700',
                        fontSize: '0.74rem',
                        border: '1px solid #a7f3d0'
                      }}
                    >
                      <span className="live-indicator" />
                      {isAutoPlayAll
                        ? `${ui.playingAll}${playlist.length > 1 ? ` (${currentWordIdx + 1}/${playlist.length})` : ''}`
                        : ui.playingSingle}
                    </span>
                  )}
                </div>

                {/* Optional Slide Title */}
                {currentSlide.title && (
                  <h3
                    className="malo-lec-title"
                    style={{
                      margin: 0,
                      fontSize: '1.1rem',
                      fontWeight: '800',
                      color: '#0f172a',
                      lineHeight: '1.35'
                    }}
                  >
                    {stripEmojis(currentSlide.title)}
                  </h3>
                )}

                {/* Lecture Narration Body */}
                <div
                  className="malo-lec-body"
                  style={{
                    fontSize: '1.02rem',
                    lineHeight: '1.78',
                    fontWeight: '500',
                    color: '#1e293b',
                    wordBreak: 'keep-all',
                    textAlign: 'left',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.55rem'
                  }}
                >
                  {currentSlide.content.split('\n').filter(Boolean).map((line, i) => (
                    <p key={i} style={{ margin: 0 }}>
                      {renderTextWithTarget(stripEmojis(line))}
                    </p>
                  ))}
                </div>

                {/* Optional Key Summary Callout */}
                {currentSlide.summary && (
                  <div
                    style={{
                      marginTop: '0.15rem',
                      padding: '0.7rem 0.9rem',
                      borderRadius: '12px',
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.5rem',
                      textAlign: 'left'
                    }}
                  >
                    <CheckCircle2 size={16} color="#4f46e5" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div style={{ fontSize: '0.84rem', lineHeight: '1.5', color: '#334155' }}>
                      <span style={{ fontWeight: '800', color: '#4f46e5', marginRight: '5px' }}>{ui.summaryLabel}:</span>
                      <span style={{ fontWeight: '600' }}>{renderTextWithTarget(stripEmojis(currentSlide.summary))}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* PC/태블릿: 다음 챕터 바로 아래 함께 표시 (빈 공간 활용 & 클릭 시 즉시 이동) */}
              {nextSlide ? (
                <div
                  className="malo-next-chapter-card"
                  onClick={() => {
                    stopPlayback();
                    setCurrentIndex(currentIndex + 1);
                  }}
                  style={{
                    width: '100%',
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px dashed #cbd5e1',
                    padding: '1.05rem 1.3rem',
                    cursor: 'pointer',
                    opacity: 0.9,
                    transition: 'all 0.15s ease',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.6rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        background: nextAccent.bg,
                        color: nextAccent.color,
                        border: `1px solid ${nextAccent.border}`,
                        padding: '2.5px 9px',
                        borderRadius: '999px',
                        fontWeight: '800',
                        fontSize: '0.74rem'
                      }}
                    >
                      {currentIndex + 2} / {slides.length} · {getTypeLabel(nextSlide.type)}
                    </span>
                    <span style={{ fontSize: '0.74rem', fontWeight: '700', color: '#4f46e5', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      {ui.nextChapterBadge} <ChevronRight size={14} />
                    </span>
                  </div>

                  {nextSlide.title && (
                    <div style={{ fontSize: '0.98rem', fontWeight: '800', color: '#1e293b', textAlign: 'left' }}>
                      {stripEmojis(nextSlide.title)}
                    </div>
                  )}

                  <div style={{ fontSize: '0.92rem', lineHeight: '1.68', color: '#475569', textAlign: 'left', wordBreak: 'keep-all', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                    {nextSlide.content.split('\n').filter(Boolean).map((line, i) => (
                      <p key={i} style={{ margin: 0 }}>
                        {renderTextWithTarget(stripEmojis(line))}
                      </p>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  className="malo-next-chapter-card"
                  style={{
                    width: '100%',
                    background: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.75rem'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem', fontWeight: '800', color: '#0f172a' }}>
                    <CheckCircle2 size={18} color="#059669" />
                    <span>{ui.lessonDoneTitle}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={() => { stopPlayback(); setCurrentIndex(0); }}
                      style={{ padding: '0.45rem 0.85rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', fontWeight: '700', fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      {ui.lessonDoneBtn}
                    </button>
                    {currentWordIdx + 1 < playlist.length && (
                      <button
                        onClick={() => handleSelectWord(currentWordIdx + 1)}
                        style={{ padding: '0.45rem 0.85rem', borderRadius: '9px', border: 'none', background: '#4f46e5', color: '#ffffff', fontWeight: '800', fontSize: '0.8rem', cursor: 'pointer' }}
                      >
                        {ui.nextWordBtn}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Footer Playback & Navigation Bar */}
        <div
          style={{
            padding: '0.9rem 1.25rem',
            background: '#ffffff',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.65rem'
          }}
        >
          {/* Thin Progress Bar */}
          {slides.length > 0 && (
            <div style={{ width: '100%', height: '4px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${((currentIndex + 1) / slides.length) * 100}%`,
                  height: '100%',
                  background: '#4f46e5',
                  borderRadius: '999px',
                  transition: 'width 0.25s ease'
                }}
              />
            </div>
          )}

          {/* Responsive Action Controls */}
          <div className="malo-lecture-controls">
            <button
              onClick={handlePrevSlide}
              disabled={currentIndex === 0 || isPlaying}
              className="malo-lec-nav-btn"
            >
              <ChevronLeft size={18} />
              <span>{ui.prevSlide}</span>
            </button>

            <button
              onClick={handlePlaySingle}
              disabled={isLoading || !currentSlide}
              className="malo-lec-single-btn"
              style={{
                background: isPlaying && !isAutoPlayAll ? '#ef4444' : '#f1f5f9',
                color: isPlaying && !isAutoPlayAll ? '#ffffff' : '#0f172a',
                borderColor: isPlaying && !isAutoPlayAll ? '#ef4444' : '#cbd5e1'
              }}
            >
              {isPlaying && !isAutoPlayAll ? <Square size={16} /> : <Volume2 size={16} />}
              <span>{isPlaying && !isAutoPlayAll ? ui.stopSingle : ui.playSingle}</span>
            </button>

            <button
              onClick={handleToggleAutoPlayAll}
              disabled={isLoading || !currentSlide}
              className="malo-lec-all-btn"
              style={{
                background: isPlaying && isAutoPlayAll ? '#dc2626' : '#4f46e5'
              }}
            >
              {isPlaying && isAutoPlayAll ? <Square size={16} /> : <Play size={16} />}
              <span>{isPlaying && isAutoPlayAll ? ui.stopAll : ui.playAll}</span>
            </button>

            <button
              onClick={handleNextSlide}
              disabled={currentIndex >= slides.length - 1 || isPlaying}
              className="malo-lec-nav-btn"
            >
              <span>{ui.nextSlide}</span>
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>

      <style>{`
        .malo-lecture-controls {
          display: grid;
          grid-template-columns: auto 1fr 1.35fr auto;
          gap: 0.55rem;
          align-items: center;
          width: 100%;
        }
        .malo-lec-nav-btn {
          height: 44px;
          padding: 0 0.9rem;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          background: #ffffff;
          color: #334155;
          font-weight: 700;
          font-size: 0.86rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          white-space: nowrap;
          transition: background 0.15s ease;
        }
        .malo-lec-nav-btn:hover:not(:disabled) {
          background: #f8fafc;
        }
        .malo-lec-nav-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .malo-lec-single-btn {
          height: 44px;
          padding: 0 0.9rem;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          font-weight: 700;
          font-size: 0.86rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
        }
        .malo-lec-all-btn {
          height: 44px;
          padding: 0 1rem;
          border-radius: 12px;
          border: none;
          color: #ffffff;
          font-weight: 800;
          font-size: 0.88rem;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          white-space: nowrap;
          box-shadow: 0 4px 12px rgba(79, 70, 229, 0.22);
        }
        .malo-next-chapter-card:hover {
          opacity: 1 !important;
          border-color: #818cf8 !important;
          background: #fafaff !important;
        }
        @media (max-width: 600px) {
          .malo-lecture-modal {
            height: 95vh !important;
            max-height: 95vh !important;
            border-radius: 16px !important;
          }
          .malo-lec-header {
            padding: 0.55rem 0.75rem !important;
            gap: 0.45rem !important;
          }
          .malo-lec-avatar {
            width: 32px !important;
            height: 32px !important;
            border-radius: 9px !important;
          }
          .malo-lec-brand-badge {
            display: none !important;
          }
          .malo-lec-word {
            font-size: 1rem !important;
          }
          .malo-lec-meaning {
            font-size: 0.76rem !important;
          }
          .malo-lec-tabs {
            padding: 0.4rem 0.75rem !important;
          }
          .malo-lec-scroll {
            padding: 0.65rem 0.75rem !important;
          }
          .malo-lec-card {
            padding: 0.95rem 1rem !important;
            border-radius: 14px !important;
            gap: 0.65rem !important;
          }
          .malo-lec-title {
            font-size: 0.98rem !important;
          }
          .malo-lec-body {
            font-size: 0.93rem !important;
            line-height: 1.65 !important;
          }
          .malo-lecture-controls {
            grid-template-columns: 36px 1fr 1.12fr 36px;
            gap: 0.4rem;
          }
          .malo-lec-nav-btn {
            height: 36px;
            width: 36px;
            padding: 0;
            border-radius: 10px;
          }
          .malo-lec-nav-btn span {
            display: none;
          }
          .malo-lec-single-btn,
          .malo-lec-all-btn {
            height: 36px;
            padding: 0 0.55rem;
            border-radius: 10px;
            font-size: 0.78rem;
            gap: 4px;
          }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
        .live-indicator {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #10b981;
          display: inline-block;
          animation: pulse 1.4s infinite;
        }
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
          70% { transform: scale(1.1); box-shadow: 0 0 0 5px rgba(16, 185, 129, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}</style>
    </div>
  );
};

export default AiTeacherModal;
