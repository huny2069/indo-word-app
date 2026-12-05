/**
 * 인코(Inko) 1만 단어장 정밀 테마·유닛 자동 분류기
 * - 단어 경계(\b)와 2글자 이상 정밀 한국어 키워드만 사용하여 오분류를 원천 차단
 * - 기존 10,006개 단어 및 신규 추가/오버라이드 단어를 12대 테마 & 42개 세부 유닛으로 체계적 분류
 */

import { VALID_THEME_IDS } from './categories.js';

const THEME_RULES = [
  // 12. 실전 구어 · 슬랭 · 추임새
  {
    category_id: 'slang_spoken',
    subcategory_id: 'particles_fillers',
    idRe: /\b(dong|sih|kok|deh|lho|kan|nih|tuh|nah|wah|aduh|astaga|ya ampun|masa|cie|eh|lha|yah|hmm|oke|sip|mantap)\b/,
    koRe: /(추임새|감탄사|어휴|아이고|세상에|맞장구|말끝)/
  },
  {
    category_id: 'slang_spoken',
    subcategory_id: 'jakarta_slang',
    oldSub: ['slang_abbreviations'],
    idRe: /\b(gue|gua|gw|lu|elo|gak|ga|nggak|ngga|enggak|banget|bgt|gpp|mager|baper|kepo|gabut|santuy|wkwk|anjir|anjay|gokil|kocak|receh|julid|halu|galau|lebay|alay|php|otw|btw|fyi|asik|kece|keren|ngab|bro|sis|bestie|cuy|sob|cuan|kuy|yuk|skuy|nongkrong|nongki|ngopi|curhat|pansos|sultan|bokek|jomblo|bucin|ghosting|toxic|healing)\b/,
    koRe: /(슬랭|줄임말|채팅|은어|유행어|자카르타|신조어|구어체)/
  },
  {
    category_id: 'slang_spoken',
    subcategory_id: 'survival_phrases',
    oldSub: ['daily_life_survival'],
    idRe: /\b(permisi|maaf|terima kasih|makasih|sama-sama|tolong|silakan|selamat|sampai jumpa|hati-hati|apa kabar|ayolah)\b/,
    koRe: /(인사말|실례합니다|감사합니다|천만에요|관용구|속담|인사 표현|환영합니다)/
  },

  // 11. 문장 연결 · 부사 · 전치사
  {
    category_id: 'connectors_grammar',
    subcategory_id: 'conjunctions',
    oldSub: ['logic_connectors'],
    idRe: /\b(dan|atau|tetapi|tapi|namun|melainkan|sedangkan|padahal|karena|sebab|sehingga|maka|oleh karena itu|akibatnya|meskipun|walaupun|biarpun|kalau|jika|apabila|bila|seandainya|asalkan|agar|supaya|bahwa|kecuali|selain|bahkan|apalagi|lagipula|sementara|ketika|sewaktu|sebelum|sesudah|setelah|sejak|hingga|sampai|sambil|seraya|lalu|kemudian|selanjutnya)\b/,
    posRe: /접속사/
  },
  {
    category_id: 'connectors_grammar',
    subcategory_id: 'adverbs_time_freq',
    oldSub: ['time_trigger_adverbs', 'frequency_degree_adverbs', 'modal_speculation_adverbs'],
    idRe: /\b(selalu|sering|kadang|jarang|pernah|belum|sudah|telah|sedang|masih|akan|segera|langsung|tiba-tiba|mendadak|akhirnya|awalnya|semula|hampir|nyaris|sangat|amat|sekali|terlalu|cukup|agak|kurang|lebih|paling|hanya|cuma|saja|juga|pun|pula|mungkin|barangkali|kira-kira|sekitar|pasti|tentu|memang|sebenarnya|ternyata|rupanya|justru|malah|malahan|semakin|makin|terus|tetap)\b/,
    posRe: /부사/
  },
  {
    category_id: 'connectors_grammar',
    subcategory_id: 'prepositions_pronouns',
    oldSub: ['prepositions_directions'],
    idRe: /\b(di|ke|dari|pada|kepada|daripada|dengan|tanpa|tentang|mengenai|terhadap|melalui|lewat|antara|selama|sepanjang|menurut|berdasarkan|demi|bagi|oleh|seperti|bagai|bagaikan|laksana|saya|aku|kamu|anda|engkau|kau|dia|ia|beliau|kami|kita|kalian|mereka|ini|itu|sini|situ|sana|siapa|apa|mana|kapan|mengapa|kenapa|bagaimana|berapa|semua|seluruh|setiap|tiap|beberapa|masing-masing|sendiri|yang)\b/,
    posRe: /(전치사|대명사|한정사|관사|지시사)/
  },

  // 04. 도시 · 의료 · 교육 · 법
  {
    category_id: 'city_medical',
    subcategory_id: 'hospital_health',
    oldSub: ['body_health_hospital'],
    idRe: /\b(rumah sakit|apotek|dokter|perawat|bidan|pasien|obat|sakit|penyakit|demam|batuk|pilek|flu|pusing|mual|muntah|diare|luka|darah|infeksi|virus|bakteri|kanker|jantung|paru|ginjal|diabetes|alergi|vaksin|suntik|operasi|rawat|klinik|puskesmas|ambulans|resep|vitamin|kesehatan|sehat|sembuh|pingsan|bengkak|gatal|radang|asma|kolesterol|medis|terapi|diagnosa|gejala|kronis|klinis)\b/,
    koRe: /(병원|약국|의사|간호사|환자|질병|감기|두통|복통|치통|진료|수술|치료|건강|응급|구급|증상|감염|백신|주사|처방|혈압|당뇨|알레르기|상처|출혈|기침|구토|설사|어지럼|의료|진단|회복|병명|약물|통증|염증|질환)/
  },
  {
    category_id: 'city_medical',
    subcategory_id: 'school_study',
    idRe: /\b(sekolah|universitas|kampus|kelas|guru|dosen|murid|siswa|mahasiswa|pelajar|kuliah|pelajaran|mata kuliah|ujian|tes|nilai|ijazah|beasiswa|perpustakaan|buku|kamus|pensil|pulpen|pena|papan tulis|tugas|skripsi|riset|penelitian|ilmu|sains|matematika|sejarah|geografi|biologi|fisika|kimia|bahasa|sastra|pendidikan|belajar|mengajar|lulus|wisuda|fakultas|jurusan|kurikulum|akademik|teori|eksperimen|latihan|kursus|sekolah dasar|smp|sma)\b/,
    koRe: /(학교|대학|교실|선생님|교수|학생|수업|강의|과목|시험|성적|졸업|장학금|도서관|교과서|사전|학문|연구|교육|공부|학습|학과|논문|실험|이론|지식|교재|칠판|연필|필기|숙제|입학|학위|학원|강좌|교사)/
  },
  {
    category_id: 'city_medical',
    subcategory_id: 'law_religion',
    idRe: /\b(polisi|hukum|pengadilan|hakim|jaksa|pengacara|penjara|kejahatan|kriminal|pencuri|korupsi|undang|peraturan|aturan|pasal|sanksi|denda|tuntutan|gugatan|bukti|saksi|tersangka|terdakwa|vonis|paspor|visa|ktp|sim|imigrasi|pajak|agama|tuhan|allah|masjid|gereja|pura|vihara|doa|ibadah|shalat|salat|puasa|lebaran|idul|natal|imlek|nyepi|waisak|halal|haram|dosa|pahala|surga|neraka|iman|suci|ustaz|pendeta|biksu|hukuman|pidana|perdata)\b/,
    koRe: /(경찰|법률|법원|판사|검사|변호사|감옥|범죄|도둑|부패|규정|규칙|벌금|처벌|증거|증인|재판|여권|비자|이민|세금|종교|하느님|모스크|교회|사원|기도|예배|금식|할랄|천국|지옥|신앙|성직자|불법|합법|위반|체포|수사|소송|판결|법정)/
  },
  {
    category_id: 'city_medical',
    subcategory_id: 'city_places',
    idRe: /\b(kota|desa|kampung|wilayah|daerah|kantor pos|bank|atm|rekening|tabungan|pinjaman|kredit|transfer|gedung|bangunan|menara|jembatan|taman|alun|balai|stadion|museum|kebun binatang|pabrik|gudang|pom bensin|spbu|parkir|trotoar|perempatan|bundaran|pemadam|pusat kota|pinggiran|fasilitas|infrastruktur|perkotaan|pedesaan)\b/,
    koRe: /(시내|도시|마을|우체국|은행|계좌|예금|대출|송금|건물|빌딩|다리|공원|광장|박물관|공장|창고|주유소|주차장|시설|관공서|시청|구청|동네|도심|교외|공공|인프라|건축물)/
  },

  // 05. 교통 · 차량 · 이동
  {
    category_id: 'transport',
    subcategory_id: 'train_ship_air',
    idRe: /\b(pesawat|bandara|penerbangan|pilot|pramugari|tiket|boarding|bagasi|kereta|stasiun|rel|gerbong|mrt|lrt|krl|kapal|pelabuhan|perahu|feri|ferry|dermaga|nahkoda|berlayar|terbang|mendarat|lepas landas|transit|maskapai|jadwal penerbangan)\b/,
    koRe: /(비행기|항공|공항|조종사|승무원|탑승|수하물|기차|열차|지하철|선로|선박|항구|부두|여객선|항해|이륙|착륙|환승|항공권|기차역)/
  },
  {
    category_id: 'transport',
    subcategory_id: 'vehicles',
    idRe: /\b(mobil|motor|sepeda|bus|bis|truk|taksi|ojek|angkot|becak|bajaj|kendaraan|mesin|roda|ban|rem|setir|klakson|spion|helm|bensin|solar|oli|aki|knalpot|bengkel|garasi|otomotif|bemper)\b/,
    koRe: /(자동차|차량|오토바이|자전거|버스|트럭|택시|오젝|탈것|바퀴|타이어|브레이크|핸들|헬멧|엔진|연료|정비소|차고|승용차)/
  },
  {
    category_id: 'transport',
    subcategory_id: 'road_driving',
    oldSub: ['transport_travel_map'],
    idRe: /\b(jalan|lalu lintas|macet|lampu merah|rambu|simpang|belok|lurus|putaran|tol|jalan raya|gang|penyeberangan|sopir|pengemudi|mengemudi|menyetir|kecelakaan|tabrakan|tilang|kecepatan|jarak|rute|peta|navigasi|transportasi|penumpang|berkendara)\b/,
    koRe: /(도로|교통|정체|신호등|표지판|교차로|직진|고속도로|골목|횡단보도|운전|운전기사|교통사고|충돌|속도|노선|경로|지도|승객|통행)/
  },

  // 07. 쇼핑 · 음식 · 패션
  {
    category_id: 'shopping_food',
    subcategory_id: 'food_dining',
    oldSub: ['food_cooking_dining'],
    idRe: /\b(makan|minum|makanan|minuman|nasi|goreng|bakar|rebus|kukus|soto|sate|rendang|gado|bakso|mie|mi|ayam|daging|sapi|babi|kambing|ikan|udang|cumi|telur|tahu|tempe|sayur|sup|kuah|sambal|kecap|garam|gula|lada|merica|bawang|cabai|cabe|jahe|kunyit|santan|minyak|tepung|roti|kue|kopi|teh|susu|jus|bir|anggur|restoran|warung|kafe|bar|menu|pelayan|koki|masak|memasak|resep|enak|lezat|pedas|manis|asin|asam|pahit|gurih|renyah|empuk|lapar|kenyang|haus|sarapan|cemilan|jajanan|kuliner|hidangan|lauk|bumbu)\b/,
    koRe: /(음식|요리|식당|레스토랑|카페|술집|고기|닭고기|돼지고기|소고기|생선|새우|계란|달걀|두부|국수|라면|케이크|과자|커피|우유|주스|맥주|와인|음료|메뉴|식사|아침식사|점심|저녁식사|간식|맛있|매운|달콤|짭짤|시큼|고소|배고프|배부르|목마르|양념|소스|설탕|소금|간장|식용유|볶음|구이|국물|반찬|식재료)/
  },
  {
    category_id: 'shopping_food',
    subcategory_id: 'fashion_beauty',
    idRe: /\b(baju|pakaian|kemeja|kaos|celana|rok|gaun|jaket|mantel|jas|dasi|topi|sepatu|sandal|kaos kaki|tas|dompet|sabuk|ikat pinggang|kacamata|jam tangan|perhiasan|cincin|kalung|anting|gelang|emas|perak|berlian|kain|batik|sutra|katun|kosmetik|bedak|lipstik|parfum|sabun|sampo|lotion|krim|rias|makeup|salon|potong rambut|mode|fashion|busana|berpakaian|memakai)\b/,
    koRe: /(의류|셔츠|티셔츠|바지|치마|원피스|재킷|코트|정장|넥타이|모자|신발|구두|운동화|슬리퍼|양말|가방|지갑|벨트|안경|손목시계|반지|목걸이|귀걸이|팔찌|보석|다이아|직물|바틱|화장품|립스틱|향수|샴푸|비누|로션|미용|패션|스타일|착용|옷차림)/
  },
  {
    category_id: 'shopping_food',
    subcategory_id: 'shopping_mall',
    idRe: /\b(belanja|berbelanja|toko|pasar|mal|mall|plaza|supermarket|minimarket|kasir|harga|mahal|murah|diskon|potongan|promo|gratis|bayar|membayar|uang|tunai|kartu|struk|kwitansi|nota|kembalian|tawar|jual|menjual|beli|membeli|pembeli|penjual|pedagang|pelanggan|konsumen|barang|produk|merek|kualitas|stok|pesanan|pengiriman|kurir|paket|transaksi|eceran|grosir)\b/,
    koRe: /(쇼핑|백화점|마트|시장|가게|상점|계산대|가격|비싸|저렴|할인|세일|무료|결제|지불|현금|신용카드|영수증|거스름돈|흥정|사다|팔다|구매|판매|고객|손님|상품|제품|브랜드|품질|주문|배송|택배|거래|물건)/
  },

  // 09. 자연 · 동식물 · 세계
  {
    category_id: 'nature_world',
    subcategory_id: 'animals',
    idRe: /\b(binatang|hewan|kucing|anjing|burung|bebek|kerbau|domba|kuda|gajah|harimau|singa|beruang|monyet|kera|rusa|kelinci|tikus|ular|buaya|kura|katak|kodok|cicak|komodo|serangga|semut|nyamuk|lalat|lebah|kupu|laba|kecoa|capung|belalang|cacing|paus|lumba|hiu|kepiting|kerang|sarang|ekor|sayap|bulu|tanduk|cakar|paruh|ternak|satwa|liar|fauna|unggas)\b/,
    koRe: /(동물|고양이|강아지|조류|물고기|어류|곤충|벌레|개미|모기|파리|나비|거미|바퀴벌레|염소|오리|코끼리|호랑이|사자|원숭이|사슴|토끼|악어|거북|개구리|고래|돌고래|상어|조개|가축|야생|깃털|날개|꼬리|포유류|파충류)/
  },
  {
    category_id: 'nature_world',
    subcategory_id: 'plants_produce',
    idRe: /\b(buah|sayuran|tumbuhan|tanaman|pohon|bunga|daun|akar|batang|cabang|ranting|biji|benih|rumput|hutan|kebun|sawah|ladang|tani|panen|pupuk|apel|jeruk|pisang|mangga|durian|rambutan|manggis|pepaya|nanas|semangka|melon|stroberi|kelapa|alpukat|jambu|salak|nangka|bayam|kangkung|wortel|kentang|tomat|timun|kol|kubis|brokoli|jagung|kacang|padi|beras|mawar|melati|anggrek|teratai|kaktus|bambu|rotan|flora|pertanian)\b/,
    koRe: /(과일|채소|야채|식물|나무|꽃잎|뿌리|줄기|씨앗|잔디|숲속|농장|수확|사과|오렌지|바나나|망고|두리안|파파야|파인애플|수박|포도|딸기|코코넛|아보카도|시금치|당근|감자|토마토|오이|양배추|옥수수|장미|난초|대나무|농업|작물|화초)/
  },
  {
    category_id: 'nature_world',
    subcategory_id: 'weather_earth',
    oldSub: ['nature_weather_time'],
    idRe: /\b(alam|cuaca|hujan|panas|dingin|sejuk|hangat|angin|badai|topan|petir|kilat|guntur|awan|mendung|cerah|kabut|salju|embun|pelangi|musim|kemarau|penghujan|iklim|suhu|lembap|kering|banjir|gempa|tsunami|gunung|bukit|lembah|sungai|danau|laut|samudra|pantai|pulau|gua|air terjun|gurun|bumi|langit|matahari|bintang|planet|galaksi|antariksa|luar angkasa|tanah|batu|pasir|lumpur|api|asap|udara|oksigen|logam|besi|kayu|kaca|plastik|energi|listrik|polusi|lingkungan|bencana)\b/,
    koRe: /(자연|날씨|빗물|장마|더위|추위|시원|따뜻|바람|태풍|폭풍|번개|천둥|구름|흐림|맑음|안개|무지개|계절|우기|건기|기후|온도|습도|홍수|지진|화산|언덕|계곡|호수|바다|해변|동굴|폭포|사막|지구|하늘|태양|햇빛|행성|우주|모래|연기|공기|금속|유리|플라스틱|환경|오염|풍경|재해|생태)/
  },
  {
    category_id: 'nature_world',
    subcategory_id: 'world_society',
    idRe: /\b(negara|bangsa|pemerintah|presiden|menteri|parlemen|dpr|politik|partai|pemilu|demokrasi|rakyat|warga|masyarakat|penduduk|populasi|ibu kota|provinsi|internasional|global|diplomasi|perang|damai|perdamaian|militer|tentara|sejarah|budaya|tradisi|adat|upacara|festival|warisan|suku|etnis|sosial|kemiskinan|kesejahteraan|hak asasi|kebebasan|keadilan|indonesia|korea|jepang|cina|amerika|eropa|asia|publik|nasional|konstitusi|kedaulatan)\b/,
    koRe: /(나라|국가|민족|정부|대통령|장관|국회|정치|정당|선거|민주주의|국민|시민|사회|인구|수도|국제|세계|외교|전쟁|평화|군대|역사|문화|전통|관습|축제|유산|부족|복지|인권|자유|정의|인도네시아|한국|일본|중국|미국|유럽|아시아|공동체|제도)/
  },

  // 08. 스포츠 · 취미 · 여행
  {
    category_id: 'hobby_travel',
    subcategory_id: 'sports_fitness',
    idRe: /\b(olahraga|sepak bola|bola|basket|voli|bulu tangkis|badminton|tenis|golf|renang|berenang|kolam renang|lari|berlari|jogging|senam|yoga|tinju|silat|karate|taekwondo|gym|kebugaran|fitness|atlet|pemain|wasit|pelatih|pertandingan|lomba|kompetisi|turnamen|juara|menang|kalah|skor|gol|medali|piala|lapangan|raket|kebugaran)\b/,
    koRe: /(스포츠|운동|축구|농구|배구|배드민턴|테니스|골프|수영|달리기|조깅|체조|요가|복싱|태권도|헬스|선수|심판|코치|경기|시합|대회|우승|승리|패배|점수|메달|트로피|운동장|라켓|체력)/
  },
  {
    category_id: 'hobby_travel',
    subcategory_id: 'hobby_arts',
    idRe: /\b(hobi|musik|lagu|nyanyi|menyanyi|penyanyi|konser|band|gitar|piano|drum|biola|alat musik|film|bioskop|aktor|aktris|sutradara|drama|televisi|tv|radio|acara|seni|lukis|lukisan|gambar|foto|kamera|fotografi|tari|menari|teater|novel|puisi|komik|game|permainan|kartu|catur|pancing|memancing|koleksi|taman hiburan|hiburan|pesta|rekreasi|seniman|pameran)\b/,
    koRe: /(취미|음악|노래|가수|콘서트|공연|기타|피아노|악기|영화|영화관|배우|감독|드라마|텔레비전|방송|예술|미술|그림|사진|카메라|무용|연극|소설|만화|독서|게임|카드|체스|낚시|놀이공원|오락|파티|여가|전시회)/
  },
  {
    category_id: 'hobby_travel',
    subcategory_id: 'travel_hotel',
    idRe: /\b(wisata|pariwisata|liburan|cuti|jalan-jalan|turis|wisatawan|pemandu|hotel|penginapan|vila|resor|resepsionis|check-in|check-out|koper|ransel|oleh-oleh|suvenir|cenderamata|objek wisata|bali|lombok|yogya|berkemah|tenda|piknik|berjemur|destinasi|perjalanan)\b/,
    koRe: /(여행|관광|휴가|휴양|관광객|가이드|호텔|숙소|리조트|객실|체크인|체크아웃|캐리어|배낭|기념품|관광지|캠핑|텐트|소풍|일광욕|발리|여정)/
  },

  // 06. 업무 · 직업 · IT · 소통
  {
    category_id: 'work_it',
    subcategory_id: 'tech_internet',
    idRe: /\b(komputer|laptop|hp|ponsel|telepon|smartphone|layar|keyboard|mouse|printer|internet|wifi|jaringan|sinyal|situs|website|aplikasi|software|perangkat|program|kode|data|server|cloud|email|surel|chat|media sosial|unggah|unduh|download|upload|klik|ketik|akun|sandi|password|baterai|charger|kabel|teknologi|digital|robot|ai|otomatis|sistem|elektronik|video|audio|algoritma|inovasi)\b/,
    koRe: /(컴퓨터|노트북|휴대폰|스마트폰|전화|화면|키보드|마우스|프린터|인터넷|와이파이|네트워크|신호|웹사이트|소프트웨어|프로그램|데이터|서버|이메일|메신저|소셜|다운로드|업로드|계정|비밀번호|배터리|충전기|기술|디지털|로봇|시스템|인공지능|전자|알고리즘)/
  },
  {
    category_id: 'work_it',
    subcategory_id: 'jobs_rank',
    idRe: /\b(pekerjaan|profesi|karier|karir|jabatan|pangkat|bos|direktur|manajer|pemimpin|ketua|karyawan|pegawai|pekerja|buruh|staf|sekretaris|akuntan|insinyur|arsitek|desainer|wartawan|jurnalis|penulis|petani|nelayan|pengusaha|wiraswasta|satpam|tukang|gaji|upah|bonus|tunjangan|pensiun|lamaran|wawancara|rekrut|phk|resign|lembur|magang|bekerja|kerja)\b/,
    koRe: /(직업|직위|직급|직책|사장|부장|팀장|매니저|대표|직원|사원|근로자|노동자|비서|회계사|엔지니어|건축가|디자이너|기자|작가|농부|어부|사업가|경비원|월급|급여|임금|보너스|퇴직|이력서|면접|채용|해고|야근|인턴|근무|직장)/
  },
  {
    category_id: 'work_it',
    subcategory_id: 'office_biz',
    oldSub: ['business_office_korea_indo'],
    idRe: /\b(kantor|perusahaan|bisnis|usaha|industri|dagang|ekspor|impor|investasi|saham|modal|laba|untung|rugi|keuntungan|kerugian|anggaran|biaya|pendapatan|omzet|ekonomi|inflasi|kurs|nilai tukar|kontrak|perjanjian|proyek|target|strategi|rencana|manajemen|produksi|distribusi|pemasaran|iklan|rapat|meeting|presentasi|proposal|faktur|tagihan|klien|mitra|partner|cabang|korporasi|keuangan|finansial)\b/,
    koRe: /(사무실|회사|기업|비즈니스|사업|산업|무역|수출|수입|투자|주식|자본|이익|수익|손해|손실|예산|비용|소득|매출|경제|물가|환율|계약|협약|프로젝트|목표|전략|계획|경영|관리|생산|유통|마케팅|광고|회의|발표|제안서|청구서|거래처|재무|금융)/
  },
  {
    category_id: 'work_it',
    subcategory_id: 'communication',
    idRe: /\b(komunikasi|percakapan|diskusi|debat|negosiasi|laporan|melaporkan|dokumen|surat|berkas|formulir|arsip|catatan|informasi|berita|pengumuman|pesan|balas|membalas|hubungi|menghubungi|kontak|penjelasan|pendapat|saran|kritik|komentar|keluhan|promosi|media|pers|publikasi|wawancara|artikel|penerbitan)\b/,
    koRe: /(의사소통|소통|대화|토론|토의|협상|보고서|문서|서류|편지|양식|기록|메모|정보|뉴스|공지|안내|메시지|답장|연락|질문|대답|설명|의견|제안|조언|비판|댓글|불만|항의|언론|홍보|기사)/
  },

  // 02. 가정 · 주거 · 생활
  {
    category_id: 'home',
    subcategory_id: 'house_rooms',
    idRe: /\b(rumah|apartemen|kos|kost|kontrakan|kamar|ruang tamu|kamar tidur|kamar mandi|toilet|wc|dapur|teras|balkon|halaman|atap|genteng|dinding|tembok|lantai|pintu|jendela|tangga|pagar|kunci|gembok|loteng|plafon|cermin|gorden|tirai|karpet|kasur|bantal|guling|selimut|sprei|lemari|meja|kursi|sofa|rak|tempat tidur|perabot|furnitur)\b/,
    koRe: /(주택|아파트|하숙|거실|침실|욕실|화장실|베란다|마당|정원|지붕|바닥|창문|계단|울타리|열쇠|자물쇠|거울|커튼|카펫|침대|베개|이불|옷장|책상|탁자|의자|소파|선반|가구|주거|현관|실내)/
  },
  {
    category_id: 'home',
    subcategory_id: 'kitchen_tools',
    oldSub: ['home_appliances_living'],
    idRe: /\b(kompor|kulkas|lemari es|ac|kipas|mesin cuci|setrika|oven|microwave|blender|rice cooker|penanak nasi|lampu|sakelar|colokan|stopkontak|panci|wajan|penggorengan|pisau|sendok|garpu|sumpit|piring|mangkuk|gelas|cangkir|botol|teko|talenan|saringan|palu|obeng|tang|gergaji|paku|sekrup|bor|gunting|meteran|ember|selang|perkakas)\b/,
    koRe: /(가스레인지|냉장고|에어컨|선풍기|세탁기|다리미|오븐|전자레인지|믹서기|밥솥|전등|스위치|콘센트|냄비|프라이팬|숟가락|포크|젓가락|접시|그릇|유리잔|주전자|도마|망치|드라이버|펜치|나사|드릴|가위|공구|도구|가전|주방용품)/
  },
  {
    category_id: 'home',
    subcategory_id: 'housework',
    idRe: /\b(sapu|menyapu|pel|mengepel|cuci|mencuci|jemur|menjemur|bersih|membersihkan|rapi|merapikan|sampah|deterjen|spons|handuk|tisu|sikat|pasta gigi|sikat gigi|sisir|gayung|keran|sewa|tetangga|pindah rumah|kebersihan)\b/,
    koRe: /(빗자루|걸레|빨래|설거지|다림질|청소|깨끗|정리|쓰레기|세제|수건|휴지|칫솔|치약|수도꼭지|집안일|세입자|집주인|이웃|이사|생활용품)/
  },

  // 03. 수 · 시간 · 위치 · 색
  {
    category_id: 'number_time',
    subcategory_id: 'numbers_math',
    idRe: /\b(nol|kosong|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|belas|puluh|ratus|ribu|juta|miliar|triliun|pertama|kedua|ketiga|setengah|seperempat|persen|angka|nomor|bilangan|hitung|menghitung|jumlah|total|tambah|kurang|kali|bagi|rata-rata|persamaan|bentuk|bulat|lingkaran|persegi|kotak|segitiga|garis|sudut|titik|volume|meter|sentimeter|kilometer|gram|kilogram|liter|lusin|pasang|persentase|statistik)\b/,
    koRe: /(숫자|번호|하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|절반|퍼센트|계산|합계|더하기|빼기|곱하기|나누기|평균|도형|원형|동그라미|네모|사각형|삼각형|직선|각도|단위|미터|킬로|그램|리터|개수|수량|통계|비율)/
  },
  {
    category_id: 'number_time',
    subcategory_id: 'calendar_time',
    idRe: /\b(waktu|jam|menit|detik|hari|senin|selasa|rabu|kamis|jumat|sabtu|minggu|pekan|bulan|januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember|tahun|abad|kalender|tanggal|pagi|siang|sore|malam|subuh|fajar|senja|tengah malam|hari ini|besok|lusa|kemarin|tadi|nanti|sekarang|kini|dulu|dahulu|masa lalu|masa depan|jadwal|durasi|periode|masa|zaman|era|tepat waktu|terlambat|telat|sebentar|usia|umur)\b/,
    koRe: /(시간|시각|요일|월요일|화요일|수요일|목요일|금요일|토요일|일요일|주말|평일|달력|날짜|연도|세기|아침|오후|저녁|새벽|자정|오늘|내일|모레|어제|아까|나중|지금|현재|과거|미래|일정|기간|시대|제시간|지각|늦다|오래|잠깐|나이|연령)/
  },
  {
    category_id: 'number_time',
    subcategory_id: 'position_color',
    idRe: /\b(atas|bawah|depan|belakang|samping|sebelah|kiri|kanan|tengah|dalam|luar|dekat|jauh|utara|selatan|timur|barat|tenggara|arah|posisi|letak|tempat|lokasi|ujung|tepi|pinggir|warna|merah|biru|kuning|hijau|hitam|putih|abu|cokelat|coklat|ungu|oranye|jingga|pink|terang|gelap|besar|kecil|tinggi|rendah|panjang|pendek|lebar|sempit|luas|tebal|tipis|berat|ringan|penuh|kosong)\b/,
    koRe: /(위쪽|아래쪽|앞쪽|뒤쪽|왼쪽|오른쪽|가운데|안쪽|바깥|가깝|멀다|동쪽|서쪽|남쪽|북쪽|방향|위치|장소|모서리|가장자리|색깔|색상|빨간|파란|노란|초록|녹색|검정|검은|하얀|회색|갈색|보라|주황|분홍|밝은|어두운|크다|작다|높다|낮다|길다|짧다|넓다|좁다|두껍|얇다|무겁|가볍|크기)/
  },

  // 01. 인간 · 신체 · 감정
  {
    category_id: 'human',
    subcategory_id: 'body',
    idRe: /\b(tubuh|badan|kepala|rambut|wajah|muka|dahi|alis|mata|hidung|telinga|kuping|pipi|mulut|bibir|gigi|lidah|dagu|leher|bahu|pundak|dada|perut|pinggang|punggung|lengan|siku|tangan|jari|kuku|paha|lutut|kaki|tumit|kulit|tulang|otot|hati|otak|saraf|napas|bernapas|keringat|air mata|mengantuk|menguap|bersin|lelah|capek|panca indra|penglihatan|pendengaran|fisik)\b/,
    koRe: /(신체|머리|머리카락|얼굴|이마|눈썹|입술|치아|이빨|어깨|가슴|허리|손가락|손톱|다리|무릎|피부|근육|혈액|심장|호흡|눈물|졸리|하품|재채기|피곤|지치|생리|감각|시각|청각|후각|체격)/
  },
  {
    category_id: 'human',
    subcategory_id: 'family_life',
    idRe: /\b(keluarga|orang tua|ayah|bapak|ibu|mama|papa|anak|putra|putri|bayi|balita|remaja|dewasa|lansia|kakak|adik|saudara|kembar|kakek|nenek|cucu|paman|om|bibi|tante|sepupu|keponakan|suami|istri|pasangan|pacar|kekasih|tunangan|menantu|mertua|ipar|janda|duda|yatim|nikah|menikah|kawin|pernikahan|cerai|hamil|melahirkan|lahir|kelahiran|hidup|kehidupan|mati|meninggal|kematian|wafat|kubur|pemakaman|cinta|sayang|kasih|mesra|romantis|teman|sahabat|kenalan|manusia|orang|pria|laki-laki|wanita|perempuan)\b/,
    koRe: /(가족|부모|아버지|아빠|어머니|엄마|아들|딸|아이|아기|어린이|청소년|어른|노인|오빠|누나|언니|동생|형제|자매|할아버지|할머니|손자|삼촌|이모|고모|사촌|조카|남편|아내|부부|연인|애인|약혼|며느리|사위|시부모|장인|장모|결혼|이혼|임신|출산|태어나|인생|죽음|사망|장례|사랑|연애|친구|인간|사람|남자|여자)/
  },
  {
    category_id: 'human',
    subcategory_id: 'emotion',
    oldSub: ['deep_emotions'],
    idRe: /\b(perasaan|emosi|jiwa|batin|senang|gembira|bahagia|ceria|puas|bangga|lega|tenang|nyaman|damai|haru|terharu|syukur|bersyukur|kagum|terkesan|semangat|antusias|optimis|sedih|duka|kecewa|menyesal|sesal|kesepian|sepi|rindu|kangen|marah|kesal|jengkel|geram|benci|dendam|iri|cemburu|dengki|takut|ngeri|seram|cemas|khawatir|gelisah|panik|gugup|grogi|malu|canggung|bosan|jenuh|stres|depresi|frustrasi|bingung|ragu|bimbang|heran|kaget|terkejut|shock|kasihan|iba|simpati|empati|peduli|acuh)\b/,
    koRe: /(감정|기분|마음|심리|기쁘|행복|즐겁|만족|뿌듯|자랑스럽|안도|편안|감동|감사|감탄|설레|신나|슬프|우울|실망|후회|외롭|그립|화나|분노|짜증|억울|서운|미워|증오|질투|부럽|무섭|두렵|불안|걱정|초조|긴장|당황|부끄럽|창피|어색|지루|심심|스트레스|혼란|망설|의심|놀라|깜짝|불쌍|동정|공감|아련|사무치)/
  },
  {
    category_id: 'human',
    subcategory_id: 'personality',
    oldSub: ['personality_attitude', 'senses_and_states'],
    idRe: /\b(sifat|sikap|karakter|kepribadian|watak|perilaku|tingkah|baik|jahat|ramah|sopan|santun|kasar|galak|judes|sombong|angkuh|rendah hati|sederhana|jujur|bohong|curang|setia|khianat|rajin|malas|giat|tekun|disiplin|cerdas|pintar|pandai|bijak|bodoh|tolol|kreatif|berani|penakut|sabar|pemarah|egois|pelit|kikir|dermawan|murah hati|teliti|ceroboh|tegas|lembut|keras kepala|fleksibel|mandiri|manja|polos|licik|nakal|lucu|humoris|serius|santai|pendiam|cerewet|penampilan|cantik|indah|tampan|ganteng|jelek|imut|kurus|langsing|gemuk|gendut|muda|tua|berantakan)\b/,
    koRe: /(성격|태도|성품|인성|착하|나쁘|친절|예의|공손|무례|거칠|오만|거만|겸손|솔직|정직|거짓|성실|부지런|게으르|똑똑|영리|지혜|어리석|용감|겁쟁이|참을성|인내|이기적|인색|너그럽|꼼꼼|단호|부드럽|고집|독립적|순수|교활|장난|유머|진지|느긋|과묵|수다|외모|예쁘|아름답|잘생기|못생기|귀엽|날씬|뚱뚱)/
  },
  {
    category_id: 'human',
    subcategory_id: 'daily_routine',
    idRe: /\b(bangun|mandi|gosok gigi|berangkat|pulang|istirahat|tidur|mimpi|kebiasaan|rutinitas|kegiatan|aktivitas|sehari-hari|terbiasa|bersiap|tunggu|menunggu|antre|antri|bertemu|berkumpul|berjalan|duduk|berdiri|berbaring|jongkok)\b/,
    koRe: /(일상|습관|기상|일어나|샤워|목욕|양치|출근|퇴근|귀가|휴식|쉬다|수면|자다|준비|기다리|약속|만나|모이|일과|생활)/
  },

  // 10. 핵심 동작 · 상태 동사
  {
    category_id: 'core_verbs',
    subcategory_id: 'mental_verbal',
    idRe: /\b(pikir|berpikir|ingat|mengingat|lupa|melupakan|tahu|mengetahui|paham|memahami|mengerti|kenal|mengenal|percaya|mempercayai|yakin|kira|duga|menduga|anggap|menganggap|nilai|menilai|memutuskan|pilih|memilih|berharap|ingin|butuh|membutuhkan|perlu|memerlukan|merasa|merasakan|lihat|melihat|menonton|memandang|dengar|mendengar|menyimak|berkata|mengucapkan|menyebut|bercerita|menjelaskan|bertanya|menjawab|memanggil|berteriak|berbisik|berjanji|setuju|menyetujui|menolak|melarang|mengizinkan|menyarankan|menganjurkan|memperingatkan|memuji|mengkritik|menuduh|mengakui|menyangkal)\b/,
    koRe: /(생각하|기억하|잊다|알다|이해하|깨닫|믿다|확신|추측|판단|결정|선택|원하|바라|필요하|느끼|보다|듣다|말하|이야기하|묻다|대답하|부르|외치|속삭이|약속하|동의하|거절하|허락하|금지하|칭찬하|인정하|부인하)/
  },
  {
    category_id: 'core_verbs',
    subcategory_id: 'social_interaction',
    idRe: /\b(beri|memberi|memberikan|terima|menerima|ambil|mengambil|kirim|mengirim|bawa|membawa|antar|mengantar|jemput|menjemput|bantu|membantu|dukung|mendukung|berbagi|membagikan|pinjam|meminjam|mengembalikan|mengganti|menukar|undang|mengundang|mengunjungi|menemani|mengikuti|bergabung|memimpin|memerintah|minta|meminta|memohon|menawarkan|menyajikan|melayani|menghormati|menghargai|memaafkan|menyapa|memeluk|mencium)\b/,
    koRe: /(주다|받다|가져|보내|전달하|데려|마중|돕다|지원하|협력하|나누|공유하|빌리|돌려주|바꾸|교환하|초대하|방문하|참여하|이끌|지휘하|부탁하|요청하|제안하|대접하|존중하|용서하|인사하|포옹)/
  },
  {
    category_id: 'core_verbs',
    subcategory_id: 'change_process',
    idRe: /\b(buat|membuat|menciptakan|membangun|membentuk|ubah|mengubah|berubah|menjadi|menghasilkan|berkembang|mengembangkan|tumbuh|meningkat|meningkatkan|naik|turun|menurunkan|berkurang|mengurangi|bertambah|menambah|memperbaiki|merusak|menghancurkan|memecahkan|mematahkan|memutuskan|hilang|menghilangkan|muncul|memunculkan|timbul|terjadi|berlangsung|mulai|memulai|berhenti|menghentikan|selesai|menyelesaikan|menutup|membuka|mengisi|mengosongkan|mengatur|menyusun|menggabungkan|memisahkan|menyambung|menghubungkan|melindungi|menyelamatkan|mencegah|mengatasi|membuktikan|memastikan|menyesuaikan)\b/,
    koRe: /(만들다|창조하|건설하|변하|바뀌|되다|발생하|생기|발전하|성장하|증가하|늘어나|감소하|줄어들|오르다|내리다|고치|수리하|개선하|망가지|파괴하|깨지|부러지|사라지|나타나|진행하|시작하|멈추|끝나|완료하|열다|닫다|채우|합치|연결하|보호하|예방하|해결하|증명하|확인하)/
  }
];

/**
 * 단일 단어 객체를 12대 테마 & 42개 세부 유닛으로 분류하여 { category_id, subcategory_id } 반환
 */
export function classifyWordToTheme(item) {
  if (!item) return { category_id: 'core_verbs', subcategory_id: 'basic_actions' };

  // 이미 새로운 12대 테마 ID를 명시적으로 가진 경우 그대로 존중
  if (item.category_id && VALID_THEME_IDS.has(item.category_id) && item.subcategory_id) {
    return { category_id: item.category_id, subcategory_id: item.subcategory_id };
  }

  const rawWord = (item.word || '').split('[[')[0].trim().toLowerCase();
  const root = (item.root || '').trim().toLowerCase();
  const meaning = (item.meaning || '').toLowerCase();
  const pos = (item.pos || '').toLowerCase();
  const oldSub = (item.subcategory_id || '').trim();
  const indoText = `${rawWord} ${root}`;

  // 1차: 정밀 규칙 순회 (구체적 테마 우선)
  for (const rule of THEME_RULES) {
    if (rule.oldSub && rule.oldSub.includes(oldSub)) {
      return { category_id: rule.category_id, subcategory_id: rule.subcategory_id };
    }
    if (rule.idRe && (rule.idRe.test(rawWord) || (root && rule.idRe.test(root)) || rule.idRe.test(indoText))) {
      return { category_id: rule.category_id, subcategory_id: rule.subcategory_id };
    }
    if (rule.koRe && rule.koRe.test(meaning)) {
      return { category_id: rule.category_id, subcategory_id: rule.subcategory_id };
    }
  }

  // 2차: 품사 기반 정밀 분류
  if (/접속사/.test(pos)) {
    return { category_id: 'connectors_grammar', subcategory_id: 'conjunctions' };
  }
  if (/부사/.test(pos)) {
    return { category_id: 'connectors_grammar', subcategory_id: 'adverbs_time_freq' };
  }
  if (/(전치사|대명사|한정사|조사|관사)/.test(pos)) {
    return { category_id: 'connectors_grammar', subcategory_id: 'prepositions_pronouns' };
  }
  if (/감탄사/.test(pos)) {
    return { category_id: 'slang_spoken', subcategory_id: 'particles_fillers' };
  }
  if (/수사/.test(pos)) {
    return { category_id: 'number_time', subcategory_id: 'numbers_math' };
  }
  if (/형용사/.test(pos)) {
    if (/(크다|작다|길다|짧다|넓다|좁다|높다|낮다|무겁|가볍|깊다|얕다|두껍|얇다|빠르|느리|가득|비어|멀다|가깝)/.test(meaning)) {
      return { category_id: 'number_time', subcategory_id: 'position_color' };
    }
    return { category_id: 'human', subcategory_id: 'personality' };
  }
  if (/동사/.test(pos) || /^(me|di|ter|ber|per)/.test(rawWord)) {
    if (/(되다|지다|시키다|변하|바꾸|만들|완료|끝|시작|증가|감소|확대|축소)/.test(meaning)) {
      return { category_id: 'core_verbs', subcategory_id: 'change_process' };
    }
    if (/(생각|알다|보다|듣다|말하|느끼|믿다|원하|기억|판단|평가|분석)/.test(meaning)) {
      return { category_id: 'core_verbs', subcategory_id: 'mental_verbal' };
    }
    if (/(주다|받다|돕다|함께|전하|부탁|약속|협력|교류|참여)/.test(meaning)) {
      return { category_id: 'core_verbs', subcategory_id: 'social_interaction' };
    }
    return { category_id: 'core_verbs', subcategory_id: 'basic_actions' };
  }

  // 3차: 나머지 명사/일반 어휘는 문맥(context) 힌트로 배정
  const ctx = (item.context || '').toLowerCase();
  if (/(비즈니스|업무|회사|경제|직장|사무|기업)/.test(ctx)) {
    return { category_id: 'work_it', subcategory_id: 'office_biz' };
  }
  if (/(일상|대화|회화|친구|구어|생활)/.test(ctx)) {
    return { category_id: 'human', subcategory_id: 'daily_routine' };
  }
  if (/(과학|기술|컴퓨터|디지털|기계)/.test(ctx)) {
    return { category_id: 'work_it', subcategory_id: 'tech_internet' };
  }
  if (/(법률|행정|규정|경찰|정부)/.test(ctx)) {
    return { category_id: 'city_medical', subcategory_id: 'law_religion' };
  }

  return { category_id: 'nature_world', subcategory_id: 'world_society' };
}
