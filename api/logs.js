/**
 * Vercel Serverless Function: /api/logs
 * 24/7 전 세계 사용자 접속·활동 로그 수집 및 중앙 통계 조회 API
 * - GitHub `dict-data` 브랜치의 `activity_logs.json`에 무료 영구 저장 (Vercel 재배포 유발 없음)
 * - 환경변수: GITHUB_TOKEN (Vercel Project Settings > Environment Variables에 등록)
 */

const REPO_OWNER = 'huny2069';
const REPO_NAME = 'indo-word-app';
const DATA_BRANCH = 'dict-data';
const DATA_FILE = 'activity_logs.json';
const MAX_STORED_LOGS = 2500;

function getGitHubToken(req) {
  return (
    process.env.GITHUB_TOKEN ||
    process.env.GITHUB_PAT ||
    req.headers['x-github-token'] ||
    ''
  ).trim();
}

function getAdminKey() {
  return (process.env.LOG_ADMIN_KEY || process.env.VITE_LOG_ADMIN_KEY || 'inko-admin-2026').trim();
}

async function fetchLogsFromGitHub(token) {
  const apiUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${DATA_FILE}?ref=${DATA_BRANCH}`;
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'malo-logs-api'
  };
  if (token) headers.Authorization = `token ${token}`;

  const res = await fetch(apiUrl, { headers });
  if (res.status === 404) {
    return { logs: [], sha: null };
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub GET failed (${res.status}): ${errText}`);
  }
  const json = await res.json();
  const decoded = Buffer.from((json.content || '').replace(/\n/g, ''), 'base64').toString('utf8');
  let logs = [];
  try {
    const parsed = JSON.parse(decoded);
    logs = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.logs) ? parsed.logs : []);
  } catch {
    logs = [];
  }
  return { logs, sha: json.sha };
}

async function saveLogsToGitHub(logs, sha, token, message) {
  const apiUrl = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}/contents/${DATA_FILE}`;
  const trimmed = logs.slice(0, MAX_STORED_LOGS);
  const contentBase64 = Buffer.from(JSON.stringify(trimmed), 'utf8').toString('base64');
  const body = {
    message,
    content: contentBase64,
    branch: DATA_BRANCH
  };
  if (sha) body.sha = sha;

  const res = await fetch(apiUrl, {
    method: 'PUT',
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
      'User-Agent': 'malo-logs-api'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const err = new Error(errData.message || `GitHub PUT failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return true;
}

function getClientIpFromReq(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.headers['x-real-ip'] || '';
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key, X-GitHub-Token');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const token = getGitHubToken(req);

  if (req.method === 'GET') {
    const providedKey = (req.headers['x-admin-key'] || req.query?.adminKey || '').trim();
    const expectedKey = getAdminKey();
    if (expectedKey && providedKey !== expectedKey) {
      return res.status(401).json({ ok: false, error: 'Unauthorized' });
    }

    try {
      const { logs } = await fetchLogsFromGitHub(token);
      const limit = Math.min(Math.max(parseInt(req.query?.limit, 10) || 1500, 1), MAX_STORED_LOGS);
      return res.status(200).json({
        ok: true,
        logs: logs.slice(0, limit),
        total: logs.length,
        hasWriteToken: Boolean(token)
      });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message, logs: [] });
    }
  }

  if (req.method === 'POST') {
    if (!token) {
      return res.status(503).json({
        ok: false,
        needsToken: true,
        error: 'GITHUB_TOKEN is not configured in Vercel Environment Variables.'
      });
    }

    const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const incoming = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.logs)
        ? payload.logs
        : (payload && typeof payload === 'object' && payload.action_type ? [payload] : []);

    if (incoming.length === 0) {
      return res.status(200).json({ ok: true, saved: 0 });
    }

    const reqIp = getClientIpFromReq(req);
    const reqCountry = (req.headers['x-vercel-ip-country'] || '').toUpperCase();
    const reqCity = req.headers['x-vercel-ip-city']
      ? decodeURIComponent(req.headers['x-vercel-ip-city'])
      : '';

    const normalizedIncoming = incoming
      .filter(item => item && typeof item === 'object')
      .map(item => ({
        ...item,
        id: item.id || `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        created_at: item.created_at || new Date().toISOString(),
        ip: (item.ip && item.ip !== 'unknown' && item.ip !== '조회중...') ? item.ip : (reqIp || 'unknown'),
        country_code: item.country_code || reqCountry || '',
        city: item.city || reqCity || '',
        source: 'vercel-cloud'
      }));

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { logs: existing, sha } = await fetchLogsFromGitHub(token);
        const byId = new Map();
        existing.forEach(item => {
          if (item && item.id) byId.set(item.id, item);
        });

        let added = 0;
        normalizedIncoming.forEach(item => {
          if (!byId.has(item.id)) {
            byId.set(item.id, item);
            added++;
          }
        });

        if (added === 0) {
          return res.status(200).json({ ok: true, saved: 0, total: existing.length });
        }

        const merged = Array.from(byId.values())
          .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
          .slice(0, MAX_STORED_LOGS);

        await saveLogsToGitHub(merged, sha, token, `Activity logs: +${added}`);
        return res.status(200).json({ ok: true, saved: added, total: merged.length });
      } catch (err) {
        if (err.status === 409 && attempt === 0) {
          continue;
        }
        return res.status(500).json({ ok: false, error: err.message });
      }
    }
  }

  return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
}
