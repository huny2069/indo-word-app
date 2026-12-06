import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Sparkles, FolderOpen, GraduationCap, Languages, Cloud,
  Key, ExternalLink, Smartphone, Volume2
} from 'lucide-react';

const Guide = () => {
  const { userLang, t } = useLanguage();

  const content = {
    ko: {
      subtitle: 'Malo 핵심 기능과 프리미엄 음성 설정 방법을 한눈에 확인해 보세요.',
      quickTitle: '핵심 학습 흐름',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. API 키 및 경량 AI 모델 자동 연결',
          desc: '설정 탭에서 Gemini API 키를 입력하고 [연결 확인 및 모델 갱신]을 누르면 가장 빠르고 가벼운 대표 모델이 자동 설정됩니다.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. AI 맞춤 단어 생성 & 8단계 선생님 특강',
          desc: '원하는 주제와 개수(최대 30개)를 입력해 새 단어를 만들고, 단어장에서 [선생님 특강]을 눌러 어근·단짝 표현·실전 예문·구어체·퀴즈까지 8단계 강의를 들을 수 있습니다.'
        },
        {
          icon: <Languages size={20} color="#0d9488" />,
          title: '3. 실시간 번역 & 즉시 단어장 저장',
          desc: '번역 탭에서 격식체/구어체를 전환해 번역하고, 원어민 발음을 듣거나 필요한 표현을 내 단어장으로 바로 저장할 수 있습니다.'
        },
        {
          icon: <FolderOpen size={20} color="#2563eb" />,
          title: '4. 내 단어장 폴더 정리 & 학습 장바구니',
          desc: '날짜·주제·품사·사용자 폴더별로 단어를 분류하고, 공부하고 싶은 단어만 체크해 학습 바구니에 담아 집중 학습하세요.'
        },
        {
          icon: <GraduationCap size={20} color="#059669" />,
          title: '5. 망각 곡선(SRS) 4모드 학습 & 오답노트',
          desc: '단어 카드, 객관식 퀴즈, 주관식 스펠링, 스피드 짝맞추기 게임으로 학습합니다. 틀린 단어는 마이페이지 오답노트에 자동 기록됩니다.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. Malo 라운지 & 구글 드라이브 백업',
          desc: '라운지에서 사진과 Malo 스티커로 학습 기록을 공유하고, 설정의 구글 드라이브 백업으로 기기를 바꿔도 데이터를 안전하게 유지하세요.'
        }
      ],
      setupTitle: '초기 설정 및 프리미엄 음성 안내',
      ttsTitle: '프리미엄 원어민 음성(Google HD) 듣는 방법',
      ttsSteps: [
        '[마이 → 설정]의 오디오 및 음성 섹션에서 [Google HD 프리미엄] 버튼을 선택합니다.',
        'Google 로그인 창이 열리면 계정으로 로그인하고 음성(Cloud TTS) 권한을 허용합니다.',
        '연동 후 [목록 갱신]을 눌러 최신 Chirp3-HD 원어민 성우 목록을 불러온 뒤, 언어별 성우를 고르고 스피커 버튼으로 테스트합니다.',
        'Google 연동을 하지 않아도 [기기 기본 음성]으로 모든 단어·예문·특강을 무료로 바로 들을 수 있습니다.'
      ],
      apiTitle: 'Gemini API 키 발급 (무료 시작)',
      apiSteps: [
        'Google AI Studio (aistudio.google.com/app/apikey)에 구글 계정으로 로그인합니다.',
        '[Create API key] 버튼을 눌러 새 키를 생성하고 복사합니다.',
        '앱의 [마이 → 설정]에 키를 붙여넣고 [연결 확인 및 모델 갱신] 후 저장합니다.'
      ],
      pwaTitle: '모바일·태블릿 앱처럼 사용하기',
      pwaSteps: [
        'iPhone / iPad (Safari): 하단 공유 버튼 → [홈 화면에 추가]',
        'Android (Chrome): 우측 상단 메뉴(⋮) → [앱 설치] 또는 [홈 화면에 추가]',
        '홈 화면 아이콘으로 실행하면 전체 화면 앱 형태로 오프라인에서도 단어를 조회·학습할 수 있습니다.'
      ],
      apiLinkLabel: 'Google AI Studio 열기'
    },
    id: {
      subtitle: 'Pelajari fitur utama Malo dan cara mengaktifkan suara premium Google HD.',
      quickTitle: 'Alur Belajar Utama',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. Hubungkan API Key & Model Cepat Otomatis',
          desc: 'Masukkan Gemini API key di Pengaturan lalu tekan perbarui model. Model tercepat dan teringan dipilih otomatis.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. Buat Kosakata AI & Kuliah Guru 8 Tahap',
          desc: 'Buat hingga 30 kata baru tanpa duplikat, lalu buka Kuliah Guru Malo untuk belajar akar kata, kolokasi, contoh nyata, bahasa lisan, dan kuis.'
        },
        {
          icon: <Languages size={20} color="#0d9488" />,
          title: '3. Terjemahan Instan & Simpan Cepat',
          desc: 'Terjemahkan gaya formal atau santai, dengarkan pelafalan audio, dan simpan kata penting langsung ke buku kosakata Anda.'
        },
        {
          icon: <FolderOpen size={20} color="#2563eb" />,
          title: '4. Folder Kosakata & Keranjang Belajar',
          desc: 'Kelompokkan kata berdasarkan tanggal, topik, kelas kata, atau folder khusus, lalu pilih kata ke keranjang belajar.'
        },
        {
          icon: <GraduationCap size={20} color="#059669" />,
          title: '5. Belajar 4 Mode (SRS) & Catatan Salah',
          desc: 'Berlatih dengan Kartu Kata, Kuis Pilihan Ganda, Ejaan, dan Speed Match. Kata yang salah otomatis masuk Catatan Salah di Halaman Saya.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. Malo Lounge & Cadangan Google Drive',
          desc: 'Bagikan catatan belajar dengan foto dan stiker Malo di Lounge, serta cadangkan kosakata Anda ke Google Drive.'
        }
      ],
      setupTitle: 'Panduan Pengaturan & Suara Premium',
      ttsTitle: 'Cara Menggunakan Suara Premium (Google HD)',
      ttsSteps: [
        'Buka [Saya → Pengaturan] bagian Audio & Suara, lalu pilih tombol [Google HD Premium].',
        'Masuk dengan akun Google Anda dan izinkan akses suara (Google Cloud TTS).',
        'Tekan [Perbarui] untuk memuat daftar suara Chirp3-HD terbaru, lalu pilih suara ID/KO/EN dan uji dengan tombol speaker.',
        'Tanpa login Google pun, Anda tetap bisa mendengarkan pelafalan gratis secara instan dengan [Suara Dasar].'
      ],
      apiTitle: 'Cara Mendapatkan Gemini API Key',
      apiSteps: [
        'Masuk ke Google AI Studio (aistudio.google.com/app/apikey) dengan akun Google Anda.',
        'Klik [Create API key] lalu salin kunci yang dibuat.',
        'Tempel di [Saya → Pengaturan], tekan perbarui model, lalu simpan.'
      ],
      pwaTitle: 'Pasang di Ponsel & Tablet',
      pwaSteps: [
        'iPhone / iPad (Safari): Tombol Bagikan → [Tambahkan ke Layar Utama]',
        'Android (Chrome): Menu kanan atas (⋮) → [Instal aplikasi] atau [Tambahkan ke Layar Utama]',
        'Jalankan dari layar utama untuk tampilan layar penuh dan akses kosakata offline.'
      ],
      apiLinkLabel: 'Buka Google AI Studio'
    },
    en: {
      subtitle: 'A quick guide to Malo core features and enabling Google HD Premium voice.',
      quickTitle: 'Core Study Workflow',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. Connect API Key & Fast Default Model',
          desc: 'Enter your Gemini API key in Settings and refresh models. The fastest, lightest model is selected automatically.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. AI Word Generation & 8-Step Tutor Lessons',
          desc: 'Generate up to 30 unique words per topic and launch Malo Tutor for an 8-step deep dive into roots, collocations, real usage, spoken tips, and a quiz.'
        },
        {
          icon: <Languages size={20} color="#0d9488" />,
          title: '3. Real-Time Translation & Quick Save',
          desc: 'Switch between formal and casual styles, listen to native pronunciation, and save useful words straight to your wordbook.'
        },
        {
          icon: <FolderOpen size={20} color="#2563eb" />,
          title: '4. Folders & Study Cart',
          desc: 'Organize words by date, topic, part of speech, or custom folders, and add specific words to your study cart for focused review.'
        },
        {
          icon: <GraduationCap size={20} color="#059669" />,
          title: '5. 4-Mode SRS Study & Mistake Notes',
          desc: 'Practice with Flashcards, Multiple Choice, Spelling, and Speed Match. Missed words are automatically saved in My Page > Incorrect Notes.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. Malo Lounge & Google Drive Backup',
          desc: 'Share posts with photos and Malo stickers in the Lounge, and back up your vocabulary safely via Google Drive in Settings.'
        }
      ],
      setupTitle: 'Setup & Premium Voice Guide',
      ttsTitle: 'How to Listen with Google HD Premium Voice',
      ttsSteps: [
        'Go to [My → Settings] under Audio & Voice and select [Google HD Premium].',
        'Sign in with your Google account in the popup and grant Cloud TTS permission.',
        'Click [Update] to fetch the latest Chirp3-HD native voices, select your preferred ID/KO/EN voices, and preview with the speaker button.',
        'Even without signing in to Google, you can always use [Basic Voice] for free instant pronunciation across the app.'
      ],
      apiTitle: 'Get a Gemini API Key',
      apiSteps: [
        'Sign in to Google AI Studio (aistudio.google.com/app/apikey) with your Google account.',
        'Click [Create API key] and copy the generated key.',
        'Paste it in [My → Settings], refresh models, and save.'
      ],
      pwaTitle: 'Use Like an App on Mobile & Tablet',
      pwaSteps: [
        'iPhone / iPad (Safari): Share button → [Add to Home Screen]',
        'Android (Chrome): Top-right menu (⋮) → [Install app] or [Add to Home screen]',
        'Launch from your home screen for full-screen study and offline access.'
      ],
      apiLinkLabel: 'Open Google AI Studio'
    }
  };

  const c = content[userLang] || content.ko;

  return (
    <div className="page" style={{ maxWidth: '920px', margin: '0 auto' }}>
      <header style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ margin: '0 0 0.3rem', fontSize: '1.45rem', fontWeight: '800', color: 'var(--text-color)' }}>
          {t('nav_guide')}
        </h2>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          {c.subtitle}
        </p>
      </header>

      <h3 style={{ fontSize: '0.95rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
        {c.quickTitle}
      </h3>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: '0.85rem', marginBottom: '1.75rem' }}>
        {c.steps.map((step, idx) => (
          <div key={idx} className="ui-card" style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <div style={{
              width: '38px', height: '38px', borderRadius: '10px',
              background: 'var(--surface-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
            }}>
              {step.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: '800', fontSize: '0.92rem', color: 'var(--text-color)', marginBottom: '0.25rem' }}>
                {step.title}
              </div>
              <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-muted)', lineHeight: '1.55' }}>
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <h3 style={{ fontSize: '0.95rem', fontWeight: '800', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
        {c.setupTitle}
      </h3>

      {/* 프리미엄 음성(Google HD) 전용 가이드 카드 */}
      <section className="ui-card" style={{ marginBottom: '0.85rem', border: '1px solid #c7d2fe', background: '#fafaff' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: '800', fontSize: '0.96rem', color: '#312e81', marginBottom: '0.8rem' }}>
          <Volume2 size={18} color="#4f46e5" /> {c.ttsTitle}
        </div>
        <ol style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.45rem', fontSize: '0.85rem', color: '#334155', lineHeight: '1.6' }}>
          {c.ttsSteps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '0.85rem' }}>
        <section className="ui-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800', fontSize: '0.95rem' }}>
              <Key size={17} color="#2563eb" /> {c.apiTitle}
            </div>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.78rem', fontWeight: '700', color: '#2563eb', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
            >
              {c.apiLinkLabel} <ExternalLink size={12} />
            </a>
          </div>
          <ol style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.55' }}>
            {c.apiSteps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>

        <section className="ui-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '800', fontSize: '0.95rem', marginBottom: '0.85rem' }}>
            <Smartphone size={17} color="#059669" /> {c.pwaTitle}
          </div>
          <ol style={{ margin: 0, paddingLeft: '1.15rem', display: 'grid', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.55' }}>
            {c.pwaSteps.map((s, i) => <li key={i}>{s}</li>)}
          </ol>
        </section>
      </div>
    </div>
  );
};

export default Guide;
