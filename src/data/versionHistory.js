/**
 * 애플리케이션 버전 정보 및 패치 내역 (업데이트 히스토리)
 * GitHub에 푸시(업데이트)할 때마다 반드시 CURRENT_VERSION 숫자를 올리고
 * PATCH_NOTES 배열 최상단에 최신 수정 내역을 추가합니다.
 */

export const CURRENT_VERSION = 'v20.60';
export const CURRENT_VERSION_DATE = '2026-12-07';
export const CURRENT_VERSION_SUMMARY = "주제별 AI 단어 생성 정밀도 대폭 강화(AI 정밀 재생성 수준 2단어 정밀 배치 + 최소 문장 깊이 강제) 및 캐시 품질 필터 상향";

export const getVersionSummary = (lang = 'ko') => {
  if (lang === 'id') return 'Peningkatan Kualitas Pembuatan Kata AI (Kedalaman Setara Regenerasi Presisi, Batch 2 Kata)';
  if (lang === 'en') return 'Upgraded Topic AI Word Generation Depth to Match Precision Regeneration (2-Word Micro-Batches)';
  return CURRENT_VERSION_SUMMARY;
};

export const PATCH_NOTES = [
  {
    version: 'v20.60',
    date: '2026-12-07',
    badge: 'UPDATE',
    title: "주제별 AI 단어 생성 정밀도 대폭 강화(AI 정밀 재생성 수준 2단어 정밀 배치 + 최소 문장 깊이 강제) 및 캐시 품질 필터 상향",
    title_id: "Peningkatan Kualitas Pembuatan Kata AI (Kedalaman Setara Regenerasi Presisi, Batch 2 Kata)",
    title_en: "Upgraded Topic AI Word Generation Depth to Match Precision Regeneration (2-Word Micro-Batches)",
    highlights: [
      "[AI 단어 생성 정보량 대폭 강화] 기존 5단어 일괄 생성 시 경량 모델이 문법·상황·주의·암기팁을 1줄로 축약하던 현상을 해결하기 위해 1회 2단어 정밀 분할 배치로 전환하고, 각 항목(문법 2~3문장, 상황 2문장, 주의 1~2문장, 암기팁·단짝표현 2문장, 전수 어절 분해)에 AI 정밀 재생성과 동일한 고밀도 작성 기준을 강제했습니다.",
      "[구버전 저품질 캐시 차단 & defaultPos 스코프 버그 수정] 빈약한 캐시 단어가 유입되지 않도록 품질 기준을 상향하고, 품사 기본값 참조 오류를 함께 수정했습니다."
    ],
    highlights_id: [
      "[Kedalaman Pembuatan Kata AI] Mengubah batch menjadi 2 kata presisi dengan standar penjelasan tata bahasa, konteks, catatan, dan tips hafalan setara Regenerasi Presisi."
    ],
    highlights_en: [
      "[Precision-Grade AI Word Generation] Reduced batch size to 2 words and enforced multi-sentence depth across grammar, context, cautions, memory tips, and full word breakdowns."
    ]
  },
  {
    version: 'v20.59',
    date: '2026-12-07',
    badge: 'UPDATE',
    title: "단어장 상단 'AI 단어 생성' 바로가기 버튼 및 빈 단어장 Malo AI 생성 유도 카드 추가",
    title_id: "Tombol Pintas 'Buat Kata AI' di Header Kosakata & Kartu Ajakan Buat Kosakata Pertama",
    title_en: "Added 'AI Word Gen' Shortcut Button in Wordbook Header & Empty-State AI Creation CTA Card",
    highlights: [
      "[단어장 상단 'AI 단어 생성' 버튼 상시 배치] 단어장 헤더에 바로 AI 단어 생성 페이지로 이동하는 버튼을 배치해 마이페이지를 거치지 않고도 즉시 새 단어를 만들 수 있습니다.",
      "[빈 단어장 AI 생성 유도 카드 개편] 저장된 단어가 없는 사용자에게 Malo 마스코트와 함께 [AI로 첫 단어장 만들기] · [번역기 열기] 유도 버튼을 3개국어로 제공합니다."
    ],
    highlights_id: [
      "[Tombol Buat Kata AI di Kosakata] Menambahkan tombol pintas di header dan layar kosong kosakata agar pengguna baru langsung mudah membuat kata AI."
    ],
    highlights_en: [
      "[Direct AI Word Gen CTA in Wordbook] Added an always-visible AI Word Gen button in the Wordbook header and a welcoming CTA card when the wordbook is empty."
    ]
  },
  {
    version: 'v20.58',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "인도네시아어·영어 사용자 전용 100% 모국어 AI 특강 프롬프트 분리 및 언어 불일치 캐시 자동 재생성",
    title_id: "Prompt Kuliah Guru AI 100% Bahasa Indonesia/Inggris Sesuai Bahasa Ibu Pengguna & Auto-Perbarui Cache",
    title_en: "Dedicated 100% Native-Language (ID/EN/KO) AI Tutor Prompts & Auto-Regeneration of Mismatched Caches",
    highlights: [
      "[인도네시아어·영어 사용자 전용 AI 특강 프롬프트 분리] 기존 한국어 프롬프트 하나로 요청해 인도네시아어·영어 사용자에게도 한국어로 강의가 생성되던 문제를 완전히 해결하고, 인도네시아어 사용자에게는 100% Bahasa Indonesia 프롬프트, 영어 사용자에게는 100% English 프롬프트로 강의를 생성하도록 분리했습니다.",
      "[언어 불일치 특강 캐시 자동 재생성] 인도네시아어·영어 사용자가 기존에 한국어로 잘못 캐시된 특강을 열면 자동으로 감지해 사용자의 모국어 강의로 즉시 다시 생성합니다."
    ],
    highlights_id: [
      "[Kuliah Guru AI 100% Bahasa Indonesia] Memisahkan prompt khusus Bahasa Indonesia dan Bahasa Inggris agar guru AI selalu mengajar sepenuhnya dalam bahasa ibu pengguna."
    ],
    highlights_en: [
      "[100% Native-Language AI Tutor Prompts] Separated dedicated Indonesian, English, and Korean prompts so AI lessons are always taught in the user's native language."
    ]
  },
  {
    version: 'v20.57',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "Google OAuth 리디렉션 URI 끝 슬래시(/) 제거로 redirect_uri_mismatch 오류 완전 해결",
    title_id: "Perbaikan redirect_uri_mismatch Google OAuth (Menghapus Garis Miring Akhir)",
    title_en: "Fixed Google OAuth redirect_uri_mismatch by Removing Trailing Slash",
    highlights: [
      "[redirect_uri_mismatch 완전 해결] Google Cloud Console에 등록된 리디렉션 URI(https://indo-word-app.vercel.app)와 정확히 일치하도록 끝 슬래시(/)를 제거했습니다."
    ],
    highlights_id: [
      "[Perbaikan redirect_uri_mismatch] Menyamakan redirect_uri tepat dengan pengaturan Google Cloud Console tanpa garis miring akhir."
    ],
    highlights_en: [
      "[Fixed redirect_uri_mismatch] Removed trailing slash from redirect_uri to match the exact registered origin in Google Cloud Console."
    ]
  },
  {
    version: 'v20.56',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "설정 페이지 Google 클라우드·드라이브·프리미엄 음성 연동 버튼 팝업 차단 무반응 해결(자동 리다이렉트 연동 지원)",
    title_id: "Perbaikan Tombol Login Google Cloud/Drive/TTS di Pengaturan agar Berfungsi Tanpa Pop-up",
    title_en: "Fixed Unresponsive Google Cloud/Drive/TTS Buttons in Settings with Automatic No-Popup Redirect",
    highlights: [
      "[설정 Google 연동 버튼 무반응 완전 해결] 팝업이 차단된 브라우저/PWA에서 [구글 로그인] 및 [Google 계정 연동하고 프리미엄 음성 켜기] 버튼이 무반응이던 원인을 해결해, 팝업 차단 시 자동으로 현재 창 이동(Redirect) 방식으로 Google 드라이브·프리미엄 음성 연동을 완료하고 설정 화면으로 복귀합니다."
    ],
    highlights_id: [
      "[Perbaikan Tombol Google di Pengaturan] Saat pop-up diblokir, tombol hubungkan Google Drive & Suara HD otomatis beralih ke mode redirect halaman ini."
    ],
    highlights_en: [
      "[Fixed Settings Google Connect Buttons] Automatically falls back to same-tab OAuth redirect when popups are blocked so Drive backup/restore and HD Voice always connect."
    ]
  },
  {
    version: 'v20.55',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "팝업 차단 환경(popup_failed_to_open) 완벽 대응: 팝업 없는 현재 창 Google OAuth 로그인 및 Google One Tap 자동 지원",
    title_id: "Login Google Tanpa Pop-up (Redirect Halaman Ini) & Google One Tap Otomatis",
    title_en: "Zero-Popup Google Redirect Sign-In & Automatic Google One Tap for Popup-Blocked Browsers",
    highlights: [
      "[팝업 없는 현재 창 Google 로그인 추가] 브라우저가 팝업을 차단(popup_failed_to_open)하더라도 현재 탭 이동 방식으로 Google 계정에 바로 로그인하고 자동 복귀할 수 있도록 구현했습니다.",
      "[Google One Tap(FedCM) 자동 표시] 로그인 화면 진입 시 팝업 없이 브라우저 네이티브 Google 원탭 로그인을 자동 호출해 클릭 한 번으로 즉시 로그인할 수 있습니다."
    ],
    highlights_id: [
      "[Login Google Tanpa Pop-up] Menambahkan login redirect langsung di halaman saat ini serta Google One Tap otomatis bagi browser yang memblokir pop-up."
    ],
    highlights_en: [
      "[No-Popup Google Redirect Login] Added full-page redirect OAuth sign-in and automatic Google One Tap so login works even when browser popups are blocked."
    ]
  },
  {
    version: 'v20.54',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "로그인 화면 Google 버튼 DOM 충돌(NotFoundError: removeChild) 긴급 수정",
    title_id: "Perbaikan Cepat Error removeChild pada Layar Login Google",
    title_en: "Hotfix for React removeChild DOM Error on Google Login Screen",
    highlights: [
      "[로그인 화면 removeChild 크래시 긴급 수정] Google 로그인 버튼이 주입되는 빈 컨테이너와 React 로딩 텍스트 노드를 완전히 분리해 로드 중 발생하던 NotFoundError를 해결했습니다."
    ],
    highlights_id: [
      "[Perbaikan removeChild] Memisahkan wadah tombol Google dari elemen teks React agar tidak terjadi NotFoundError saat halaman dimuat."
    ],
    highlights_en: [
      "[Fixed removeChild Crash] Separated the Google Sign-In mount container from React-managed loading text to prevent DOM reconciliation errors."
    ]
  },
  {
    version: 'v20.53',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "Vercel COOP 팝업 허용 헤더 추가 및 공식 Google 로그인(FedCM) + 사전 초기화 OAuth2 이중 로그인 안정화",
    title_id: "Header COOP Vercel & Login Google Ganda (Tombol Resmi FedCM + OAuth2 Stabil)",
    title_en: "Added Vercel COOP Header & Dual Google Sign-In (Official FedCM Button + Pre-Initialized OAuth2)",
    highlights: [
      "[Vercel COOP 헤더 추가] vercel.json에 Cross-Origin-Opener-Policy: same-origin-allow-popups 헤더를 적용해 Google 로그인 팝업 통신 차단 문제를 해결했습니다.",
      "[이중 Google 로그인 안정화] 숫자 width(300px)와 FedCM을 적용한 공식 Google 로그인 버튼을 기본 제공하고, 사전 초기화된 OAuth2 계정 선택 버튼도 함께 지원합니다."
    ],
    highlights_id: [
      "[Header COOP & Login Google Ganda] Menambahkan header COOP di Vercel serta mendukung tombol resmi Google (FedCM) dan OAuth2 pop-up."
    ],
    highlights_en: [
      "[Vercel COOP Header & Dual Sign-In] Added same-origin-allow-popups header and paired the official FedCM Google button (numeric width) with a pre-initialized OAuth2 fallback."
    ]
  },
  {
    version: 'v20.52',
    date: '2026-12-07',
    badge: 'BUGFIX',
    title: "첫 로그인 화면 세로 중앙 정렬 개편 및 Google 로그인 버튼 무반응(GSI) 문제 해결",
    title_id: "Perapian Tata Letak Halaman Login & Perbaikan Tombol Login Google Tidak Merespons",
    title_en: "Centered Login Card Layout Alignment & Fixed Unresponsive Google Sign-In Button",
    highlights: [
      "[첫 화면 중앙 정렬 수정] 언어 선택 바와 Malo 마스코트 이미지가 가로로 어긋나 배치되던 문제를 세로 중앙 플렉스 정렬로 깔끔하게 정리했습니다.",
      "[Google 로그인 무반응 오류 해결] 기존 GSI iframe 버튼이 일부 브라우저/PWA에서 클릭 무반응이 되던 문제를 Google OAuth 2.0 직접 팝업 로그인(계정 선택 지원)으로 교체해 모든 기기에서 즉시 반응하도록 개선했습니다."
    ],
    highlights_id: [
      "[Tata Letak Login Rapi] Menyelaraskan pemilih bahasa, maskot Malo, judul, dan tombol login di tengah secara vertikal.",
      "[Perbaikan Login Google] Mengganti tombol iframe GSI dengan Google OAuth langsung agar langsung merespons di semua browser dan ponsel."
    ],
    highlights_en: [
      "[Centered Login Layout] Aligned the language switcher, Malo mascot, title, and sign-in button into a clean vertical centered column.",
      "[Fixed Unresponsive Google Sign-In] Replaced the flaky GSI iframe button with direct Google OAuth 2.0 account-picker sign-in for reliable response on all devices."
    ]
  },
  {
    version: 'v20.51',
    date: '2026-12-06',
    badge: 'BUGFIX',
    title: "구글 드라이브 백업·복원 401 인증 만료 오류 자동 토큰 갱신 및 즉시 재시도 수정",
    title_id: "Perbaikan Error 401 Cadangan Google Drive dengan Pembaruan Token Otomatis",
    title_en: "Fixed Google Drive Backup/Restore 401 Auth Expiry with Automatic Token Refresh & Retry",
    highlights: [
      "[구글 드라이브 백업/복원 401 만료 오류 해결] 1시간이 지나 Google OAuth 액세스 토큰이 만료된 상태에서 백업이나 복원을 누르면 401 오류가 나던 문제를 수정했습니다. 이제 토큰 만료 또는 401 감지 시 자동으로 Google 인증을 갱신하고 백업·복원을 즉시 완료합니다."
    ],
    highlights_id: [
      "[Perbaikan 401 Google Drive] Memperbarui token Google OAuth secara otomatis dan mengulangi proses cadangan/pemulihan saat token kedaluwarsa."
    ],
    highlights_en: [
      "[Fixed Google Drive 401 Error] Automatically refreshes expired Google OAuth tokens and retries Drive backup/restore seamlessly."
    ]
  },
  {
    version: 'v20.50',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "iOS·안드로이드 홈 화면 바로가기(PWA) 앱 아이콘 및 앱 이름 Malo 마스코트로 전면 교체",
    title_id: "Pembaruan Ikon & Nama Aplikasi Layar Utama iOS/Android (PWA) dengan Maskot Malo",
    title_en: "Updated iOS & Android Home Screen (PWA) App Icons and Name to Malo Mascot",
    highlights: [
      "[iOS · 안드로이드 홈 화면 앱 아이콘 Malo 교체] 기존 바나나 나나 아이콘(apple-touch-icon, pwa-192, pwa-512, favicon)을 새 Malo 강아지·토끼 마스코트 정사각형 고화질 아이콘으로 교체했습니다.",
      "[PWA 매니페스트 및 iOS 메타태그 완비] 홈 화면 설치 시 표시되는 앱 이름을 'Malo'로 변경하고, iOS Safari 전용 apple-touch-icon 링크와 캐시 무효화 쿼리(?v=malo2)를 적용했습니다."
    ],
    highlights_id: [
      "[Ikon Layar Utama Malo Baru] Mengganti semua ikon PWA iOS & Android menjadi maskot Malo dan mengubah nama aplikasi menjadi 'Malo'."
    ],
    highlights_en: [
      "[New Malo Home Screen Icons] Replaced all iOS & Android PWA icons with the new Malo Puppy & Bunny mascot and updated the app short name to 'Malo'."
    ]
  },
  {
    version: 'v20.49',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "Malo 라운지 게시글 및 댓글 원클릭 AI 번역 아이콘 버튼 추가",
    title_id: "Tombol Ikon Terjemahan AI Sekali Klik untuk Postingan & Komentar di Malo Lounge",
    title_en: "One-Click AI Translate Icon Button for Malo Lounge Posts & Comments",
    highlights: [
      "[라운지 게시글·댓글 번역 버튼 신설] 각 게시글 하단 리액션 바와 댓글 우측에 번역 아이콘 버튼을 추가해, 클릭 한 번으로 외국인 사용자의 글과 댓글을 내 모국어로 즉시 번역해 볼 수 있습니다.",
      "[번역 토글 및 캐시] 이미 번역한 글은 다시 눌러도 추가 API 호출 없이 원문/번역 보기를 즉시 전환할 수 있으며, 내 모국어로 쓰인 글은 내가 배우는 언어로 자동 번역됩니다."
    ],
    highlights_id: [
      "[Tombol Terjemahan di Malo Lounge] Menambahkan ikon terjemahan pada setiap postingan dan komentar agar dapat langsung diterjemahkan ke bahasa Anda."
    ],
    highlights_en: [
      "[One-Click Lounge Translation] Added a translate icon button on every post and comment to instantly translate between languages with toggleable cached results."
    ]
  },
  {
    version: 'v20.48',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "단어장 'AI 특강' 라벨 버튼 직관화, 특강 화면 다음 챕터 함께 보기(PC 빈공간 해소) 및 모바일 본문 가독 공간 대폭 확대",
    title_id: "Tombol 'Kuliah AI' Lebih Jelas di Kosakata, Pratinjau Bab Berikutnya & Ruang Baca Lebih Luas di Ponsel",
    title_en: "Clear 'AI Lesson' Button Label, Dual-Chapter Next-Step View & Maximized Mobile Reading Space",
    highlights: [
      "[단어장 'AI 특강' 버튼 직관성 개선] 기존 학사모 아이콘만 있던 버튼을 아이콘+텍스트 라벨([AI 특강] / [Kuliah AI] / [AI Lesson]) 필 버튼으로 변경해 처음 사용하는 분도 기능을 즉시 알 수 있도록 개선했습니다.",
      "[특강 다음 챕터 함께 보기 (빈 공간 완벽 활용)] PC와 태블릿에서 현재 챕터 아래 비어 있던 영역에 다음 챕터 전체 내용을 함께 표시하며, 클릭하면 즉시 해당 챕터로 이동합니다.",
      "[모바일 본문 영역 대폭 확대] 스마트폰에서 헤더·여백·글자 크기를 비율에 맞게 슬림화하여 한 화면에 훨씬 많은 강의 내용이 보이도록 최적화했습니다."
    ],
    highlights_id: [
      "[Tombol 'Kuliah AI' Lebih Jelas] Mengganti ikon tanpa teks menjadi tombol pil berlabel jelas (Kuliah AI).",
      "[Tampilan 2 Bab Sekaligus & Optimasi Ponsel] Menampilkan bab berikutnya di bawah bab aktif untuk mengisi ruang kosong PC serta memperluas area baca di ponsel."
    ],
    highlights_en: [
      "[Clear 'AI Lesson' Pill Button] Replaced the unlabeled graduation cap icon with an explicit icon + text pill button.",
      "[Dual-Chapter View & Mobile Density] Displays the next chapter right below the active slide to eliminate blank desktop space and expands readable text area on phones."
    ]
  },
  {
    version: 'v20.47',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "모바일 선생님 특강 하단 재생 버튼 1줄 슬림 최적화 및 미설정 사용자용 API 키·AI 모델 초기 설정 안내 배너 추가",
    title_id: "Tombol Pemutar Kuliah Guru Lebih Ringkas di Ponsel & Panduan Cepat Pengaturan API Key dan Model AI",
    title_en: "Compact Single-Row Mobile Tutor Playback Bar & Clean API Key / AI Model Quick-Start Setup Banner",
    highlights: [
      "[모바일 특강 재생 컨트롤 1줄 슬림 개편] 스마트폰에서 3줄로 크게 쌓이던 [이전 · 이 슬라이드 듣기 · 전체 연속 듣기 · 다음] 버튼을 화면 비율에 맞는 36px 단일 가로줄로 압축해 강의 본문 가독 공간을 크게 넓혔습니다.",
      "[API 키 발급 · AI 모델 선택 초기 설정 배너(ApiSetupBanner) 신설] Gemini API 키가 아직 연결되지 않은 사용자에게 [1. 무료 API 키 발급 및 입력 → 2. AI 모델 선택] 단계와 바로가기 버튼을 깔끔하게 안내하며, 키를 저장하면 즉시 자동으로 사라집니다."
    ],
    highlights_id: [
      "[Kontrol Kuliah 1 Baris di Ponsel] Merampingkan tombol pemutar kuliah di layar ponsel menjadi satu baris tipis (36px) agar teks materi lebih lega.",
      "[Banner Panduan Awal API Key & Model AI] Menampilkan panduan 2 langkah bersih untuk pengguna baru yang belum memasukkan Gemini API key, dan otomatis hilang setelah tersimpan."
    ],
    highlights_en: [
      "[Compact 1-Row Mobile Tutor Controls] Compressed the 3-row mobile playback bar into a sleek 36px single row so the lesson content has maximum readable space.",
      "[Clean API Key & Model Quick-Start Banner] Guides first-time users through getting a free Gemini API key and picking a model, then auto-hides the moment a key is saved."
    ]
  },
  {
    version: 'v20.46',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "Malo 고밀도 학습지 스타일 PDF 내보내기 전면 개편(학습 언어 강조·품사/어근/유사어/반대어/암기팁 포함) 및 잔여 나나 문구 완전 제거",
    title_id: "Pembaruan Ekspor PDF Bergaya Lembar Belajar Malo (Fokus Bahasa Target, Kelas Kata, Akar, Sinonim & Tips)",
    title_en: "Redesigned High-Density Malo Study Sheet PDF Export (Target-Language Focus, POS, Root, Synonyms & Tips)",
    highlights: [
      "[Malo 고밀도 A4 학습지 PDF 전면 개편] 기존 '나나와 함께 공부하는 인코 단어장' 헤더를 Malo 마스코트·학습 방향 배지(ID → KO 등)가 포함된 Malo 맞춤형 학습 단어장으로 교체하고, 체크박스·번호·품사·어근·발음·격식/구어 예문·유사어·반대어·암기 팁까지 A4 한 장에 알차게 담았습니다.",
      "[학습 대상 언어 강조 & 역방향 단어 자동 교정] 모국어가 크게 강조되던 문제를 해결해 배우려는 언어 단어와 예문이 크고 진하게 강조되도록 수정했습니다.",
      "[품사(동사/명사 등) 오표기 수정] 인도네시아어 품사 표기(Kata Kerja 등)와 누락 품사 추론을 보강해 동사가 명사로 잘못 표시되던 문제를 해결했습니다."
    ],
    highlights_id: [
      "[Ekspor PDF Lembar Belajar Malo] Mengganti header lama menjadi Malo dengan tata letak padat berisi kotak centang, kelas kata, akar kata, contoh formal/santai, sinonim, antonim, dan tips.",
      "[Fokus Bahasa Target] Kata dan kalimat bahasa yang sedang dipelajari kini ditampilkan paling besar dan jelas."
    ],
    highlights_en: [
      "[High-Density Malo Study Sheet PDF] Replaced legacy Nana branding with a clean Malo A4 study sheet featuring checkboxes, POS badges, roots, pronunciation, formal/casual examples, synonyms, antonyms, and memory tips.",
      "[Target-Language Emphasis & POS Fix] Automatically highlights the target study language prominently and fixes verb-to-noun POS mislabeling."
    ]
  },
  {
    version: 'v20.45',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "중앙 통계 한글 깨짐(UTF-8) 정화·국가 코드 통합 집계 및 지표 대시보드(7일 추이·기능 비중·기간 필터) 전면 개편",
    title_id: "Perbaikan Teks Rusak UTF-8 di Statistik Pusat & Pembaruan Dasbor Analitik (Tren 7 Hari & Ringkasan Fitur)",
    title_en: "Fixed UTF-8 Corrupted Country Text in Central Analytics & Redesigned Metrics Dashboard (7-Day Trend & Feature Breakdown)",
    highlights: [
      "[한글 깨짐() 정화 및 국가 중복 카드 완전 해결] 구버전 로그에 섞여 있던 깨진 문자(대민국 등)를 자동 정화하고 국가 코드(KR·ID 등) 기준으로 단일 병합하여 대한민국 카드가 여러 개로 쪼개지던 문제를 해결했습니다.",
      "[중앙 통계 대시보드 UI 및 집계 시스템 전면 개편] 상단 전역 기간 필터(전체·오늘·7일·30일)가 KPI, 최근 7일 일별 활동/방문자 추이 그래프, 기능별 사용 비중 TOP 6, 국가 분포, 사용자 요약에 일괄 반영되도록 개편했습니다.",
      "[KST 시간 포맷 통일 및 클라우드 24H 상태 표시] UTC 원문 타임스탬프를 한국시간(KST)으로 통일하고, 24시간 클라우드 수집(/api/logs) 연결 상태와 출처 배지를 직관적으로 표시합니다."
    ],
    highlights_id: [
      "[Perbaikan Teks Rusak & Penggabungan Negara] Membersihkan karakter rusak dan menggabungkan statistik berdasarkan kode negara (KR, ID, dll.).",
      "[Pembaruan UI & Sistem Analitik] Menambahkan filter periode global, grafik tren 7 hari, proporsi fitur TOP 6, dan ringkasan pengguna yang rapi."
    ],
    highlights_en: [
      "[UTF-8 Sanitization & Canonical Country Grouping] Cleans corrupted characters and merges country stats by ISO code (KR, ID, etc.) to eliminate duplicate cards.",
      "[Redesigned Analytics Dashboard] Added global date-range filtering across KPIs, a 7-day activity/visitor chart, top 6 feature usage bars, and clean KST timestamps."
    ]
  },
  {
    version: 'v20.44',
    date: '2026-12-06',
    badge: 'BUGFIX',
    title: "Malo 선생님 특강 언어 역전(모국어를 강의하던 버그) 원천 차단 및 잘못 캐시된 강의 자동 재교정",
    title_id: "Perbaikan Bug Arah Bahasa Kuliah Guru Malo (Selalu Mengajar Bahasa Target) & Pembaruan Cache Otomatis",
    title_en: "Fixed Malo Tutor Language Direction Bug (Always Teaches Target Language) & Auto-Corrected Cached Lessons",
    highlights: [
      "[특강 언어 역전 버그 완벽 수정] 단어장에 역방향으로 저장된 단어(예: word='도와주다', meaning='membantu, menolong')나 study_lang이 모국어와 겹치는 단어에서도 반드시 학습 대상 언어(예: 인도네시아어)를 모국어로 강의하도록 자동 교정 로직을 적용했습니다.",
      "[잘못 캐시된 구버전 특강 자동 감지·재생성] 이미 모국어 단어를 강의하도록 잘못 저장된 기존 특강 캐시가 있으면 자동으로 감지해 올바른 학습 언어 강의로 즉시 다시 생성합니다.",
      "[특강 카드 상단 여백 최적화] 단계 탭 바로 아래에 강의 카드가 깔끔하게 배치되도록 상단 불필요한 빈 여백을 제거했습니다."
    ],
    highlights_id: [
      "[Perbaikan Arah Bahasa Kuliah] Secara otomatis mendeteksi dan memperbaiki kata yang tersimpan terbalik agar guru selalu mengajarkan bahasa yang sedang dipelajari.",
      "[Auto-Perbarui Cache Salah] Jika kuliah lama tersimpan dalam arah bahasa yang keliru, sistem otomatis membuat ulang dengan bahasa target yang benar."
    ],
    highlights_en: [
      "[Fixed Reversed-Language Lectures] Automatically detects swapped word/meaning entries or mismatched study_lang so Malo Tutor always teaches your active target language.",
      "[Auto-Regenerate Bad Cached Lectures] Detects and automatically regenerates previously cached lectures that taught the native language by mistake."
    ]
  },
  {
    version: 'v20.43',
    date: '2026-12-06',
    badge: 'BUGFIX',
    title: "Malo 선생님 특강 마스코트 이미지 누락 수정 및 중앙 통계 24시간 전 세계 사용자 클라우드 로그 수집(/api/logs) 구축",
    title_id: "Perbaikan Gambar Maskot Kuliah Guru Malo & Koleksi Log Pengunjung Cloud 24/7 (/api/logs)",
    title_en: "Fixed Malo Tutor Mascot Image & Added 24/7 Cross-Device Cloud Analytics Endpoint (/api/logs)",
    highlights: [
      "[Malo 선생님 특강 이미지 누락 수정] 특강 상단 좌측과 로딩 화면에서 파일명 불일치로 깨지던 토끼 마스코트 이미지를 정상 경로(/images/malo/sticker-study.jpg)로 수정했습니다.",
      "[중앙 통계 24시간 전 세계 사용자 수집(/api/logs)] PC 터널 주소 미동기화나 PC 종료 시 다른 사용자 접속 기록이 누락되던 문제를 해결하고, Vercel 서버리스 API(/api/logs)를 통해 모든 기기의 방문·로그인·학습 활동이 중앙 통계에 자동 통합되도록 개선했습니다."
    ],
    highlights_id: [
      "[Perbaikan Gambar Kuliah Guru Malo] Memperbaiki jalur gambar maskot kelinci yang rusak di header dan layar pemuatan (/images/malo/sticker-study.jpg).",
      "[Log Pengunjung Cloud 24/7 (/api/logs)] Menambahkan endpoint serverless Vercel agar semua kunjungan dan aktivitas pengguna dari perangkat lain selalu tercatat di Statistik Pusat."
    ],
    highlights_en: [
      "[Fixed Malo Tutor Images] Corrected the broken bunny mascot image path in the modal header and loading screen to /images/malo/sticker-study.jpg.",
      "[24/7 Cross-Device Cloud Analytics (/api/logs)] Added a Vercel serverless logging endpoint backed by GitHub (dict-data branch) so all visitors across devices appear reliably in Central Statistics even without a PC tunnel."
    ]
  },
  {
    version: 'v20.42',
    date: '2026-12-06',
    badge: 'UPDATE',
    title: "설정 AI 모델 라인업 5종(3.1·3.5 Flash Lite, 3.6·3.8 Flash, 4 Hydrogen) 확정 및 모델별 3개국어 상세 설명 적용",
    title_id: "Daftar 5 Model AI Resmi (3.1/3.5 Flash Lite, 3.6/3.8 Flash, 4 Hydrogen) & Deskripsi Lengkap 3 Bahasa",
    title_en: "Finalized 5-Model AI Lineup (3.1/3.5 Flash Lite, 3.6/3.8 Flash, 4 Hydrogen) with 3-Language Guides",
    highlights: [
      "[핵심 5종 AI 모델 라인업 고정] 설정의 AI 모델 목록을 Gemini 3.1 Flash Lite(기본값), Gemini 3.5 Flash Lite, Gemini 3.6 Flash, Gemini 3.8 Flash, Gemini 4 Hydrogen 5종으로 깔끔하게 확정했습니다.",
      "[모델별 3개국어 맞춤 설명 카드] 5개 모델 각각에 대해 속도·용도·특징을 한국어·인도네시아어·영어로 쉽게 이해할 수 있도록 전용 가이드를 추가했습니다."
    ],
    highlights_id: [
      "[5 Model AI Utama] Menetapkan daftar model AI ke Gemini 3.1 Flash Lite (default), 3.5 Flash Lite, 3.6 Flash, 3.8 Flash, dan 4 Hydrogen.",
      "[Panduan 3 Bahasa per Model] Menambahkan deskripsi khusus untuk masing-masing dari 5 model dalam bahasa Korea, Indonesia, dan Inggris."
    ],
    highlights_en: [
      "[Curated 5-Model Lineup] Locked the AI selector to Gemini 3.1 Flash Lite (default), 3.5 Flash Lite, 3.6 Flash, 3.8 Flash, and 4 Hydrogen.",
      "[Tailored 3-Language Descriptions] Added dedicated KO/ID/EN explanations highlighting speed and best use cases for each of the 5 models."
    ]
  },
  {
    version: 'v20.41',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "Malo 선생님 특강 UI 전면 개편, 8단계 심화 커리큘럼 프롬프트 고도화 및 프리미엄 음성(Google HD) 설정 가이드 추가",
    title_id: "Pembaruan UI Kuliah Guru Malo, Kurikulum AI 8 Tahap Lebih Mendalam & Panduan Suara Premium Google HD",
    title_en: "Malo Tutor Modal UI Redesign, Deeper 8-Step Curriculum Prompt & Google HD Premium Voice Guide",
    highlights: [
      "[Malo 선생님 특강 모달 UI 전면 개편] Malo 열공 토끼 마스코트, 상단 커리큘럼 단계별 빠른 이동 탭, 가독성 높은 좌측 정렬 본문, 핵심 요약 콜아웃 박스, 줄바꿈 없는 반응형 재생 컨트롤 바로 세련되게 개편했습니다.",
      "[8단계 심화 강의 커리큘럼 프롬프트 고도화] 기존 7단계 기본 설명을 핵심 이미지 → 어근·접사 및 파생어 확장 → 원어민 필수 단짝 표현(Collocation) → 격식/일상 실전 예문 → 현지 구어체 팁 → 유사어 비교 및 흔한 실수 → 실전 돌발 퀴즈 → 정답 해설·핵심 요약의 8단계 실전 커리큘럼으로 대폭 강화했습니다.",
      "[프리미엄 원어민 음성(Google HD) 가이드 추가] 설정 탭 오디오 영역과 이용 가이드에 Google 계정 연동 → Chirp3-HD 목록 갱신 → 성우 선택·테스트 방법을 한국어·인도네시아어·영어 3개국어로 알기 쉽게 추가했습니다."
    ],
    highlights_id: [
      "[UI Kuliah Guru Malo Baru] Desain bersih bertema Malo dengan maskot kelinci belajar, tab navigasi kurikulum, kotak ringkasan inti, dan kontrol pemutar responsif.",
      "[Kurikulum AI 8 Tahap Mendalam] Ditingkatkan dengan akar kata & turunan, pasangan kata (kolokasi), contoh formal/santai, gaya lisan, perbandingan nuansa, dan kuis terapan.",
      "[Panduan Suara Premium Google HD] Menambahkan langkah jelas cara menghubungkan akun Google dan memilih suara Chirp3-HD di Pengaturan & Panduan."
    ],
    highlights_en: [
      "[Redesigned Malo Tutor Modal] Refreshed with the Malo Study Bunny mascot, clickable curriculum step tabs, readable card typography, key takeaway callouts, and responsive playback controls.",
      "[Deeper 8-Step Curriculum Prompt] Upgraded lessons to cover core image, root/affix & derived words, native collocations, formal vs casual examples, spoken tips, nuance & common mistakes, applied quiz, and recap.",
      "[Google HD Premium Voice Guide] Added clear step-by-step instructions in Settings and Guide (KO/ID/EN) explaining how to connect Google and activate Chirp3-HD voices."
    ]
  },
  {
    version: 'v20.40',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "Malo 라운지 게시판 전 기기 실시간 서버 동기화 및 AI 모델 리스트 핵심 대표 모델 정리·최경량 기본값 적용",
    title_id: "Sinkronisasi Server Lintas Perangkat Malo Lounge & Daftar Model AI Ringkas dengan Default Tercepat",
    title_en: "Cross-Device Malo Lounge Server Sync & Streamlined AI Model List with Fastest Lightest Default",
    highlights: [
      "[Malo 라운지 전 기기 서버 동기화(/api/community)] 게시글·댓글·좋아요·북마크·사진·스티커가 내 기기 브라우저에만 남던 문제를 해결하고, Vercel 서버리스 API와 GitHub 저장소(dict-data 브랜치)를 연동해 모든 기기에서 동일한 게시판 내용을 실시간으로 공유합니다.",
      "[AI 모델 목록 대폭 정리 (최대 6개 대표 모델)] 단어 생성·번역·강의 노트에 필요 없는 이미지 생성 모델(image/imagen 등), 사용 불가 모델(argon), 중복 스냅샷·실험 모델을 완전히 필터링하고 핵심 텍스트/추론 대표 모델만 간결하게 표시합니다.",
      "[가장 빠르고 가벼운 모델 기본 설정 + 사용자 선택 영구 유지] 최초 접속 시 가장 빠르고 가벼운 Flash/Lite 계열 모델이 자동 기본값으로 적용되며, 사용자가 다른 모델로 변경하면 이후에도 변경한 모델이 그대로 유지됩니다."
    ],
    highlights_id: [
      "[Sinkronisasi Lintas Perangkat Malo Lounge (/api/community)] Postingan, komentar, suka, simpan, foto, dan stiker kini tersimpan di server sehingga dapat dilihat dari semua perangkat.",
      "[Daftar Model AI Ringkas (Maks 6 Model Utama)] Menghapus model gambar, model argon yang tidak aktif, dan duplikat eksperimental sehingga hanya model teks/penalaran utama yang tampil.",
      "[Default Tercepat & Pilihan Pengguna Tersimpan] Secara otomatis memilih model tercepat dan teringan sebagai default, dan tetap mempertahankan model yang dipilih pengguna."
    ],
    highlights_en: [
      "[Cross-Device Malo Lounge Sync (/api/community)] Connected posts, comments, likes, bookmarks, photos, and stickers to a Vercel serverless API backed by GitHub (dict-data branch) so content persists across all devices.",
      "[Streamlined AI Model List (Max 6 Canonical Models)] Filtered out image models, unusable argon models, and redundant dated/experimental snapshots to show only core text & reasoning models.",
      "[Fastest Lightest Default & Persistent Choice] Automatically defaults to the fastest lightweight Flash/Lite model while preserving any valid model the user manually selects."
    ]
  },
  {
    version: 'v20.39',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "5개 핵심 탭 네비게이션 다이어트, 마이페이지 신설 및 학습하기(플래시카드·4지선다·스펠링) Malo 컨셉 UI 전면 개편",
    title_id: "Navigasi 5 Tab Simpel, Halaman Saya Baru & Pembaruan UI Belajar (Kartu, Kuis, Ejaan) Bertema Malo",
    title_en: "Streamlined 5-Tab Navigation, New My Page & Malo-Themed Flashcard, Quiz, and Spelling UI Overhaul",
    highlights: [
      "[5개 핵심 탭으로 메뉴 다이어트] 복잡하던 10개 상단/하단 메뉴를 [홈 · 단어장 · 학습 · 라운지 · 마이] 5개로 간결하게 압축했습니다.",
      "[마이페이지(/mypage) 신설] 내 프로필·Malo 마스코트·학습 요약과 함께 단어 생성, 실시간 번역, 오답노트(오답 배지 포함), 이용 가이드, 설정, 관리자 메뉴를 깔끔한 리스트 카드로 통합 배치했습니다.",
      "[학습하기 3모드 UI 전면 개편 & 바나나 캐릭터 완전 제거] 플래시카드·객관식 퀴즈·주관식 스펠링 화면의 두꺼운 원색 테두리와 기존 바나나 캐릭터(nana.png)를 완전히 제거하고, Malo 열공 토끼 마스코트와 세련된 카드 디자인으로 통일했습니다."
    ],
    highlights_id: [
      "[Navigasi 5 Tab Inti] Merampingkan menu utama menjadi 5 tab bersih: Beranda, Kosakata, Belajar, Lounge, dan Saya.",
      "[Halaman Saya Baru] Menggabungkan Buat Kata, Terjemahan, Catatan Salah, Panduan, Pengaturan, dan Menu Admin dalam satu halaman rapi.",
      "[UI Belajar Baru Bertema Malo] Menghapus bingkai tebal lama dan maskot pisang, menggantinya dengan desain kartu bersih serta maskot kelinci Malo."
    ],
    highlights_en: [
      "[Clean 5-Tab Navigation] Streamlined the main bar down to 5 core tabs: Home, Wordbook, Learn, Lounge, and My.",
      "[New My Page] Consolidated Word Generator, Translator, Incorrect Notes, Guide, Settings, and Admin tools into one organized hub.",
      "[Refined Malo Study UI] Replaced chunky borders and the legacy banana mascot across Flashcard, Quiz, and Spelling modes with clean cards and the Malo Study Bunny."
    ]
  },
  {
    version: 'v20.38',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "Malo 리브랜딩(강아지·토끼 마스코트), 트렌디 라운지 게시판(사진·스티커), 학습하기 UI 개편·스피드 짝맞추기 게임·4지선다 오표기 수정 및 3개국어 AI 모델 가이드",
    title_id: "Rebranding Malo, Malo Lounge (Foto & Stiker), Pembaruan Belajar & Game Cocok Kata, Perbaikan Kuis 4 Pilihan & Panduan Model AI 3 Bahasa",
    title_en: "Malo Rebrand with Puppy & Bunny Mascots, Trendy Malo Lounge Board, Speed Match Game, 4-Choice Quiz Fix & 3-Language AI Model Guide",
    highlights: [
      "[Malo 리브랜딩 & 강아지·토끼 마스코트] 사이트 이름을 Malo로 리브랜딩하고, 시바 강아지·흰 토끼 마스코트 듀오 및 전용 스티커 5종을 제작해 네비게이션·로그인·학습하기·라운지에 적용했습니다.",
      "[트렌디 커뮤니티 'Malo 라운지' 신설] 인스타그램·틱톡 감성의 피드형 게시판을 추가해 해시태그, 사진 자동압축 업로드, Malo 강아지·토끼 스티커 첨부(게시글 및 댓글 모두 지원), 좋아요·북마크 기능을 제공합니다.",
      "[학습하기 UI 개편 · 4지선다 오표기 버그 수정 · 스피드 짝맞추기 게임] 한국어 사용자의 4지선다 보기에 인도네시아어가 섞여 나오던 교차 언어 필터 버그를 원천 차단하고, 타이머·콤보·최고기록이 적용된 '스피드 짝맞추기 게임' 모드를 추가했습니다.",
      "[3개국어 AI 모델 초보자 가이드 & 비관리자 패치노트 완전 숨김] 설정의 AI 모델 카드에 한국어·인도네시아어·영어 사용자별 쉬운 모델 선택 가이드를 추가하고, 비관리자 계정에서는 버전·패치노트 영역이 절대 노출되지 않도록 권한 판별을 엄격화했습니다."
    ],
    highlights_id: [
      "[Rebranding Malo & Maskot Anak Anjing & Kelinci] Mengubah merek menjadi Malo lengkap dengan paket 5 stiker maskot kustom.",
      "[Malo Lounge Baru] Papan komunitas bergaya Instagram/TikTok dengan unggah foto, stiker Malo di postingan & komentar, suka, dan simpan.",
      "[Perbaikan Kuis 4 Pilihan & Game Cocok Kata] Memperbaiki bug bahasa campuran pada opsi kuis serta menambah mode Speed Match Game dengan kombo & timer.",
      "[Panduan Model AI 3 Bahasa & Catatan Patch Khusus Admin] Menambahkan penjelasan model ramah pemula dalam 3 bahasa dan menyembunyikan catatan patch dari akun non-admin."
    ],
    highlights_en: [
      "[Malo Rebrand & Puppy/Bunny Mascots] Rebranded to Malo with custom Shiba puppy & white bunny duo artwork and 5-sticker pack.",
      "[New Malo Lounge Community] Added an Instagram/TikTok-inspired social feed supporting compressed photo uploads, Malo stickers in posts & comments, likes, bookmarks, and hashtags.",
      "[4-Choice Quiz Fix & Speed Match Game] Eliminated cross-language distractor contamination in multiple-choice quizzes and added a timed combo Speed Match Game.",
      "[3-Language AI Model Guide & Strict Admin-Only Patch Notes] Added beginner-friendly model guidance in KO/ID/EN and ensured patch notes never appear for non-admin accounts."
    ]
  },
  {
    version: 'v20.37',
    date: '2026-12-06',
    badge: 'BUGFIX',
    title: "신규 구글 계정 로그인 시 초기 모국어·학습언어 선택(온보딩) 누락, 언어 강제 초기화 및 JWT Base64URL 디코딩 오류 수정",
    title_id: "Perbaikan Onboarding Pemilihan Bahasa untuk Akun Google Baru, Reset Bahasa & Dekode JWT Base64URL",
    title_en: "Fixed Missing Onboarding for New Google Accounts, Language Overwrite Bug & Base64URL JWT Decoding",
    highlights: [
      "[계정별 온보딩 상태 분리] 기존 전역 onboarding_done 키를 이메일별(onboarding_done_<email>)로 분리해, 다른 구글 아이디나 최초 방문 계정이 로그인하면 반드시 모국어·학습언어 선택 화면이 표시되도록 수정했습니다.",
      "[온보딩 완료 시 UI 언어 강제 한국어 초기화 버그 수정] 영어·인도네시아어를 모국어로 선택한 신규 사용자가 온보딩을 마칠 때 한국어로 강제 덮어씌워지던 AuthContext 버그를 제거했습니다.",
      "[구글 로그인 Base64URL / UTF-8 JWT 디코딩 보강] atob() 직접 호출로 인해 토큰에 '-', '_' 또는 한글 이름이 포함될 때 로그인이 실패하거나 이름이 깨지던 치명적 오류를 해결했습니다."
    ],
    highlights_id: [
      "[Onboarding Per Akun] Memisahkan status onboarding per email Google agar setiap akun baru selalu melihat layar pemilihan bahasa.",
      "[Perbaikan Reset Bahasa UI] Menghapus bug yang sebelumnya memaksa bahasa UI kembali ke Korea setelah onboarding selesai.",
      "[Perbaikan Dekode JWT Google] Menggunakan dekode Base64URL + UTF-8 yang aman agar login tidak gagal pada karakter khusus atau nama non-ASCII."
    ],
    highlights_en: [
      "[Per-Account Onboarding Check] Scoped onboarding completion per Google email so every new account reliably sees the native/study language selector.",
      "[Fixed UI Language Overwrite] Removed the bug in AuthContext that forced UI language back to Korean upon completing onboarding.",
      "[Safe Base64URL + UTF-8 JWT Decoding] Replaced raw atob() with Base64URL + TextDecoder decoding so Google login never fails on '-'/'_' or Unicode names."
    ]
  },
  {
    version: 'v20.36',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "1만 단어 바로가기 숨김, 토큰 팝업/UI 전면 비활성화, 대시보드 학습 상태 도구 개편, 가이드 최신화 및 단어장·단어생성 UI 고도화",
    title_id: "Penyembunyian Pintasan 10K, Penonaktifan Popup Token, Dasbor Alat Belajar Baru, Pembaruan Panduan & Penyempurnaan UI Kosakata",
    title_en: "Hidden 10K Shortcut, Disabled Token Popups/UI, New Dashboard Study Tools, Updated Guide & Refined Wordbook/Generator UI",
    highlights: [
      "[1만 단어 바로가기 비노출] 준비 중인 1만 단어 사전 메뉴 및 단어생성 내 바로가기 배너·버튼을 모두 숨겨 화면을 간결하게 정리했습니다.",
      "[토큰 계산기·팝업 전면 비활성화] 설정 탭의 토큰/비용 계산 섹션과 단어 생성·재생성·특강 시 뜨던 예상/실제 토큰 팝업 및 비용 카드를 모두 비활성화했습니다.",
      "[대시보드 학습 상태 도구 개편] 오늘의 학습 목표(10/20/30) 진행바, 최근 7일 학습 추이 막대 차트, 전체 숙지도 통합 세그먼트 바, 우선 복습 취약 단어 Top 5 바로 학습 기능을 대시보드에 탑재했습니다.",
      "[가이드 최신화 및 관리자 전용 패치 내역] 3개국어(KO/ID/EN) 이용 가이드를 현재 기능 기준으로 심플하게 최신화했으며, 패치 내역은 관리자 계정에서만 열람되도록 유지했습니다.",
      "[단어장·단어생성 UI 전면 폴리싱] 불필요한 장식과 빈 버튼을 제거하고, 통합 검색·필터 툴바, 세련된 가로형 폴더 카드, 빠른 개수 선택(5/10/20/30) 입력 폼으로 개편했습니다."
    ],
    highlights_id: [
      "[Sembunyikan Pintasan Kamus 10K] Menyembunyikan menu dan banner pintasan Kamus 10K yang sedang disiapkan.",
      "[Nonaktifkan UI & Popup Token] Menghilangkan kalkulator token di Pengaturan serta seluruh popup estimasi biaya saat membuat kata.",
      "[Dasbor Alat Status Belajar Baru] Menambahkan Target Harian, Grafik Aktivitas 7 Hari, Bilah Penguasaan Kata, dan Latihan Cepat Kata Prioritas.",
      "[Panduan Terbaru & UI Kosakata Baru] Memperbarui panduan 3 bahasa secara ringkas serta merapikan tata letak folder, tombol, dan formulir pembuat kata."
    ],
    highlights_en: [
      "[Hidden 10K Dictionary Shortcuts] Removed 10K dictionary nav link and generator banners while in preparation.",
      "[Disabled Token Popups & Calculator] Removed token/cost UI from Settings and disabled all estimate/result token popups across generation flows.",
      "[Upgraded Dashboard Study Tools] Added Daily Goal tracker, 7-Day Activity chart, segmented Mastery bar, and 1-click Priority Weak Words review.",
      "[Updated Guide & Refined Wordbook/Generator UI] Modernized the 3-language Guide and polished WordList folders, toolbars, and WordGenerate forms."
    ]
  },
  {
    version: 'v20.35',
    date: '2026-12-06',
    badge: 'MAJOR',
    title: "전면 심플 UI 개편, 커스텀 이미지 UI 적용, AI 이모지 제거, 3개국어 100% 통일 및 메모리 누수 수정",
    title_id: "Pembaruan UI Simpel & Gambar Kustom, Penghapusan Emoji AI, Penyelarasan 100% 3 Bahasa & Perbaikan Kebocoran Memori",
    title_en: "Minimalist Image UI Overhaul, AI Emoji Removal, 100% 3-Language Unification & Memory Leak Fixes",
    highlights: [
      "[심플 반응형 UI 및 커스텀 일러스트 이미지 적용] CSS 장식 박스와 불필요한 문구를 전면 정리하고, 데스크톱·태블릿·모바일에서 깔끔하게 동작하는 디자인 시스템(index.css, Layout.jsx)과 자체 제작 일러스트 이미지(hero-study, empty-vocab, dictionary-banner, translate-hero)를 대시보드·로그인·온보딩·오답노트·1만단어장·번역기에 적용했습니다.",
      "[100% 3개국어(한국어·인도네시아어·영어) 통일 및 AI 이모지 전면 제거] translations.js의 누락 키(한국어 16건, 영어 14건, 인도네시아어 1건)를 모두 채워 606개 키 100% 일치를 달성하고, 번역 파일과 전체 페이지의 AI 특유 이모지를 제거했습니다.",
      "[메모리 누수 및 코드 정리] CSV/JSON 내보내기 5곳의 URL.createObjectURL 미해제 누수를 수정하고, TTS 프리페치 캐시 상한(20건) 및 Audio 객체 해제를 보강했으며, 미사용 백업 파일(translations_recovered.js)을 삭제했습니다."
    ],
    highlights_id: [
      "[UI Simpel Responsif & Ilustrasi Kustom] Merapikan desain agar optimal di desktop, tablet, dan ponsel dengan ilustrasi editorial kustom tanpa hiasan berlebihan.",
      "[100% Penyelarasan 3 Bahasa & Tanpa Emoji AI] Melengkapi seluruh 606 kunci terjemahan (KO/ID/EN) hingga 0 kekurangan dan menghapus emoji AI di seluruh antarmuka.",
      "[Perbaikan Kebocoran Memori] Menambahkan URL.revokeObjectURL pada seluruh ekspor file, membatasi cache prefetch TTS, dan menghapus file usang."
    ],
    highlights_en: [
      "[Minimalist Responsive UI & Custom Illustrations] Rebuilt the design system for desktop, tablet, and mobile using custom editorial illustrations across key pages.",
      "[100% KO/ID/EN Parity & Zero AI Emojis] Filled all missing translation keys (606 keys across all 3 languages with 0 missing) and stripped AI emojis throughout the UI.",
      "[Memory Leak & Cleanup Fixes] Added URL.revokeObjectURL across all exports, capped TTS prefetch cache, properly released Audio elements, and removed dead files."
    ]
  },
  {
    version: 'v20.34',
    date: '2026-12-05',
    badge: 'MAJOR',
    title: "1만 단어장 12대 테마·42개 세부 유닛 전면 개편, 10,006단어 자동 재분류 및 심플 UI 적용",
    title_id: "Pembaruan 12 Tema Utama & 42 Unit Detail Kamus 10K dengan Klasifikasi Otomatis & UI Simpel",
    title_en: "10K Dictionary 12-Theme & 42-Unit Taxonomy Redesign, Full 10,006-Word Reclassification & Clean UI",
    highlights: [
      "📚 [12대 테마 & 42개 세부 유닛 체계 구축] 기존 추상적인 5개 분류를 인간·가정·수/시간·도시/의료·교통·업무/IT·쇼핑/음식·스포츠/여행·자연/세계·핵심동사·문장연결·실전구어 등 12대 실생활 테마와 42개 세부 유닛으로 전면 개편했습니다.",
      "🗂️ [10,006개 전수 단어 테마별 정밀 재분류] 단어 경계(\b)와 정밀 한국어 키워드 분류 엔진(themeClassifier.js)을 적용해 기존 10,006개 단어 및 보라색 AI 재생성 단어까지 모두 알맞은 테마와 유닛으로 정리했습니다.",
      "✨ [심플·컴팩트 카테고리 UI] 거대하고 복잡한 기존 카드 박스를 제거하고, 테마별·유닛별 실제 단어 수가 한눈에 보이는 깔끔한 2단 컴팩트 셀렉터로 개편했습니다."
    ],
    highlights_id: [
      "📚 [12 Tema Utama & 42 Unit Detail] Merancang ulang kategori Kamus 10K menjadi 12 tema kehidupan nyata dan 42 unit tematik yang terstruktur.",
      "🗂️ [Klasifikasi Ulang 10.006 Kata] Seluruh 10.006 kosakata beserta kata hasil regenerasi AI kini dikelompokkan otomatis ke tema dan unit yang tepat.",
      "✨ [UI Kategori Simpel & Ringkas] Mengganti kotak kategori lama yang besar dengan pemilih tema dan unit 2 tingkat yang bersih beserta jumlah kata real-time."
    ],
    highlights_en: [
      "📚 [12 Core Themes & 42 Detailed Units] Redesigned the 10K Dictionary taxonomy into 12 practical real-life themes and 42 focused study units.",
      "🗂️ [Full 10,006-Word Thematic Reclassification] Built a precision classifier (`themeClassifier.js`) to organize all 10,006 words and AI-regenerated overrides cleanly into their proper themes and units.",
      "✨ [Simple, Compact Category UI] Replaced bulky cards with a clean 2-tier theme grid and unit pill filter displaying live word counts."
    ]
  },
  {
    version: 'v20.33',
    date: '2026-12-05',
    badge: 'MAJOR',
    title: "1만 단어장 GitHub 무료 영구 DB(dict-data 브랜치) 전환 및 기존 보라색 재생성 단어 자동 동기화",
    title_id: "Migrasi DB Cloud Gratis Permanen GitHub (cabang dict-data) untuk Kamus 10K & Sinkronisasi Otomatis Kata Regenerasi AI",
    title_en: "GitHub Free Permanent Cloud DB (dict-data branch) for 10K Dictionary & Auto Sync of AI-Regenerated Words",
    highlights: [
      "☁️ [100% 무료 영구 클라우드 DB 전환] 무료 플랜 일시 중지(Paused) 이슈가 있는 Supabase 대신 GitHub 데이터 전용 브랜치(dict-data)를 공용 DB로 전환하여, 내 컴퓨터가 꺼져 있어도 24시간 전 기기에서 최신 1만 단어장 데이터를 받아올 수 있습니다.",
      "🔑 [관리자 전용 GitHub 토큰 1회 연동 & 보라색 단어 전체 동기화] 1만 단어장 상단에서 관리자 GitHub 토큰(PAT)을 1회 입력하면, 이미 내 PC에 만들어져 보라색으로 표시되는 재생성 단어가 즉시 모두 업로드되며 이후 AI 정밀 재생성 시에도 자동 업로드됩니다.",
      "⚡ [Vercel 불필요 재빌드 방지] vercel.json에서 dict-data 브랜치 배포를 제외하여 단어 동기화 시 사이트 재빌드 없이 즉각 데이터만 반영되도록 최적화했습니다."
    ],
    highlights_id: [
      "☁️ [DB Cloud Gratis Permanen via GitHub] Beralih dari Supabase ke cabang khusus data GitHub (dict-data) yang tidak pernah dijeda dan aktif 24 jam.",
      "🔑 [Sinkronisasi Token Admin & Kata Regenerasi Lokal] Cukup masukkan token GitHub admin sekali untuk langsung mengunggah seluruh kata regenerasi AI lokal dan mengaktifkan unggah otomatis.",
      "⚡ [Tanpa Rebuild Vercel] Cabang dict-data dikecualikan dari deployment Vercel agar sinkronisasi berlangsung instan."
    ],
    highlights_en: [
      "☁️ [Permanent Free Cloud DB via GitHub] Switched from paused Supabase to a dedicated GitHub `dict-data` branch that never pauses and works 24/7 across all devices.",
      "🔑 [One-Time Admin Token & Existing Regenerated Words Sync] Enter the admin GitHub PAT once in the 10K Dictionary bar to immediately upload all existing purple-badged regenerated words and enable automatic uploads on every regeneration.",
      "⚡ [Zero Unnecessary Vercel Rebuilds] Excluded `dict-data` from Vercel deployments in `vercel.json`."
    ]
  },
  {
    version: 'v20.32',
    date: '2026-12-05',
    badge: 'BUGFIX',
    title: "1만 단어장 클라우드 동기화 네트워크 오류(Supabase 일시 중지 등) 진단 안내 및 조기 중단 처리 개선",
    title_id: "Perbaikan Diagnostik Koneksi Cloud Kamus 10K & Penanganan Error Jaringan Supabase",
    title_en: "Improved 10K Dictionary Cloud Sync Diagnostics & Supabase Connection Error Handling",
    highlights: [
      "🔍 [Supabase 연결 오류 원인 안내 개선] 'TypeError: Failed to fetch' 발생 시 연결 대상 호스트와 함께 무료 플랜 일시 중지(Paused) 가능성 및 복구 방법(Restore project)을 명확하게 안내하도록 개선했습니다.",
      "🛡️ [동기화 조기 중단 처리] 서버 조회 단계에서 연결에 실패하면 불필요한 후속 업로드를 중단하고 로컬 데이터를 안전하게 유지하도록 수정했습니다."
    ],
    highlights_id: [
      "🔍 [Diagnostik Error Koneksi Supabase] Menampilkan pesan yang jelas beserta host tujuan dan panduan pemulihan jika proyek Supabase berstatus Paused.",
      "🛡️ [Penghentian Dini Sinkronisasi] Menghentikan unggahan lanjutan secara aman apabila tahap pembacaan awal ke server gagal."
    ],
    highlights_en: [
      "🔍 [Clear Supabase Connection Diagnostics] Displays the target host and actionable recovery guidance when 'Failed to fetch' occurs (e.g., paused free-tier project).",
      "🛡️ [Safe Early-Abort on Fetch Failure] Stops redundant upload attempts when the initial server fetch fails, preserving local data safely."
    ]
  },
  {
    version: 'v20.31',
    date: '2026-12-05',
    badge: 'MAJOR',
    title: "1만 단어장 AI 정밀 재생성 관리자 자동 클라우드 동기화 및 최신 Gemini 4/차세대 모델 동적 갱신 지원",
    title_id: "Sinkronisasi Cloud Otomatis Admin untuk Regenerasi AI Kamus 10K & Pembaruan Model Gemini 4 Terbaru",
    title_en: "Admin-Only Auto Cloud Sync for 10K Dictionary AI Regeneration & Dynamic Gemini 4+ Model Discovery",
    highlights: [
      "☁️ [관리자 전용 1만 단어장 자동 클라우드 동기화] 관리자 계정으로 1만 단어장에서 AI 정밀 재생성(단일/선택 일괄)을 완료하면 즉시 Supabase 공용 DB에 자동 업로드되어 스마트폰·태블릿·다른 PC 등 어느 기기에서 접속해도 최신 재생성 단어가 자동 반영됩니다.",
      "📦 [기존 PC 재생성 단어 자동/일괄 업로드] 내 PC 브라우저에 이미 재생성해 둔 단어들도 1만 단어장 접속 시 자동으로 서버와 비교해 누락분을 자동 업로드하며, 상단 관리자 동기화 바에서 원클릭 전체 업로드 및 새로고침이 가능합니다.",
      "🤖 [최신 Gemini 4 및 차세대 모델 동적 갱신] 설정의 '연결 확인 및 모델 갱신'에서 Gemini 4 계열(Hydrogen, Neon, Carbon 등)과 차세대 모델이 누락되던 필터를 전면 개선하고, 임의 하드코딩 설명 대신 Google API 공식 모델 설명을 간결하게 표기하도록 개편했습니다."
    ],
    highlights_id: [
      "☁️ [Sinkronisasi Cloud Otomatis Khusus Admin] Kata yang diregenerasi AI oleh admin di Kamus 10K otomatis diunggah ke Supabase dan langsung tampil di semua perangkat.",
      "📦 [Unggah Otomatis Data Lokal Lama] Kata hasil regenerasi AI yang sudah ada di browser PC admin otomatis disinkronkan ke server, lengkap dengan tombol unggah massal satu klik.",
      "🤖 [Pembaruan Model Gemini 4+ Dinamis] Memperbaiki filter penyegaran model agar seluruh seri Gemini 4 dan generasi berikutnya muncul otomatis dengan deskripsi resmi dari Google API."
    ],
    highlights_en: [
      "☁️ [Admin-Only Auto Cloud Sync for 10K Dictionary] AI-regenerated words by admin automatically upload to Supabase and reflect across all devices immediately.",
      "📦 [Automatic & Bulk Upload of Existing Local Words] Previously regenerated words on the admin's PC automatically sync to the server on load, with a one-click bulk upload button.",
      "🤖 [Dynamic Gemini 4+ Model Discovery] Fixed model refresh filtering to include Gemini 4 (Hydrogen, Neon, Carbon) and future models, displaying Google's official API descriptions."
    ]
  },
  {
    version: 'v20.30',
    date: '2026-11-01',
    badge: 'BUGFIX',
    title: "예문 문장 통째 링크 뭉침 현상 원천 차단 및 1:1 개별 낱단어 툴팁 분리 체계 구축",
    title_id: "Eliminasi Total Penggabungan Seluruh Kalimat & Sistem Tooltip 1:1 Mandiri Per Kata pada Kalimat Contoh",
    title_en: "Total Elimination of Sentence-Level Clumping & 1:1 Standalone Word-by-Word Tooltip Architecture",
    highlights: [
      "🧩 [문장 통째 뭉침 버그 원천 차단] AI 생성 시 예문 전체가 단일 묶음으로 생성되거나 긴 문장이 하나의 거대한 링크 박스로 묶여 표시되던 문제를 완벽 해결했습니다. 2단어 이상의 문장이나 구문은 툴팁 키 등록에서 배제하고, 무조건 1단어(낱단어) 단위로만 분리 등록되도록 필터링 로직을 구축했습니다.",
      "✏️ [단어별 1:1 독립 렌더링 및 구두점 분리] 문장 렌더링 시 다어절 결합 루프를 전면 제거하고 1어절 단위로 독립 렌더링하도록 개편했습니다. 또한 마침표(.), 쉼표(,) 등 문장 부호는 인터랙티브 단어 영역에서 분리하여 단어 본문만 정확히 호버/터치되도록 개선했습니다.",
      "🤖 [AI 프롬프트 단어 전수 분리 지침 강화] 단어 생성 및 AI 재생성 프롬프트에 문장 전체를 하나로 묶지 못하도록 강력한 금지 규정과 1단어 1뜻 분리 예시를 추가하여 데이터 생성 단계부터 단어별 분할이 확실히 보장되도록 개선했습니다."
    ],
    highlights_id: [
      "🧩 [Pencegahan Total Penggabungan Kalimat] Memperbaiki masalah di mana seluruh kalimat terbungkus dalam satu kotak link oranye besar. Frasa panjang atau kalimat utuh kini disaring dan hanya kata tunggal (1:1) yang didaftarkan ke kamus tooltip.",
      "✏️ [Render Mandiri Per Kata & Pemisahan Tanda Baca] Menghapus penggabungan multi-kata dan merender setiap kata secara mandiri. Tanda baca seperti titik dan koma dipisahkan agar kursor hanya menyorot kata inti dengan tepat.",
      "🤖 [Instruksi AI Khusus Pemisahan Kata] Menambahkan aturan ketat pada prompt pembuatan kata agar AI selalu memecah kalimat contoh menjadi daftar kata per kata secara terpisah."
    ],
    highlights_en: [
      "🧩 [Root Elimination of Sentence-Level Clumping] Completely eliminated the bug where whole sentences appeared as a single giant clickable link block. Any phrase or sentence containing multiple words is now strictly filtered out from tooltip keys.",
      "✏️ [1:1 Standalone Word Rendering & Punctuation Stripping] Rebuilt interactive sentence rendering to process each token strictly one-by-one. Punctuation marks (.,!?) are separated so only the core word receives the hover highlight and tooltip.",
      "🤖 [Enforced Single-Word AI Prompting Guidelines] Updated generation and AI regeneration prompts with explicit negative constraints and positive examples to ensure AI models break down sentences strictly word by word."
    ]
  },
  {
    version: 'v20.29',
    date: '2026-11-01',
    badge: 'BUGFIX',
    title: "예문 단어별 개별 분리 툴팁 렌더링 최적화 및 다어절 뭉침 오류 완벽 수정",
    title_id: "Optimalisasi Render Tooltip Per Kata pada Kalimat & Perbaikan Bug Penggabungan Frasa Panjang",
    title_en: "Individual Word-by-Word Tooltip Rendering Optimization & Multi-Word Clumping Bug Fix",
    highlights: [
      "🎯 [예문 단어 개별 분리 렌더링 정상화] 예문 내 여러 단어가 하나의 거대한 링크처럼 묶여 통째로 호버되던 과잉 매칭 문제를 해결하여, 문장의 각 단어(예: '저는', '한국', '음식을', '아주', '좋아합니다.')가 각자 독립된 단어로 분리되어 고유한 번역 툴팁이 정확히 나타나도록 개선",
      "🔗 [다어절 숙어 매칭 엄격화] 2단어 이상의 구문 매칭은 사전에 공식 등록된 완벽 일치 숙어(Idiom)에만 엄격히 제한 적용되도록 보완하여 단어 뭉침 현상 원천 차단",
      "📱 [단어별 상호작용 및 툴팁 뷰 최적화] 마우스 호버 및 모바일 터치 시 단어별 점선 밑줄과 은은한 배경 하이라이트가 단어 단위로 깔끔하게 활성화되도록 인터랙션 디자인 정제"
    ],
    highlights_id: [
      "🎯 [Pemisahan Tooltip Kata Mandiri pada Kalimat] Memperbaiki bug di mana beberapa kata menyatu menjadi satu blok link besar, sehingga setiap kata dalam kalimat kini terpisah rapi dengan tooltip terjemahannya masing-masing",
      "🔗 [Pencocokan Frasa Multi-Kata Ketat] Membatasi penggabungan multi-kata hanya untuk idiom/ungkapan yang terdaftar secara persis di kamus guna mencegah penggabungan kata yang tidak diinginkan",
      "📱 [Optimalisasi Interaksi & Desain Tooltip] Menyempurnakan garis bawah putus-putus dan highlight latar belakang per kata saat disentuh atau diarahkan kursor"
    ],
    highlights_en: [
      "🎯 [Individual Word Separation in Sentences] Fixed the multi-word over-matching issue where sentences were clumped into a single massive interactive block, ensuring each word receives its own separate hover/touch tooltip",
      "🔗 [Strict Multi-Word Phrase Matching] Restricted multi-token grouping exclusively to exact registered idioms/phrases to prevent arbitrary word clustering",
      "📱 [Enhanced Word Interaction & Tooltip Design] Polished word-level dotted underlines and tooltip callouts for clean and accurate reading on both desktop and mobile"
    ]
  },
  {
    version: 'v20.28',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "설정 탭 유료/무료 API 키 안내 배너 추가 및 다국어 단어생성 프롬프트·예문 인터랙티브 매칭 전면 고도화",
    title_id: "Penambahan Banner Panduan API Key Berbayar/Gratis & Peningkatan Prompt Multibahasa serta Tooltip Interaktif Kalimat",
    title_en: "Paid/Free API Key Notice Banner & Enhanced Multilingual Prompts with Intelligent Sentence Interactive Tooltips",
    highlights: [
      "📢 [설정 탭 API 유료/무료 키 안내 배너 신설] 토큰 및 실시간 비용 계산기 상단에 유료 종량제 키 등록자 전용 안내 및 무료 키 사용자의 영구 100% 무료 사용 보장 안내문을 한국어·인도네시아어·영어 3개 국어로 강조 배치",
      "🌐 [단어생성 프롬프트 100% 다국어 설명 원칙 확립] 인도네시아어 사용자가 한국어 단어를 만들 때도 재생성 없이 처음부터 100% 인도네시아어로 완벽하고 깊이 있는 설명(문법, 맥락, 주의점, 비법)이 생성되도록 프롬프트 및 구버전 캐시 필터링 전면 정비",
      "🔍 [예문 단어 호버/터치 툴팁 지능형 매칭 엔진 구축] 한국어 예문의 조사(학교에서, 한국어를 등) 및 어미 활용형(공부합니다, 먹었습니다 등)에 대해 인도네시아어 및 영어 사용자에게 단어별 뜻 툴팁이 100% 완벽하게 뜨도록 조사·어미 분리 매칭 알고리즘 탑재",
      "🌿 [어근(Kata Dasar) 인도네시아어 전용 분리 적용] 인도네시아어에만 고유하게 존재하는 어근(root) 규칙을 인도네시아어 학습 시에만 적용하고, 한국어와 영어는 빈 문자열로 정제하여 언어별 고유 특성 완벽 반영"
    ],
    highlights_id: [
      "📢 [Banner Panduan API Key di Pengaturan] Menampilkan banner penjelasan bahwa kalkulator token hanya untuk pengguna API Key Berbayar, sementara pengguna API Key Gratis 100% bebas biaya selamanya",
      "🌐 [Standarisasi Bahasa Penjelasan Pembuatan Kata] Memastikan pengguna bahasa Indonesia yang belajar bahasa Korea langsung mendapatkan penjelasan lengkap dalam Bahasa Indonesia sejak pembuatan pertama tanpa perlu regenerasi",
      "🔍 [Mesin Pencocokan Tooltip Kalimat Interaktif] Mendukung pemisahan partikel bahasa Korea (Josa & Akhiran kata kerja) sehingga arti setiap kata dalam contoh kalimat langsung muncul saat di-hover/disentuh oleh pengguna Indonesia & Inggris",
      "🌿 [Penerapan Kata Dasar Eksklusif Bahasa Indonesia] Membatasi atribut Kata Dasar (root) hanya untuk Bahasa Indonesia, dan mengosongkannya secara rapi untuk bahasa Korea dan Inggris"
    ],
    highlights_en: [
      "📢 [Settings Paid/Free API Key Guidance Banner] Added an emphasized trilingual banner clarifying that the token calculator is for paid keys only, while free key users enjoy 100% free lifetime access",
      "🌐 [Enforced Native Language Explanations in Word Gen] Standardized word generation prompts so Indonesian and English speakers learning Korean receive rich explanations directly in their native language on initial generation",
      "🔍 [Intelligent Sentence Word Breakdown Matching] Implemented particle and verb-ending decoupling algorithm so hover/touch tooltips display accurately for all Korean grammatical inflections in example sentences",
      "🌿 [Exclusive Root Word Allocation for Indonesian] Restricted Kata Dasar (root) generation exclusively to Indonesian, ensuring clean empty states for Korean and English"
    ]
  },
  {
    version: 'v20.27',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "첫 온보딩 언어 선택 화면 및 구글 로그인 화면 다국어(영어·인도네시아어) 전면 안내 적용",
    title_id: "Dukungan Panduan Multibahasa (Inggris & Indonesia) pada Layar Onboarding & Login Awal",
    title_en: "Full Multilingual (English & Indonesian) Guidance on Onboarding & Initial Login Screens",
    highlights: [
      "🍌 [온보딩 화면 다국어(영어·인니) 완벽 대응] 첫 방문자가 한국어를 몰라도 쉽게 시작할 수 있도록 온보딩 타이틀('Start with Nana'), 단계별 선택 안내('Select your UI language / Which language do you want to learn?'), 하단 설정 안내 문구를 영어와 인도네시아어로 함께 표기",
      "🌐 [첫 로그인 화면 다국어 선택 바 및 영문 표기 신설] 로그인 전에도 즉시 🇰🇷/🇮🇩/🇺🇸 언어를 원클릭으로 전환할 수 있는 상단 선택기를 탑재하고, 타이틀 서브설명·구글 로그인 안내문·3대 핵심 기능 배지(Global Study, Cloud Sync, AI Gen) 및 정책 안내에 영문과 인도네시아어 보조 문구를 완벽 배치",
      "⚡ [구글 로그인 버튼 렌더링 최적화] 로그인 화면에서 언어 변경 시에도 구글 공식 인증 버튼이 끊김 없이 즉각적으로 올바르게 렌더링되도록 생명주기 안정화"
    ],
    highlights_id: [
      "🍌 [Layar Onboarding Multibahasa Lengkap] Menambahkan panduan teks dalam Bahasa Inggris dan Bahasa Indonesia pada layar pemilihan bahasa awal agar pengguna internasional dapat memilih bahasa dengan jelas",
      "🌐 [Pemilih Bahasa & Subtitle Multibahasa di Layar Login] Menyediakan pemilih bahasa instan 🇰🇷/🇮🇩/🇺🇸 di bagian atas layar login, serta melengkapi teks instruksi login Google dan kartu fitur utama dengan bahasa Inggris dan Indonesia",
      "⚡ [Optimalisasi Render Tombol Google] Memastikan tombol otentikasi Google selalu ter-render dengan stabil saat pengguna beralih bahasa"
    ],
    highlights_en: [
      "🍌 [Full Multilingual Onboarding Screen] Added comprehensive English and Indonesian companion texts to the onboarding title, step indicators, and settings guidance notes so international visitors can navigate with ease",
      "🌐 [Instant Language Switcher & English Guide on Login] Added a one-click language toggle (KR/ID/US) on the login card, alongside English and Indonesian subtitles, Google Sign-in prompts, and feature badge descriptions",
      "⚡ [Optimized Google Sign-In Rendering] Ensured seamless button re-rendering whenever visitors toggle between languages on the login page"
    ]
  },
  {
    version: 'v20.26',
    date: '2026-11-01',
    badge: 'SECURITY',
    title: "1만 단어 사전 메뉴 및 데이터 관리 기능 운영자(Admin) 전용 권한 잠금 적용",
    title_id: "Penguncian Hak Akses Eksklusif Administrator untuk Menu & Manajemen Kamus 10K",
    title_en: "Exclusive Administrator Access Gate for 10K Dictionary Menu & Data Management",
    highlights: [
      "🔒 [1만 단어 사전 운영자 전용 보호] 사전 고도화 및 다국어 정비 작업 기간 동안 일반 사용자가 사전 메뉴에 접근하지 못하도록 운영자 전용 잠금 게이트웨이 구축",
      "🧭 [네비게이션 및 메뉴 링크 보호] 운영자 계정으로 로그인한 경우에만 하단/상단 네비게이션 바의 1만 단어장 메뉴, 단어 생성 화면의 사전 바로가기 버튼 및 안내 배너가 표시되도록 접근 제어 적용",
      "⚙️ [설정 탭 사전 데이터 관리 보호] 설정 화면의 1만 단어 사전 전용 CSV/구글 드라이브 동기화 및 대량 관리 섹션도 오직 인증된 운영자만 확인하고 실행할 수 있도록 보안 강화"
    ],
    highlights_id: [
      "🔒 [Proteksi Akses Kamus 10K Khusus Admin] Menutup sementara akses menu Kamus 10K bagi pengguna umum selama masa penataan kualitas data dan lokalisasi multibahasa",
      "🧭 [Penyembunyian Tautan Navigasi & Banner] Tombol dan banner Kamus 10K hanya akan ditampilkan kepada akun administrator terverifikasi",
      "⚙️ [Proteksi Manajemen Data di Pengaturan] Bagian sinkronisasi CSV dan Google Drive Kamus 10K di Pengaturan dikunci secara eksklusif untuk administrator"
    ],
    highlights_en: [
      "🔒 [Admin-Only 10K Dictionary Access] Enforced access gate restricting the 10,000-word dictionary to verified administrators while data refinement and multilingual enhancements are underway",
      "🧭 [Protected Navigation & Entry Banners] Hidden the dictionary navigation item, entry buttons, and banner in word generator for non-admin visitors",
      "⚙️ [Secured Settings Management Section] Restricted the 10K dictionary CSV/Google Drive backup and batch management card exclusively to authorized administrators"
    ]
  },
  {
    version: 'v20.25',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "단어생성 프롬프트 및 엔진을 1만단어 AI 정밀 재생성 품질 기준으로 전면 통일 및 최적화",
    title_id: "Penyelarasan Prompt Pembuatan Kata Sesuai Standar Regenerasi Presisi AI Kamus 10K",
    title_en: "Word Generation Prompt & Engine Standardized to 10K Dictionary Precision Quality",
    highlights: [
      "🔥 [단어생성 프롬프트 100% 품질 격상] 1만단어 사전의 [AI 정밀 재생성]과 완벽히 동일한 '1타 스타 강사 심층 분석' 가이드를 단어생성 프롬프트에 이식하여, 어근(Kata Dasar)·문법 접사 파생 메커니즘·실전 상황·주의점·연상 암기 비법이 동일한 깊이로 생성되도록 개선",
      "⚡ [5단어 정밀 분할 배치 생성(Micro-Batching)] 단어 개수(10~30개)를 많이 요청할 때 LLM 응답 길이 한계로 인해 문법이나 팁 설명이 한 줄로 압축·요약되던 문제를 방지하기 위해, 최대 5단어 단위 정밀 분할 배치 및 2회 자동 재시도 로직 구축",
      "🧹 [Supabase 캐시 엄격 필터링] 단어생성 메뉴에서 구버전의 부실한 캐시 단어가 섞여 나오던 문제를 방지하도록 필수 13개 필드가 온전히 갖춰진 고품질 데이터만 캐시로 인정하고, 미달 데이터는 최신 AI로 실시간 신규 생성하도록 로직 강화"
    ],
    highlights_id: [
      "🔥 [Standar Prompt Pembuatan Kata Disetarakan] Mengadopsi standar regenerasi presisi AI Kamus 10K ke dalam menu pembuatan kata untuk hasil analisis kata yang jauh lebih mendalam",
      "⚡ [Micro-Batching 5 Kata] Mencegah peringkasan teks oleh LLM dengan membagi permintaan pembuatan kata per 5 kata secara presisi",
      "🧹 [Penyaringan Cache Ketat] Hanya menerima kata cache yang memiliki 13 atribut lengkap, data lama yang kurang lengkap akan diganti dengan pembuatan AI langsung"
    ],
    highlights_en: [
      "🔥 [Word Generation Prompt Standardized] Upgraded word generation prompt to match the exact top-tier standards of the 10K dictionary AI precision regeneration",
      "⚡ [5-Word Micro-Batching] Eliminated token compression and field abbreviation by chunking multi-word generation into 5-word batches with automatic retries",
      "🧹 [Strict Cache Quality Filter] Filtered out shallow legacy cached entries so that only full-featured entries with complete grammar rules and breakdowns are accepted"
    ]
  },
  {
    version: 'v20.24',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "다국어 UI 버튼 번역 및 토큰 대시보드 완벽 연동, Vercel 프리뷰 빌드 및 봇 방문 필터링 최적화",
    title_id: "Lokalisasi Tombol UI & Dashboard Token Lengkap, Perbaikan Build Vercel & Filter Bot Otomatis",
    title_en: "Full UI Button Localization & Token Dashboard Sync, Vercel Preview Build Fix & Bot Traffic Filtering",
    highlights: [
      "🌐 [버튼 및 사전 컴포넌트 100% 다국어 완벽 지원] CSV 백업/불러오기(set_csv_export/import), AI 재생성 배지 및 버튼, 사전 일괄 추가 및 시크릿 노트 등 UI 키값이 그대로 노출되던 문제를 전면 정비하여 한국어·인도네시아어·영어 사용자 언어에 맞춰 정확하게 번역 및 출력되도록 개선",
      "🪙 [설정 탭 토큰 및 요금 대시보드 동기화] 언어 변경 시 토큰 카드(예상 견적, 단위 표기)와 누적 사용량 대시보드(단가표, 총 소모 토큰, 작업별 상세 내역)가 사용자 선택 언어(KO/ID/EN)에 맞춰 실시간으로 자연스럽게 표시되도록 개선",
      "🛡️ [Vercel 자동 빌드 실패 방지 및 PC 로그 서버 개선] PC 로그 서버의 불필요한 원격 브랜치 자동 푸시 로직을 로컬 안전 저장 방식으로 전환하여 Vercel 프리뷰 배포 빌드 오류(vite build 127) 근본적 차단",
      "🤖 [자동화 크롤러 및 AWS 봇 방문 필터링] Vercel 배포 후 상태 확인을 위해 자동으로 접속하는 HeadlessChrome 및 클라우드 검사 봇을 실시간 활동 로그에서 자동 제외하여 오직 실제 사용자 접속 통계만 정확히 집계되도록 필터링 시스템 구축"
    ],
    highlights_id: [
      "🌐 [Lokalisasi Tombol & Kamus 100%] Memperbaiki tombol cadangan CSV, lencana AI regenerasi, dan catatan rahasia guru agar diterjemahkan sempurna ke dalam ID/KO/EN",
      "🪙 [Sinkronisasi Dashboard Biaya & Token] Kartu estimasi token dan dashboard pemakaian kini responsif mengikuti bahasa yang dipilih pengguna",
      "🛡️ [Perbaikan Build Vercel] Menghilangkan push otomatis cabang yang memicu error build vite pada Vercel",
      "🤖 [Penyaringan Bot Otomatis] Mengabaikan crawler dan bot HeadlessChrome dari pencatatan log statistik"
    ],
    highlights_en: [
      "🌐 [100% UI Button & Dictionary Localization] Fully translated CSV backup/import buttons, AI regenerated badges, and teacher secret notes into KO/ID/EN without raw key exposure",
      "🪙 [Token & Cost Dashboard Real-time Sync] Localized token estimation cards and cumulative usage metrics to reactively reflect the user-selected language",
      "🛡️ [Vercel Preview Build Failure Prevention] Refactored PC log server to store endpoints locally, eliminating unwanted git pushes that triggered Vercel build errors",
      "🤖 [Automated Crawler & Bot Filtering] Excluded headless browsers and Vercel health-check bots from visitor statistics to ensure only real human traffic is recorded"
    ]
  },
  {
    version: 'v20.23',
    date: '2026-11-01',
    badge: 'HOTFIX',
    title: "중앙 통계 페이지 초기 렌더링 참조 오류(ReferenceError) 긴급 수정",
    title_id: "Perbaikan Cepat Kesalahan Referensi (ReferenceError) pada Statistik Pusat",
    title_en: "Hotfix for Central Analytics ReferenceError on Initial Render",
    highlights: [
      "🐛 [중앙 통계 렌더링 런타임 오류 수정] 중앙 통계 컴포넌트 마운트 시 발생하던 ReferenceError: setAuthorized is not defined 오류를 완전히 제거하여 대시보드가 정상 렌더링되도록 수정",
      "⚡ [권한 판별 반응성 최적화] 로그인 계정 상태 변화에 즉시 동기화되도록 반응형 상태 구조 정돈"
    ],
    highlights_id: [
      "🐛 [Perbaikan Bug Runtime Statistik Pusat] Memperbaiki ReferenceError: setAuthorized is not defined agar dashboard dapat dimuat tanpa error",
      "⚡ [Optimalisasi Responsivitas] Menyelaraskan sinkronisasi status login akun admin"
    ],
    highlights_en: [
      "🐛 [Fixed Central Analytics Runtime Crash] Resolved ReferenceError: setAuthorized is not defined on component initialization",
      "⚡ [Reactivity Optimization] Streamlined immediate state synchronization based on authenticated admin session"
    ]
  },
  {
    version: 'v20.22',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "관리자 권한 계정 식별자 정밀 동기화 및 관리자 보안 시스템 최적화",
    title_id: "Sinkronisasi Presisi Akun Administrator & Optimalisasi Sistem Keamanan Admin",
    title_en: "Precision Admin Account Identifier Synchronization & Security System Optimization",
    highlights: [
      "🔑 [관리자 인증 계정 정밀 동기화] 중앙 통계 및 보안 관리 권한 대상 구글 계정 식별자 정밀 교정 및 동기화 완료",
      "🛡️ [개인정보 마스킹 유지] 공개 패치 내역 및 릴리즈 노트에서 관리자 개인정보가 노출되지 않도록 보안 정화 원칙 지속 적용",
      "🔒 [관리자 전용 대시보드 무중단 보호] 권한 검증 및 세션 유지 로직 안정화"
    ],
    highlights_id: [
      "🔑 [Sinkronisasi Akun Admin Presisi] Menyelaraskan pengenal akun Google administrator untuk akses analitik dan kontrol keamanan",
      "🛡️ [Perlindungan Privasi] Mempertahankan sanitasi informasi sensitif agar tidak muncul di catatan publik",
      "🔒 [Perlindungan Berkelanjutan Dashboard Admin] Menstabilkan verifikasi hak akses dan sesi"
    ],
    highlights_en: [
      "🔑 [Precision Admin Account Sync] Accurately synchronized verified Google account identifiers for analytics and security management",
      "🛡️ [Privacy Protection Preserved] Continued strict sanitization of personal identifiers across release notes",
      "🔒 [Continuous Dashboard Protection] Stabilized administrative permission checks and session states"
    ]
  },
  {
    version: 'v20.21',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "보안 및 개인정보 보호 강화: 관리자 전용 정보 보호 및 패치 내역 관리자 단독 열람 모드 적용",
    title_id: "Peningkatan Keamanan & Privasi: Perlindungan Informasi Sensitif & Akses Catatan Patch Khusus Admin",
    title_en: "Enhanced Security & Privacy: Sensitive Information Masking & Exclusive Admin Patch Notes Access",
    highlights: [
      "🛡️ [패치 내역 개인정보 및 민감정보 전면 마스킹] 패치 내역 및 버전 정보에서 특정 개인 계정 아이디, 이메일, 민감한 관리자 식별 정보 일체 영구 제거",
      "🔒 [패치 내역 관리자 전용 보호] 상세 업데이트 및 패치 내역(Release Notes) 조회 기능을 관리자 전용으로 전환하여 비인가 사용자로부터 내부 변경 내역 열람 차단",
      "🧭 [중앙 통계 권한 일관성 유지] 중앙 통계 및 보안 제어 기능의 관리자 단독 접근 통제 시스템 완성"
    ],
    highlights_id: [
      "🛡️ [Pembersihan Informasi Sensitif] Menghapus seluruh akun pribadi, ID, dan email dari ringkasan pembaruan dan catatan patch",
      "🔒 [Akses Khusus Admin untuk Catatan Patch] Mengubah tombol dan tampilan Catatan Patch (Release Notes) agar hanya dapat dibuka oleh akun admin",
      "🧭 [Konsistensi Keamanan] Menyelaraskan akses keamanan dashboard pusat dan informasi sistem"
    ],
    highlights_en: [
      "🛡️ [Sensitive Data Sanitization] Completely removed all personal emails, usernames, and sensitive identifiers from public patch notes",
      "🔒 [Admin-Only Patch Notes Access] Restricted detailed patch notes and changelog visibility exclusively to verified administrators",
      "🧭 [Consistent Security Boundary] Maintained strict access boundaries for system analytics and sensitive updates"
    ]
  },
  {
    version: 'v20.20',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "중앙 통계 보안 강화: 관리자 인증 전용 접근 제어",
    title_id: "Peningkatan Keamanan Statistik Pusat: Kontrol Akses Khusus Admin",
    title_en: "Central Analytics Security Hardening: Exclusive Admin Access Control",
    highlights: [
      "🔒 [중앙 통계 접근 통제 강화] 중앙 통계 페이지 및 메뉴를 등록된 관리자 인증 계정만 조회할 수 있도록 접근 제어 로직 강화",
      "🛡️ [외부 비인가자 접근 차단] 비인가 사용자 접속 시 접근 권한 없음 안내 화면 표시 및 비정상 접근 원천 차단",
      "🧭 [UI 일관성 유지] 상단 내비게이션 바 및 설정 화면의 중앙 통계 메뉴를 관리자 인증 상태에 맞춰 동적 제어"
    ],
    highlights_id: [
      "🔒 [Kontrol Akses Statistik Pusat] Memperketat verifikasi agar dashboard pusat hanya dapat diakses oleh akun admin terverifikasi",
      "🛡️ [Blokir Akses Tidak Sah] Menampilkan layar peringatan dan memblokir upaya akses pengguna umum ke menu statistik",
      "🧭 [Konsistensi UI] Menyesuaikan visibilitas menu statistik pada bilah navigasi sesuai status admin"
    ],
    highlights_en: [
      "🔒 [Analytics Access Control] Enforced strict access verification so only authenticated administrator accounts can view central analytics",
      "🛡️ [Unauthorized Access Rejection] Blocked unauthorized visits with access-denied safeguards",
      "🧭 [UI Consistency] Dynamically toggled central statistics menu items based on verified admin state"
    ]
  },
  {
    version: 'v20.19',
    date: '2026-11-01',
    badge: 'UPDATE',
    title: "100% 무료 중앙 통계 복구 & 접속 IP·국가·로그인 시간·전체 활동 로그 추적 및 내 PC 서버 자동 백업 구축",
    title_id: "Pemulihan Statistik Pusat 100% Gratis & Pelacakan IP, Negara, Waktu Login, Semua Aktivitas + Server Cadangan PC",
    title_en: "100% Free Central Analytics Overhaul & Real-Time IP, Country, Login Time, Full Activity Logging + PC Backup Server",
    highlights: [
      "🛡️ [중앙 통계 완벽 복구 및 고도화] 유료 Supabase 설정 없이도 100% 무료로 즉시 작동하는 통합 중앙 통계(/statistics) 대시보드 전면 재구축 및 관리자 인증 정상화",
      "🌍 [정밀 접속 IP · 국가 · 도시 · 로그인 시각 추적] Vercel Edge Geo-IP(/api/geo) 및 4중 무료 Geo-IP 엔진을 결합해 접속자의 국가(국기), 도시, 통신사(ISP), IP 주소, 정확한 한국시간(KST) 로그인/방문 시각 자동 기록",
      "📋 [사용자 전 행동 실시간 로깅] 로그인/로그아웃, 메뉴 이동, AI 단어 생성/재생성, 사전 단어 담기, 플래시카드/객관식 퀴즈/스펠링 점수·정답률, AI 번역, 스타강사 특강, 백업/복원, 언어 변경 등 모든 활동 추적",
      "🖥️ [내 컴퓨터(PC) 원클릭 무료 로그 서버 탑재] pc-log-server 폴더의 원클릭 배치파일 실행만으로 내 PC가 무료 Cloudflare HTTPS 터널을 통해 전 세계 접속 로그를 실시간 수신하고 하드디스크(JSONL + 날짜별 엑셀 CSV)에 자동 이중 백업",
      "☁️ [24시간 무료 구글 시트 연동 & 다중 백업 센터] 내 PC가 꺼져 있을 때도 24시간 기록되는 Google 스프레드시트 무료 웹훅 연동(PC 가동 시 자동 다운로드 병합) 및 엑셀(CSV)·JSON·Google Drive 클라우드 백업/복원 지원"
    ],
    highlights_id: [
      "🛡️ [Pemulihan Penuh Statistik Pusat] Membangun ulang dashboard Statistik Pusat (/statistics) agar berjalan 100% gratis tanpa ketergantungan Supabase berbayar",
      "🌍 [Pelacakan IP, Negara, Kota & Waktu Login] Mencatat IP pengunjung, negara, kota, ISP, dan waktu login/kunjungan secara akurat menggunakan Vercel Edge Geo-IP + 4 mesin fallback gratis",
      "📋 [Pencatatan Semua Aktivitas Pengguna] Melacak login/logout, perpindahan menu, pembuatan kata AI, kamus, skor kuis/kartu/ejaan, terjemahan AI, kuliah AI, dan pencadangan",
      "🖥️ [Server Cadangan PC Gratis 1-Klik] Menjalankan PC sendiri sebagai server log HTTPS melalui Cloudflare Tunnel gratis dengan pencadangan otomatis ke hard disk (JSONL + CSV Excel harian)",
      "☁️ [Server Google Sheets 24 Jam & Pusat Cadangan] Mendukung webhook Google Sheets gratis saat PC mati serta ekspor/pemulihan Excel (CSV), JSON, dan Google Drive"
    ],
    highlights_en: [
      "🛡️ [Central Statistics Overhaul] Rebuilt Central Statistics (/statistics) to work 100% free out-of-the-box without requiring paid Supabase plans",
      "🌍 [Real-Time IP, Country, City & Login Time Tracking] Captures visitor IP, country flag, city, ISP, and exact login/session timestamps via Vercel Edge Geo-IP + 4-tier free fallback",
      "📋 [Full User Activity Timeline] Tracks logins/logouts, page views, AI word generation/regeneration, dictionary additions, flashcard/quiz/spelling scores, AI translation, lectures, and backups",
      "🖥️ [1-Click Self-Hosted PC Log Server] Turn your Windows PC into a global HTTPS log server via free Cloudflare Tunnel with automatic disk backups (JSONL + daily Excel CSV)",
      "☁️ [24/7 Free Google Sheets Relay & Multi-Backup] Supports 24/7 free Google Sheets webhook logging when PC is off (auto-synced to PC on boot) plus CSV, JSON, and Google Drive backup/restore"
    ]
  },
  {
    version: 'v20.18',
    date: '2026-10-30',
    badge: 'UPDATE',
    title: "다국어 번역 키 누락 해결 (사전·설정 버튼 정상화) & 토큰/비용 대시보드 3개 국어(KO/ID/EN) 완벽 분기",
    title_id: "Perbaikan Kunci Terjemahan (Tombol Kamus & Pengaturan) & Lokalisasi Penuh Dashboard Token/Biaya",
    title_en: "Fixed Translation Key Mismatches (Dict/Settings Buttons) & Full Token/Cost Dashboard Localization",
    highlights: [
      "🧩 [한국어 UI 영문 키 노출 버그 수정] 사전 페이지(재생성 버튼, 내 단어장에 있음 뱃지, 랜덤 자동추출 라벨/버튼, AI 시크릿 노트 뱃지, 원본 복원 등)와 설정 페이지(CSV 백업/복원)에서 번역 키 문자열이 그대로 노출되던 현상 전면 해결",
      "🌐 [설정 탭 토큰 및 요금 대시보드 다국어화] 인도네시아어 및 영어 사용자일 때도 한국어로 하드코딩되어 나오던 공식 단가표, 구글 요금 문서 링크, 입출력 토큰 라벨, 총 소모 토큰 및 작업별 상세 내역(단어생성, 재생성, 특강, TTS 등)을 3개 국어로 완벽 분기 처리",
      "✅ [전체 페이지 번역 키 전수 검증] 앱 내 모든 페이지의 313개 번역 키에 대해 한국어, 인도네시아어, 영어 누락 항목 0개 검증 완료"
    ],
    highlights_id: [
      "🧩 [Perbaikan Bug Tampilan Kunci Terjemahan] Memperbaiki masalah di mana kunci terjemahan bahasa Inggris muncul mentah pada tombol dan lencana halaman Kamus dan Pengaturan",
      "🌐 [Lokalisasi Penuh Dashboard Token & Biaya] Mengubah teks harga resmi, tautan dokumen, token input/output, dan rincian penggunaan aktivitas yang sebelumnya tertulis dalam bahasa Korea menjadi bahasa Indonesia dan Inggris sesuai pilihan pengguna",
      "✅ [Verifikasi Penuh Semua Kunci] Memverifikasi 313 kunci terjemahan di seluruh halaman aplikasi dengan 0 kunci yang hilang di KO, ID, dan EN"
    ],
    highlights_en: [
      "🧩 [Fixed Raw Key Display Bug] Fixed issues where translation key identifiers were displayed as raw text on buttons and badges in the Dictionary and Settings pages",
      "🌐 [Full Token & Cost Dashboard Localization] Localized all official rate labels, pricing document links, input/output token labels, and activity breakdowns in Settings for Indonesian and English users",
      "✅ [Complete Key Verification] Verified all 313 translation keys across every page with 0 missing entries across KO, ID, and EN"
    ]
  },
  {
    version: 'v20.17',
    date: '2026-10-30',
    badge: 'UPDATE',
    title: "3개 국어(한국어·인도네시아어·영어) 전면 현지화 완성 & 학습하기 3대 모드 완벽 버그 수정 및 개선",
    title_id: "Lokalisasi 3 Bahasa (KO/ID/EN) Lengkap & Perbaikan Total 3 Mode Belajar",
    title_en: "Complete 3-Language (KO/ID/EN) Localization & Overhaul of All 3 Study Modes",
    highlights: [
      "🌐 한국어(ko), 인도네시아어(id), 영어(en) 3개 국어 미번역 항목(메뉴, 1만단어 사전, 카테고리/소분류, AI 생성, 토큰 계산기, 로그인, 번역, 알림창 등) 100% 번역 완료",
      "🎯 [객관식 퀴즈 버그 수정] 퀴즈 진행 중 타이머 중첩 및 클로저 참조 문제로 선택지가 4개 이상 늘어나거나 중복되던 치명적 버그 완벽 해결 (항상 중복 없는 정확한 4지선다 보장)",
      "🔄 [객관식 퀴즈 개선] 문제 출제 방향 선택 기능(단어➔뜻 / 뜻➔단어 / 랜덤 혼합) 추가 및 내 단어장이 적을 때도 오프라인 사전과 연동해 4지선다 오답 보기 자동 구성",
      "🃏 [플래시카드 개선] 단어 뒤의 [[발음기호]] 태그 노출 제거, 카드 전환 시 자동 발음 재생(On/Off 토글 지원), 예문 단어 클릭 시 카드가 뒤집히지 않고 단어 뜻 툴팁이 정상 표시되도록 수정, 이전 카드 돌아가기 버튼 추가",
      "✍️ [주관식 스펠링 개선] 모바일 키보드 완벽 호환 입력창 제공, '💡 1글자 힌트' 버튼 추가, 발음기호 태그 자동 제거 및 인라인 정오답 피드백 적용",
      "🏆 학습 세션 완료 시 최종 점수·정답률 요약 리포트 및 즉시 재학습 화면 추가"
    ],
    highlights_id: [
      "🌐 Terjemahan 100% lengkap untuk Bahasa Indonesia, Inggris, dan Korea di seluruh menu, Kamus 10K, kategori, pembuatan AI, kalkulator token, dan peringatan",
      "🎯 [Perbaikan Kuis Pilihan Ganda] Memperbaiki bug di mana pilihan jawaban bertambah lebih dari 4 atau duplikat (sekarang dijamin selalu 4 pilihan unik)",
      "🔄 [Peningkatan Kuis] Menambahkan opsi arah kuis (Kata➔Arti / Arti➔Kata / Campuran Acak)",
      "🃏 [Peningkatan Kartu Kata] Menghapus tag [[pelafalan]], menambahkan putar suara otomatis (On/Off), memperbaiki klik kata pada kalimat contoh, dan tombol kembali ke kartu sebelumnya",
      "✍️ [Peningkatan Tes Ejaan] Input ramah keyboard ponsel, tombol '💡 Petunjuk 1 Huruf', dan umpan balik visual langsung",
      "🏆 Menambahkan layar ringkasan skor & akurasi saat sesi belajar selesai"
    ],
    highlights_en: [
      "🌐 Completed 100% localization across Korean, Indonesian, and English for all menus, 10K Dictionary, categories, AI generator, token calculator, and alerts",
      "🎯 [Multiple Choice Quiz Fix] Fixed bug where options exceeded 4 or duplicated due to overlapping timers and stale closures (strictly 4 unique options guaranteed)",
      "🔄 [Quiz Improvement] Added quiz direction selector (Word➔Meaning / Meaning➔Word / Random Mix)",
      "🃏 [Flashcard Improvement] Stripped [[pronunciation]] tags, added auto-audio playback toggle, fixed example sentence word tooltip click propagation, and added Previous Card button",
      "✍️ [Spelling Improvement] Added mobile-friendly input box, '💡 1-Letter Hint' button, and inline visual feedback",
      "🏆 Added session completion summary screen with score and accuracy stats"
    ]
  },
  {
    version: 'v20.16',
    date: '2026-10-30',
    badge: 'UPDATE',
    title: "단어장 '주제별/문법별' 분류 조회 완벽 복원 & 패치 내역 시스템 신설",
    title_id: "Pemulihan Kategori 'Per Topik/Kelas Kata' & Sistem Catatan Pembaruan",
    title_en: "Restored 'By Topic / By Grammar' Wordbook Views & Added Patch Notes System",
    highlights: [
      "📚 단어장 '문법별(품사별)' 폴더 그리드 화면이 표시되지 않던 렌더링 누락 버그 완벽 수정",
      "🧠 동사/타동사/자동사/verb 등 다양한 형태의 품사 데이터를 표준 품사(명사, 동사, 형용사, 부사 등)로 자동 정규화하여 문법별 분류 정확도 향상",
      "🏷️ AI 단어 생성 및 캐시 로드 시 '주제(topic)'와 '품사(pos)' 메타데이터가 누락 없이 100% 저장되도록 생성 파이프라인 강화",
      "✍️ 단어 '수동 입력' 모드에 주제(카테고리) 입력란 및 문법(품사) 선택 드롭다운 추가",
      "🧭 단어장 폴더 진입 시 상단에 현재 보고 있는 분류(생성일/주제/문법)와 단어 개수를 보여주는 위치 표시 바(Breadcrumb) 및 각 단어 카드의 주제 뱃지(🏷️) 추가",
      "📋 설정 탭 내 실시간 버전 숫자 표시 및 업데이트별 상세 수정 사항을 한눈에 확인할 수 있는 '패치 내역(업데이트 기록)' 조회 시스템 탑재"
    ]
  },
  {
    version: 'v20.15',
    date: '2026-09-22',
    badge: 'CLOUD',
    title: "1만 단어장 카테고리별 선택 백업 & 구글 클라우드 동기화 탑재",
    highlights: [
      "☁️ 1만 단어 사전의 '문장 연결 & 담화 표지' 등 원하는 카테고리만 선택하여 CSV 또는 구글 드라이브로 개별 백업/복원하는 기능 구현",
      "🔄 1만 단어 사전 전용 구글 드라이브 클라우드 백업 및 불러오기 동기화 안정화"
    ]
  },
  {
    version: 'v20.13 ~ v20.14',
    date: '2026-09-22',
    badge: 'FIX',
    title: "단어 일괄 생성 토큰 누적 합산 및 요금 통계 정확도 개선",
    highlights: [
      "🪙 단어 일괄 생성 시 입출력 토큰 누적 합산이 누락되던 현상 해결",
      "📊 실제 발생 요금 안내 팝업 및 설정 탭 내 누적 사용량 통계 저장 정상화"
    ]
  },
  {
    version: 'v20.12',
    date: '2026-09-22',
    badge: 'COST',
    title: "AI 모델별 실시간 토큰/요금 계산기 및 누적 사용량 대시보드",
    highlights: [
      "💰 실행 전 예상 토큰/요금 사전 확인 팝업 및 완료 후 실제 발생 요금 안내 팝업 구현",
      "📈 설정 탭 내 작업별(단어생성/재생성/특강/TTS) 누적 토큰 사용량 및 한화(₩)/루피아(Rp) 환산 대시보드 및 초기화 기능 추가",
      "📋 구글 공식 가격표 및 모델 설명 탑재, 비용 안내 On/Off 토글 스위치 제공"
    ]
  },
  {
    version: 'v20.10 ~ v20.11',
    date: '2026-09-22',
    badge: 'LECTURE',
    title: "스타강사 AI 특강 무중단 연속 재생 & 현지 구어체 회화 팁 강화",
    highlights: [
      "🎓 선택한 여러 단어의 스타강사 특강을 끊김 없이 차례대로 청취하는 '특강 연속 듣기' 기능 탑재",
      "🗣️ 현지 원어민 구어체 회화 팁 강의 슬라이드 프롬프트 강화 및 기본 TTS 엔진 완벽 호환"
    ]
  },
  {
    version: 'v20.08 ~ v20.09',
    date: '2026-09-22',
    badge: 'TTS & AI',
    title: "TTS 발음 기호 정제 필터 및 AI 재생성 JSON 자동 복구 파서",
    highlights: [
      "🔊 단어 뒤의 한글 발음 표기([[...]])를 TTS가 읽지 않도록 사전 정제 필터 적용 및 숙어 전체 발음 보장",
      "🛠️ AI 단어 재생성 시 JSON 따옴표 누락 오류 자동 복구 파서 및 2단계 자동 재시도 로직 적용"
    ]
  }
];
