import React, { useState, useMemo, useEffect } from 'react';
import { addWord, updateWord, getWords } from '../db/database';
import { playAudio } from '../api/ttsApi';
import { regenerateWordData } from '../api/geminiApi';
import { convertToCSV } from '../api/csvApi';
import {
  fetchDictOverridesFromGitHub,
  uploadDictOverridesToGitHub,
  deleteDictOverrideFromGitHub,
  getSavedGitHubToken,
  saveGitHubToken
} from '../api/githubDictDb';
import { 
  BookOpen, Search, Volume2, BookmarkPlus, CheckSquare, Square, 
  ChevronDown, ChevronUp, Sparkles, CheckCircle2, Layers, Loader2, ArrowRight, RotateCcw, FileDown,
  Cloud, CloudUpload, RefreshCw, KeyRound
} from 'lucide-react';
import InteractiveSentence from '../components/InteractiveSentence';
import { 
  confirmActionWithTokenEstimate, 
  alertActualTokenCost, 
  recordTokenUsage,
  calculateActualTokenCost
} from '../utils/tokenCostTracker';
import { trackActivity } from '../utils/activityLogger';
import { useLanguage } from '../contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { 
  getOfflineCategories, 
  extractOfflineWords,
  ALL_OFFLINE_WORDS 
} from '../data/offlineDatabase';
import {
  getCategoryDisplayName,
  getSubcategoryDisplayName
} from '../data/categories';
import { classifyWordToTheme } from '../data/themeClassifier';
import { useAuth } from '../contexts/AuthContext';
import { isAdminUser } from '../config/logConfig';

const Dictionary = () => {
  const { user } = useAuth();
  const isAdmin = isAdminUser(user);
  const { userLang, studyLang, t } = useLanguage();
  const navigate = useNavigate();

  // 단어 정규화 헬퍼 (발음기호 [[...]], 대소문자, 공백 제거)
  const normalizeWord = (str) => (str || '').split('[[')[0].trim().toLowerCase();

  // 1만 단어 사전의 AI 재생성 오버라이드 맵 (localStorage 영구 보존)
  const [dictOverrides, setDictOverrides] = useState(() => {
    try {
      const saved = localStorage.getItem('inko_dict_overrides');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error('오버라이드 로드 실패:', e);
      return {};
    }
  });

  // 오프라인 사전 카테고리 데이터
  const categories = useMemo(() =>getOfflineCategories(), []);
  const [selectedCatId, setSelectedCatId] = useState(categories[0]?.id || 'human');
  const selectedCategory = useMemo(() =>categories.find(c =>c.id === selectedCatId) || categories[0], [categories, selectedCatId]);
  const [selectedSubCatId, setSelectedSubCatId] = useState('');
  const [offlineCount, setOfflineCount] = useState(10);
  const [offlineSearchQuery, setOfflineSearchQuery] = useState('');
  const [offlineAdding, setOfflineAdding] = useState(false);

  // 펼쳐진 단어 ID (상세 아코디언)
  const [expandedOfflineId, setExpandedOfflineId] = useState(null);

  // 다중 선택 체크박스 State
  const [selectedOfflineIds, setSelectedOfflineIds] = useState(new Set());

  // 로컬 단어장 ID/단어 셋 (이미 추가된 단어 표시용)
  const [existingWordMap, setExistingWordMap] = useState(new Map());

  // AI 재생성 State
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenStatus, setRegenStatus] = useState({ current: 0, total: 0, currentWord: '' });

  // [관리자 전용 업로드 / 전 기기 자동 수신] GitHub 무료 영구 DB(dict-data 브랜치) 동기화 State
  const [cloudSyncStatus, setCloudSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const [cloudServerCount, setCloudServerCount] = useState(0);
  const [cloudSyncMsg, setCloudSyncMsg] = useState('');
  const [githubToken, setGithubToken] = useState(() =>getSavedGitHubToken());
  const [showTokenInput, setShowTokenInput] = useState(false);
  const [tokenDraft, setTokenDraft] = useState(() =>getSavedGitHubToken());

  // GitHub dict-data 브랜치와 1만 단어장 AI 재생성(보라색) 단어 양방향 동기화
  const syncDictionaryWithCloud = async (forceUploadAllLocal = false, tokenOverride = null) => {
    const activeToken = (tokenOverride !== null ? tokenOverride : githubToken || '').trim();
    setCloudSyncStatus('syncing');
    setCloudSyncMsg(forceUploadAllLocal ? '내 PC 보라색 재생성 단어 전체를 GitHub 무료 DB에 업로드 중...' : 'GitHub 무료 DB에서 최신 재생성 단어 동기화 중...');

    try {
      // 1. GitHub dict-data 브랜치에서 전 기기 공용 AI 재생성 단어 조회 (토큰 없이도 읽기 가능)
      const fetchRes = await fetchDictOverridesFromGitHub(activeToken);
      if (!fetchRes.success) {
        throw new Error(fetchRes.error || 'GitHub 무료 DB에 연결할 수 없습니다.');
      }
      const remoteMap = fetchRes.overridesMap || {};

      // 2. 현재 브라우저 로컬 오버라이드(보라색 재생성 단어) 로드
      let localMap = {};
      try {
        const saved = localStorage.getItem('inko_dict_overrides');
        localMap = saved ? JSON.parse(saved) : {};
      } catch (e) {
        localMap = {};
      }

      // 3. 병합 (서버 데이터 바탕 위에 내 PC 로컬 재생성 데이터 유지)
      const mergedMap = { ...remoteMap, ...localMap };
      if (Object.keys(mergedMap).length >0) {
        setDictOverrides(mergedMap);
        localStorage.setItem('inko_dict_overrides', JSON.stringify(mergedMap));
      }

      const remoteCount = Object.keys(remoteMap).length;
      const localCount = Object.keys(localMap).length;

      // 4. [관리자 전용] 내 PC에 이미 재생성되어 있던 보라색 단어들을 GitHub에 자동 업로드
      if (isAdmin) {
        if (!activeToken) {
          setCloudServerCount(remoteCount);
          setCloudSyncStatus('synced');
          if (localCount >0) {
            setCloudSyncMsg(`서버 ${remoteCount}개 · 내 PC 보라색 단어 ${localCount}개 대기 중 ('GitHub 토큰 설정'1회 입력 시 자동 업로드)`);
          } else {
            setCloudSyncMsg(`GitHub 무료 DB 연결됨 (서버 ${remoteCount}개 · 자동 업로드를 위해 토큰 1회 입력 필요)`);
          }
          if (forceUploadAllLocal) {
            setShowTokenInput(true);
            alert('관리자 GitHub 토큰을 1회만 입력하시면 내 PC의 보라색 재생성 단어가 모두 자동 업로드됩니다.');
          }
          return;
        }

        const wordsToUpload = Object.entries(localMap)
          .filter(([key, val]) => {
            if (!val || !val.word) return false;
            if (forceUploadAllLocal) return true;
            return !remoteMap[key];
          })
          .map(([, val]) =>val);

        if (wordsToUpload.length >0) {
          const uploadRes = await uploadDictOverridesToGitHub(
            wordsToUpload,
            activeToken,
            `sync: 1만 단어장 내 PC 보라색 재생성 단어 ${wordsToUpload.length}개 자동 업로드`
          );
          if (uploadRes.success) {
            const finalMap = uploadRes.mergedMap || mergedMap;
            setDictOverrides(finalMap);
            localStorage.setItem('inko_dict_overrides', JSON.stringify(finalMap));
            setCloudServerCount(uploadRes.totalCount);
            setCloudSyncStatus('synced');
            setCloudSyncMsg(`GitHub 무료 DB 동기화 완료 (신규 ${uploadRes.uploadedCount}개 자동 업로드 · 전체 ${uploadRes.totalCount}개)`);
            if (forceUploadAllLocal) {
              alert(`내 PC의 보라색 AI 재생성 단어 ${uploadRes.uploadedCount}개를 GitHub 무료 영구 DB에 모두 업로드했습니다! (전체 ${uploadRes.totalCount}개)\n이제 내 컴퓨터를 꺼도 스마트폰·태블릿·다른 PC 어디서든 최신 단어가 바로 보입니다.`);
            }
            return;
          } else {
            throw new Error(uploadRes.error || 'GitHub 업로드 실패');
          }
        } else if (forceUploadAllLocal) {
          alert(`이미 내 PC의 재생성 단어(${localCount}개)가 모두 GitHub 무료 DB에 동기화되어 있습니다.`);
        }
      }

      setCloudServerCount(remoteCount);
      setCloudSyncStatus('synced');
      setCloudSyncMsg(`GitHub 무료 DB 동기화 완료 (전 기기 공유 ${remoteCount}개 반영됨)`);
    } catch (err) {
      console.error('클라우드 동기화 오류:', err);
      setCloudSyncStatus('error');
      setCloudSyncMsg(`동기화 오류: ${err.message || '서버 연결 실패'}`);
      if (forceUploadAllLocal) {
        alert(`GitHub 업로드 실패:\n${err.message || '토큰 권한 및 네트워크를 확인해주세요.'}`);
      }
    }
  };

  const handleSaveGitHubToken = async () => {
    const clean = (tokenDraft || '').trim();
    saveGitHubToken(clean);
    setGithubToken(clean);
    setShowTokenInput(false);
    if (clean) {
      await syncDictionaryWithCloud(true, clean);
    } else {
      setCloudSyncMsg('GitHub 토큰이 해제되었습니다. (읽기 전용 모드)');
    }
  };

  // 로컬 단어장 목록 로드
  const refreshLocalWords = async () => {
    try {
      const localWords = await getWords();
      const map = new Map();
      localWords.forEach(w => {
        map.set(normalizeWord(w.word), w);
      });
      setExistingWordMap(map);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    refreshLocalWords();
    syncDictionaryWithCloud(false);

    const handleOverridesUpdate = () => {
      try {
        const saved = localStorage.getItem('inko_dict_overrides');
        if (saved) {
          setDictOverrides(JSON.parse(saved));
        }
      } catch (e) {
        console.error('오버라이드 리로드 실패:', e);
      }
    };

    window.addEventListener('dict_overrides_updated', handleOverridesUpdate);
    window.addEventListener('storage', handleOverridesUpdate);
    return () => {
      window.removeEventListener('dict_overrides_updated', handleOverridesUpdate);
      window.removeEventListener('storage', handleOverridesUpdate);
    };
  }, [userLang, studyLang, isAdmin]);

  // AI 재생성 오버라이드 및 CSV 신규 단어가 실시간으로 반영된 통합 단어 풀
  const effectiveWords = useMemo(() => {
    // 1. 기존 ALL_OFFLINE_WORDS에 오버라이드 매핑 (새 12대 테마 분류 유지)
    const mapped = ALL_OFFLINE_WORDS.map(item => {
      const key = normalizeWord(item.word);
      const override = dictOverrides[key];
      if (override) {
        return {
          ...item,
          ...override,
          category_id: item.category_id,
          subcategory_id: item.subcategory_id,
          isAiRegenerated: override.isAiRegenerated !== false,
          regeneratedAt: override.regeneratedAt
        };
      }
      return item;
    });

    // 2. ALL_OFFLINE_WORDS에 없는 순수 신규 추가 단어들(CSV 가져오기 단어 등)도 12대 테마로 자동 분류
    const existingKeys = new Set(ALL_OFFLINE_WORDS.map(item =>normalizeWord(item.word)));
    const extraWords = Object.values(dictOverrides).filter(w => {
      if (!w || !w.word) return false;
      return !existingKeys.has(normalizeWord(w.word));
    }).map((w, idx) => {
      const classified = classifyWordToTheme(w);
      return {
        ...w,
        id: w.id || `custom_dict_${idx}_${normalizeWord(w.word)}`,
        category_id: classified.category_id,
        subcategory_id: classified.subcategory_id,
        isCustomAdded: true
      };
    });

    return [...mapped, ...extraWords];
  }, [dictOverrides]);

  // 테마별 / 세부 유닛별 실시간 단어 수 집계
  const { themeCounts, subCounts } = useMemo(() => {
    const tMap = {};
    const sMap = {};
    effectiveWords.forEach((w) => {
      if (w.category_id) tMap[w.category_id] = (tMap[w.category_id] || 0) + 1;
      if (w.category_id && w.subcategory_id) {
        const sk = `${w.category_id}:${w.subcategory_id}`;
        sMap[sk] = (sMap[sk] || 0) + 1;
      }
    });
    return { themeCounts: tMap, subCounts: sMap };
  }, [effectiveWords]);

  // 선택된 카테고리/소분류에 해당하는 전체 오프라인 단어 목록 (오버라이드 적용)
  const currentCategoryWords = useMemo(() => {
    return effectiveWords.filter(item => {
      if (selectedCatId && item.category_id !== selectedCatId) return false;
      if (selectedSubCatId && item.subcategory_id !== selectedSubCatId) return false;
      return true;
    });
  }, [effectiveWords, selectedCatId, selectedSubCatId]);

  // 실시간 검색 결과 (오버라이드 적용)
  const searchResults = useMemo(() => {
    const cleanKeyword = offlineSearchQuery.trim().toLowerCase();
    if (!cleanKeyword) return [];

    return effectiveWords.filter(item => {
      const matchWord = item.word && item.word.toLowerCase().includes(cleanKeyword);
      const matchMeaning = item.meaning && item.meaning.toLowerCase().includes(cleanKeyword);
      const matchRoot = item.root && item.root.toLowerCase().includes(cleanKeyword);
      const matchContext = item.context && item.context.toLowerCase().includes(cleanKeyword);
      return matchWord || matchMeaning || matchRoot || matchContext;
    });
  }, [effectiveWords, offlineSearchQuery]);

  // 단어 단일 추가
  const handleAddSingleOfflineWord = async (item) => {
    try {
      const cleanKey = normalizeWord(item.word);
      if (existingWordMap.has(cleanKey)) {
        alert(t('dict_msg_already_exists', { word: item.word }));
        return;
      }

      const wordData = {
        ...item,
        user_lang: userLang,
        study_lang: studyLang,
        topic: getCategoryDisplayName(selectedCategory, userLang) || selectedCategory?.name || 'Offline Dictionary'
      };
      await addWord(wordData);
      await refreshLocalWords();
      trackActivity('WORD_ADD_OFFLINE', {
        topic: wordData.topic,
        detail: `1만 단어 사전 개별 담기: "${item.word}" (${item.meaning})`
      });
      alert(t('dict_msg_added_single', { word: item.word }));
    } catch (err) {
      alert((userLang === 'id' ? 'Gagal menambahkan: ' : userLang === 'en' ? 'Failed to add: ' : '추가 실패: ') + err.message);
    }
  };

  // 선택한 단어들 일괄 담기
  const handleAddSelectedOfflineWords = async () => {
    if (selectedOfflineIds.size === 0) {
      alert(t('dict_msg_check_first'));
      return;
    }

    try {
      const targetItems = currentCategoryWords.filter(w =>selectedOfflineIds.has(w.id));
      let addedCount = 0;

      for (const item of targetItems) {
        const cleanKeyword = normalizeWord(item.word);
        if (existingWordMap.has(cleanKeyword)) continue;

        const wordData = {
          ...item,
          user_lang: userLang,
          study_lang: studyLang,
          topic: getCategoryDisplayName(selectedCategory, userLang) || selectedCategory?.name || 'Offline Dictionary'
        };
        await addWord(wordData);
        addedCount++;
      }

      await refreshLocalWords();
      setSelectedOfflineIds(new Set());
      alert(t('dict_msg_added_multi', { count: addedCount }));
    } catch (err) {
      alert((userLang === 'id' ? 'Gagal menambahkan: ' : userLang === 'en' ? 'Failed to add: ' : '추가 실패: ') + err.message);
    }
  };

  // 현재 카테고리 전체 단어 CSV 백업 다운로드
  const handleExportCurrentCategoryCSV = () => {
    try {
      if (!currentCategoryWords || currentCategoryWords.length === 0) {
        alert(t('dict_msg_no_export_words'));
        return;
      }
      const catName = getCategoryDisplayName(selectedCategory, userLang) || selectedCategory?.name || 'Category';
      const csvContent = convertToCSV(currentCategoryWords);
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      const safeCatId = selectedCategory?.id || 'category';
      link.setAttribute('download', `Inko_10K_${safeCatId}_Export_${new Date().toISOString().slice(0,10)}.csv`);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      alert(t('dict_msg_csv_exported', { name: catName, count: currentCategoryWords.length }));
    } catch (err) {
      alert('CSV Export Error: ' + err.message);
    }
  };

  // 랜덤 일괄 추출 담기
  const handleOfflineGenerate = async () => {
    setOfflineAdding(true);
    try {
      const localWords = await getWords();
      const existingWordStrings = localWords.map(w =>w.word.toLowerCase());

      const extracted = extractOfflineWords({
        categoryId: selectedCatId,
        subcategoryId: selectedSubCatId,
        count: offlineCount,
        excludeWords: existingWordStrings
      });

      if (extracted.length === 0) {
        alert(t('dict_msg_all_extracted'));
        setOfflineAdding(false);
        return;
      }

      for (const item of extracted) {
        // 혹시 오버라이드가 있다면 오버라이드 적용
        const key = normalizeWord(item.word);
        const dataToSave = dictOverrides[key] ? { ...item, ...dictOverrides[key] } : item;

        const wordData = {
          ...dataToSave,
          user_lang: userLang,
          study_lang: studyLang,
          topic: getCategoryDisplayName(selectedCategory, userLang) + (selectedSubCatId ? ` > ${selectedSubCatId}` : '')
        };
        await addWord(wordData);
      }

      await refreshLocalWords();
      trackActivity('WORD_ADD_OFFLINE', {
        topic: getCategoryDisplayName(selectedCategory, userLang),
        detail: `1만 단어 사전 랜덤 추출 ${extracted.length}개 단어장 추가 [${getCategoryDisplayName(selectedCategory, userLang)}]`
      });
      alert(t('dict_msg_extracted_done', { count: extracted.length }));
    } catch (err) {
      console.error('오프라인 단어 추가 오류:', err);
      alert((userLang === 'id' ? 'Terjadi kesalahan saat menambahkan kata: ' : userLang === 'en' ? 'Error adding words: ' : '단어 추가 중 오류가 발생했습니다: ') + err.message);
    } finally {
      setOfflineAdding(false);
    }
  };

  // 전체 선택 토글
  const toggleSelectAllCategoryWords = () => {
    if (selectedOfflineIds.size === currentCategoryWords.length) {
      setSelectedOfflineIds(new Set());
    } else {
      setSelectedOfflineIds(new Set(currentCategoryWords.map(w =>w.id)));
    }
  };

  // 단일 선택 토글
  const toggleSelectOfflineWord = (id) => {
    setSelectedOfflineIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ==========================================
  // [1만 단어 사전 내 AI 정밀 재생성 기능]
  // ==========================================
  const handleRegenerateSelected = async () => {
    if (selectedOfflineIds.size === 0 || isRegenerating) return;
    const apiKey = localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      alert(t('msg_ai_key_missing'));
      navigate('/settings');
      return;
    }

    const targetWords = currentCategoryWords.filter(w =>selectedOfflineIds.has(w.id));
    if (targetWords.length === 0) return;

    const modelName = localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash';
    if (!confirmActionWithTokenEstimate('regenerate', modelName, { count: targetWords.length })) {
      return;
    }

    setIsRegenerating(true);
    let successCount = 0;
    let lastRegenUsage = null;
    const newOverrides = { ...dictOverrides };
    const regeneratedBatchForCloud = [];

    try {
      for (let i = 0; i < targetWords.length; i++) {
        const item = targetWords[i];
        setRegenStatus({ current: i + 1, total: targetWords.length, currentWord: item.word });

        try {
          const regenerated = await regenerateWordData(
            item, 
            apiKey, 
            modelName, 
            userLang, 
            item.study_lang || studyLang || 'id'
          );

          if (regenerated && regenerated._usageMetadata) {
            recordTokenUsage('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
            lastRegenUsage = regenerated._usageMetadata;
          }

          const cleanKey = normalizeWord(item.word);
          const enrichedEntry = {
            ...regenerated,
            category_id: item.category_id || selectedCatId || 'all',
            isAiRegenerated: true,
            regeneratedAt: new Date().toISOString()
          };
          newOverrides[cleanKey] = enrichedEntry;
          regeneratedBatchForCloud.push(enrichedEntry);

          // 로컬 단어장(IndexedDB)에도 동기화
          const existing = existingWordMap.get(cleanKey);
          if (existing && existing.id) {
            await updateWord({ ...regenerated, id: existing.id });
          } else {
            await addWord({ ...regenerated, topic: selectedCategory?.name || '1만단어 사전' });
          }
          successCount++;
        } catch (wordErr) {
          console.error(`사전 단어 ${item.word} 재생성 실패:`, wordErr);
        }
      }

      // 화면에 즉각 반영하기 위해 State 및 localStorage 업데이트
      setDictOverrides(newOverrides);
      localStorage.setItem('inko_dict_overrides', JSON.stringify(newOverrides));

      // [관리자 전용] 재생성 완료된 단어들을 GitHub 무료 DB에 자동 업로드하여 전 기기 즉시 반영
      if (isAdmin && githubToken && regeneratedBatchForCloud.length >0) {
        setCloudSyncStatus('syncing');
        const cloudRes = await uploadDictOverridesToGitHub(
          regeneratedBatchForCloud,
          githubToken,
          `sync: AI 정밀 재생성 일괄 ${regeneratedBatchForCloud.length}개 자동 업로드`
        );
        if (cloudRes.success) {
          setCloudServerCount(cloudRes.totalCount);
          setCloudSyncStatus('synced');
          setCloudSyncMsg(`방금 재생성한 ${cloudRes.uploadedCount}개 GitHub 자동 업로드 완료 (전체 ${cloudRes.totalCount}개)`);
        } else {
          setCloudSyncStatus('error');
          setCloudSyncMsg(`자동 업로드 실패: ${cloudRes.error || 'GitHub 오류'}`);
        }
      }

      await refreshLocalWords();
      setSelectedOfflineIds(new Set());
      const regenCost = lastRegenUsage ? calculateActualTokenCost(lastRegenUsage, modelName) : null;
      trackActivity('WORD_REGENERATE', {
        topic: selectedCategory?.name || '1만단어 사전',
        tokens: regenCost?.totalTokens || 0,
        costUsd: regenCost?.rawUsd || 0,
        detail: `1만 단어 사전 AI 재생성 ${successCount}개 완료 [모델: ${modelName}]`
      });
      if (lastRegenUsage) {
        alertActualTokenCost('regenerate', lastRegenUsage, modelName);
      } else {
        alert(t('msg_regenerate_done', { count: successCount }));
      }
    } catch (err) {
      alert(t('msg_regenerate_error') + ' ' + (err.message || ''));
    } finally {
      setIsRegenerating(false);
      setRegenStatus({ current: 0, total: 0, currentWord: '' });
    }
  };

  // 단일 단어 AI 재생성
  const handleRegenerateSingle = async (item, e) => {
    if (e) e.stopPropagation();
    if (isRegenerating) return;
    const apiKey = localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      alert(t('msg_ai_key_missing'));
      navigate('/settings');
      return;
    }

    const modelName = localStorage.getItem('selectedGeminiModel') || 'gemini-3.8-flash';
    if (!confirmActionWithTokenEstimate('regenerate', modelName, { count: 1 })) {
      return;
    }

    setIsRegenerating(true);
    setRegenStatus({ current: 1, total: 1, currentWord: item.word });

    try {
      const regenerated = await regenerateWordData(
        item, 
        apiKey, 
        modelName, 
        userLang, 
        item.study_lang || studyLang || 'id'
      );

      if (regenerated && regenerated._usageMetadata) {
        recordTokenUsage('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
      }

      const cleanKey = normalizeWord(item.word);
      
      // 1. 사전 화면에 즉시 표시되도록 오버라이드 State와 localStorage 갱신
      const enrichedSingle = {
        ...regenerated,
        category_id: item.category_id || selectedCatId || 'all',
        isAiRegenerated: true,
        regeneratedAt: new Date().toISOString()
      };
      const newOverrides = {
        ...dictOverrides,
        [cleanKey]: enrichedSingle
      };
      setDictOverrides(newOverrides);
      localStorage.setItem('inko_dict_overrides', JSON.stringify(newOverrides));

      // [관리자 전용] 단일 재생성 완료 즉시 GitHub 무료 DB에 자동 업로드 (전 기기 반영)
      if (isAdmin && githubToken) {
        setCloudSyncStatus('syncing');
        const cloudRes = await uploadDictOverridesToGitHub(
          [enrichedSingle],
          githubToken,
          `sync: '${item.word}'AI 정밀 재생성 자동 업로드`
        );
        if (cloudRes.success) {
          setCloudServerCount(cloudRes.totalCount);
          setCloudSyncStatus('synced');
          setCloudSyncMsg(`'${item.word}'GitHub 자동 업로드 완료 (전체 ${cloudRes.totalCount}개)`);
        } else {
          setCloudSyncStatus('error');
          setCloudSyncMsg(`자동 업로드 실패: ${cloudRes.error || 'GitHub 오류'}`);
        }
      }

      // 2. 단어장 DB(IndexedDB)에도 동시 저장/업데이트
      const existing = existingWordMap.get(cleanKey);
      if (existing && existing.id) {
        await updateWord({ ...regenerated, id: existing.id });
      } else {
        await addWord({ ...regenerated, topic: selectedCategory?.name || '1만단어 사전' });
      }

      await refreshLocalWords();

      // 3. 사용자가 방금 새로 만들어진 어근, 문법, 예문 등을 즉시 볼 수 있게 카드 펼침
      setExpandedOfflineId(item.id);

      if (regenerated && regenerated._usageMetadata) {
        alertActualTokenCost('regenerate', regenerated._usageMetadata, regenerated._modelUsed || modelName);
      } else {
        alert(t('msg_regenerate_single_done', { word: item.word }));
      }
    } catch (err) {
      console.error(err);
      alert(t('msg_regenerate_error') + ' ' + (err.message || ''));
    } finally {
      setIsRegenerating(false);
      setRegenStatus({ current: 0, total: 0, currentWord: '' });
    }
  };

  // 재생성된 단어를 원래 사전 데이터로 되돌리기
  const handleResetOverride = (item, e) => {
    if (e) e.stopPropagation();
    const cleanKey = normalizeWord(item.word);
    if (!dictOverrides[cleanKey]) return;

    if (window.confirm(t('dict_msg_reset_confirm', { word: item.word }))) {
      const newOverrides = { ...dictOverrides };
      delete newOverrides[cleanKey];
      setDictOverrides(newOverrides);
      localStorage.setItem('inko_dict_overrides', JSON.stringify(newOverrides));
      if (isAdmin && githubToken) {
        deleteDictOverrideFromGitHub(item.word, githubToken);
      }
      alert(t('dict_msg_reset_done', { word: item.word }));
    }
  };

  // [운영자 전용 제한] 비관리자 계정 접근 시 안내 화면 표시
  if (!isAdmin) {
    return (
      <div className="page"style={{ padding: '4rem 1.5rem', textAlign: 'center', maxWidth: '640px', margin: '0 auto' }}>
        <div style={{
          background: '#ffffff',
          padding: '2.8rem 2.2rem',
          borderRadius: '30px',
          border: '2px solid #fed7aa',
          boxShadow: '0 12px 30px rgba(251, 146, 60, 0.1)'
        }}>
          <div style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #ffedd5 0%, #fed7aa 100%)',
            color: '#c2410c',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 1.4rem',
            fontSize: '2rem',
            boxShadow: '0 4px 12px rgba(234, 88, 12, 0.15)'
          }}>
            
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '900', color: '#1e293b', marginBottom: '0.8rem' }}>
            {userLang === 'id' ? 'Kamus 10.000 Kata (Khusus Administrator)' : userLang === 'en' ? '10K Dictionary (Admin Only)' : '1만 단어 사전 (운영자 전용 메뉴)'}
          </h2>
          <p style={{ fontSize: '0.92rem', color: '#64748b', lineHeight: '1.7', marginBottom: '2rem', fontWeight: '600' }}>
            {userLang === 'id'
              ? 'Kamus 10.000 Kata saat ini sedang dalam peningkatan kualitas AI dan lokalisasi multibahasa. Menu ini sementara dibatasi hanya untuk akun administrator.'
              : userLang === 'en'
                ? 'The 10,000-Word Dictionary is currently undergoing AI precision enhancement and multilingual localization. Access is temporarily restricted to administrator accounts.'
                : '1만 단어 사전은 현재 전수 AI 정밀 재생성 및 다국어(영어·인도네시아어·한국어) 설명 고도화 작업이 진행 중입니다. 준비 기간 동안 운영자(관리자) 계정에만 접근 및 사용이 허용됩니다.'}
          </p>
          <button
            onClick={() =>navigate('/')}
            style={{
              padding: '0.9rem 2rem',
              background: 'var(--primary-color)',
              color: '#fff',
              border: 'none',
              borderRadius: '25px',
              fontWeight: '900',
              fontSize: '1rem',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(230, 126, 34, 0.35)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            {userLang === 'id' ? 'Kembali ke Beranda' : userLang === 'en' ? 'Back to Home' : '홈 대시보드로 돌아가기'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      {/* 심플 헤더 히어로 (커스텀 일러스트 이미지 UI) */}
      <section className="ui-hero">
        <div style={{ textAlign: 'left' }}>
          <h2 style={{ margin: 0, color: 'var(--text-color)', fontWeight: '800', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={22} color="var(--primary-color)" /> {t('dict_title')}
          </h2>
          <p style={{ margin: '0.35rem 0 0.9rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('dict_subtitle')}
          </p>
          <button
            onClick={() => navigate('/words')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '6px',
              background: '#fff', border: '1px solid var(--border-color)', padding: '0.5rem 0.95rem',
              borderRadius: '10px', fontWeight: '700', fontSize: '0.84rem', color: 'var(--text-color)', cursor: 'pointer'
            }}
          >
            {t('dict_goto_my_words')} <ArrowRight size={15} />
          </button>
        </div>
        <img src="/images/dictionary-banner.jpg" alt="" className="ui-hero-img" />
      </section>

      {/* [관리자 전용] GitHub 무료 영구 DB(dict-data 브랜치) 자동 동기화 및 토큰 설정 바 */}
      {isAdmin && (
        <div style={{
          padding: '0.9rem 1.2rem',
          marginBottom: '1.2rem',
          borderRadius: '18px',
          background: cloudSyncStatus === 'error' ? '#fef2f2' : 'linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)',
          border: cloudSyncStatus === 'error' ? '1.5px solid #fecaca' : '1.5px solid #c7d2fe',
          boxShadow: '0 4px 12px rgba(99, 102, 241, 0.06)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.8rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.84rem', fontWeight: '800', color: cloudSyncStatus === 'error' ? '#dc2626' : '#3730a3' }}>
              {cloudSyncStatus === 'syncing' ? (
                <Loader2 size={16} className="spin" />
              ) : (
                <Cloud size={17} color={cloudSyncStatus === 'error' ? '#dc2626' : '#4f46e5'} />
              )}
              <span>
                [관리자 GitHub 무료 DB] {cloudSyncMsg || `전 기기 공유 ${cloudServerCount}개 · 재생성 시 자동 업로드`}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={() => { setTokenDraft(githubToken); setShowTokenInput(v => !v); }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '0.45rem 0.85rem', borderRadius: '12px',
                  border: githubToken ? '1.5px solid #a7f3d0' : '1.5px solid #fcd34d',
                  background: githubToken ? '#ecfdf5' : '#fffbeb',
                  color: githubToken ? '#047857' : '#b45309',
                  fontSize: '0.78rem', fontWeight: '800', cursor: 'pointer'
                }}
              >
                <KeyRound size={13} />
                {githubToken ? t('dict_token_connected') : t('dict_token_btn')}
              </button>
              <button
                onClick={() => syncDictionaryWithCloud(false)}
                disabled={cloudSyncStatus === 'syncing'}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '0.45rem 0.85rem', borderRadius: '10px',
                  border: '1px solid #c7d2fe', background: '#fff', color: '#4338ca',
                  fontSize: '0.78rem', fontWeight: '700', cursor: cloudSyncStatus === 'syncing' ? 'default' : 'pointer'
                }}
              >
                <RefreshCw size={13} className={cloudSyncStatus === 'syncing' ? 'spin' : ''} />
                {t('dict_cloud_refresh')}
              </button>
              <button
                onClick={() =>syncDictionaryWithCloud(true)}
                disabled={cloudSyncStatus === 'syncing' || Object.keys(dictOverrides).length === 0}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px',
                  padding: '0.45rem 0.95rem', borderRadius: '12px',
                  border: 'none',
                  background: Object.keys(dictOverrides).length === 0 ? '#cbd5e1' : 'linear-gradient(135deg, #4f46e5, #7c3aed)',
                  color: '#fff', fontSize: '0.78rem', fontWeight: '900',
                  cursor: (cloudSyncStatus === 'syncing' || Object.keys(dictOverrides).length === 0) ? 'default' : 'pointer',
                  boxShadow: '0 2px 8px rgba(79, 70, 229, 0.25)'
                }}
              >
                <CloudUpload size={14} />
                내 PC 보라색 단어 전체 업로드 ({Object.keys(dictOverrides).length}개)
              </button>
            </div>
          </div>

          {showTokenInput && (
            <div style={{
              marginTop: '0.85rem',
              paddingTop: '0.85rem',
              borderTop: '1px dashed #c7d2fe',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.5rem'
            }}>
              <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: '700', lineHeight: '1.5' }}>
                 관리자 브라우저에만 저장되는 GitHub 토큰(PAT, <code>repo</code>권한)을 1회 입력하시면,
                내 PC의 기존 보라색 재생성 단어와 앞으로 재생성하는 단어가 <code>dict-data</code>브랜치에 자동 업로드됩니다.{' '}
                <a
                  href="https://github.com/settings/tokens/new?scopes=repo&description=Inko-10K-Dict-Sync"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#4f46e5', textDecoration: 'underline', fontWeight: '900' }}
                >
                  GitHub 토큰 바로 발급하기 ↗
                </a>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  type="password"
                  value={tokenDraft}
                  onChange={(e) =>setTokenDraft(e.target.value)}
                  placeholder="ghp_... 또는 github_pat_... 토큰 붙여넣기"
                  style={{
                    flex: 1,
                    minWidth: '240px',
                    padding: '0.55rem 0.85rem',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.85rem',
                    outline: 'none'
                  }}
                />
                <button
                  onClick={handleSaveGitHubToken}
                  style={{
                    padding: '0.55rem 1.1rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#4f46e5',
                    color: '#fff',
                    fontWeight: '900',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  저장 및 즉시 동기화
                </button>
                <button
                  onClick={() =>setShowTokenInput(false)}
                  style={{
                    padding: '0.55rem 0.9rem',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#fff',
                    color: '#64748b',
                    fontWeight: '800',
                    fontSize: '0.82rem',
                    cursor: 'pointer'
                  }}
                >
                  닫기
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        {/* 사전 실시간 검색 바 */}
        <div style={{ background: '#fff', padding: '1.2rem 1.5rem', borderRadius: '25px', boxShadow: '0 8px 20px rgba(0,0,0,0.03)', border: '2px solid #e9ecef' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            <Search size={22} color="#f6b93b" />
            <input 
              type="text" 
              placeholder={t('dict_search_ph')} 
              value={offlineSearchQuery}
              onChange={(e) =>setOfflineSearchQuery(e.target.value)}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1.05rem', fontWeight: '600' }}
            />
            {offlineSearchQuery && (
              <button 
                onClick={() =>setOfflineSearchQuery('')} 
                style={{ background: '#f1f3f5', border: 'none', padding: '4px 10px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: '700', color: '#888' }}>
                {t('dict_search_reset')}
              </button>
            )}
          </div>

          {/* 검색 결과 리스트 */}
          {searchResults.length >0 && (
            <div style={{ marginTop: '1.2rem', borderTop: '1px solid #f1f3f5', paddingTop: '1rem', display: 'grid', gap: '0.8rem', maxHeight: '360px', overflowY: 'auto' }}>
              <div style={{ fontSize: '0.85rem', color: '#888', fontWeight: '700' }}>{t('dict_search_count', { count: searchResults.length })}</div>
              {searchResults.map(item => {
                const cleanKey = normalizeWord(item.word);
                const isAdded = existingWordMap.has(cleanKey);
                return (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.8rem 1rem', background: item.isAiRegenerated ? '#faf5ff' : '#fdfbf7', borderRadius: '15px', border: item.isAiRegenerated ? '1.5px solid #d8b4fe' : '1px solid #faeccb' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: '900', color: 'var(--nana-dark)', fontSize: '1.1rem' }}>{item.word}</span>
                        <span style={{ fontSize: '0.75rem', background: '#fff', padding: '2px 8px', borderRadius: '10px', border: '1px solid #ddd', color: '#666' }}>{item.pos}</span>
                        {item.isAiRegenerated && (
                          <span style={{ fontSize: '0.75rem', background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontWeight: '900' }}>
                            {t('dict_badge_regenerated')}
                          </span>
                        )}
                        {isAdded && <span style={{ fontSize: '0.75rem', background: '#e8f8f5', color: '#10ac84', padding: '2px 8px', borderRadius: '10px', fontWeight: '800' }}>{t('dict_badge_in_my_words')}</span>}
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#555', marginTop: '2px' }}>= {item.meaning}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <button 
                        onClick={(e) =>handleRegenerateSingle(item, e)}
                        style={{ 
                          display: 'flex', alignItems: 'center', gap: '4px', 
                          background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', 
                          color: '#fff', border: 'none', padding: '0.45rem 0.8rem', borderRadius: '15px', fontSize: '0.75rem', fontWeight: '800', 
                          cursor: 'pointer', boxShadow: '0 2px 6px rgba(108, 92, 231, 0.2)' 
                        }}
                        title={t('dict_btn_regen_short')}
                      >
                        <Sparkles size={13} /> {t('dict_btn_regen_short')}
                      </button>
                      <button 
                        onClick={() =>handleAddSingleOfflineWord(item)}
                        disabled={isAdded}
                        style={{ 
                          display: 'flex', alignItems: 'center', gap: '4px', 
                          background: isAdded ? '#e9ecef' : 'var(--primary-color)', 
                          color: isAdded ? '#999' : '#fff', 
                          border: 'none', padding: '0.45rem 0.8rem', borderRadius: '15px', fontSize: '0.75rem', fontWeight: '800', 
                          cursor: isAdded ? 'default' : 'pointer' 
                        }}
                      >
                        <BookmarkPlus size={13} /> {isAdded ? t('dict_btn_added') : t('dict_btn_add')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 심플한 12대 테마 & 세부 유닛 셀렉터 */}
        <div style={{ background: '#fff', padding: '1.1rem 1.25rem', borderRadius: '20px', boxShadow: '0 4px 16px rgba(0,0,0,0.03)', border: '1.5px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: '900', color: '#1e293b' }}>
               테마별 단어 분류 <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#94a3b8' }}>({categories.length}개 테마 · 총 {effectiveWords.length.toLocaleString()}단어)</span>
            </span>
          </div>

          {/* 1단계: 12대 테마 컴팩트 그리드 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: '0.45rem', marginBottom: '0.9rem' }}>
            {categories.map(cat => {
              const isSelected = selectedCatId === cat.id;
              const count = themeCounts[cat.id] || 0;
              return (
                <button
                  key={cat.id}
                  onClick={() => { setSelectedCatId(cat.id); setSelectedSubCatId(''); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    padding: '0.55rem 0.75rem',
                    borderRadius: '11px',
                    cursor: 'pointer',
                    border: isSelected ? '1.5px solid #f59e0b' : '1px solid #e2e8f0',
                    background: isSelected ? '#fffbeb' : '#f8fafc',
                    textAlign: 'left',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: '800',
                      color: isSelected ? '#92400e' : '#64748b',
                      background: isSelected ? '#fde68a' : '#e2e8f0',
                      padding: '1px 5px',
                      borderRadius: '5px',
                      flexShrink: 0
                    }}>
                      {cat.num || ''}
                    </span>
                    <span style={{
                      fontWeight: isSelected ? '800' : '600',
                      color: isSelected ? '#92400e' : '#334155',
                      fontSize: '0.82rem',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {getCategoryDisplayName(cat, userLang)}
                    </span>
                  </div>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    color: isSelected ? '#b45309' : '#94a3b8',
                    background: isSelected ? '#fef3c7' : '#fff',
                    padding: '1px 6px',
                    borderRadius: '8px',
                    flexShrink: 0
                  }}>
                    {count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2단계: 선택된 테마의 세부 유닛 심플 필터 바 */}
          {selectedCategory && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.4rem',
              padding: '0.7rem 0.85rem',
              borderRadius: '12px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              marginBottom: '0.9rem'
            }}>
              <button
                onClick={() =>setSelectedSubCatId('')}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  background: selectedSubCatId === '' ? '#1e293b' : '#fff',
                  color: selectedSubCatId === '' ? '#fff' : '#475569',
                  border: selectedSubCatId === '' ? '1px solid #1e293b' : '1px solid #cbd5e1'
                }}
              >
                전체 ({(themeCounts[selectedCategory.id] || 0).toLocaleString()})
              </button>
              {selectedCategory.subcategories.map(sub => {
                const isSubSelected = selectedSubCatId === sub.id;
                const sCount = subCounts[`${selectedCategory.id}:${sub.id}`] || 0;
                return (
                  <button
                    key={sub.id}
                    onClick={() =>setSelectedSubCatId(sub.id)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      background: isSubSelected ? '#f59e0b' : '#fff',
                      color: isSubSelected ? '#fff' : '#475569',
                      border: isSubSelected ? '1px solid #f59e0b' : '1px solid #cbd5e1'
                    }}
                  >
                    {getSubcategoryDisplayName(sub, userLang)} <span style={{ opacity: 0.75, fontSize: '0.72rem' }}>({sCount})</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* 빠른 일괄 자동 추출 컨트롤 바 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '1rem 1.2rem', background: '#f8f9fa', borderRadius: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <span style={{ fontWeight: '800', color: '#444', fontSize: '0.95rem' }}>{t('dict_random_extract_label')}</span>
              <select 
                value={offlineCount} 
                onChange={(e) =>setOfflineCount(Number(e.target.value))}
                style={{ padding: '0.5rem 0.8rem', borderRadius: '12px', border: '2px solid #ddd', fontSize: '0.95rem', fontWeight: '800', outline: 'none' }}
              >
                <option value={5}>5</option>
                <option value={10}>10 ⭐</option>
                <option value={15}>15</option>
                <option value={20}>20</option>
                <option value={30}>30 (MAX)</option>
              </select>
            </div>

            <button
              onClick={handleOfflineGenerate}
              disabled={offlineAdding}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '0.8rem 1.5rem', background: 'var(--primary-color)', color: '#fff', border: 'none', borderRadius: '25px', fontSize: '0.95rem', fontWeight: '900', cursor: 'pointer',
                boxShadow: '0 4px 0 #e67e22', transition: 'transform 0.1s ease'
              }}
            >
              <CheckCircle2 size={18} /> {offlineAdding ? t('dict_adding_loading') : t('dict_auto_add_btn', { count: offlineCount })}
            </button>
          </div>
        </div>

        {/* 1만 단어 목록 리스트 뷰어 */}
        <div style={{ background: '#fff', padding: '1.8rem', borderRadius: '30px', boxShadow: '0 8px 20px rgba(0,0,0,0.03)', border: '2px solid #e9ecef' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '900', color: 'var(--nana-dark)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={20} color="#f6b93b" /> 
                {t('dict_list_title', { name: getCategoryDisplayName(selectedCategory, userLang), count: currentCategoryWords.length })}
              </h3>
              <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: '#888' }}>
                {t('dict_list_desc')}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button
                onClick={handleExportCurrentCategoryCSV}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '0.55rem 1rem', background: '#f0fdf4', border: '1.5px solid #86efac', 
                  borderRadius: '18px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '800', color: '#166534',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
                }}
              >
                <FileDown size={16} /> {t('dict_export_cat_btn', { count: currentCategoryWords.length })}
              </button>

              <button
                onClick={toggleSelectAllCategoryWords}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  padding: '0.55rem 1rem', background: '#fff', border: '2px solid #ddd', borderRadius: '18px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '800', color: '#555'
                }}
              >
                {selectedOfflineIds.size === currentCategoryWords.length && currentCategoryWords.length >0 ? (
                  <CheckSquare size={16} color="var(--primary-color)" />
                ) : (
                  <Square size={16} color="#aaa" />
                )}
                {t('list_all_select')} ({selectedOfflineIds.size}/{currentCategoryWords.length})
              </button>

              {selectedOfflineIds.size >0 && (
                <>
                  <button
                    disabled={isRegenerating}
                    onClick={handleRegenerateSelected}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '0.55rem 1.2rem', background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', color: '#fff', 
                      border: 'none', borderRadius: '18px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '900',
                      boxShadow: '0 3px 10px rgba(108, 92, 231, 0.3)'
                    }}
                  >
                    <Sparkles size={16} /> {t('dict_regen_selected_btn', { count: selectedOfflineIds.size })}
                  </button>

                  <button
                    onClick={handleAddSelectedOfflineWords}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      padding: '0.55rem 1.2rem', background: '#10ac84', color: '#fff', border: 'none', borderRadius: '18px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '900',
                      boxShadow: '0 3px 0 #009677'
                    }}
                  >
                    <BookmarkPlus size={16} /> {t('dict_add_selected_btn', { count: selectedOfflineIds.size })}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 단어 목록 아코디언 리스트 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {currentCategoryWords.map((item, index) => {
              const isExpanded = expandedOfflineId === item.id;
              const cleanKey = normalizeWord(item.word);
              const isAlreadyInDb = existingWordMap.has(cleanKey);
              const isChecked = selectedOfflineIds.has(item.id);

              return (
                <div
                  key={item.id}
                  style={{
                    background: item.isAiRegenerated ? '#fbf8ff' : (isExpanded ? '#fffdf7' : '#fff'),
                    border: item.isAiRegenerated ? (isExpanded ? '2.5px solid #a855f7' : '1.5px solid #d8b4fe') : (isExpanded ? '2px solid #feca57' : '1.5px solid #eee'),
                    borderRadius: '20px',
                    overflow: 'hidden',
                    transition: 'all 0.2s ease',
                    boxShadow: item.isAiRegenerated ? '0 4px 15px rgba(168, 85, 247, 0.12)' : (isExpanded ? '0 6px 15px rgba(254, 202, 87, 0.15)' : '0 2px 6px rgba(0,0,0,0.02)')
                  }}
                >
                  {/* 카드 요약 헤더 */}
                  <div 
                    onClick={() =>setExpandedOfflineId(isExpanded ? null : item.id)}
                    style={{ 
                      padding: '1rem 1.2rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between', 
                      cursor: 'pointer',
                      gap: '0.8rem'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flex: 1, minWidth: 0 }}>
                      <div 
                        onClick={(e) => { e.stopPropagation(); toggleSelectOfflineWord(item.id); }}
                        style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      >
                        {isChecked ? <CheckSquare size={22} color="var(--primary-color)" /> : <Square size={22} color="#ccc" />}
                      </div>

                      <span style={{ fontSize: '0.85rem', fontWeight: '800', color: '#bbb', width: '28px' }}>
                        {index + 1}
                      </span>

                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: '900', fontSize: '1.15rem', color: item.isAiRegenerated ? '#6b21a8' : 'var(--nana-dark)' }}>
                            {item.word}
                          </span>
                          <span style={{ fontSize: '0.75rem', background: '#f1f3f5', padding: '2px 8px', borderRadius: '8px', color: '#666', fontWeight: '800' }}>
                            {item.pos}
                          </span>
                          {item.isAiRegenerated && (
                            <span style={{ 
                              fontSize: '0.75rem', 
                              background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', 
                              color: '#fff', 
                              padding: '2px 8px', 
                              borderRadius: '8px', 
                              fontWeight: '900',
                              boxShadow: '0 2px 5px rgba(108, 92, 231, 0.25)'
                            }}>
                              {t('dict_badge_regenerated')}
                            </span>
                          )}
                          {isAlreadyInDb && (
                            <span style={{ fontSize: '0.7rem', background: '#e8f8f5', color: '#10ac84', padding: '2px 8px', borderRadius: '8px', fontWeight: '900' }}>
                              {t('dict_badge_in_my_words')}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.95rem', color: '#555', fontWeight: '700', marginTop: '2px' }}>
                          = {item.meaning}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <button
                        onClick={(e) => { e.stopPropagation(); playAudio(item.word, studyLang); }}
                        style={{ background: '#f0f7ff', border: 'none', borderRadius: '50%', color: '#1976d2', padding: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                      >
                        <Volume2 size={18} />
                      </button>

                      <button
                        onClick={(e) =>handleRegenerateSingle(item, e)}
                        disabled={isRegenerating}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)',
                          color: '#fff',
                          border: 'none', padding: '0.5rem 0.9rem', borderRadius: '15px', fontSize: '0.8rem', fontWeight: '900',
                          cursor: isRegenerating ? 'default' : 'pointer',
                          boxShadow: '0 2px 6px rgba(108, 92, 231, 0.25)'
                        }}
                      >
                        <Sparkles size={14} /> {t('dict_btn_regen_short')}
                      </button>

                      <button
                        onClick={(e) => { e.stopPropagation(); handleAddSingleOfflineWord(item); }}
                        disabled={isAlreadyInDb}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          background: isAlreadyInDb ? '#f1f3f5' : 'var(--primary-color)',
                          color: isAlreadyInDb ? '#aaa' : '#fff',
                          border: 'none', padding: '0.5rem 0.9rem', borderRadius: '15px', fontSize: '0.8rem', fontWeight: '800',
                          cursor: isAlreadyInDb ? 'default' : 'pointer',
                          boxShadow: isAlreadyInDb ? 'none' : '0 3px 0 #e67e22'
                        }}
                      >
                        <BookmarkPlus size={14} /> {isAlreadyInDb ? t('dict_btn_added') : t('dict_btn_add_short')}
                      </button>

                      <div style={{ color: '#aaa', padding: '4px' }}>
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* 아코디언 펼침 상세 내용 (재생성된 최신 필드가 즉시 렌더링됨) */}
                  {isExpanded && (
                    <div style={{ padding: '1.4rem 1.6rem', borderTop: item.isAiRegenerated ? '1px solid #e9d5ff' : '1px solid #faeccb', background: '#fff', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.4rem' }}>
                      {/* 스타 강사의 시크릿 노트 */}
                      <div style={{ background: item.isAiRegenerated ? '#faf5ff' : '#fdfbf7', padding: '1.2rem', borderRadius: '18px', border: item.isAiRegenerated ? '1.5px solid #c084fc' : '1.5px solid #feca57', display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.85rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: item.isAiRegenerated ? '#a855f7' : '#feca57', color: '#fff', padding: '2px 8px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: '900' }}>
                            {item.isAiRegenerated ? t('dict_ai_secret_note') : t('list_teacher_secret_note')}
                          </div>
                          {item.isAiRegenerated && (
                            <button 
                              onClick={(e) =>handleResetOverride(item, e)}
                              style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: '0.75rem', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '2px' }}
                            >
                              <RotateCcw size={12} /> {t('dict_btn_restore_orig')}
                            </button>
                          )}
                        </div>

                        {item.root && <div><b style={{ color: '#27ae60' }}>{t('label_root')}:</b> <span style={{ fontWeight: '800', color: '#2d3436' }}>{item.root}</span></div>}
                        {item.grammar_rule && <div><b style={{ color: '#c0392b' }}>{t('label_grammar')}:</b> {item.grammar_rule}</div>}
                        {item.synonym && <div><b style={{ color: '#00b894' }}>{t('label_synonym')}:</b> {item.synonym}</div>}
                        {item.antonym && <div><b style={{ color: '#d63031' }}>{t('label_antonym')}:</b> {item.antonym}</div>}
                        {item.context && <div><b style={{ color: '#2980b9' }}>{t('label_context')}:</b> {item.context}</div>}
                        {item.caution && (
                          <div style={{ background: '#fff5f5', padding: '0.6rem', borderRadius: '10px', borderLeft: '3px solid #ff7675' }}>
                            <b style={{ color: '#d63031' }}>{t('label_caution')}:</b> {item.caution}
                          </div>
                        )}
                        {item.related && (
                          <div style={{ background: '#f0faff', padding: '0.6rem', borderRadius: '10px', borderLeft: '3px solid #4facfe' }}>
                            <b style={{ color: '#0984e3' }}>{t('list_teacher_tip')}</b> {item.related}
                          </div>
                        )}
                      </div>

                      {/* 격식체 / 구어체 예문 영역 */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                        {item.example_formal && (
                          <div style={{ background: '#fdfcfe', padding: '1rem', borderRadius: '16px', border: '1px solid #eee' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
                              <span style={{ color: '#2c3e50', fontWeight: '900', fontSize: '0.8rem', minWidth: '55px' }}>{t('label_formal')}</span>
                              <div style={{ flex: 1, fontSize: '0.9rem', color: '#333', lineHeight: '1.4' }}>
                                <InteractiveSentence sentence={item.example_formal} wordBreakdown={item.word_breakdown} breakdown={item.word_breakdown} />
                              </div>
                              <button onClick={() =>playAudio(item.example_formal, studyLang)} style={{ color: '#777', border: 'none', background: 'none', cursor: 'pointer' }}>
                                <Volume2 size={16} />
                              </button>
                            </div>
                            <p style={{ margin: '0 0 0 3.8rem', fontSize: '0.8rem', color: '#888', fontWeight: '600' }}>{item.example_formal_kr}</p>
                          </div>
                        )}

                        {item.example_casual && (
                          <div style={{ background: '#fff9f0', padding: '1rem', borderRadius: '16px', border: '1px solid #fff3e0' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.4rem' }}>
                              <span style={{ color: '#d35400', fontWeight: '900', fontSize: '0.8rem', minWidth: '55px' }}>{t('label_casual')}</span>
                              <div style={{ flex: 1, fontSize: '0.9rem', color: '#333', lineHeight: '1.4' }}>
                                <InteractiveSentence sentence={item.example_casual} wordBreakdown={item.word_breakdown} breakdown={item.word_breakdown} />
                              </div>
                              <button onClick={() =>playAudio(item.example_casual, studyLang)} style={{ color: '#777', border: 'none', background: 'none', cursor: 'pointer' }}>
                                <Volume2 size={16} />
                              </button>
                            </div>
                            <p style={{ margin: '0 0 0 3.8rem', fontSize: '0.8rem', color: '#888', fontWeight: '600' }}>{item.example_casual_kr}</p>
                          </div>
                        )}

                        {/* 카드 하단 액션 버튼 */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.8rem', marginTop: 'auto', paddingTop: '0.8rem' }}>
                          <button
                            onClick={(e) =>handleRegenerateSingle(item, e)}
                            disabled={isRegenerating}
                            style={{
                              display: 'flex', alignItems: 'center', gap: '6px',
                              background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)', color: '#fff',
                              border: 'none', padding: '0.55rem 1.1rem', borderRadius: '18px', fontSize: '0.85rem', fontWeight: '900',
                              cursor: isRegenerating ? 'default' : 'pointer',
                              boxShadow: '0 3px 8px rgba(108, 92, 231, 0.25)'
                            }}
                          >
                            <Sparkles size={15} /> {t('btn_regenerate_single')}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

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
              <Loader2 size={36} style={{ animation: 'spin 1.5s linear infinite' }} />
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

export default Dictionary;
