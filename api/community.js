/**
 * Vercel Serverless Function: /api/community
 * Malo 라운지 게시판 공용 백엔드 (GitHub `dict-data` 브랜치의 community_posts.json 영구 저장)
 * - GET: 전 기기 공용 게시글 목록 조회 (토큰 불필요, 서버 토큰 있으면 CDN 지연 0초)
 * - POST: 글쓰기 / 댓글 / 좋아요 / 북마크 / 삭제 (Vercel 환경변수 GITHUB_TOKEN 사용, 없으면 관리자 요청 헤더 토큰 폴백)
 */

const GITHUB_OWNER = 'huny2069';
const GITHUB_REPO = 'indo-word-app';
const GITHUB_BRANCH = 'dict-data';
const FILE_PATH = 'community_posts.json';

async function fetchPostsFromGitHub(token) {
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${FILE_PATH}?ref=${GITHUB_BRANCH}&t=${Date.now()}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'Malo-App-Server',
    'X-GitHub-Api-Version': '2022-11-28'
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(apiUrl, { headers });
  if (res.status === 404) {
    return { posts: [], sha: null };
  }
  if (!res.ok) {
    // 읽기 시 토큰 없거나 rate-limit이면 Raw URL 폴백
    const rawUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${FILE_PATH}?t=${Date.now()}`;
    const rawRes = await fetch(rawUrl);
    if (rawRes.ok) {
      const parsed = await rawRes.json().catch(() => []);
      return { posts: Array.isArray(parsed) ? parsed : [], sha: null };
    }
    throw new Error(`GitHub read error (${res.status})`);
  }

  const json = await res.json();
  let posts = [];
  if (json.content) {
    const decoded = Buffer.from(json.content.replace(/\s/g, ''), 'base64').toString('utf8');
    const parsed = JSON.parse(decoded);
    posts = Array.isArray(parsed) ? parsed : [];
  } else if (json.download_url) {
    const rawRes = await fetch(`${json.download_url}?t=${Date.now()}`);
    if (rawRes.ok) {
      const parsed = await rawRes.json().catch(() => []);
      posts = Array.isArray(parsed) ? parsed : [];
    }
  }
  return { posts, sha: json.sha || null };
}

async function savePostsToGitHub(posts, sha, token, message) {
  const putUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${FILE_PATH}`;
  const body = {
    message: message || `community: update (${posts.length} posts)`,
    content: Buffer.from(JSON.stringify(posts, null, 2), 'utf8').toString('base64'),
    branch: GITHUB_BRANCH
  };
  if (sha) body.sha = sha;

  const res = await fetch(putUrl, {
    method: 'PUT',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Malo-App-Server',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `GitHub write error (${res.status})`);
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-GitHub-Token');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const serverToken = (process.env.GITHUB_TOKEN || process.env.GITHUB_PAT || req.headers['x-github-token'] || '').trim();

  if (req.method === 'GET') {
    try {
      const { posts } = await fetchPostsFromGitHub(serverToken);
      return res.status(200).json({ ok: true, posts, hasWriteToken: Boolean(serverToken) });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message, posts: [] });
    }
  }

  if (req.method === 'POST') {
    if (!serverToken) {
      return res.status(503).json({
        ok: false,
        code: 'NO_SERVER_TOKEN',
        error: 'Vercel 환경변수에 GITHUB_TOKEN이 설정되지 않았습니다.'
      });
    }

    try {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const { action } = body;
      const { posts: currentPosts, sha } = await fetchPostsFromGitHub(serverToken);
      let nextPosts = [...currentPosts];
      let commitMsg = 'community: update';

      if (action === 'create_post' && body.post) {
        nextPosts = [body.post, ...nextPosts].slice(0, 200);
        commitMsg = `community: new post by ${body.post.authorName || 'user'}`;
      } else if (action === 'add_comment' && body.postId && body.comment) {
        nextPosts = nextPosts.map((p) =>
          p.id === body.postId
            ? { ...p, comments: [...(p.comments || []), body.comment] }
            : p
        );
        commitMsg = `community: comment on ${body.postId}`;
      } else if (action === 'toggle_like' && body.postId && body.userKey) {
        nextPosts = nextPosts.map((p) => {
          if (p.id !== body.postId) return p;
          const likes = Array.isArray(p.likes) ? p.likes : [];
          const has = likes.includes(body.userKey);
          return { ...p, likes: has ? likes.filter((k) => k !== body.userKey) : [...likes, body.userKey] };
        });
        commitMsg = `community: like on ${body.postId}`;
      } else if (action === 'toggle_bookmark' && body.postId && body.userKey) {
        nextPosts = nextPosts.map((p) => {
          if (p.id !== body.postId) return p;
          const bookmarks = Array.isArray(p.bookmarks) ? p.bookmarks : [];
          const has = bookmarks.includes(body.userKey);
          return { ...p, bookmarks: has ? bookmarks.filter((k) => k !== body.userKey) : [...bookmarks, body.userKey] };
        });
        commitMsg = `community: bookmark on ${body.postId}`;
      } else if (action === 'delete_post' && body.postId) {
        nextPosts = nextPosts.filter((p) => p.id !== body.postId);
        commitMsg = `community: delete ${body.postId}`;
      } else {
        return res.status(400).json({ ok: false, error: 'Invalid action' });
      }

      await savePostsToGitHub(nextPosts, sha, serverToken, commitMsg);
      return res.status(200).json({ ok: true, posts: nextPosts });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err.message });
    }
  }

  return res.status(405).json({ ok: false, error: 'Method not allowed' });
}
