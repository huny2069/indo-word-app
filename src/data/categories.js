/**
 * 인코(Inko) 인도네시아어 1만 단어장 12대 테마 & 42개 세부 유닛 체계
 * 한국어(ko), 인도네시아어(id), 영어(en) 3개 국어 지원
 */

export const OFFLINE_CATEGORIES = [
  {
    id: 'human',
    num: '01',
    name: '인간 · 신체 · 감정',
    name_id: 'Manusia & Perasaan',
    name_en: 'Human, Body & Emotions',
    icon: '🧑',
    description: '신체, 가족, 인생, 성격, 외모, 감정 및 일상 생활 어휘',
    description_id: 'Tubuh manusia, keluarga, kehidupan, sifat, penampilan, dan perasaan',
    description_en: 'Body, family, life stages, personality, appearance, and emotions',
    subcategories: [
      { id: 'body', name: '신체 · 생리', name_id: 'Tubuh & Gejala Tubuh', name_en: 'Body & Physiology' },
      { id: 'family_life', name: '가족 · 인생 · 결혼', name_id: 'Keluarga, Cinta & Kehidupan', name_en: 'Family, Love & Life' },
      { id: 'personality', name: '성격 · 태도 · 외모', name_id: 'Sifat, Sikap & Penampilan', name_en: 'Personality & Appearance' },
      { id: 'emotion', name: '감정 · 심리', name_id: 'Perasaan & Psikologi', name_en: 'Emotions & Psychology' },
      { id: 'daily_routine', name: '일상 생활', name_id: 'Kehidupan Sehari-hari', name_en: 'Daily Routine' }
    ]
  },
  {
    id: 'home',
    num: '02',
    name: '가정 · 주거 · 생활',
    name_id: 'Rumah & Kehidupan',
    name_en: 'Home & Living',
    icon: '🏠',
    description: '집, 방, 주방, 욕실, 가구, 가전제품, 공구 및 집안일 어휘',
    description_id: 'Rumah, ruangan, dapur, kamar mandi, perabot, dan alat-alat',
    description_en: 'House, rooms, kitchen, furniture, appliances, tools, and chores',
    subcategories: [
      { id: 'house_rooms', name: '집 · 방 · 공간', name_id: 'Rumah & Ruangan', name_en: 'House & Rooms' },
      { id: 'kitchen_tools', name: '주방 · 가전 · 공구', name_id: 'Dapur, Elektronik & Alat', name_en: 'Kitchen, Appliances & Tools' },
      { id: 'housework', name: '집안일 · 생활용품', name_id: 'Pekerjaan Rumah & Kebutuhan', name_en: 'Housework & Essentials' }
    ]
  },
  {
    id: 'number_time',
    num: '03',
    name: '수 · 시간 · 위치 · 색',
    name_id: 'Angka, Waktu & Arah',
    name_en: 'Numbers, Time & Position',
    icon: '⏰',
    description: '숫자, 계산, 도형, 달력, 시간, 위치, 방향 및 색깔 어휘',
    description_id: 'Angka, perhitungan, bentuk, kalender, jam, posisi, dan warna',
    description_en: 'Numbers, math, shapes, calendar, time, directions, and colors',
    subcategories: [
      { id: 'numbers_math', name: '숫자 · 계산 · 도형', name_id: 'Angka, Hitungan & Bentuk', name_en: 'Numbers, Math & Shapes' },
      { id: 'calendar_time', name: '달력 · 날짜 · 시간', name_id: 'Kalender, Tanggal & Jam', name_en: 'Calendar & Time' },
      { id: 'position_color', name: '위치 · 방향 · 색 · 크기', name_id: 'Posisi, Arah, Warna & Ukuran', name_en: 'Position, Color & Size' }
    ]
  },
  {
    id: 'city_medical',
    num: '04',
    name: '도시 · 의료 · 교육 · 법',
    name_id: 'Kota, Medis & Pendidikan',
    name_en: 'City, Medical & Education',
    icon: '🏙️',
    description: '시내 시설, 병원, 약국, 질병, 학교, 경찰, 법률 및 종교 어휘',
    description_id: 'Fasilitas kota, rumah sakit, penyakit, sekolah, polisi, dan agama',
    description_en: 'City facilities, hospitals, health, schools, law, and religion',
    subcategories: [
      { id: 'city_places', name: '시내 · 은행 · 우체국', name_id: 'Dalam Kota, Bank & Pos', name_en: 'City, Bank & Post' },
      { id: 'hospital_health', name: '병원 · 약국 · 질병', name_id: 'Rumah Sakit, Apotek & Penyakit', name_en: 'Hospital, Pharmacy & Health' },
      { id: 'school_study', name: '학교 · 과목 · 교육', name_id: 'Sekolah, Kuliah & Pendidikan', name_en: 'School & Education' },
      { id: 'law_religion', name: '경찰 · 법률 · 종교', name_id: 'Polisi, Hukum & Agama', name_en: 'Police, Law & Religion' }
    ]
  },
  {
    id: 'transport',
    num: '05',
    name: '교통 · 차량 · 이동',
    name_id: 'Transportasi',
    name_en: 'Transportation',
    icon: '🚗',
    description: '자동차, 오토바이, 자전거, 도로, 기차, 항구 및 비행기 어휘',
    description_id: 'Kendaraan, mobil, motor, jalan, kereta api, pelabuhan, dan pesawat',
    description_en: 'Vehicles, driving, roads, trains, ports, and aviation',
    subcategories: [
      { id: 'vehicles', name: '자동차 · 오토바이 · 자전거', name_id: 'Mobil, Motor & Sepeda', name_en: 'Cars, Bikes & Vehicles' },
      { id: 'road_driving', name: '도로 · 운전 · 교통', name_id: 'Jalan & Lalu Lintas', name_en: 'Roads & Driving' },
      { id: 'train_ship_air', name: '기차 · 항구 · 비행기', name_id: 'Kereta, Pelabuhan & Pesawat', name_en: 'Train, Ship & Air' }
    ]
  },
  {
    id: 'work_it',
    num: '06',
    name: '업무 · 직업 · IT · 소통',
    name_id: 'Pekerjaan & IT',
    name_en: 'Work, Business & IT',
    icon: '💼',
    description: '직업, 직위, 사무실, 비즈니스, 컴퓨터, 인터넷 및 의사소통 어휘',
    description_id: 'Pekerjaan, jabatan, kantor, komputer, internet, dan komunikasi',
    description_en: 'Jobs, office, economy, computers, internet, and communication',
    subcategories: [
      { id: 'jobs_rank', name: '직업 · 직위 · 근로', name_id: 'Pekerjaan, Jabatan & Kerja', name_en: 'Jobs & Positions' },
      { id: 'office_biz', name: '사무실 · 경영 · 경제', name_id: 'Kantor, Bisnis & Ekonomi', name_en: 'Office, Business & Economy' },
      { id: 'tech_internet', name: '컴퓨터 · 인터넷 · 기술', name_id: 'Komputer, Internet & Teknologi', name_en: 'Computers, Internet & Tech' },
      { id: 'communication', name: '의사소통 · 보고 · 문서', name_id: 'Komunikasi & Dokumen', name_en: 'Communication & Documents' }
    ]
  },
  {
    id: 'shopping_food',
    num: '07',
    name: '쇼핑 · 음식 · 패션',
    name_id: 'Belanja & Kuliner',
    name_en: 'Shopping, Food & Fashion',
    icon: '🛍️',
    description: '백화점, 시장, 음식, 인도네시아 요리, 식당, 의류 및 화장품 어휘',
    description_id: 'Mal, makanan, restoran, masakan Indonesia, pakaian, dan kosmetik',
    description_en: 'Shopping, food, Indonesian cuisine, clothing, and cosmetics',
    subcategories: [
      { id: 'shopping_mall', name: '백화점 · 시장 · 결제', name_id: 'Mal, Pasar & Pembayaran', name_en: 'Mall, Market & Payment' },
      { id: 'food_dining', name: '음식 · 식당 · 인니 요리', name_id: 'Makanan, Restoran & Masakan', name_en: 'Food, Dining & Cuisine' },
      { id: 'fashion_beauty', name: '의류 · 신발 · 화장품', name_id: 'Pakaian, Sepatu & Kosmetik', name_en: 'Fashion & Beauty' }
    ]
  },
  {
    id: 'hobby_travel',
    num: '08',
    name: '스포츠 · 취미 · 여행',
    name_id: 'Olahraga, Hobi & Wisata',
    name_en: 'Sports, Hobbies & Travel',
    icon: '✈️',
    description: '스포츠, 운동, 취미, 영화, 음악, 공연, 여행 및 호텔 어휘',
    description_id: 'Olahraga, hobi, film, musik, wisata, hotel, dan hiburan',
    description_en: 'Sports, fitness, hobbies, arts, entertainment, and travel',
    subcategories: [
      { id: 'sports_fitness', name: '스포츠 · 운동 · 헬스', name_id: 'Olahraga & Kebugaran', name_en: 'Sports & Fitness' },
      { id: 'hobby_arts', name: '취미 · 영화 · 음악 · 게임', name_id: 'Hobi, Film, Musik & Permainan', name_en: 'Hobbies, Film & Music' },
      { id: 'travel_hotel', name: '여행 · 호텔 · 관광', name_id: 'Wisata, Hotel & Liburan', name_en: 'Travel & Hotel' }
    ]
  },
  {
    id: 'nature_world',
    num: '09',
    name: '자연 · 동식물 · 세계',
    name_id: 'Alam & Dunia',
    name_en: 'Nature, Animals & World',
    icon: '🌿',
    description: '동물, 과일, 채소, 식물, 날씨, 지구, 우주 및 나라·사회 어휘',
    description_id: 'Binatang, buah, sayur, tumbuhan, cuaca, bumi, dan negara',
    description_en: 'Animals, fruits, plants, weather, earth, space, and society',
    subcategories: [
      { id: 'animals', name: '동물 · 조류 · 곤충 · 어류', name_id: 'Binatang, Unggas & Ikan', name_en: 'Animals & Wildlife' },
      { id: 'plants_produce', name: '과일 · 채소 · 식물 · 꽃', name_id: 'Buah, Sayur, Tumbuhan & Bunga', name_en: 'Fruits, Veggies & Plants' },
      { id: 'weather_earth', name: '날씨 · 풍경 · 지구 · 우주', name_id: 'Cuaca, Pemandangan & Bumi', name_en: 'Weather, Landscape & Earth' },
      { id: 'world_society', name: '나라 · 사회 · 정치 · 문화', name_id: 'Negara, Sosial & Budaya', name_en: 'World, Society & Culture' }
    ]
  },
  {
    id: 'core_verbs',
    num: '10',
    name: '핵심 동작 · 상태 동사',
    name_id: 'Kata Kerja Inti',
    name_en: 'Core Action & State Verbs',
    icon: '⚡',
    description: '인도네시아어 필수 동작, 사고, 변화, 관계 및 접사 파생 동사',
    description_id: 'Kata kerja tindakan, pemikiran, perubahan, dan interaksi sosial',
    description_en: 'Essential action, cognitive, transformation, and interaction verbs',
    subcategories: [
      { id: 'basic_actions', name: '기초 동작 · 이동 · 행위', name_id: 'Tindakan & Gerakan Dasar', name_en: 'Basic Actions & Movement' },
      { id: 'mental_verbal', name: '생각 · 판단 · 말하기', name_id: 'Berpikir, Menilai & Berbicara', name_en: 'Thinking & Speaking' },
      { id: 'change_process', name: '변화 · 생성 · 완료 · 해결', name_id: 'Perubahan, Proses & Penyelesaian', name_en: 'Change & Process' },
      { id: 'social_interaction', name: '관계 · 협력 · 요청 · 전달', name_id: 'Interaksi, Kerja Sama & Permintaan', name_en: 'Social Interaction' }
    ]
  },
  {
    id: 'connectors_grammar',
    num: '11',
    name: '문장 연결 · 부사 · 전치사',
    name_id: 'Penghubung & Tata Bahasa',
    name_en: 'Connectors, Adverbs & Prepositions',
    icon: '🔗',
    description: '접속사, 시간·빈도·정도 부사, 전치사, 대명사 및 반대말',
    description_id: 'Konjungsi, adverbia, preposisi, pronomina, dan lawan kata',
    description_en: 'Conjunctions, adverbs, prepositions, pronouns, and opposites',
    subcategories: [
      { id: 'conjunctions', name: '접속사 · 논리 연결어', name_id: 'Konjungsi & Logika', name_en: 'Conjunctions & Logic' },
      { id: 'adverbs_time_freq', name: '시간 · 빈도 · 정도 부사', name_id: 'Adverbia Waktu & Frekuensi', name_en: 'Time & Frequency Adverbs' },
      { id: 'prepositions_pronouns', name: '전치사 · 대명사 · 반대말', name_id: 'Preposisi, Pronomina & Lawan Kata', name_en: 'Prepositions & Pronouns' }
    ]
  },
  {
    id: 'slang_spoken',
    num: '12',
    name: '실전 구어 · 슬랭 · 회화',
    name_id: 'Bahasa Gaul & Percakapan',
    name_en: 'Colloquial, Slang & Phrases',
    icon: '🗣️',
    description: '현지 만능 추임새(dong, sih, kok 등), 자카르타 슬랭 및 실전 회화',
    description_id: 'Partikel percakapan, bahasa gaul Jakarta, dan ungkapan sehari-hari',
    description_en: 'Discourse particles, Jakarta slang, and survival phrases',
    subcategories: [
      { id: 'particles_fillers', name: '만능 추임새 · 감탄사', name_id: 'Partikel & Kata Seru', name_en: 'Particles & Interjections' },
      { id: 'jakarta_slang', name: '자카르타 슬랭 · 줄임말', name_id: 'Bahasa Gaul & Singkatan', name_en: 'Jakarta Slang & Chat' },
      { id: 'survival_phrases', name: '현지 실전 회화 · 관용구', name_id: 'Ungkapan & Percakapan Harian', name_en: 'Survival Phrases & Idioms' }
    ]
  }
];

export const VALID_THEME_IDS = new Set(OFFLINE_CATEGORIES.map((c) => c.id));

export const getCategoryDisplayName = (cat, userLang = 'ko') => {
  if (!cat) return '';
  if (userLang === 'id') return cat.name_id || cat.name;
  if (userLang === 'en') return cat.name_en || cat.name;
  return cat.name;
};

export const getCategoryDisplayDesc = (cat, userLang = 'ko') => {
  if (!cat) return '';
  if (userLang === 'id') return cat.description_id || cat.description;
  if (userLang === 'en') return cat.description_en || cat.description;
  return cat.description;
};

export const getSubcategoryDisplayName = (sub, userLang = 'ko') => {
  if (!sub) return '';
  if (userLang === 'id') return sub.name_id || sub.name;
  if (userLang === 'en') return sub.name_en || sub.name;
  return sub.name;
};
