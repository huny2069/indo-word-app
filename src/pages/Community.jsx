import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Heart, MessageCircle, Bookmark, ImagePlus, Smile, Send,
  Trash2, Plus, X, Hash, RefreshCw, Cloud, Languages, Loader2
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { isAdminUser } from '../config/logConfig';
import { getSavedGitHubToken } from '../api/githubDictDb';
import { translateText } from '../api/geminiApi';

const STORAGE_KEY = 'malo_community_posts_v1';

const MALO_STICKERS = [
  { id: 'duo', src: '/images/malo/mascot-duo.jpg', label_ko: '말로 듀오', label_id: 'Duo Malo', label_en: 'Malo Duo' },
  { id: 'cheer', src: '/images/malo/sticker-cheer.jpg', label_ko: '화이팅 강아지', label_id: 'Semangat', label_en: 'Cheer Pup' },
  { id: 'study', src: '/images/malo/sticker-study.jpg', label_ko: '열공 토끼', label_id: 'Rajin Belajar', label_en: 'Study Bunny' },
  { id: 'heart', src: '/images/malo/sticker-heart.jpg', label_ko: '하트 뿜뿜', label_id: 'Cinta', label_en: 'Love Pup' },
  { id: 'wow', src: '/images/malo/sticker-wow.jpg', label_ko: '깜짝 토끼', label_id: 'Kagum', label_en: 'Wow Bunny' }
];

// 업로드 이미지를 가볍고 선명한 JPEG로 자동 리사이즈 압축
const compressImageFile = (file, maxWidth = 840, quality = 0.78) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

const getDefaultSeedPosts = (lang) => {
  const now = Date.now();
  return [
    {
      id: 'seed_welcome_1',
      authorName: 'Malo Team',
      authorEmail: 'team@malo.app',
      authorAvatar: '/images/malo/mascot-duo.jpg',
      tag: 'study',
      text: lang === 'id'
        ? 'Selamat datang di Malo Lounge! Bagikan progres belajar harianmu, foto catatan, atau tips kosakata dengan stiker lucu Malo. #Malo #BelajarBahasa'
        : lang === 'en'
          ? 'Welcome to Malo Lounge! Share your daily study streaks, notes, photos, and favorite expressions with our Malo Puppy & Bunny stickers. #Malo #StudyLog'
          : 'Malo 라운지에 오신 것을 환영합니다! 오늘 공부한 단어 인증샷, 현지 꿀팁, 질문을 강아지·토끼 스티커와 함께 자유롭게 공유해 보세요. #Malo #오늘공부인증',
      photo: '',
      sticker: '/images/malo/sticker-cheer.jpg',
      likes: ['team@malo.app'],
      bookmarks: [],
      createdAt: new Date(now - 1000 * 60 * 15).toISOString(),
      comments: [
        {
          id: 'seed_c1',
          authorName: 'Malo Bunny',
          authorEmail: 'bunny@malo.app',
          authorAvatar: '/images/malo/sticker-study.jpg',
          text: lang === 'id'
            ? 'Semangat belajar hari ini!'
            : lang === 'en'
              ? 'Let us keep our daily streak going!'
              : '오늘 목표 20단어 같이 달성해요!',
          sticker: '/images/malo/sticker-study.jpg',
          photo: '',
          createdAt: new Date(now - 1000 * 60 * 5).toISOString()
        }
      ]
    }
  ];
};

const Community = () => {
  const { user } = useAuth();
  const { userLang, studyLang } = useLanguage();
  const isAdmin = isAdminUser(user);

  const ui = useMemo(() => {
    if (userLang === 'id') {
      return {
        title: 'Malo Lounge',
        subtitle: 'Bagikan momen belajar, foto, dan stiker Malo',
        newPost: 'Tulis',
        tags: [
          { id: 'all', label: 'Semua' },
          { id: 'study', label: 'Log Belajar' },
          { id: 'tip', label: 'Tips' },
          { id: 'qna', label: 'Tanya' },
          { id: 'free', label: 'Santai' }
        ],
        placeholder: 'Ceritakan progres belajarmu atau tanyakan sesuatu... (#tagar didukung)',
        addPhoto: 'Foto',
        addSticker: 'Stiker',
        publish: 'Posting',
        commentPh: 'Tulis komentar...',
        empty: 'Belum ada postingan di kategori ini.',
        justNow: 'Baru saja',
        minAgo: 'mnt lalu',
        hourAgo: 'jam lalu',
        dayAgo: 'hari lalu',
        deleteConfirm: 'Hapus postingan ini?'
      };
    }
    if (userLang === 'en') {
      return {
        title: 'Malo Lounge',
        subtitle: 'Share study moments, photos & Malo stickers',
        newPost: 'Post',
        tags: [
          { id: 'all', label: 'All' },
          { id: 'study', label: 'Study Log' },
          { id: 'tip', label: 'Tips' },
          { id: 'qna', label: 'Q&A' },
          { id: 'free', label: 'Hangout' }
        ],
        placeholder: 'Share what you learned today or ask a question... (#hashtags supported)',
        addPhoto: 'Photo',
        addSticker: 'Sticker',
        publish: 'Publish',
        commentPh: 'Write a comment...',
        empty: 'No posts in this feed yet.',
        justNow: 'Just now',
        minAgo: 'm ago',
        hourAgo: 'h ago',
        dayAgo: 'd ago',
        deleteConfirm: 'Delete this post?'
      };
    }
    return {
      title: 'Malo 라운지',
      subtitle: '공부 인증샷, 꿀팁, 스티커로 소통하는 공간',
      newPost: '글쓰기',
      tags: [
        { id: 'all', label: '전체' },
        { id: 'study', label: '공부 인증' },
        { id: 'tip', label: '꿀팁' },
        { id: 'qna', label: '질문' },
        { id: 'free', label: '자유 수다' }
      ],
      placeholder: '오늘 외운 표현, 공부 인증, 질문을 자유롭게 남겨보세요 (#해시태그 지원)',
      addPhoto: '사진',
      addSticker: '스티커',
      publish: '올리기',
      commentPh: '댓글을 입력하세요...',
      empty: '아직 이 주제의 게시글이 없습니다.',
      justNow: '방금 전',
      minAgo: '분 전',
      hourAgo: '시간 전',
      dayAgo: '일 전',
      deleteConfirm: '이 게시글을 삭제하시겠습니까?'
    };
  }, [userLang]);

  const [posts, setPosts] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return getDefaultSeedPosts(userLang);
  });

  const [activeTag, setActiveTag] = useState('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftText, setDraftText] = useState('');
  const [draftTag, setDraftTag] = useState('study');
  const [draftPhoto, setDraftPhoto] = useState('');
  const [draftSticker, setDraftSticker] = useState('');
  const [showPostStickers, setShowPostStickers] = useState(false);

  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentTextMap, setCommentTextMap] = useState({});
  const [commentStickerMap, setCommentStickerMap] = useState({});
  const [commentPhotoMap, setCommentPhotoMap] = useState({});
  const [commentStickerPickerId, setCommentStickerPickerId] = useState(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [serverReady, setServerReady] = useState(true);
  const [syncError, setSyncError] = useState('');

  // 게시글 / 댓글 실시간 번역 상태 (key -> { text, toLang, visible })
  const [translationsMap, setTranslationsMap] = useState({});
  const [translatingKey, setTranslatingKey] = useState(null);

  const handleToggleTranslate = async (itemKey, rawText) => {
    const cleanText = (rawText || '').trim();
    if (!cleanText) return;

    const existing = translationsMap[itemKey];
    if (existing) {
      setTranslationsMap((prev) => ({
        ...prev,
        [itemKey]: { ...existing, visible: !existing.visible }
      }));
      return;
    }

    const apiKey = (localStorage.getItem('geminiApiKey') || import.meta.env.VITE_GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      const msg = userLang === 'id'
        ? 'Masukkan Gemini API key di Pengaturan untuk menggunakan fitur terjemahan.'
        : userLang === 'en'
          ? 'Please add your Gemini API key in Settings to use translation.'
          : '번역 기능을 사용하려면 [마이 → 설정]에서 Gemini API 키를 먼저 등록해 주세요.';
      alert(msg);
      return;
    }

    const hasHangul = /[가-힣]/.test(cleanText);
    const detectedFrom = hasHangul ? 'ko' : (userLang === 'id' ? 'en' : 'id');
    let targetLang = userLang || 'ko';
    // 이미 내 모국어(한국어)로 쓰인 글을 눌렀다면 내가 배우는 언어로 번역
    if (hasHangul && targetLang === 'ko') {
      targetLang = (studyLang && studyLang !== 'ko') ? studyLang : 'id';
    } else if (!hasHangul && targetLang !== 'ko' && detectedFrom === targetLang) {
      targetLang = (studyLang && studyLang !== targetLang) ? studyLang : 'ko';
    }

    const modelName = localStorage.getItem('selectedGeminiModel') || 'gemini-3.1-flash-lite';
    setTranslatingKey(itemKey);
    try {
      const translated = await translateText(cleanText, detectedFrom, targetLang, apiKey, modelName, 'casual');
      setTranslationsMap((prev) => ({
        ...prev,
        [itemKey]: { text: translated, toLang: targetLang.toUpperCase(), visible: true }
      }));
    } catch (err) {
      const errMsg = userLang === 'id'
        ? `Gagal menerjemahkan: ${err.message}`
        : userLang === 'en'
          ? `Translation failed: ${err.message}`
          : `번역 실패: ${err.message}`;
      alert(errMsg);
    } finally {
      setTranslatingKey(null);
    }
  };

  const postFileInputRef = useRef(null);

  const getApiHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    const savedTok = getSavedGitHubToken();
    if (savedTok) headers['X-GitHub-Token'] = savedTok;
    return headers;
  };

  // 공용 서버(/api/community)에서 최신 게시글 불러오기
  const fetchRemotePosts = async () => {
    setSyncLoading(true);
    setSyncError('');
    try {
      const res = await fetch(`/api/community?t=${Date.now()}`, { headers: getApiHeaders(), cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.ok && Array.isArray(data.posts)) {
          setServerReady(Boolean(data.hasWriteToken));
          if (data.posts.length > 0) {
            setPosts(data.posts);
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data.posts)); } catch {}
          }
        }
      }
    } catch (e) {
      console.warn('Community fetch fallback to local:', e);
    } finally {
      setSyncLoading(false);
    }
  };

  useEffect(() => {
    fetchRemotePosts();
  }, []);

  const syncActionToServer = async (payload) => {
    try {
      const res = await fetch('/api/community', {
        method: 'POST',
        headers: getApiHeaders(),
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && Array.isArray(data.posts)) {
        setPosts(data.posts);
        setServerReady(true);
        setSyncError('');
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data.posts)); } catch {}
        return true;
      }
      if (data.code === 'NO_SERVER_TOKEN') {
        setServerReady(false);
        setSyncError(isAdmin ? 'Vercel 환경변수에 GITHUB_TOKEN을 추가하면 모든 기기·사용자의 글이 실시간 저장됩니다.' : '');
      } else if (data.error) {
        setSyncError(data.error);
      }
    } catch (err) {
      console.warn('Community POST error:', err);
    }
    return false;
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch (e) {
      console.warn('Community storage limit reached:', e);
    }
  }, [posts]);

  const formatRelTime = (iso) => {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return ui.justNow;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}${ui.minAgo}`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}${ui.hourAgo}`;
    return `${Math.floor(hrs / 24)}${ui.dayAgo}`;
  };

  const renderTextWithHashtags = (text) => {
    if (!text) return null;
    return text.split(/(#[^\s#]+)/g).map((part, idx) =>
      part.startsWith('#') ? (
        <span key={idx} style={{ color: '#2563eb', fontWeight: '700' }}>{part}</span>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  const handlePostPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setDraftPhoto(dataUrl);
    } catch (err) {
      console.error(err);
    }
    e.target.value = '';
  };

  const handlePublishPost = async () => {
    if (!draftText.trim() && !draftPhoto && !draftSticker) return;
    const newPost = {
      id: `post_${Date.now()}`,
      authorName: user?.name || 'Malo User',
      authorEmail: user?.email || 'guest',
      authorAvatar: user?.picture || '/images/malo/mascot-duo.jpg',
      tag: draftTag,
      text: draftText.trim(),
      photo: draftPhoto,
      sticker: draftSticker,
      likes: [],
      bookmarks: [],
      createdAt: new Date().toISOString(),
      comments: []
    };
    setPosts((prev) => [newPost, ...prev]);
    setDraftText('');
    setDraftPhoto('');
    setDraftSticker('');
    setShowPostStickers(false);
    setComposerOpen(false);
    setActiveTag('all');
    await syncActionToServer({ action: 'create_post', post: newPost });
  };

  const toggleLike = (postId) => {
    const myKey = user?.email || 'guest';
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const has = (p.likes || []).includes(myKey);
        return {
          ...p,
          likes: has ? p.likes.filter((k) => k !== myKey) : [...(p.likes || []), myKey]
        };
      })
    );
    syncActionToServer({ action: 'toggle_like', postId, userKey: myKey });
  };

  const toggleBookmark = (postId) => {
    const myKey = user?.email || 'guest';
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const has = (p.bookmarks || []).includes(myKey);
        return {
          ...p,
          bookmarks: has ? p.bookmarks.filter((k) => k !== myKey) : [...(p.bookmarks || []), myKey]
        };
      })
    );
    syncActionToServer({ action: 'toggle_bookmark', postId, userKey: myKey });
  };

  const handleDeletePost = (postId) => {
    if (!window.confirm(ui.deleteConfirm)) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    syncActionToServer({ action: 'delete_post', postId });
  };

  const handleCommentPhotoChange = async (postId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 600, 0.72);
      setCommentPhotoMap((prev) => ({ ...prev, [postId]: dataUrl }));
    } catch (err) {
      console.error(err);
    }
    e.target.value = '';
  };

  const handleAddComment = (postId) => {
    const text = (commentTextMap[postId] || '').trim();
    const sticker = commentStickerMap[postId] || '';
    const photo = commentPhotoMap[postId] || '';
    if (!text && !sticker && !photo) return;

    const newComment = {
      id: `cmt_${Date.now()}`,
      authorName: user?.name || 'Malo User',
      authorEmail: user?.email || 'guest',
      authorAvatar: user?.picture || '/images/malo/mascot-duo.jpg',
      text,
      sticker,
      photo,
      createdAt: new Date().toISOString()
    };

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...(p.comments || []), newComment] } : p))
    );
    setCommentTextMap((prev) => ({ ...prev, [postId]: '' }));
    setCommentStickerMap((prev) => ({ ...prev, [postId]: '' }));
    setCommentPhotoMap((prev) => ({ ...prev, [postId]: '' }));
    setCommentStickerPickerId(null);
    syncActionToServer({ action: 'add_comment', postId, comment: newComment });
  };

  const visiblePosts = useMemo(() => {
    if (activeTag === 'all') return posts;
    return posts.filter((p) => p.tag === activeTag);
  }, [posts, activeTag]);

  const myKey = user?.email || 'guest';

  return (
    <div className="page" style={{ maxWidth: '620px', margin: '0 auto' }}>
      {/* Malo 라운지 헤더 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <img
            src="/images/malo/mascot-duo.jpg"
            alt="Malo Mascots"
            style={{ width: '48px', height: '48px', borderRadius: '14px', objectFit: 'cover', border: '1px solid var(--border-color)' }}
          />
          <div>
            <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-color)', letterSpacing: '-0.3px' }}>
              {ui.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{ui.subtitle}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
          <button
            onClick={fetchRemotePosts}
            disabled={syncLoading}
            style={{
              width: '36px', height: '36px', borderRadius: '50%',
              border: '1px solid var(--border-color)', background: '#fff', color: 'var(--text-muted)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
            }}
            title="Refresh"
          >
            <RefreshCw size={15} className={syncLoading ? 'spin' : ''} />
          </button>
          <button
            onClick={() => setComposerOpen((v) => !v)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '5px',
              padding: '0.55rem 1rem', borderRadius: '999px', border: 'none',
              background: '#0f172a', color: '#fff', fontWeight: '700', fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            {composerOpen ? <X size={15} /> : <Plus size={15} />}
            <span>{ui.newPost}</span>
          </button>
        </div>
      </div>

      {isAdmin && (!serverReady || syncError) && (
        <div style={{
          marginBottom: '0.85rem', padding: '0.7rem 0.9rem', borderRadius: '12px',
          background: '#fffbeb', border: '1px solid #fde68a', fontSize: '0.78rem', color: '#92400e',
          display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700'
        }}>
          <Cloud size={15} style={{ flexShrink: 0 }} />
          <span>{syncError || 'Vercel 프로젝트 Settings → Environment Variables에 GITHUB_TOKEN(ghp_...)을 추가하면 모든 기기에서 게시글이 실시간 공유됩니다.'}</span>
        </div>
      )}

      {/* 인스타그램 스타일 카테고리 필터 칩 */}
      <div style={{ display: 'flex', gap: '0.45rem', overflowX: 'auto', paddingBottom: '0.4rem', marginBottom: '0.9rem' }}>
        {ui.tags.map((tg) => {
          const active = activeTag === tg.id;
          return (
            <button
              key={tg.id}
              onClick={() => setActiveTag(tg.id)}
              style={{
                flexShrink: 0,
                padding: '0.42rem 0.9rem',
                borderRadius: '999px',
                border: active ? '1.5px solid #0f172a' : '1px solid var(--border-color)',
                background: active ? '#0f172a' : '#fff',
                color: active ? '#fff' : 'var(--text-muted)',
                fontSize: '0.8rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {tg.label}
            </button>
          );
        })}
      </div>

      {/* 글쓰기 컴포저 */}
      {composerOpen && (
        <div className="ui-card" style={{ marginBottom: '1rem', padding: '1.1rem' }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.7rem' }}>
            {ui.tags.filter((t) => t.id !== 'all').map((tg) => (
              <button
                key={tg.id}
                onClick={() => setDraftTag(tg.id)}
                style={{
                  padding: '3px 10px', borderRadius: '999px', fontSize: '0.74rem', fontWeight: '700', cursor: 'pointer',
                  border: draftTag === tg.id ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                  background: draftTag === tg.id ? 'var(--primary-soft)' : '#fff',
                  color: draftTag === tg.id ? 'var(--primary-hover)' : 'var(--text-muted)'
                }}
              >
                <Hash size={11} style={{ verticalAlign: '-1px' }} /> {tg.label}
              </button>
            ))}
          </div>

          <textarea
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={ui.placeholder}
            rows={3}
            style={{
              width: '100%', border: '1px solid var(--border-color)', borderRadius: '12px',
              padding: '0.75rem', fontSize: '0.9rem', outline: 'none', resize: 'vertical',
              background: 'var(--surface-subtle)', color: 'var(--text-color)'
            }}
          />

          {/* 첨부된 사진/스티커 미리보기 */}
          {(draftPhoto || draftSticker) && (
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginTop: '0.7rem' }}>
              {draftPhoto && (
                <div style={{ position: 'relative' }}>
                  <img src={draftPhoto} alt="" style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border-color)' }} />
                  <button onClick={() => setDraftPhoto('')} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '20px', height: '20px', borderRadius: '50%', border: 'none', background: '#0f172a', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={12} />
                  </button>
                </div>
              )}
              {draftSticker && (
                <div style={{ position: 'relative' }}>
                  <img src={draftSticker} alt="" style={{ width: '96px', height: '96px', objectFit: 'cover', borderRadius: '10px', border: '1px solid var(--border-color)', background: '#fff' }} />
                  <button onClick={() => setDraftSticker('')} style={{ position: 'absolute', top: '-6px', right: '-6px', width: '20px', height: '20px', borderRadius: '50%', border: 'none', background: '#0f172a', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <X size={12} />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Malo 강아지·토끼 스티커 선택 트레이 */}
          {showPostStickers && (
            <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', padding: '0.65rem 0.2rem 0.2rem' }}>
              {MALO_STICKERS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => { setDraftSticker(st.src); setShowPostStickers(false); }}
                  style={{
                    flexShrink: 0, width: '68px', padding: '4px', borderRadius: '12px', cursor: 'pointer',
                    border: draftSticker === st.src ? '2px solid var(--primary-color)' : '1px solid var(--border-color)',
                    background: '#fff', textAlign: 'center'
                  }}
                >
                  <img src={st.src} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', display: 'block', margin: '0 auto' }} />
                </button>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.8rem', paddingTop: '0.7rem', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <input ref={postFileInputRef} type="file" accept="image/*" onChange={handlePostPhotoChange} style={{ display: 'none' }} />
              <button
                type="button"
                onClick={() => postFileInputRef.current?.click()}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.42rem 0.75rem',
                  borderRadius: '8px', border: '1px solid var(--border-color)', background: '#fff',
                  color: 'var(--text-color)', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer'
                }}
              >
                <ImagePlus size={15} /> {ui.addPhoto}
              </button>
              <button
                type="button"
                onClick={() => setShowPostStickers((v) => !v)}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0.42rem 0.75rem',
                  borderRadius: '8px', border: '1px solid var(--border-color)', background: showPostStickers ? 'var(--primary-soft)' : '#fff',
                  color: showPostStickers ? 'var(--primary-hover)' : 'var(--text-color)', fontSize: '0.78rem', fontWeight: '700', cursor: 'pointer'
                }}
              >
                <Smile size={15} /> {ui.addSticker}
              </button>
            </div>

            <button
              type="button"
              onClick={handlePublishPost}
              disabled={!draftText.trim() && !draftPhoto && !draftSticker}
              style={{
                padding: '0.48rem 1.1rem', borderRadius: '999px', border: 'none',
                background: (!draftText.trim() && !draftPhoto && !draftSticker) ? '#cbd5e1' : 'var(--primary-color)',
                color: '#fff', fontSize: '0.82rem', fontWeight: '700', cursor: 'pointer'
              }}
            >
              {ui.publish}
            </button>
          </div>
        </div>
      )}

      {/* 피드 리스트 */}
      {visiblePosts.length === 0 ? (
        <div className="ui-empty-state">
          <img src="/images/malo/mascot-duo.jpg" alt="" className="ui-empty-img" />
          <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>{ui.empty}</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {visiblePosts.map((post) => {
            const isLiked = (post.likes || []).includes(myKey);
            const isSaved = (post.bookmarks || []).includes(myKey);
            const canDelete = isAdmin || post.authorEmail === myKey;
            const tagObj = ui.tags.find((t) => t.id === post.tag);
            const isCommentsOpen = openCommentsId === post.id;

            return (
              <article key={post.id} className="ui-card" style={{ padding: 0, overflow: 'hidden' }}>
                {/* 카드 상단 작성자 바 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.85rem 1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <img
                      src={post.authorAvatar || '/images/malo/mascot-duo.jpg'}
                      alt=""
                      style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                    />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: '700', fontSize: '0.88rem', color: 'var(--text-color)' }}>{post.authorName}</span>
                        {tagObj && (
                          <span style={{ fontSize: '0.68rem', fontWeight: '700', color: 'var(--primary-hover)', background: 'var(--primary-soft)', padding: '1px 7px', borderRadius: '999px' }}>
                            {tagObj.label}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{formatRelTime(post.createdAt)}</div>
                    </div>
                  </div>

                  {canDelete && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>

                {/* 본문 텍스트 */}
                {post.text && (
                  <div style={{ padding: '0 1rem 0.75rem', fontSize: '0.92rem', color: 'var(--text-color)', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                    {renderTextWithHashtags(post.text)}
                    {translationsMap[`post_${post.id}`]?.visible && (
                      <div style={{
                        marginTop: '0.55rem',
                        padding: '0.6rem 0.8rem',
                        borderRadius: '10px',
                        background: '#eef2ff',
                        border: '1px solid #c7d2fe',
                        fontSize: '0.86rem',
                        color: '#1e1b4b',
                        lineHeight: '1.55'
                      }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: '800', color: '#4338ca', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Languages size={11} />
                          {userLang === 'id' ? 'Terjemahan' : userLang === 'en' ? 'Translated' : '번역'} ({translationsMap[`post_${post.id}`].toLang})
                        </div>
                        {translationsMap[`post_${post.id}`].text}
                      </div>
                    )}
                  </div>
                )}

                {/* 사진 미디어 */}
                {post.photo && (
                  <div style={{ padding: '0 1rem 0.75rem' }}>
                    <img
                      src={post.photo}
                      alt=""
                      onDoubleClick={() => { if (!isLiked) toggleLike(post.id); }}
                      style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', borderRadius: '12px', display: 'block' }}
                    />
                  </div>
                )}

                {/* Malo 마스코트 스티커 */}
                {post.sticker && (
                  <div style={{ padding: '0 1rem 0.85rem' }}>
                    <img
                      src={post.sticker}
                      alt="Malo Sticker"
                      style={{ width: '128px', height: '128px', objectFit: 'cover', borderRadius: '16px', border: '1px solid var(--border-color)', background: '#fff' }}
                    />
                  </div>
                )}

                {/* 인스타그램 스타일 리액션 바 */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 1rem', borderTop: '1px solid var(--surface-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                      onClick={() => toggleLike(post.id)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', color: isLiked ? '#e11d48' : 'var(--text-muted)', fontWeight: '700', fontSize: '0.84rem' }}
                    >
                      <Heart size={18} fill={isLiked ? '#e11d48' : 'none'} />
                      <span>{(post.likes || []).length}</span>
                    </button>
                    <button
                      onClick={() => setOpenCommentsId(isCommentsOpen ? null : post.id)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: 'none', border: 'none', cursor: 'pointer', color: isCommentsOpen ? 'var(--text-color)' : 'var(--text-muted)', fontWeight: '700', fontSize: '0.84rem' }}
                    >
                      <MessageCircle size={18} />
                      <span>{(post.comments || []).length}</span>
                    </button>
                    {post.text && (
                      <button
                        onClick={() => handleToggleTranslate(`post_${post.id}`, post.text)}
                        disabled={translatingKey === `post_${post.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          background: translationsMap[`post_${post.id}`]?.visible ? '#eef2ff' : 'none',
                          border: translationsMap[`post_${post.id}`]?.visible ? '1px solid #c7d2fe' : 'none',
                          borderRadius: '999px',
                          padding: translationsMap[`post_${post.id}`]?.visible ? '2px 8px' : '2px 4px',
                          cursor: 'pointer',
                          color: translationsMap[`post_${post.id}`]?.visible ? '#4338ca' : 'var(--text-muted)',
                          fontWeight: '700',
                          fontSize: '0.8rem'
                        }}
                        title={userLang === 'id' ? 'Terjemahkan postingan' : userLang === 'en' ? 'Translate post' : '게시글 번역'}
                      >
                        {translatingKey === `post_${post.id}` ? <Loader2 size={15} className="spin" /> : <Languages size={17} />}
                        <span>
                          {translatingKey === `post_${post.id}`
                            ? (userLang === 'id' ? 'Menerjemahkan...' : userLang === 'en' ? 'Translating...' : '번역 중')
                            : translationsMap[`post_${post.id}`]?.visible
                              ? (userLang === 'id' ? 'Tutup' : userLang === 'en' ? 'Hide' : '원문만')
                              : (userLang === 'id' ? 'Terjemah' : userLang === 'en' ? 'Translate' : '번역')}
                        </span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => toggleBookmark(post.id)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: isSaved ? 'var(--primary-color)' : 'var(--text-muted)' }}
                  >
                    <Bookmark size={18} fill={isSaved ? 'var(--primary-color)' : 'none'} />
                  </button>
                </div>

                {/* 댓글 영역 (텍스트 + 사진 + Malo 스티커 지원) */}
                {isCommentsOpen && (
                  <div style={{ background: '#f8fafc', padding: '0.85rem 1rem', borderTop: '1px solid var(--border-color)' }}>
                    {(post.comments || []).length > 0 && (
                      <div style={{ display: 'grid', gap: '0.65rem', marginBottom: '0.8rem' }}>
                        {post.comments.map((c) => (
                          <div key={c.id} style={{ display: 'flex', gap: '0.55rem', alignItems: 'flex-start' }}>
                            <img
                              src={c.authorAvatar || '/images/malo/mascot-duo.jpg'}
                              alt=""
                              style={{ width: '26px', height: '26px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0, marginTop: '2px' }}
                            />
                            <div style={{ background: '#fff', padding: '0.55rem 0.75rem', borderRadius: '12px', border: '1px solid var(--border-color)', flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                <span style={{ fontWeight: '700', fontSize: '0.78rem', color: 'var(--text-color)' }}>{c.authorName}</span>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                  {c.text && (
                                    <button
                                      onClick={() => handleToggleTranslate(`cmt_${c.id}`, c.text)}
                                      disabled={translatingKey === `cmt_${c.id}`}
                                      style={{
                                        background: 'none', border: 'none', padding: '1px 4px', cursor: 'pointer',
                                        color: translationsMap[`cmt_${c.id}`]?.visible ? '#4338ca' : '#94a3b8',
                                        display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '0.68rem', fontWeight: '700'
                                      }}
                                      title={userLang === 'id' ? 'Terjemahkan komentar' : userLang === 'en' ? 'Translate comment' : '댓글 번역'}
                                    >
                                      {translatingKey === `cmt_${c.id}` ? <Loader2 size={11} className="spin" /> : <Languages size={12} />}
                                    </button>
                                  )}
                                  <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>{formatRelTime(c.createdAt)}</span>
                                </div>
                              </div>
                              {c.text && <div style={{ fontSize: '0.84rem', color: 'var(--text-color)', lineHeight: '1.45' }}>{c.text}</div>}
                              {translationsMap[`cmt_${c.id}`]?.visible && (
                                <div style={{ marginTop: '4px', padding: '4px 8px', borderRadius: '8px', background: '#eef2ff', fontSize: '0.78rem', color: '#312e81', lineHeight: '1.4' }}>
                                  {translationsMap[`cmt_${c.id}`].text}
                                </div>
                              )}
                              {c.photo && (
                                <img src={c.photo} alt="" style={{ width: '100%', maxWidth: '220px', borderRadius: '8px', marginTop: '6px', display: 'block' }} />
                              )}
                              {c.sticker && (
                                <img src={c.sticker} alt="" style={{ width: '76px', height: '76px', objectFit: 'cover', borderRadius: '10px', marginTop: '6px', display: 'block' }} />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 댓글 미리보기 (사진/스티커) */}
                    {(commentStickerMap[post.id] || commentPhotoMap[post.id]) && (
                      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                        {commentPhotoMap[post.id] && (
                          <div style={{ position: 'relative' }}>
                            <img src={commentPhotoMap[post.id]} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px' }} />
                            <button onClick={() => setCommentPhotoMap((p) => ({ ...p, [post.id]: '' }))} style={{ position: 'absolute', top: '-5px', right: '-5px', width: '18px', height: '18px', borderRadius: '50%', border: 'none', background: '#0f172a', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={10} /></button>
                          </div>
                        )}
                        {commentStickerMap[post.id] && (
                          <div style={{ position: 'relative' }}>
                            <img src={commentStickerMap[post.id]} alt="" style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px', background: '#fff' }} />
                            <button onClick={() => setCommentStickerMap((p) => ({ ...p, [post.id]: '' }))} style={{ position: 'absolute', top: '-5px', right: '-5px', width: '18px', height: '18px', borderRadius: '50%', border: 'none', background: '#0f172a', color: '#fff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={10} /></button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 댓글용 Malo 스티커 피커 */}
                    {commentStickerPickerId === post.id && (
                      <div style={{ display: 'flex', gap: '0.4rem', overflowX: 'auto', marginBottom: '0.55rem' }}>
                        {MALO_STICKERS.map((st) => (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() => {
                              setCommentStickerMap((p) => ({ ...p, [post.id]: st.src }));
                              setCommentStickerPickerId(null);
                            }}
                            style={{ flexShrink: 0, width: '54px', padding: '3px', borderRadius: '10px', border: '1px solid var(--border-color)', background: '#fff', cursor: 'pointer' }}
                          >
                            <img src={st.src} alt="" style={{ width: '46px', height: '46px', objectFit: 'cover', borderRadius: '7px', display: 'block' }} />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* 댓글 입력창 */}
                    <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                      <label style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid var(--border-color)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0 }}>
                        <ImagePlus size={15} />
                        <input type="file" accept="image/*" onChange={(e) => handleCommentPhotoChange(post.id, e)} style={{ display: 'none' }} />
                      </label>
                      <button
                        type="button"
                        onClick={() => setCommentStickerPickerId(commentStickerPickerId === post.id ? null : post.id)}
                        style={{ width: '34px', height: '34px', borderRadius: '8px', border: '1px solid var(--border-color)', background: commentStickerPickerId === post.id ? 'var(--primary-soft)' : '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)', flexShrink: 0 }}
                      >
                        <Smile size={15} />
                      </button>
                      <input
                        type="text"
                        value={commentTextMap[post.id] || ''}
                        onChange={(e) => setCommentTextMap((p) => ({ ...p, [post.id]: e.target.value }))}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(post.id); }}
                        placeholder={ui.commentPh}
                        style={{ flex: 1, padding: '0.5rem 0.75rem', borderRadius: '999px', border: '1px solid var(--border-color)', background: '#fff', fontSize: '0.84rem', outline: 'none' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(post.id)}
                        style={{ width: '34px', height: '34px', borderRadius: '50%', border: 'none', background: '#0f172a', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Community;
