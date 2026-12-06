import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  Sparkles, FolderOpen, GraduationCap, Languages, Cloud,
  Key, ExternalLink, Smartphone, AlertCircle
} from 'lucide-react';

const Guide = () => {
  const { userLang, t } = useLanguage();

  const content = {
    ko: {
      subtitle: 'Inko 핵심 기능을 빠르고 간단하게 익혀보세요.',
      quickTitle: '핵심 학습 흐름',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. API 키 및 최신 AI 모델 연결',
          desc: '설정 탭에서 Gemini API 키를 입력하고 [연결 확인 및 모델 갱신]을 누르면 최신 Gemini 모델을 바로 사용할 수 있습니다.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. AI 맞춤 단어 생성 & 중복 방지',
          desc: '단어 생성 탭에서 원하는 주제와 개수(최대 30개)를 입력하면 내 단어장에 없는 새 단어만 골라 어근·예문·문법·암기 팁까지 자동 생성합니다.'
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
          title: '5. 망각 곡선(SRS) 3모드 학습 & 오답노트',
          desc: '단어 카드, 객관식 퀴즈, 주관식 스펠링 모드로 학습합니다. 틀린 단어는 오답노트에 자동 기록되어 복습 우선순위가 높아집니다.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. 구글 드라이브 백업 & 모바일 앱(PWA)',
          desc: '설정에서 구글 드라이브 백업/복원으로 기기를 바꿔도 데이터를 안전하게 유지하며, 모바일 브라우저의 [홈 화면에 추가]로 앱처럼 실행할 수 있습니다.'
        }
      ],
      setupTitle: '초기 설정 안내',
      apiTitle: 'Gemini API 키 발급 (무료 시작)',
      apiSteps: [
        'Google AI Studio (aistudio.google.com/app/apikey)에 구글 계정으로 로그인합니다.',
        '[Create API key] 버튼을 눌러 새 키를 생성하고 복사합니다.',
        '앱의 [설정] 탭에 키를 붙여넣고 [연결 확인 및 모델 갱신] 후 저장합니다.'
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
      subtitle: 'Pelajari fitur utama Inko secara singkat dan praktis.',
      quickTitle: 'Alur Belajar Utama',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. Hubungkan API Key & Model Terbaru',
          desc: 'Masukkan Gemini API key di tab Pengaturan lalu tekan [Verifikasi & Perbarui Model] untuk menggunakan model Gemini terbaru.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. Buat Kosakata AI Tanpa Duplikat',
          desc: 'Masukkan topik dan jumlah kata (maks. 30). AI membuat kata baru beserta akar kata, contoh kalimat, tata bahasa, dan tips hafalan.'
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
          title: '5. Belajar 3 Mode (SRS) & Catatan Salah',
          desc: 'Berlatih dengan Kartu Kata, Kuis Pilihan Ganda, dan Ejaan. Kata yang salah otomatis masuk Catatan Salah untuk diprioritaskan.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. Cadangan Google Drive & Mode Aplikasi (PWA)',
          desc: 'Cadangkan data ke Google Drive di Pengaturan agar aman saat ganti perangkat, dan tambahkan ke Layar Utama ponsel.'
        }
      ],
      setupTitle: 'Panduan Pengaturan Awal',
      apiTitle: 'Cara Mendapatkan Gemini API Key',
      apiSteps: [
        'Masuk ke Google AI Studio (aistudio.google.com/app/apikey) dengan akun Google Anda.',
        'Klik [Create API key] lalu salin kunci yang dibuat.',
        'Tempel di tab [Pengaturan], tekan perbarui model, lalu simpan.'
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
      subtitle: 'A quick, practical guide to getting the most out of Inko.',
      quickTitle: 'Core Study Workflow',
      steps: [
        {
          icon: <Key size={20} color="#d97706" />,
          title: '1. Connect API Key & Latest Models',
          desc: 'Enter your Gemini API key in Settings and click [Verify & Refresh Models] to load the latest available Gemini models.'
        },
        {
          icon: <Sparkles size={20} color="#4f46e5" />,
          title: '2. AI Word Generation (No Duplicates)',
          desc: 'Enter any topic and count (up to 30). New words not in your wordbook are generated with roots, examples, grammar, and memory tips.'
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
          title: '5. 3-Mode SRS Study & Mistake Notes',
          desc: 'Practice with Flashcards, Multiple Choice, and Spelling. Missed words are automatically tracked in Incorrect Notes for priority review.'
        },
        {
          icon: <Cloud size={20} color="#0284c7" />,
          title: '6. Google Drive Backup & Mobile App (PWA)',
          desc: 'Back up and restore your vocabulary via Google Drive in Settings, and install the app to your phone or tablet home screen.'
        }
      ],
      setupTitle: 'Quick Setup',
      apiTitle: 'Get a Gemini API Key',
      apiSteps: [
        'Sign in to Google AI Studio (aistudio.google.com/app/apikey) with your Google account.',
        'Click [Create API key] and copy the generated key.',
        'Paste it in [Settings], refresh models, and save.'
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
