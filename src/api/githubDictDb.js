/**
 * Inko Nana Pro — 1만 단어장 무료 영구 클라우드 DB (GitHub `dict-data` 브랜치 기반)
 *
 * - 유료 DB / 무료 플랜 일시 중지(Paused) 걱정 없이 100% 영구 무료 운영
 * - 읽기(전 기기 공용): 토큰/로그인 없이 GitHub Raw에서 즉시 조회
 * - 쓰기(관리자 전용): 관리자 브라우저에 1회 저장한 GitHub PAT로 자동 커밋 업로드
 * - vercel.json에서 dict-data 브랜치 배포를 비활성화하여 불필요한 Vercel 재빌드 없음
 */

export const GITHUB_OWNER = 'huny2069';
export const GITHUB_REPO = 'indo-word-app';
export const GITHUB_DICT_BRANCH = 'dict-data';
export const GITHUB_DICT_FILE = 'dict_overrides.json';
export const GITHUB_TOKEN_STORAGE_KEY = 'inko_github_dict_token';

const normalizeKey = (str) => (str || '').split('[[')[0].trim().toLowerCase();

/**
 * 대용량 UTF-8 문자열(한국어/이모지 포함)을 안전하게 Base64로 인코딩
 */
const utf8ToBase64 = (str) => {
  const bytes = new TextEncoder().encode(str);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
};

/**
 * Base64 문자열을 UTF-8 문자열로 안전하게 디코딩
 */
const base64ToUtf8 = (b64) => {
  const clean = (b64 || '').replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
};

/**
 * 업로드 전 불필요한 임시 메타데이터(_usageMetadata 등)만 제거하고 학습 데이터는 100% 보존
 */
const sanitizeOverrideEntry = (entry) => {
  if (!entry || typeof entry !== 'object' || !entry.word) return null;
  const { _usageMetadata, _modelUsed, ...rest } = entry;
  return {
    ...rest,
    word: String(entry.word).trim(),
    isAiRegenerated: entry.isAiRegenerated !== false,
    regeneratedAt: entry.regeneratedAt || new Date().toISOString()
  };
};

export const getSavedGitHubToken = () => {
  try {
    return (localStorage.getItem(GITHUB_TOKEN_STORAGE_KEY) || '').trim();
  } catch {
    return '';
  }
};

export const saveGitHubToken = (token) => {
  try {
    const clean = (token || '').trim();
    if (clean) {
      localStorage.setItem(GITHUB_TOKEN_STORAGE_KEY, clean);
    } else {
      localStorage.removeItem(GITHUB_TOKEN_STORAGE_KEY);
    }
  } catch {}
};

/**
 * GitHub API로 dict_overrides.json의 현재 내용 + SHA 조회 (CDN 지연 없음)
 */
const fetchFileMetaViaApi = async (token) => {
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_DICT_FILE}?ref=${GITHUB_DICT_BRANCH}&t=${Date.now()}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(apiUrl, { headers, cache: 'no-store' });
  if (res.status === 404) {
    return { exists: false, sha: null, data: {} };
  }
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    if (res.status === 401) {
      throw new Error('GitHub 토큰이 유효하지 않거나 만료되었습니다. 토큰을 다시 확인해주세요.');
    }
    if (res.status === 403) {
      throw new Error('GitHub 토큰에 저장소 쓰기 권한(Contents: Read and write 또는 repo)이 없습니다.');
    }
    throw new Error(errBody.message || `GitHub API 오류 (${res.status})`);
  }

  const json = await res.json();
  let parsed = {};
  if (json.content) {
    try {
      parsed = JSON.parse(base64ToUtf8(json.content));
    } catch {
      parsed = {};
    }
  } else if (json.download_url) {
    // 파일이 1MB 이상이면 GitHub Contents API가 content 대신 download_url 제공
    const rawRes = await fetch(`${json.download_url}?t=${Date.now()}`, { cache: 'no-store' });
    if (rawRes.ok) {
      parsed = await rawRes.json().catch(() => ({}));
    }
  }

  return {
    exists: true,
    sha: json.sha || null,
    data: (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {}
  };
};

/**
 * [전 기기 공용] GitHub dict-data 브랜치에서 최신 AI 재생성 단어 목록 조회
 * - 토큰이 있는 관리자는 GitHub API로 즉시 조회(CDN 지연 0초)
 * - 일반 기기/비토큰 환경은 GitHub Raw URL로 무인증 무료 조회
 */
export const fetchDictOverridesFromGitHub = async (token = '') => {
  try {
    const cleanToken = (token || '').trim();
    if (cleanToken) {
      try {
        const meta = await fetchFileMetaViaApi(cleanToken);
        return {
          success: true,
          overridesMap: meta.data || {},
          count: Object.keys(meta.data || {}).length,
          source: 'github-api'
        };
      } catch (apiErr) {
        // 토큰 만료 등의 경우에도 읽기는 Raw URL로 폴백 시도
        console.warn('[GitHub DB] API 조회 실패, Raw 폴백 시도:', apiErr.message);
      }
    }

    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_DICT_BRANCH}/${GITHUB_DICT_FILE}?t=${Date.now()}`;
    const res = await fetch(rawUrl, { cache: 'no-store' });
    if (res.status === 404) {
      return { success: true, overridesMap: {}, count: 0, source: 'github-raw' };
    }
    if (!res.ok) {
      throw new Error(`GitHub 데이터 조회 실패 (${res.status})`);
    }
    const parsed = await res.json().catch(() => ({}));
    const map = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
    return {
      success: true,
      overridesMap: map,
      count: Object.keys(map).length,
      source: 'github-raw'
    };
  } catch (err) {
    console.error('fetchDictOverridesFromGitHub Error:', err);
    return {
      success: false,
      overridesMap: {},
      count: 0,
      error: err.message || 'GitHub 서버 연결 실패'
    };
  }
};

/**
 * [관리자 전용] 재생성된 단어들을 GitHub `dict-data` 브랜치에 자동 병합 업로드
 * @param {Object|Array} overridesInput - { key: wordObj } 맵 또는 wordObj 배열
 * @param {string} token - 관리자 GitHub PAT
 * @param {string} commitMsg - 커밋 메시지
 */
export const uploadDictOverridesToGitHub = async (overridesInput, token, commitMsg = '') => {
  const cleanToken = (token || '').trim();
  if (!cleanToken) {
    return { success: false, uploadedCount: 0, totalCount: 0, error: '관리자 GitHub 토큰이 설정되지 않았습니다.' };
  }

  try {
    // 1. 기존 원격 데이터 및 SHA 확보 (다른 기기에서 올린 단어 유실 방지)
    const meta = await fetchFileMetaViaApi(cleanToken);
    const merged = { ...(meta.data || {}) };

    // 2. 새 데이터 병합
    const entries = Array.isArray(overridesInput)
      ? overridesInput
      : Object.values(overridesInput || {});

    let addedOrUpdatedCount = 0;
    entries.forEach((raw) => {
      const cleanEntry = sanitizeOverrideEntry(raw);
      if (!cleanEntry) return;
      const key = normalizeKey(cleanEntry.word);
      if (!key) return;
      merged[key] = cleanEntry;
      addedOrUpdatedCount++;
    });

    if (addedOrUpdatedCount === 0) {
      return { success: true, uploadedCount: 0, totalCount: Object.keys(merged).length };
    }

    // 3. GitHub Contents API로 PUT 업로드
    const jsonString = JSON.stringify(merged, null, 2);
    const putUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_DICT_FILE}`;
    const body = {
      message: commitMsg || `sync: 1만 단어장 AI 정밀 재생성 단어 ${addedOrUpdatedCount}개 동기화 (총 ${Object.keys(merged).length}개)`,
      content: utf8ToBase64(jsonString),
      branch: GITHUB_DICT_BRANCH
    };
    if (meta.sha) {
      body.sha = meta.sha;
    }

    const putRes = await fetch(putUrl, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify(body)
    });

    if (!putRes.ok) {
      const errBody = await putRes.json().catch(() => ({}));
      if (putRes.status === 401) {
        throw new Error('GitHub 토큰이 유효하지 않거나 만료되었습니다.');
      }
      if (putRes.status === 403) {
        throw new Error('GitHub 토큰에 저장소 쓰기 권한(Contents: Read and write 또는 repo)이 없습니다.');
      }
      if (putRes.status === 409) {
        throw new Error('동시 수정 충돌이 발생했습니다. 잠시 후 다시 시도해주세요.');
      }
      throw new Error(errBody.message || `GitHub 업로드 오류 (${putRes.status})`);
    }

    return {
      success: true,
      uploadedCount: addedOrUpdatedCount,
      totalCount: Object.keys(merged).length,
      mergedMap: merged
    };
  } catch (err) {
    console.error('uploadDictOverridesToGitHub Error:', err);
    return {
      success: false,
      uploadedCount: 0,
      totalCount: 0,
      error: err.message || 'GitHub 업로드 실패'
    };
  }
};

/**
 * [관리자 전용] 특정 단어를 원본으로 복원할 때 GitHub `dict-data`에서도 제거
 */
export const deleteDictOverrideFromGitHub = async (word, token) => {
  const cleanToken = (token || '').trim();
  if (!cleanToken || !word) return { success: false };

  try {
    const meta = await fetchFileMetaViaApi(cleanToken);
    const key = normalizeKey(word);
    if (!meta.exists || !meta.data[key]) {
      return { success: true };
    }

    const nextMap = { ...meta.data };
    delete nextMap[key];

    const putUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${GITHUB_DICT_FILE}`;
    const putRes = await fetch(putUrl, {
      method: 'PUT',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
        'X-GitHub-Api-Version': '2022-11-28'
      },
      body: JSON.stringify({
        message: `revert: '${word}' 원본 복원 (총 ${Object.keys(nextMap).length}개)`,
        content: utf8ToBase64(JSON.stringify(nextMap, null, 2)),
        branch: GITHUB_DICT_BRANCH,
        sha: meta.sha
      })
    });

    return { success: putRes.ok };
  } catch (err) {
    console.error('deleteDictOverrideFromGitHub Error:', err);
    return { success: false, error: err.message };
  }
};
