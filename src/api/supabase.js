import { createClient } from '@supabase/supabase-js';

// 환경 변수에서 Supabase 설정 가져오기
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// 클라이언트 초기화 (설정값이 없을 경우 null 반환하여 에러 방지)
export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * [IP 주소 가져오기]
 */
const getClientIp = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);
    
    // 1. 메인 엔진: ipify (IPv4/IPv6 공용)
    try {
      const res = await fetch('https://api64.ipify.org?format=json', { signal: controller.signal });
      const data = await res.json();
      if (data.ip && !data.ip.startsWith('0.0.0.0')) {
        clearTimeout(timeoutId);
        return data.ip;
      }
    } catch (e) { /* ignore */ }

    // 2. 백업 엔진 1: Cloudflare trace (도메인 기반이 더 안정적임)
    try {
      const cfRes = await fetch('https://www.cloudflare.com/cdn-cgi/trace', { signal: controller.signal });
      if (cfRes.ok) {
        const text = await cfRes.text();
        const ipLine = text.split('\n').find(line => line.startsWith('ip='));
        if (ipLine) {
          clearTimeout(timeoutId);
          return ipLine.split('=')[1];
        }
      }
    } catch (e) { /* ignore */ }

    // 3. 백업 엔진 2: jsonip.com
    try {
      const res = await fetch('https://jsonip.com', { signal: controller.signal });
      const data = await res.json();
      if (data.ip) {
        clearTimeout(timeoutId);
        return data.ip;
      }
    } catch (e) { /* ignore */ }

    clearTimeout(timeoutId);
    return 'unknown';
  } catch (err) {
    return 'unknown';
  }
};

/**
 * [사용량 로그 전송]
 * @param {Object} data { user_id, email, tokens_used, cost_usd, topic }
 */
export const logUsage = async (data) => {
  if (!supabase) return;
  try {
    const ip = await getClientIp();
    const { error } = await supabase
      .from('usage_logs')
      .insert([
        { 
          user_id: data.user_id || 'anonymous',
          email: data.email || null,
          tokens_used: data.tokens_used || 0,
          cost_usd: data.cost_usd || 0,
          topic: data.topic || 'unknown',
          ip: ip
        }
      ]);
    if (error) console.error('Supabase Usage Log Error:', error);
  } catch (err) {
    console.error('Supabase Usage Log Exception:', err);
  }
};

/**
 * [접속 로그 전송]
 * @param {string} userId 익명 사용자 ID
 * @param {string} email 사용자 이메일 (있을 경우)
 */
export const logAccess = async (userId, email = null) => {
  if (!supabase) return;
  try {
    const ip = await getClientIp();
    const { error } = await supabase
      .from('access_logs')
      .insert([
        { 
          user_id: userId || 'anonymous',
          email: email,
          user_agent: navigator.userAgent,
          ip: ip
        }
      ]);
    if (error) console.error('Supabase Access Log Error:', error);
  } catch (err) {
    console.error('Supabase Access Log Exception:', err);
  }
};

/**
 * [특정 테이블 로그 전체 삭제]
 * @param {string} tableName 삭제할 테이블 명
 */
export const deleteLogs = async (tableName) => {
    if (!supabase) return { error: 'Supabase Not Connected' };
    try {
        // Supabase에서 전체 행 삭제를 위해 필터 명시 (id가 null 아님)
        const { error } = await supabase
            .from(tableName)
            .delete()
            .neq('id', '00000000-0000-0000-0000-000000000000'); // UUID 대상 모든 행 선택용 트릭
        
        if (error) throw error;
        return { success: true };
    } catch (err) {
        console.error(`Delete Logs (${tableName}) Error:`, err);
        return { error: err.message };
    }
};

/**
 * [공유 단어 데이터베이스 조회]
 * @param {string} topic 검색 주제
 * @param {string} userLang 사용자 모국어 (기본 'ko')
 * @param {string} studyLang 학습 언어 (기본 'id')
 */
export const fetchSharedWords = async (topic, userLang = 'ko', studyLang = 'id') => {
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('shared_words')
      .select('*')
      .eq('topic', topic)
      .eq('study_lang', studyLang)
      .eq('user_lang', userLang);
    
    if (error) {
      console.error('Supabase Shared Words Fetch Error:', error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error('Supabase Shared Words Fetch Exception:', err);
    return [];
  }
};

/**
 * [공유 단어 데이터베이스에 저장]
 * @param {Array} words 저장할 단어 배열
 */
export const saveSharedWords = async (words) => {
  if (!supabase || !words || words.length === 0) return;
  try {
    const { error } = await supabase
      .from('shared_words')
      .upsert(words, { onConflict: 'word, user_lang, study_lang' });
    
    if (error) console.error('Supabase Shared Words Save Error:', error);
  } catch (err) {
    console.error('Supabase Shared Words Save Exception:', err);
  }
};

// =========================================================================
// [1만 단어 사전 AI 정밀 재생성 클라우드 자동 동기화 (관리자 업로드 / 전 기기 자동 반영)]
// =========================================================================
export const DICT_SYNC_TOPIC_PREFIX = '__DICT10K__:';

const normalizeDictSyncKey = (str) => (str || '').split('[[')[0].trim().toLowerCase();

const formatSupabaseNetworkError = (rawErr) => {
  const msg = typeof rawErr === 'string' ? rawErr : (rawErr?.message || '');
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('fetch')) {
    let host = '';
    try {
      host = supabaseUrl ? new URL(supabaseUrl).host : '';
    } catch {
      host = supabaseUrl || '';
    }
    return `Supabase 서버(${host || '미설정'})에 연결할 수 없습니다. 무료 플랜 일시 중지(Paused) 상태일 수 있으니 supabase.com 대시보드에서 'Restore project'를 확인해주세요.`;
  }
  return msg || 'Supabase 통신 오류';
};

/**
 * shared_words 테이블 스키마에 정확히 맞는 컬럼만 정제 (알 수 없는 컬럼 오류 원천 차단)
 */
const sanitizeDictWordForSupabase = (w, userLang = 'ko', studyLang = 'id') => {
  const cleanWord = (w.word || '').split('[[')[0].trim();
  if (!cleanWord) return null;

  const catTag = (w.category_id && String(w.category_id).trim()) || 'all';
  return {
    word: cleanWord,
    meaning: w.meaning || '',
    pos: w.pos || '',
    root: studyLang === 'id' ? (w.root || '') : '',
    example_formal: w.example_formal || '',
    example_formal_kr: w.example_formal_kr || '',
    example_casual: w.example_casual || '',
    example_casual_kr: w.example_casual_kr || '',
    antonym: w.antonym || '',
    synonym: w.synonym || '',
    context: w.context || '',
    caution: w.caution || '',
    related: w.related || '',
    grammar_rule: w.grammar_rule || '',
    word_breakdown: Array.isArray(w.word_breakdown) ? w.word_breakdown : [],
    topic: `${DICT_SYNC_TOPIC_PREFIX}${catTag}`,
    user_lang: w.user_lang || userLang,
    study_lang: w.study_lang || studyLang
  };
};

/**
 * [관리자 전용] 1만 단어장 AI 정밀 재생성 단어를 Supabase에 배치 업로드(upsert)
 */
export const uploadDictOverridesToSupabase = async (wordsArray, userLang = 'ko', studyLang = 'id') => {
  if (!supabase) return { success: false, uploadedCount: 0, error: 'Supabase가 설정되지 않았습니다.' };
  if (!Array.isArray(wordsArray) || wordsArray.length === 0) {
    return { success: true, uploadedCount: 0 };
  }

  try {
    // 단어별 중복 제거 후 스키마 정제
    const dedupMap = new Map();
    wordsArray.forEach((w) => {
      if (!w || !w.word) return;
      const sanitized = sanitizeDictWordForSupabase(w, userLang, studyLang);
      if (sanitized) {
        dedupMap.set(normalizeDictSyncKey(sanitized.word), sanitized);
      }
    });

    const payload = Array.from(dedupMap.values());
    if (payload.length === 0) return { success: true, uploadedCount: 0 };

    const BATCH_SIZE = 50;
    let uploadedCount = 0;

    for (let i = 0; i < payload.length; i += BATCH_SIZE) {
      const batch = payload.slice(i, i + BATCH_SIZE);
      const { error } = await supabase
        .from('shared_words')
        .upsert(batch, { onConflict: 'word, user_lang, study_lang' });

      if (error) {
        console.error('Supabase Dict Override Upsert Error:', error);
        return { success: false, uploadedCount, error: formatSupabaseNetworkError(error) };
      }
      uploadedCount += batch.length;
    }

    return { success: true, uploadedCount };
  } catch (err) {
    console.error('Supabase Dict Override Upsert Exception:', err);
    return { success: false, uploadedCount: 0, error: formatSupabaseNetworkError(err) };
  }
};

/**
 * [전 기기 공용] Supabase에 업로드된 1만 단어장 AI 정밀 재생성 단어 전체 조회 (페이지네이션 지원)
 */
export const fetchDictOverridesFromSupabase = async (userLang = 'ko', studyLang = 'id') => {
  if (!supabase) return { success: false, overridesMap: {}, count: 0, error: 'Supabase 미연결' };

  try {
    const PAGE_SIZE = 1000;
    let from = 0;
    let allRows = [];

    while (true) {
      const { data, error } = await supabase
        .from('shared_words')
        .select('*')
        .like('topic', `${DICT_SYNC_TOPIC_PREFIX}%`)
        .eq('user_lang', userLang)
        .eq('study_lang', studyLang)
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error('Supabase Dict Override Fetch Error:', error);
        return { success: false, overridesMap: {}, count: 0, error: formatSupabaseNetworkError(error) };
      }

      if (!data || data.length === 0) break;
      allRows = allRows.concat(data);
      if (data.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }

    const overridesMap = {};
    allRows.forEach((row) => {
      const key = normalizeDictSyncKey(row.word);
      if (!key) return;
      const rawCat = (row.topic || '').replace(DICT_SYNC_TOPIC_PREFIX, '').trim();
      overridesMap[key] = {
        word: row.word,
        meaning: row.meaning || '',
        pos: row.pos || '',
        root: row.root || '',
        example_formal: row.example_formal || '',
        example_formal_kr: row.example_formal_kr || '',
        example_casual: row.example_casual || '',
        example_casual_kr: row.example_casual_kr || '',
        antonym: row.antonym || '',
        synonym: row.synonym || '',
        context: row.context || '',
        caution: row.caution || '',
        related: row.related || '',
        grammar_rule: row.grammar_rule || '',
        word_breakdown: Array.isArray(row.word_breakdown) ? row.word_breakdown : [],
        user_lang: row.user_lang || userLang,
        study_lang: row.study_lang || studyLang,
        ...(rawCat && rawCat !== 'all' ? { category_id: rawCat } : {}),
        isAiRegenerated: true,
        syncedFromCloud: true,
        regeneratedAt: row.created_at || new Date().toISOString()
      };
    });

    return { success: true, overridesMap, count: Object.keys(overridesMap).length };
  } catch (err) {
    console.error('Supabase Dict Override Fetch Exception:', err);
    return { success: false, overridesMap: {}, count: 0, error: formatSupabaseNetworkError(err) };
  }
};

/**
 * [관리자 전용] 1만 단어장 재생성 원복 시 Supabase에서도 해당 오버라이드 삭제
 */
export const deleteDictOverrideFromSupabase = async (word, userLang = 'ko', studyLang = 'id') => {
  if (!supabase || !word) return { success: false };
  try {
    const cleanWord = (word || '').split('[[')[0].trim();
    const { error } = await supabase
      .from('shared_words')
      .delete()
      .eq('word', cleanWord)
      .eq('user_lang', userLang)
      .eq('study_lang', studyLang)
      .like('topic', `${DICT_SYNC_TOPIC_PREFIX}%`);

    if (error) {
      console.error('Supabase Dict Override Delete Error:', error);
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err) {
    console.error('Supabase Dict Override Delete Exception:', err);
    return { success: false, error: err.message };
  }
};
