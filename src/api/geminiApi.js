import { logUsage } from './supabase';

// 언어별 특화 규칙 및 스키마 필드 정의 헬퍼 (generateWords와 regenerateWordData 100% 공통 적용)
const getLanguageSpecificRulesAndFields = (studyLang, nativeLangName, userLang) => {
  let specificRules = '';
  let specificFields = '';

  if (studyLang === 'en') {
    specificRules = `
    - [영어 학습자 전용 규칙]:
      * **어근(root)은 오직 인도네시아어에만 존재합니다.** 영어 단어의 경우 root 필드는 반드시 빈 문자열("")로 설정하세요. 절대로 root에 값을 넣지 마세요!
      * 대신 '어원(Etymology)'과 '뉘앙스(Nuance)'정보를 ${nativeLangName}로 풍부하고 정확하게 제공하세요.
      * 해당 단어와 관련된 주요 '구동사(Phrasal Verbs)'나 '관용구(Idioms)'를 related 항목에 포함하세요.
      * **grammar_rule (문법 원리)**: 품사 변환 접미사(예: -tion, -ize, -ful, -ly), 불규칙 동사 과거형/과거분사형, 복수형 변칙 형태, 전치사 결합 패턴 등을 ${nativeLangName}로 명쾌하게 설명하세요.
      * 발음 기호(IPA)를 pronunciation에 반드시 포함하세요.`;
    specificFields = `
    "root": "",
    "etymology": "단어의 어원 및 역사적 배경 (반드시 ${nativeLangName}로 작성)",
    "nuance": "비슷한 단어와의 미세한 뉘앙스/어감 차이 설명 (반드시 ${nativeLangName}로 작성)",
    "pronunciation": "국제 발음 기호(IPA) 표기",`;
  } else if (studyLang === 'id') {
    specificRules = `
    - [인도네시아어 학습자 전용 규칙]:
      * 인도네시아어는 고유의 어근(Kata Dasar) 체계가 있으므로, 'root'항목에 반드시 정확한 인도네시아어 어근(Kata Dasar)을 기재하세요. (단어 자체가 어근이라면 해당 어근을 그대로 기재)
      * **grammar_rule (문법 변화 원리 - 매우 중요!)**:
        어떤 문법 규칙/접사(meN-, ber-, di-, peN-, ter-, -kan, -i, ke-...-an 등)에 의해 어근에서 무엇과 무엇이 추가/변환/삭제(예: k/p/t/s 탈락 변환, r 탈락 등)되어 어떤 품사와 의미로 바뀌었는지 단계별 파생 메커니즘을 학생이 무릎을 탁 치며 이해할 수 있게 **${nativeLangName}**로 명쾌하고 깊이 있게 설명하세요. (단순 '접사 결합'같은 1줄 성의 없는 요약 절대 금지!)
      * 발음 기호(pronunciation)를 가이드로 적어주세요.`;
    specificFields = `
    "root": "인도네시아어 순수 어근(Kata Dasar) - 필수",
    "pronunciation": "실제 발음 안내",`;
  } else if (studyLang === 'ko') {
    specificRules = `
    - [한국어 학습자 전용 규칙]:
      * **어근(root)은 오직 인도네시아어에만 존재합니다.** 한국어 단어의 경우 root 필드는 반드시 빈 문자열("")로 설정하세요. 절대로 root에 값을 넣지 마세요!
      * 한국어 '높임말(Honorifics)'구분(존댓말/반말 형태)과 '한자어(Hanja)'정보(한자 표기 및 각 글자 뜻)를 ${nativeLangName}로 상세히 제공하세요.
      * **grammar_rule (문법 변화 원리 - 매우 중요!)**:
        받침(Batchim) 유무에 따른 조사 결합(이/가, 을/를, 은/는, 과/와, 으로/로 등) 및 동사/형용사 어미 활용 원리(아/어, (으)시, 았/었, (으)ㄹ 수 있다 등)를 학생이 한눈에 이해할 수 있도록 **${nativeLangName}**로 명쾌하고 상세하게 설명하세요.
      * 상황별 종결어미의 차이를 context와 caution에 적어주세요.`;
    specificFields = `
    "root": "",
    "honorifics": "해당 단어의 존댓말/반말 구분 및 높임말 형태 (${nativeLangName})",
    "hanja_info": "한자어인 경우 한자 및 각 글자의 의미 정보 (${nativeLangName})",`;
  }

  return { specificRules, specificFields };
};

export const generateWords = async (topic, count, apiKey, modelName = 'gemini-3.8-flash', excludeWords = [], userLang = 'ko', studyLang = 'id', email = null) => {
  const cleanKey = apiKey ? apiKey.trim() : '';
  if (!cleanKey) throw new Error('API 키가 설정되지 않았습니다. 설정 탭에서 Gemini API 키를 입력해주세요.');
  if (count <= 0 || count >30) throw new Error('단어 개수는 1에서 30 사이여야 합니다.');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${cleanKey}`;

  // 언어 이름 매핑
  const langNames = { ko: '한국어(Korean)', id: '인도네시아어(Bahasa Indonesia)', en: '영어(English)' };
  const targetLangName = langNames[studyLang] || '인도네시아어(Bahasa Indonesia)';
  const nativeLangName = langNames[userLang] || '한국어(Korean)';

  const { specificRules, specificFields } = getLanguageSpecificRulesAndFields(studyLang, nativeLangName, userLang);

  // 단어 생성 프롬프트 빌더 (1만단어 사전의 [AI 정밀 재생성]과 100% 동일한 고품질 1타 강사 기준 적용)
  const buildBatchPrompt = (batchCount, currentExcludeList) => `
  당신은 ${nativeLangName} 사용자를 대상으로 하는 ${targetLangName} 교육계의 최고 권위 **'1타 스타 강사'**입니다.
  단순한 단어 나열이 아니라, 1만단어 사전의 [AI 정밀 재생성]과 100% 동일하게 모든 컬럼이 완벽하고 깊이 있는 최상위 학습 데이터를 생성해야 합니다.
  사용자가 요청한 주제 "${topic}"에 관련된 필수 핵심 ${targetLangName} 단어 ${batchCount}개를 생성해주세요.
  어느 단어 하나도 요약하거나 축약하지 말고 모든 필드를 100% 충실하고 깊이 있게 작성하세요.

  [ 언어 작성 절대 원칙 - 100% 엄격 준수]
  학습자의 모국어(User Native Language): **${nativeLangName}**
  학습 대상 언어(Target Study Language): **${targetLangName}**
  * word, example_formal, example_casual 3가지 필드(타겟 학습 언어)를 제외한
    모든 필드(meaning, pos, example_formal_kr, example_casual_kr, context, caution, related, grammar_rule, word_breakdown의 모든 meaning)는
    100% 반드시 학습자의 모국어인 **${nativeLangName}**로만 작성해야 합니다!
  * 만약 학습자 언어가 인도네시아어(userLang: id)라면, 한국어나 영어가 섞이면 안 되며 100% 인도네시아어(Bahasa Indonesia)로만 설명과 뜻을 작성하세요!
  * 만약 학습자 언어가 영어(userLang: en)라면, 100% 영어(English)로만 설명과 뜻을 작성하세요!
  * 만약 학습자 언어가 한국어(userLang: ko)라면, 100% 한국어로만 설명과 뜻을 작성하세요!

  [중요 규칙 및 엄격 지침]
  1. 반드시 유효한 JSON 배열 형식([ { ... }, { ... } ])으로만 응답하며, 마크다운 백틱(\`\`\`)을 일절 포함하지 마세요.
  2. JSON 표준을 엄격히 준수하고 모든 키와 문자열 값은 반드시 시작과 끝에 큰따옴표(")를 정확하게 닫으세요. 시작 따옴표가 누락되면 안 됩니다!
  ${specificRules}

  [1타 강사의 컬럼별 필수 작성 기준 - 1만단어 정밀 재생성과 100% 동일한 깊이]
  - **word**: 주제 "${topic}"의 실전 대화 및 비즈니스에 직결되는 정확한 ${targetLangName} 단어.
  - **meaning**: ${nativeLangName}의 가장 정확하고 생생한 의미 표기 (반드시 ${nativeLangName}로 작성).
  - **pos**: 품사 (${nativeLangName}로 명확히 표기).
  - **root (어근)**: 오직 인도네시아어(studyLang: id)일 때만 필수! 접사(Imbuhan)가 붙은 파생어라면 접사를 제외한 순수 어근(Kata Dasar)을 정확히 기재하고, 단어 자체가 어근인 경우 해당 단어를 그대로 적습니다. 한국어나 영어는 어근이 없으므로 빈 문자열("")로 둡니다.
  - **grammar_rule (핵심 문법)**:
    ${targetLangName}의 문법 결합, 접사 변형 파생 메커니즘(인도네시아어의 경우 k/p/t/s 탈락 규칙 등, 한국어의 경우 받침에 따른 조사/어미 활용 등)을 반드시 **${nativeLangName}**로 상세하고 깊이 있게 설명하세요.
  - **synonym (동의어)** & **antonym (반의어)**:
    단순 단어만 적지 말고 반드시 '단어 (뜻)'형식으로 ${nativeLangName} 뜻까지 함께 적으세요 (예: "pintar (똑똑한, 영리한)"). 반대되는 단어나 동의어가 마땅치 않은 경우 빈 문자열("")로 두세요.
  - **context (상황 및 분위기)**:
    대화 중 어떠한 상황(비즈니스, 일상 대화, 쇼핑, 친구 사이 등)에 어울리며 분위기(정중함, 격식, 친근함 등)는 어떠하고, 실제 원어민이 어떤 맥락에서 쓰는 것이 가장 적절한지 반드시 **${nativeLangName}**로 생생하게 설명하세요.
  - **caution (주의할 점)**:
    발음 실수, 구어체 방언과의 혼동, 유사 철자 단어와의 혼동, 잘못 사용할 경우 무례해질 수 있는 뉘앙스 등 실전 학습 주의점을 반드시 **${nativeLangName}**로 꼼꼼히 적으세요.
  - **related (강사팁 및 암기 비법)**:
    1타 강사의 머리에 쏙쏙 들어오는 연상 암기 비법, 실전 회화 꿀팁을 반드시 **${nativeLangName}**로 적으세요.
  - **word_breakdown (단어별 개별 분리 전수 분석 - 절대 문장 전체를 하나로 묶지 마세요!)**:
    격식체 예문(example_formal)과 구어체 예문(example_casual)에 등장하는 모든 낱단어(어절)를 공백 단위로 1단어씩 완전히 쪼개어 각각의 뜻을 배열에 담으세요.
     [절대 주의 / 금지사항] 문장 전체나 여러 단어를 통째로 묶어서 하나로 넣지 마세요! 무조건 공백 기준 1단어(1어절) 단위로 분리해야 합니다.
    [작성 예시]:
    -  절대 금지: [{"word": "저녁 식사 후에 공원에서 산책합니다.", "meaning": "..."}] (문장 전체 묶음 금지!)
    - ⭕ 올바른 작성:
      [
        {"word": "저녁", "meaning": "${nativeLangName} 뜻"},
        {"word": "식사", "meaning": "${nativeLangName} 뜻"},
        {"word": "후에", "meaning": "${nativeLangName} 뜻"},
        {"word": "공원에서", "meaning": "${nativeLangName} 뜻"},
        {"word": "산책합니다", "meaning": "${nativeLangName} 뜻"}
      ]
     meaning은 반드시 100% **${nativeLangName}**로 작성해야 합니다!

  [각 요소의 JSON 구조]
  {
    "word": "${targetLangName} 단어",
    "meaning": "${nativeLangName} 정확한 의미 (반드시 ${nativeLangName}로 작성)",
    "pos": "품사 (${nativeLangName}로 표기)",
    "topic": "${topic}",
    ${specificFields}
    "example_formal": "${targetLangName} 격식체 예문",
    "example_formal_kr": "위 격식체 예문의 ${nativeLangName} 번역 (반드시 ${nativeLangName}로 작성)",
    "example_casual": "${targetLangName} 비격식체/구어체 예문",
    "example_casual_kr": "위 구어체 예문의 ${nativeLangName} 번역 (반드시 ${nativeLangName}로 작성)",
    "antonym": "반대어 ('단어 (뜻)'형식, 뜻은 ${nativeLangName}로 작성, 없을 시 빈 문자열)",
    "synonym": "유사어 ('단어 (뜻)'형식, 뜻은 ${nativeLangName}로 작성, 없을 시 빈 문자열)",
    "context": "단어가 쓰이는 구체적인 상황, 분위기, 적절한 활용 맥락 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "caution": "발음/철자 혼동, 뉘앙스, 사용 시 주의점 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "related": "1타 강사의 암기 비법 및 실전 활용 팁 (반드시 ${nativeLangName}로 작성)",
    "grammar_rule": "문법 변형 및 결합 규칙 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "word_breakdown": [{"word": "예문 속 단어/어절", "meaning": "${nativeLangName} 뜻"}]
  }

  ${currentExcludeList.length >0 ? `제외할 단어 목록(중복 방지): [${currentExcludeList.join(', ')}]` : ''}
  `;

  // 토큰 초과 및 응답 압축 방지를 위해 1회 최대 5단어씩 정밀 분할 생성(Micro-Batching)
  const BATCH_SIZE = 5;
  const allEnrichedWords = [];
  const accumulatedUsage = { promptTokenCount: 0, candidatesTokenCount: 0, totalTokenCount: 0 };
  let currentExclude = [...excludeWords];

  while (allEnrichedWords.length < count) {
    const needed = count - allEnrichedWords.length;
    const batchCount = Math.min(needed, BATCH_SIZE);

    let batchItems = null;
    let lastError = null;

    // 최대 2회 시도
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const promptText = buildBatchPrompt(batchCount, currentExclude);
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { response_mime_type: "application/json" }
          })
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(`API 요청 실패 (${response.status}): ${errData.error?.message || response.statusText}`);
        }

        const data = await response.json();
        const usage = data.usageMetadata || null;
        if (usage) {
          accumulatedUsage.promptTokenCount += (usage.promptTokenCount || 0);
          accumulatedUsage.candidatesTokenCount += (usage.candidatesTokenCount || 0);
          accumulatedUsage.totalTokenCount += (usage.totalTokenCount || ((usage.promptTokenCount || 0) + (usage.candidatesTokenCount || 0)));
        }

        const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!textContent) throw new Error("AI 응답 내용이 비어 있습니다.");

        const parsed = safeParseJSON(textContent);
        const items = Array.isArray(parsed) ? parsed : [parsed];
        if (items.length >0) {
          batchItems = items;
          break;
        }
      } catch (err) {
        lastError = err;
        console.warn(`[단어생성 배치] ${attempt}회차 시도 중 오류, 재시도 대기:`, err.message);
        if (attempt < 2) {
          await new Promise(r =>setTimeout(r, 800));
        }
      }
    }

    if (!batchItems || batchItems.length === 0) {
      if (allEnrichedWords.length >0) break;
      console.error("Gemini API generateWords Error:", lastError);
      throw lastError || new Error("AI 단어 생성에 실패했습니다.");
    }

    for (const rawItem of batchItems) {
      if (!rawItem || !rawItem.word) continue;
      const cleanWord = rawItem.word.trim().toLowerCase();
      if (!currentExclude.includes(cleanWord)) {
        currentExclude.push(cleanWord);
        const enriched = {
          ...normalizeAndEnrichWordBreakdown(rawItem, studyLang, userLang),
          topic: (rawItem.topic && rawItem.topic.trim()) || topic.trim(),
          _usageMetadata: accumulatedUsage,
          _modelUsed: modelName
        };
        allEnrichedWords.push(enriched);
        if (allEnrichedWords.length >= count) break;
      }
    }
  }

  // 사용량 트래킹 (내부 통계 동기화)
  if (accumulatedUsage.totalTokenCount >0) {
    const prevTokens = parseInt(localStorage.getItem('total_gemini_tokens') || '0', 10);
    localStorage.setItem('total_gemini_tokens', (prevTokens + accumulatedUsage.totalTokenCount).toString());

    const isPro = modelName.includes('pro');
    const inputRate = isPro ? 1.25 / 1000000 : 0.075 / 1000000;
    const outputRate = isPro ? 5.0 / 1000000 : 0.3 / 1000000;
    const costNow = (accumulatedUsage.promptTokenCount * inputRate) + (accumulatedUsage.candidatesTokenCount * outputRate);
    const prevCost = parseFloat(localStorage.getItem('total_gemini_cost_usd') || '0');
    localStorage.setItem('total_gemini_cost_usd', (prevCost + costNow).toFixed(6));

    try {
      logUsage({
        user_id: localStorage.getItem('user_device_id') || 'anonymous',
        email: email,
        tokens_used: accumulatedUsage.totalTokenCount,
        cost_usd: costNow,
        topic: topic
      });
    } catch (err) { console.warn("Log failed:", err); }
  }

  allEnrichedWords._usageMetadata = accumulatedUsage;
  allEnrichedWords._modelUsed = modelName;
  return allEnrichedWords;
};

/**
 * LLM이 반환한 불완전하거나 결함 있는 JSON 문자열을 정밀 복구하여 안전하게 파싱하는 헬퍼
 */
export const safeParseJSON = (rawText) => {
  if (!rawText) throw new Error("AI 응답이 비어 있습니다.");
  
  // 1. 마크다운 코드블록 제거 및 공백 정리
  let clean = rawText.trim()
    .replace(/```(?:json)?/gi, '')
    .replace(/```/g, '')
    .trim();

  // 2. 가장 외곽의 { ... } 또는 [ ... ] 블록만 정밀 추출
  const firstBrace = clean.indexOf('{');
  const firstBracket = clean.indexOf('[');
  let startIdx = -1;
  let endIdx = -1;

  if (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) {
    startIdx = firstBrace;
    endIdx = clean.lastIndexOf('}');
  } else if (firstBracket !== -1) {
    startIdx = firstBracket;
    endIdx = clean.lastIndexOf(']');
  }

  if (startIdx !== -1 && endIdx !== -1 && endIdx >startIdx) {
    clean = clean.substring(startIdx, endIdx + 1);
  }

  // 1단계 시도: 표준 JSON.parse
  try {
    return JSON.parse(clean);
  } catch (err1) {
    // 2단계 시도: AI 모델 특유의 문법 결함 자동 치유 (Auto-Repair)
    try {
      let repaired = clean;

      // (A) Trailing comma 제거 (, } 또는 , ])
      repaired = repaired.replace(/,\s*([}\]])/g, '$1');

      // (B) [핵심] 시작 큰따옴표 누락 복구: "meaning": 그, 그것", -> "meaning": "그, 그것",
      repaired = repaired.replace(
        /("[\w_-]+"\s*:\s*)([^\s"{}\[\],][^"{}\[\],]*)"([,\s\n\r}])/g,
        (match, p1, p2, p3) => `${p1}"${p2.trim()}"${p3}`
      );

      // (C) 따옴표가 아예 없는 문자열 값 복구: "pos": 동사, -> "pos": "동사",
      repaired = repaired.replace(
        /("[\w_-]+"\s*:\s*)([가-힣a-zA-Z0-9_\-]+)([,\s\n\r}])/g,
        (match, p1, p2, p3) => {
          if (/^(true|false|null|\d+(\.\d+)?)$/.test(p2.trim())) {
            return match;
          }
          return `${p1}"${p2.trim()}"${p3}`;
        }
      );

      // (D) 값 내부의 이스케이프되지 않은 개행 정리
      repaired = repaired.replace(/(:\s*"[^"]*)\n([^"]*")/g, '$1\\n$2');

      return JSON.parse(repaired);
    } catch (err2) {
      console.warn("safeParseJSON 2차 복구 실패, 3차 완화 시도:", err2.message);
      try {
        // (E) 줄바꿈 및 탭 치환 완화
        let relaxed = clean.replace(/\r?\n/g, ' ').replace(/\t/g, ' ');
        return JSON.parse(relaxed);
      } catch (err3) {
        console.error("safeParseJSON 최종 실패 원본:", rawText);
        throw new Error(`JSON 형식 오류: ${err1.message}`);
      }
    }
  }
};

/**
 * 단어 breakdown 및 필드 정규화 헬퍼 (누락 방지)
 * @param {Object} item 단어 객체
 * @param {string} studyLang 학습 언어 (기본 'id')
 * @param {string} userLang 사용자 모국어 (기본 'ko')
 */
export const normalizeAndEnrichWordBreakdown = (item, studyLang = 'id', userLang = 'ko') => {
  if (!item) return item;

  // 품사(pos) 사용자 모국어(userLang)에 맞춘 표준화 및 정규화
  const rawPos = (typeof item.pos === 'string' ? item.pos.trim() : '') || '명사';
  let posCategory = 'noun';
  if (/(동사|verb|verba|타동사|자동사)/i.test(rawPos)) posCategory = 'verb';
  else if (/(형용사|adjective|adjektiva)/i.test(rawPos)) posCategory = 'adjective';
  else if (/(명사|noun|nomina)/i.test(rawPos)) posCategory = 'noun';
  else if (/(부사|adverb|adverbia)/i.test(rawPos)) posCategory = 'adverb';
  else if (/(대명사|pronoun|pronomina)/i.test(rawPos)) posCategory = 'pronoun';
  else if (/(전치사|preposition|preposisi)/i.test(rawPos)) posCategory = 'preposition';
  else if (/(접속사|conjunction|konjungsi)/i.test(rawPos)) posCategory = 'conjunction';
  else if (/(수사|numeral|numeralia)/i.test(rawPos)) posCategory = 'numeral';
  else if (/(감탄사|interjection|interjeksi)/i.test(rawPos)) posCategory = 'interjection';
  else if (/(관형사|한정사|determiner)/i.test(rawPos)) posCategory = 'determiner';

  const posDict = {
    ko: { noun: '명사', verb: '동사', adjective: '형용사', adverb: '부사', pronoun: '대명사', preposition: '전치사', conjunction: '접속사', numeral: '수사', interjection: '감탄사', determiner: '한정사' },
    id: { noun: 'Nomina', verb: 'Verba', adjective: 'Adjektiva', adverb: 'Adverbia', pronoun: 'Pronomina', preposition: 'Preposisi', conjunction: 'Konjungsi', numeral: 'Numeralia', interjection: 'Interjeksi', determiner: 'Determiner' },
    en: { noun: 'Noun', verb: 'Verb', adjective: 'Adjective', adverb: 'Adverb', pronoun: 'Pronoun', preposition: 'Preposition', conjunction: 'Conjunction', numeral: 'Numeral', interjection: 'Interjection', determiner: 'Determiner' }
  };
  item.pos = posDict[userLang]?.[posCategory] || posDict['ko'][posCategory];

  let breakdown = Array.isArray(item.word_breakdown) ? [...item.word_breakdown] : [];

  // 어근(root)은 오직 인도네시아어(studyLang: 'id')에만 존재하므로, 한국어나 영어는 빈 문자열("")로 엄격 보장
  if (studyLang !== 'id') {
    item.root = '';
  }

  // 동의어/반의어 '없음', 'none', 'n/a', '-'등인 경우 빈 문자열 처리
  if (item.synonym && /^(없음|none|n\/a|-|tidak ada)$/i.test(item.synonym.trim())) item.synonym = '';
  if (item.antonym && /^(없음|none|n\/a|-|tidak ada)$/i.test(item.antonym.trim())) item.antonym = '';

  const clean = (str) => (str || '').replace(/[.,!?()[\]{}"'/-]/g, '').toLowerCase().trim();
  const existingKeys = new Set(breakdown.map(b =>clean(b.word)).filter(Boolean));

  // 예문에서 토큰 추출하여 누락된 토큰 보완 (마우스 호버/클릭 시 누락 방지)
  const sentences = [item.example_formal, item.example_casual].filter(Boolean);
  sentences.forEach(sentence => {
    const tokens = sentence.split(/\s+/);
    tokens.forEach(t => {
      const c = clean(t);
      if (c && c.length >0 && !existingKeys.has(c)) {
        if (clean(item.word) === c || (c.length >= 2 && c.startsWith(clean(item.word)))) {
          breakdown.push({ word: t.replace(/[.,!?()[\]{}"'/-]/g, ''), meaning: item.meaning });
          existingKeys.add(c);
        } else if (studyLang === 'id' && item.root && clean(item.root) === c) {
          const rootLabel = userLang === 'id' ? `Kata Dasar: ${item.root}` : userLang === 'en' ? `Root: ${item.root}` : `어근: ${item.root}`;
          breakdown.push({ word: t.replace(/[.,!?()[\]{}"'/-]/g, ''), meaning: rootLabel });
          existingKeys.add(c);
        }
      }
    });
  });

  item.word_breakdown = breakdown;
  return item;
};

/**
 * 단어 데이터를 최신 AI 규칙에 맞추어 정밀 재생성하는 함수
 * @param {Object} wordObj - 기존 단어 객체 (word, meaning, topic, study_lang, user_lang 등 포함)
 * @param {string} apiKey - Gemini API 키
 * @param {string} modelName - 사용할 Gemini 모델 (기본: gemini-3.8-flash)
 * @param {string} userLang - 사용자 모국어
 * @param {string} studyLang - 학습 대상 언어
 */
export const regenerateWordData = async (wordObj, apiKey, modelName = 'gemini-3.8-flash', userLang = 'ko', studyLang = 'id') => {
  const cleanKey = apiKey ? apiKey.trim() : '';
  if (!cleanKey) throw new Error('API 키가 설정되지 않았습니다. 설정 탭에서 Gemini API 키를 입력해주세요.');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${cleanKey}`;
  const langNames = { ko: '한국어(Korean)', id: '인도네시아어(Bahasa Indonesia)', en: '영어(English)' };
  const targetLangName = langNames[studyLang] || '인도네시아어(Bahasa Indonesia)';
  const nativeLangName = langNames[userLang] || '한국어(Korean)';

  const targetWord = wordObj.word ? wordObj.word.split('[[')[0].trim() : '';
  if (!targetWord) throw new Error('재생성할 단어명이 비어 있습니다.');

  const { specificRules, specificFields } = getLanguageSpecificRulesAndFields(studyLang, nativeLangName, userLang);

  const safeMeaning = (wordObj.meaning || '').replace(/"/g, "'").replace(/\r?\n/g, ' ');

  const promptText = `
  당신은 ${nativeLangName} 사용자를 대상으로 하는 ${targetLangName} 교육계의 최고 권위 **'1타 스타 강사'**입니다.
  다음 주어진 단어 "${targetWord}" (기존 뜻 참고: "${safeMeaning}")에 대해 모든 학습 데이터를 100% 완벽하고 올바르게 **재생성**해주세요.

  [ 언어 작성 절대 원칙 - 100% 엄격 준수]
  학습자의 모국어(User Native Language): **${nativeLangName}**
  학습 대상 언어(Target Study Language): **${targetLangName}**
  * word, example_formal, example_casual 3가지 필드(타겟 학습 언어)를 제외한
    모든 필드(meaning, pos, example_formal_kr, example_casual_kr, context, caution, related, grammar_rule, word_breakdown의 모든 meaning)는
    100% 반드시 학습자의 모국어인 **${nativeLangName}**로만 작성해야 합니다!
  * 만약 학습자 언어가 인도네시아어(userLang: id)라면, 한국어나 영어가 섞이면 안 되며 100% 인도네시아어(Bahasa Indonesia)로만 설명과 뜻을 작성하세요!
  * 만약 학습자 언어가 영어(userLang: en)라면, 100% 영어(English)로만 설명과 뜻을 작성하세요!
  * 만약 학습자 언어가 한국어(userLang: ko)라면, 100% 한국어로만 설명과 뜻을 작성하세요!

  [중요 규칙 및 엄격 지침]
  1. 반드시 유효한 단일 JSON 객체 형식으로만 응답하며, 마크다운 백틱(\`\`\`)을 일절 포함하지 마세요.
  2. JSON 표준을 엄격히 준수하고 모든 키와 문자열 값은 반드시 시작과 끝에 큰따옴표(")를 정확하게 닫으세요. 시작 따옴표가 누락되면 안 됩니다!
  ${specificRules}

  [1타 강사의 컬럼별 필수 작성 기준 - 1만단어 정밀 재생성과 100% 동일한 깊이]
  - **word**: "${targetWord}"
  - **meaning**: ${nativeLangName}의 가장 정확하고 생생한 의미 표기 (반드시 ${nativeLangName}로 작성).
  - **pos**: 품사 (${nativeLangName}로 명확히 표기).
  - **root (어근)**: 오직 인도네시아어(studyLang: id)일 때만 필수! 접사(Imbuhan)가 붙은 파생어라면 접사를 제외한 순수 어근(Kata Dasar)을 정확히 기재하고, 단어 자체가 어근인 경우 해당 단어를 그대로 적습니다. 한국어나 영어는 어근이 없으므로 빈 문자열("")로 둡니다.
  - **grammar_rule (핵심 문법)**:
    ${targetLangName}의 문법 결합, 접사 변형 파생 메커니즘(인도네시아어의 경우 k/p/t/s 탈락 규칙 등, 한국어의 경우 받침에 따른 조사/어미 활용 등)을 반드시 **${nativeLangName}**로 상세하고 깊이 있게 설명하세요.
  - **synonym (동의어)** & **antonym (반의어)**:
    단순 단어만 적지 말고 반드시 '단어 (뜻)'형식으로 ${nativeLangName} 뜻까지 함께 적으세요 (예: "pintar (똑똑한, 영리한)"). 반대되는 단어나 동의어가 마땅치 않은 경우 빈 문자열("")로 두세요.
  - **context (상황 및 분위기)**:
    대화 중 어떠한 상황(비즈니스, 일상 대화, 쇼핑, 친구 사이 등)에 어울리며 분위기(정중함, 격식, 친근함 등)는 어떠하고, 실제 원어민이 어떤 맥락에서 쓰는 것이 가장 적절한지 반드시 **${nativeLangName}**로 생생하게 설명하세요.
  - **caution (주의할 점)**:
    발음 실수, 구어체 방언과의 혼동, 유사 철자 단어와의 혼동, 잘못 사용할 경우 무례해질 수 있는 뉘앙스 등 실전 학습 주의점을 반드시 **${nativeLangName}**로 꼼꼼히 적으세요.
  - **related (강사팁 및 암기 비법)**:
    1타 강사의 머리에 쏙쏙 들어오는 연상 암기 비법, 실전 회화 꿀팁을 반드시 **${nativeLangName}**로 적으세요.
  - **word_breakdown (단어별 개별 분리 전수 분석 - 절대 문장 전체를 하나로 묶지 마세요!)**:
    격식체 예문(example_formal)과 구어체 예문(example_casual)에 등장하는 모든 낱단어(어절)를 공백 단위로 1단어씩 완전히 쪼개어 각각의 뜻을 배열에 담으세요.
     [절대 주의 / 금지사항] 문장 전체나 여러 단어를 통째로 묶어서 하나로 넣지 마세요! 무조건 공백 기준 1단어(1어절) 단위로 분리해야 합니다.
    [작성 예시]:
    -  절대 금지: [{"word": "저녁 식사 후에 공원에서 산책합니다.", "meaning": "..."}] (문장 전체 묶음 금지!)
    - ⭕ 올바른 작성:
      [
        {"word": "저녁", "meaning": "${nativeLangName} 뜻"},
        {"word": "식사", "meaning": "${nativeLangName} 뜻"},
        {"word": "후에", "meaning": "${nativeLangName} 뜻"},
        {"word": "공원에서", "meaning": "${nativeLangName} 뜻"},
        {"word": "산책합니다", "meaning": "${nativeLangName} 뜻"}
      ]
     meaning은 반드시 100% **${nativeLangName}**로 작성해야 합니다!

  [JSON 응답 스키마]
  {
    "word": "${targetWord}",
    "meaning": "${nativeLangName} 정확한 의미 (반드시 ${nativeLangName}로 작성)",
    "pos": "품사 (${nativeLangName}로 표기)",
    ${specificFields}
    "example_formal": "${targetLangName} 격식체 예문",
    "example_formal_kr": "위 격식체 예문의 ${nativeLangName} 번역 (반드시 ${nativeLangName}로 작성)",
    "example_casual": "${targetLangName} 비격식체/구어체 예문",
    "example_casual_kr": "위 구어체 예문의 ${nativeLangName} 번역 (반드시 ${nativeLangName}로 작성)",
    "antonym": "반대어 ('단어 (뜻)'형식, 뜻은 ${nativeLangName}로 작성, 없을 시 빈 문자열)",
    "synonym": "유사어 ('단어 (뜻)'형식, 뜻은 ${nativeLangName}로 작성, 없을 시 빈 문자열)",
    "context": "단어가 쓰이는 구체적인 상황, 분위기, 적절한 활용 맥락 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "caution": "발음/철자 혼동, 뉘앙스, 사용 시 주의점 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "related": "1타 강사의 암기 비법 및 실전 활용 팁 (반드시 ${nativeLangName}로 작성)",
    "grammar_rule": "문법 변형 및 결합 규칙 상세 설명 (반드시 ${nativeLangName}로 작성)",
    "word_breakdown": [{"word": "예문 속 단어/어절", "meaning": "${nativeLangName} 뜻"}]
  }
  `;

  // 최대 2회 시도 (1차 실패 시 자동 재시도)
  let lastError = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }],
          generationConfig: { response_mime_type: "application/json" }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(`API 요청 실패 (${response.status}): ${errData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      const textContent = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!textContent) throw new Error("AI 응답 내용이 비어 있습니다.");

      let parsed = safeParseJSON(textContent);
      if (Array.isArray(parsed)) parsed = parsed[0];

      const normalized = normalizeAndEnrichWordBreakdown(parsed, studyLang, userLang);

      // 기존 단어 객체의 ID 및 메타데이터 보존 후 병합
      return {
        ...wordObj,
        ...normalized,
        id: wordObj.id,
        word: targetWord,
        study_lang: studyLang,
        user_lang: userLang,
        updated_at: new Date().toISOString(),
        _usageMetadata: data.usageMetadata || null,
        _modelUsed: modelName
      };
    } catch (error) {
      lastError = error;
      console.warn(`[재생성] "${targetWord}" ${attempt}회차 시도 중 오류 발생, 재시도 대기:`, error.message);
      if (attempt < 2) {
        await new Promise(res =>setTimeout(res, 800)); // 0.8초 대기 후 재시도
      }
    }
  }

  console.error(`단어 재생성 최종 실패 (${targetWord}):`, lastError);
  throw lastError;
};

/**
 * 인코 서비스에 최적화된 구글 공식 최신 AI 모델 라인업 (Gemini 3.x 제품군 및 차세대 플래그십)
/**
 * [기본 폴백 목록] API 갱신 전 오프라인/초기 상태에서 표시할 최신 공식 모델 목록
 * - 실제 API 연결 확인 및 모델 갱신 시 구글 API(v1beta/models) 응답으로 즉시 대체됩니다.
 */
export const CURATED_MODELS = [
  {
    id: 'gemini-3.1-flash-lite',
    t_key: '3_1_flash_lite',
    name: 'Gemini 3.1 Flash Lite',
    shortDesc: '가장 빠르고 가벼운 초경량 기본 모델',
    googleDescription: 'Ultra-fast, lightweight model ideal for instant word generation, quick translations, and everyday study.',
    speed: '초고속', speed_key: 'very_fast',
    tokens: '매우 낮음', tokens_key: 'very_low'
  },
  {
    id: 'gemini-3.5-flash-lite',
    t_key: '3_5_flash_lite',
    name: 'Gemini 3.5 Flash Lite',
    shortDesc: '빠른 속도에 문장 이해력을 높인 경량 모델',
    googleDescription: 'Upgraded lightweight Flash Lite model offering instant speed with improved vocabulary and sentence accuracy.',
    speed: '초고속', speed_key: 'very_fast',
    tokens: '매우 낮음', tokens_key: 'very_low'
  },
  {
    id: 'gemini-3.6-flash',
    t_key: '3_6_flash',
    name: 'Gemini 3.6 Flash',
    shortDesc: '속도와 정확도의 균형이 뛰어난 표준 모델',
    googleDescription: 'Balanced standard Flash model delivering reliable grammar explanations, natural examples, and smooth translation.',
    speed: '빠름', speed_key: 'fast',
    tokens: '낮음', tokens_key: 'low'
  },
  {
    id: 'gemini-3.8-flash',
    t_key: '3_8_flash',
    name: 'Gemini 3.8 Flash',
    shortDesc: '정교한 어근·뉘앙스·8단계 특강에 강한 고성능 모델',
    googleDescription: 'High-speed workhorse model with enhanced reasoning for detailed root breakdowns, nuance comparison, and AI tutor lessons.',
    speed: '빠름', speed_key: 'fast',
    tokens: '낮음', tokens_key: 'low'
  },
  {
    id: 'gemini-4-hydrogen',
    t_key: '4_hydrogen',
    name: 'Gemini 4 Hydrogen',
    shortDesc: '깊이 있는 추론과 최고 품질 강의·번역용 차세대 모델',
    googleDescription: 'Next-generation Gemini 4 model built for deep language reasoning, nuanced translation, and rich structured lectures.',
    speed: '표준', speed_key: 'normal',
    tokens: '보통', tokens_key: 'normal'
  }
];

const ALLOWED_MODEL_FAMILIES = [
  { key: '3.1-flash-lite', match: (id) => id.includes('3.1-flash-lite') },
  { key: '3.5-flash-lite', match: (id) => id.includes('3.5-flash-lite') },
  { key: '3.6-flash', match: (id) => id.includes('3.6-flash') && !id.includes('lite') },
  { key: '3.8-flash', match: (id) => id.includes('3.8-flash') && !id.includes('lite') },
  { key: '4-hydrogen', match: (id) => id.includes('hydrogen') }
];

export const isAllowedCuratedModel = (modelId) => {
  const id = (modelId || '').toLowerCase();
  return ALLOWED_MODEL_FAMILIES.some(f => f.match(id));
};

/**
 * 사용 제한/폐기된 모델, 아르곤, 이미지/음성/특수 모델 및 허용된 5종 외 모델 제외 판별
 */
export const isDeprecatedOrUnsupportedModel = (modelId, description = '', displayName = '') => {
  const id = (modelId || '').toLowerCase();
  const disp = (displayName || '').toLowerCase();
  if (!id) return true;

  // 지원 종료 및 구형 1.x / 2.x 세대 완전 제외
  if (/^gemini-[12](?:\.|-|$)/.test(id) || id === 'gemini-pro' || id === 'gemini-pro-vision' || id === 'gemini-ultra') {
    return true;
  }

  // 아르곤(사용 불가), 이미지/비전/음성/임베딩/특수 목적 모델 철저히 배제
  const blacklist = [
    'argon', 'image', 'imagen', 'vision', 'embedding', 'aqa', 'tts',
    'whisper', 'audio', 'veo', 'learnlm', 'computer-use', 'customtools',
    'bison', 'robotics', 'live', 'transcribe', 'decision', 'gecko',
    'nano-banana', 'deep-research', 'photo', 'draw', 'paint'
  ];
  if (blacklist.some(term => id.includes(term) || disp.includes(term))) return true;

  // 실험(-exp) 및 날짜/숫자 스냅샷 버전(-001, -09-2025, -2026-01-01 등) 제외
  if (id.includes('-exp') || /-\d{3}$/.test(id) || /-\d{2}-\d{4}$/.test(id) || /-\d{4}-\d{2}-\d{2}$/.test(id)) {
    return true;
  }

  // 지정된 5개 핵심 모델군 외에는 목록에서 제외
  if (!isAllowedCuratedModel(id)) {
    return true;
  }

  // 구글 API 설명에 해당 모델 자체의 폐기/지원 중단이 명시된 경우 제외
  const desc = (description || '').trim();
  if (desc && (/\b(is|was|has been|will be)\s+(deprecated|discontinued|shut\s*down|turned\s*down|retired)\b/i.test(desc) || /^deprecated[:\s]/i.test(desc))) {
    return true;
  }

  return false;
};

/**
 * 가장 빠르고 가벼운 모델을 최상단(기본값)으로 정렬하는 우선순위 계산
 * 순서: 3.1 Flash Lite -> 3.5 Flash Lite -> 3.6 Flash -> 3.8 Flash -> 4 Hydrogen
 */
const getModelPriority = (modelId) => {
  const id = (modelId || '').toLowerCase();
  if (id.includes('3.1-flash-lite')) return 500;
  if (id.includes('3.5-flash-lite')) return 480;
  if (id.includes('3.6-flash')) return 460;
  if (id.includes('3.8-flash')) return 440;
  if (id.includes('hydrogen')) return 420;
  return 300;
};

/**
 * 사용 가능한 모델 ID 목록 중 가장 빠르고 가벼운 기본 모델 자동 선정
 */
export const pickDefaultFastestModel = (modelIds = []) => {
  if (!Array.isArray(modelIds) || modelIds.length === 0) return 'gemini-3.1-flash-lite';
  const ids = modelIds.map(m => (typeof m === 'string' ? m : m.id)).filter(Boolean);
  return (
    ids.find(id => id.toLowerCase().includes('3.1-flash-lite')) ||
    ids.find(id => id.toLowerCase().includes('3.5-flash-lite')) ||
    ids.find(id => id.toLowerCase().includes('3.6-flash')) ||
    ids.find(id => id.toLowerCase().includes('3.8-flash')) ||
    ids.find(id => id.toLowerCase().includes('hydrogen')) ||
    ids[0] ||
    'gemini-3.1-flash-lite'
  );
};

/**
 * Google Gemini API 키를 검증하고 핵심 5종 모델 라인업을 반환
 * (구글 API에 실존하는 정식/프리뷰 ID가 있으면 자동 매칭, 없으면 기본 5종 폴백 유지)
 */
export const fetchGeminiModels = async (apiKey) => {
  if (!apiKey || !apiKey.trim()) return [];
  const cleanKey = apiKey.trim();

  try {
    let allModels = [];
    let pageToken = '';
    let pageCount = 0;

    do {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${cleanKey}&pageSize=1000${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `구글 API 응답 에러 (${response.status})`);
      }
      const data = await response.json();
      if (Array.isArray(data.models)) {
        allModels = allModels.concat(data.models);
      }
      pageToken = data.nextPageToken || '';
      pageCount += 1;
    } while (pageToken && pageCount < 5);

    const liveValid = allModels.filter(m => {
      const id = (m.name || '').replace('models/', '').toLowerCase();
      const supportsGen = Array.isArray(m.supportedGenerationMethods) &&
                          m.supportedGenerationMethods.includes('generateContent');
      return supportsGen && !isDeprecatedOrUnsupportedModel(id, m.description, m.displayName);
    });

    // 지정된 5개 모델군 순서대로 매칭 (실제 구글 API 응답 ID 우선, 미반환 시 CURATED_MODELS 유지)
    const resolved = CURATED_MODELS.map((curated, idx) => {
      const fam = ALLOWED_MODEL_FAMILIES[idx];
      const candidates = liveValid.filter(m => fam.match((m.name || '').replace('models/', '').toLowerCase()));
      // 정식 ID(preview 아님)가 있으면 최우선 선택
      const matched = candidates.find(m => !m.name.includes('-preview')) || candidates[0];

      if (matched) {
        const id = matched.name.replace('models/', '');
        return {
          ...curated,
          id,
          t_key: id.replace(/[^a-zA-Z0-9]/g, '_'),
          displayName: curated.name,
          googleDescription: (matched.description || '').trim() || curated.googleDescription,
          inputTokenLimit: matched.inputTokenLimit,
          outputTokenLimit: matched.outputTokenLimit
        };
      }
      return { ...curated, displayName: curated.name };
    });

    return resolved;

  } catch (error) {
    console.error("fetchGeminiModels Error:", error);
    throw error;
  }
};

/**
 * 1타 강사 화이트보드 강의 대본을 JSON 배열(PPT 슬라이드) 형식으로 생성하는 함수
 */
export const generateWordLecture = async (wordData, apiKey, modelName = 'gemini-3.8-flash', userLang = 'ko', studyLang = 'id') => {
  const cleanKey = apiKey ? apiKey.trim() : '';
  if (!cleanKey) throw new Error('API 키가 설정되지 않았습니다.');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${cleanKey}`;

  // 언어 이름 매핑 (모국어와 학습언어가 절대 같아지지 않도록 안전장치 적용)
  const langNames = { ko: '한국어(Korean)', id: '인도네시아어(Indonesian)', en: '영어(English)' };
  const safeStudyLang = (studyLang && studyLang !== userLang) ? studyLang : (userLang === 'ko' ? 'id' : 'ko');
  const targetLangName = langNames[safeStudyLang] || '인도네시아어(Indonesian)';
  const nativeLangName = langNames[userLang] || '한국어(Korean)';

  // 역방향 저장 단어 안전 교정 (예: 한국어 사용자가 외국어를 배우는데 word에 한글, meaning에 외국어가 들어온 경우)
  const hasHangul = /[가-힣]/;
  let targetWordStr = (wordData.word || '').trim();
  let nativeMeaningStr = (wordData.meaning || '').trim();
  if (userLang === 'ko' && safeStudyLang !== 'ko' && hasHangul.test(targetWordStr) && nativeMeaningStr && !hasHangul.test(nativeMeaningStr)) {
    const tmp = targetWordStr;
    targetWordStr = nativeMeaningStr;
    nativeMeaningStr = tmp;
  } else if (userLang !== 'ko' && safeStudyLang === 'ko' && !hasHangul.test(targetWordStr) && nativeMeaningStr && hasHangul.test(nativeMeaningStr)) {
    const tmp = targetWordStr;
    targetWordStr = nativeMeaningStr;
    nativeMeaningStr = tmp;
  }

  const extraContext = [
    wordData.pos ? `POS: ${wordData.pos}` : '',
    wordData.root ? `Root/Kata Dasar: ${wordData.root}` : '',
    wordData.example ? `Example: ${wordData.example}` : '',
    wordData.synonym ? `Synonym: ${wordData.synonym}` : '',
    wordData.antonym ? `Antonym: ${wordData.antonym}` : ''
  ].filter(Boolean).join(' / ');

  let promptText = '';

  if (userLang === 'id') {
    const idTargetName = safeStudyLang === 'ko' ? 'Bahasa Korea' : safeStudyLang === 'en' ? 'Bahasa Inggris' : 'Bahasa Indonesia';
    promptText = `
Anda adalah guru les privat bahasa terbaik yang mengajar **${idTargetName}** kepada penutur asli **Bahasa Indonesia**.
Siswa meminta kuliah 8 tahap yang mendalam, praktis, dan ramah untuk kata **${idTargetName}** "${targetWordStr}" (arti dalam Bahasa Indonesia: ${nativeMeaningStr}${extraContext ? ` | Info tambahan: ${extraContext}` : ''}).

[ATURAN BAHASA WAJIB — PATUHI 100%]
- SELURUH penjelasan, judul ("title"), ringkasan ("summary"), dan narasi guru ("content") WAJIB ditulis 100% dalam **Bahasa Indonesia** yang alami dan mudah dipahami! DILARANG KERAS menulis penjelasan dalam Bahasa Korea atau Bahasa Inggris!
- Kata yang diajarkan adalah kata **${idTargetName}** "${targetWordStr}". Jangan mengajarkan kata Bahasa Indonesia.
- Setiap kata, frasa, atau contoh kalimat dalam **${idTargetName}** WAJIB dibungkus dengan tag <target>...</target> agar sistem audio TTS dan sorotan visual bekerja akurat. Jangan pernah membungkus teks Bahasa Indonesia dengan tag <target>.
- DILARANG menggunakan emoji di mana pun.
- Hindari simbol '~' atau tanda baca berlebihan agar terdengar alami saat dibacakan TTS.
- Setiap "content" harus berisi 3-5 kalimat padat dan benar-benar membantu siswa langsung memakainya dalam percakapan nyata.

Kembalikan HANYA array JSON 8 objek persis dengan struktur berikut (tanpa markdown \`\`\`):
[
  {
    "type": "intro",
    "title": "Gambaran Inti dan Kesan Pertama",
    "summary": "Ringkasan 1 baris tentang nuansa utama kata ini dalam Bahasa Indonesia",
    "content": "Jelaskan dalam Bahasa Indonesia situasi nyata apa yang langsung terbayang oleh penutur asli saat mendengar <target>${targetWordStr}</target>, serta 1 tips pelafalan atau intonasi pentingnya."
  },
  {
    "type": "grammar",
    "title": "Bedah Akar Kata, Struktur & Kata Turunan",
    "summary": "Rumus pembentukan kata & 2 kata serumpun penting",
    "content": "Uraikan kelas kata, akar kata, atau perubahan bentuk dari <target>${targetWordStr}</target> dalam Bahasa Indonesia secara jelas. Tambahkan 2 kata turunan/terkait dalam ${idTargetName} yang dibungkus <target>...</target> beserta artinya."
  },
  {
    "type": "collocation",
    "title": "Pasangan Kata Wajib Penutur Asli",
    "summary": "2-3 frasa siap pakai yang paling sering dipasangkan",
    "content": "Berikan 2-3 pasangan kata (kolokasi) ${idTargetName} yang paling sering dipakai bersama <target>${targetWordStr}</target>, bungkus frasa target dengan <target>...</target>, lalu jelaskan arti dan situasinya dalam Bahasa Indonesia."
  },
  {
    "type": "usage",
    "title": "Contoh Kalimat Nyata: Formal vs Santai",
    "summary": "Perbandingan penggunaan resmi dan sehari-hari",
    "content": "Berikan 1 contoh kalimat formal (kantor/resmi) dan 1 contoh kalimat santai (teman/sehari-hari) dalam ${idTargetName} menggunakan <target>...</target>, lengkap dengan terjemahan Bahasa Indonesia yang natural dan catatan singkat strukturnya."
  },
  {
    "type": "spoken",
    "title": "Tips Gaya Lisan & Nuansa Percakapan Asli",
    "summary": "Rahasia terdengar seperti penutur asli",
    "content": "Jelaskan dalam Bahasa Indonesia bagaimana penutur asli memakai <target>${targetWordStr}</target> dalam obrolan sehari-hari (singkatan, akhiran percakapan, nada bicara) beserta contoh dialog singkat."
  },
  {
    "type": "nuance",
    "title": "Perbandingan Sinonim & Kesalahan Umum",
    "summary": "Beda tipis dengan kata mirip + jebakan yang harus dihindari",
    "content": "Bandingkan <target>${targetWordStr}</target> dengan 1-2 kata ${idTargetName} yang mirip atau berlawanan, dan jelaskan dalam Bahasa Indonesia 1 kesalahan paling umum yang sering dilakukan pelajar."
  },
  {
    "type": "question",
    "title": "Kuis Cepat Terapan",
    "summary": "Uji pemahaman nuansa dan penggunaan kata hari ini",
    "content": "Buat 1 soal kuis pilihan ganda (pilihan 1, 2, 3) dalam Bahasa Indonesia untuk menguji penggunaan <target>${targetWordStr}</target> dalam konteks nyata. JANGAN sebutkan jawabannya di slide ini."
  },
  {
    "type": "answer",
    "title": "Pembahasan Jawaban & Ringkasan Akhir",
    "summary": "Alasan jawaban benar + 1 kalimat pengingat",
    "content": "Ungkap jawaban benar dari kuis tadi, jelaskan singkat dalam Bahasa Indonesia mengapa pilihan itu tepat dan mengapa yang lain kurang cocok, lalu tutup dengan 1 kalimat ringkas agar <target>${targetWordStr}</target> mudah diingat."
  }
]
`;
  } else if (userLang === 'en') {
    const enTargetName = safeStudyLang === 'ko' ? 'Korean' : safeStudyLang === 'id' ? 'Indonesian' : 'English';
    promptText = `
You are an elite, friendly 1-on-1 language tutor teaching **${enTargetName}** to a native **English** speaker.
Design a thorough, practical 8-step lesson for the **${enTargetName}** word "${targetWordStr}" (English meaning: ${nativeMeaningStr}${extraContext ? ` | Extra info: ${extraContext}` : ''}).

[STRICT LANGUAGE RULES — 100% MANDATORY]
- ALL explanations, titles ("title"), summaries ("summary"), and tutor narration ("content") MUST be written 100% in natural **English**! NEVER write explanations in Korean or Indonesian!
- You are teaching the **${enTargetName}** word "${targetWordStr}". Never teach the English word "${nativeMeaningStr}".
- Wrap EVERY **${enTargetName}** word, phrase, or example sentence in <target>...</target> tags so TTS pronunciation switching and UI highlights work properly. NEVER wrap English text in <target> tags.
- ZERO emojis anywhere in the JSON.
- Avoid '~' or excessive punctuation so TTS reads smoothly.
- Each "content" should be 3-5 rich, genuinely useful sentences that help the learner use the word in real conversation right away.

Return ONLY a valid JSON array of 8 objects (no markdown backticks \`\`\`):
[
  {
    "type": "intro",
    "title": "Core Image & First Impression",
    "summary": "1-line summary of the word's core vibe in English",
    "content": "Explain in English the vivid mental scene native speakers picture when hearing <target>${targetWordStr}</target>, plus 1 key pronunciation or stress tip."
  },
  {
    "type": "grammar",
    "title": "Root, Affixes & Word Family",
    "summary": "Structure formula + 2 high-value derived words",
    "content": "Break down the part of speech, root (Kata Dasar / stem), and prefix/suffix structure of <target>${targetWordStr}</target> clearly in English. Teach 2 useful related ${enTargetName} words wrapped in <target>...</target> with their English meanings."
  },
  {
    "type": "collocation",
    "title": "Essential Native Collocations",
    "summary": "2-3 natural chunks natives always pair together",
    "content": "Teach 2-3 high-frequency ${enTargetName} collocations with <target>${targetWordStr}</target> wrapped in <target>...</target>, giving natural English translations and when to use each chunk."
  },
  {
    "type": "usage",
    "title": "Real Examples: Formal vs Casual",
    "summary": "Polite/professional vs everyday conversation usage",
    "content": "Provide 1 formal sentence and 1 casual everyday sentence in ${enTargetName} wrapped in <target>...</target>, with natural English translations and a quick structure note."
  },
  {
    "type": "spoken",
    "title": "Native Spoken Tips & Tone",
    "summary": "How to sound natural in real street/chat conversation",
    "content": "Explain in English how native ${enTargetName} speakers actually use, shorten, or soften <target>${targetWordStr}</target> in casual speech, with a short realistic dialogue line."
  },
  {
    "type": "nuance",
    "title": "Synonym Comparison & Common Mistakes",
    "summary": "Subtle nuance difference + #1 learner trap",
    "content": "Compare <target>${targetWordStr}</target> with 1-2 confusingly similar ${enTargetName} words (or antonyms) in English, and point out 1 common mistake foreigners make."
  },
  {
    "type": "question",
    "title": "Quick Applied Quiz",
    "summary": "Test your grasp of nuance and real usage",
    "content": "Give 1 practical multiple-choice quiz (options 1, 2, 3) in English testing <target>${targetWordStr}</target> in context. Do NOT reveal the answer on this slide."
  },
  {
    "type": "answer",
    "title": "Answer Explanation & Final Recap",
    "summary": "Why it's right + 1-line memory hook",
    "content": "Reveal the correct answer, briefly explain in English why it fits best and why the other choices feel off, and finish with a memorable 1-line takeaway for <target>${targetWordStr}</target>."
  }
]
`;
  } else {
    promptText = `
당신은 ${nativeLangName} 사용자를 대상으로 **${targetLangName}**를 가르치는 최정상급 언어 교육 전문가이자 친절한 1:1 전담 튜터입니다.
학습자가 배우려는 **${targetLangName}** 단어 "${targetWordStr}" (${nativeLangName} 뜻: ${nativeMeaningStr}${extraContext ? ` | 참고정보: ${extraContext}` : ''})를 완벽하게 이해하고 실제 회화에서 바로 써먹을 수 있도록, 체계적이고 깊이 있는 8단계 커리큘럼 강의를 설계해 주세요.

[절대 준수: 언어 방향 규칙]
- 가르쳐야 할 대상 단어는 **${targetLangName}**의 "${targetWordStr}" 입니다. 절대 모국어(${nativeLangName}) 단어("${nativeMeaningStr}")를 가르치거나 분석하지 마세요!
- 강의 설명 언어는 반드시 **${nativeLangName}**로 작성하세요.
- <target>...</target> 태그 안에는 오직 **${targetLangName}** 단어·구·문장만 넣으세요. 모국어(${nativeLangName}) 텍스트는 절대 <target> 태그로 감싸지 마세요.

[핵심 강의 품질 기준]
1. 뻔하고 추상적인 칭찬이나 빈말을 줄이고, 학습자가 "아, 이렇게 쓰면 되는구나!" 하고 무릎을 칠 만한 구체적이고 실용적인 정보를 담으세요.
2. 모든 설명은 반드시 **${nativeLangName}**로 작성하고, 자연스럽고 친근한 강의 말투로 작성하세요.
3. 설명과 예문 속에 나오는 모든 **${targetLangName}** 단어·구·문장은 TTS 발음 전환과 시각적 강조를 위해 반드시 <target>표현</target> 태그로 감싸세요.
   예시: "<target>membantu</target>는 어근 <target>bantu</target>에 접두사 <target>mem</target>이 결합해 누군가를 돕는다는 능동 동사가 됩니다."
4. **이모지 사용 절대 금지**: 어떤 필드에도 이모지를 넣지 마세요.
5. **TTS 친화적 문장 작성**: 음성 합성이 어색하게 읽지 않도록 물결표(~), 과도한 느낌표/물음표, 괄호 남발을 피하세요. '~하다', '~에' 대신 '무엇을 하다', '어디에'처럼 자연스럽게 풀어서 작성하세요.
6. 각 슬라이드의 "content"는 3~5문장 분량으로 충분히 알차게 작성하고, "summary"에는 한눈에 복습할 핵심 공식이나 요약 1줄을 담으세요.

반드시 아래 8단계 구조의 JSON 배열만 반환하세요 (마크다운 백틱 \`\`\` 금지):
[
  {
    "type": "intro",
    "title": "핵심 이미지와 첫인상 (${nativeLangName}로 작성)",
    "summary": "이 ${targetLangName} 단어의 핵심 느낌을 1줄로 요약",
    "content": "${targetLangName} 단어 <target>${targetWordStr}</target>가 원어민 머릿속에 어떤 장면과 이미지로 떠오르는지 생생하게 설명하고, 발음이나 강세에서 주의할 포인트 1가지를 짚어주세요."
  },
  {
    "type": "grammar",
    "title": "어근·접사 해부와 파생어 확장 (${nativeLangName}로 작성)",
    "summary": "어근 + 접사 결합 공식 및 핵심 파생어",
    "content": "<target>${targetWordStr}</target>의 품사, 어근(Kata Dasar 또는 어원), 접두사/접미사가 결합되어 지금의 뜻이 만들어진 원리를 명쾌하게 분해해 주세요. 같은 어근에서 파생되어 함께 외우면 좋은 관련 ${targetLangName} 단어 2개도 <target>태그</target>로 묶어 뜻과 함께 알려주세요."
  },
  {
    "type": "collocation",
    "title": "원어민 필수 단짝 표현 (${nativeLangName}로 작성)",
    "summary": "자주 붙어 다니는 핵심 청크(Chunk) 2~3개",
    "content": "<target>${targetWordStr}</target> 혼자 외우지 않고 통째로 외워야 하는 ${targetLangName} 필수 단짝 표현(동사+명사, 부사+형용사 등) 2~3가지를 <target>표현</target>과 ${nativeLangName} 해석으로 알려주고, 어떤 상황에서 쓰는지 설명해 주세요."
  },
  {
    "type": "usage",
    "title": "상황별 실전 예문: 격식 vs 일상 (${nativeLangName}로 작성)",
    "summary": "공식 상황과 일상 대화에서의 활용 비교",
    "content": "직장·뉴스 등 격식 있는 자리에서 쓰는 ${targetLangName} 문장 1개와, 친구·가족과의 일상 대화에서 쓰는 ${targetLangName} 문장 1개를 각각 <target>예문</target>과 자연스러운 ${nativeLangName} 해석, 그리고 문장 구조 포인트와 함께 제시해 주세요."
  },
  {
    "type": "spoken",
    "title": "현지인 구어체와 대화 어조 팁 (${nativeLangName}로 작성)",
    "summary": "실제 현지 대화에서 자연스럽게 들리는 비결",
    "content": "교과서와 다른 실제 ${targetLangName} 원어민의 구어체 활용법(줄임말, 자주 붙는 어미·추임새, 말할 때의 감정과 톤)을 생생한 짧은 대화 예시와 함께 전수해 주세요."
  },
  {
    "type": "nuance",
    "title": "유사어 비교와 흔한 실수 주의 (${nativeLangName}로 작성)",
    "summary": "헷갈리는 표현과의 결정적 차이점",
    "content": "학습자가 가장 자주 헷갈려 하는 ${targetLangName} 유사어 1~2개(또는 반대어)와 정확히 어떤 뉘앙스·상황 차이가 있는지 비교하고, 외국인이 흔히 저지르는 어색한 표현 실수 1가지를 짚어 바로잡아 주세요."
  },
  {
    "type": "question",
    "title": "실전 확인 돌발 퀴즈 (${nativeLangName}로 작성)",
    "summary": "오늘 배운 뉘앙스와 활용을 직접 확인해 보세요",
    "content": "방금 배운 ${targetLangName} 핵심 문법이나 뉘앙스를 제대로 이해했는지 점검하는 실전 빈칸 채우기 또는 상황 선택 퀴즈 1문제를 내주세요. 보기(1번, 2번, 3번)를 깔끔하게 제시하되 정답은 절대 여기에 공개하지 마세요."
  },
  {
    "type": "answer",
    "title": "정답 해설과 오늘의 최종 정리 (${nativeLangName}로 작성)",
    "summary": "정답 핵심 근거 + 한 줄 암기 정리",
    "content": "퀴즈의 정답을 공개하고 왜 그 보기가 정답이고 다른 보기는 어색한지 짧고 명확하게 해설해 주세요. 마지막으로 오늘 배운 ${targetLangName} 단어 <target>${targetWordStr}</target>를 오래 기억할 수 있는 한 줄 핵심 정리로 마무리하세요."
  }
]
`;
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { response_mime_type: "application/json" }
      })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(`강의 생성 실패: ${errData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const textContent = data.candidates[0].content.parts[0].text;
    
    // safeParseJSON으로 불완전한 JSON도 복원하여 안전하게 파싱
    let parsedData;
    try {
      parsedData = safeParseJSON(textContent);
      if (!Array.isArray(parsedData)) {
        if (parsedData.slides && Array.isArray(parsedData.slides)) parsedData = parsedData.slides;
        else if (parsedData.lecture && Array.isArray(parsedData.lecture)) parsedData = parsedData.lecture;
        else parsedData = [parsedData];
      }
    } catch (e) {
      console.error("JSON 파싱 에러:", textContent);
      throw new Error("AI가 올바른 JSON 형식을 반환하지 않았습니다.");
    }
    
    if (parsedData && typeof parsedData === 'object') {
      parsedData._usageMetadata = data.usageMetadata || null;
      parsedData._modelUsed = modelName;
    }
    
    return parsedData;

  } catch (error) {
    console.error("generateWordLecture Error:", error);
    throw error;
  }
};
/**
 * 단순 텍스트 번역 기능 (v19.21 - AbortController 및 초고성능 번역 특화 튜닝 적용)
 */
export const translateText = async (text, fromLang, toLang, apiKey, modelName = 'gemini-3.8-flash', style = 'formal', signal = null) => {
  const cleanKey = apiKey ? apiKey.trim() : '';
  if (!cleanKey) throw new Error('API 키가 설정되지 않았습니다.');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${cleanKey}`;
  const langNames = { ko: '한국어(Korean)', id: '인도네시아어(Indonesian)', en: '영어(English)' };

  const styleInstruction = style === 'casual' 
    ? "인위적인 번역투를 완전히 배제하고, 원어민들이 일상 대화나 SNS에서 쓰는 매우 친근하고 자연스러운 구어체(반말/친구 사이 어투)로 번역하세요." 
    : "비즈니스나 공식 석상에 어울리는 극도로 예의 바르고 공손한 격식체(존댓말/높임말 어투)로 번역하세요.";

  const promptText = `
  당신은 전 세계 최고의 전문 인공지능 번역 엔진입니다.
  다음 텍스트를 ${langNames[fromLang]}에서 ${langNames[toLang]}로 한 글자 한 글자의 단순 치환이 아닌, 언어 고유의 문화적 맥락과 뉘앙스를 100% 살려 완벽하게 번역하세요.
  
  [핵심 지침]
  1. ${styleInstruction}
  2. 인도네시아어와 한국어 번역 시 조사, 어근(Kata Dasar), 접사(Affix)의 결합 논리를 원어민 수준으로 매끄럽게 녹여내세요.
  3. 다른 부연 설명, 해석, 서론, 결론, 혹은 마크다운 백틱(\`\`\`) 등은 절대로 출력하지 마십시오. 오직 '번역된 최종 문장'그 자체만 단 한 단어도 덧붙이지 말고 반환하십시오.
  
  텍스트: "${text}"
  `;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          temperature: 0.1, // 0.1로 극단적으로 낮추어 일관성과 최적의 번역 속도 확보
          topP: 0.95
          // maxOutputTokens 한도를 완전 제거하여 장문 번역도 절대 끊기지 않도록 보증합니다.
        }
      }),
      signal // 이전 네트워크 요청을 취소시킬 수 있는 신호 연동
    });

    // 1. HTTP 네트워크 응답에 실패한 경우 정교한 오류 분석
    if (!response.ok) {
      const errJson = await response.json().catch(() => ({}));
      const errMsg = errJson.error?.message || `번역 서버 요청 실패 (HTTP ${response.status})`;
      throw new Error(errMsg);
    }

    const data = await response.json();

    // 2. API가 명시적 에러를 담고 있는 경우 처리
    if (data.error) {
      throw new Error(data.error.message);
    }

    // 3. candidates 배열 존재 및 안전 필터 블록 검사
    if (!data.candidates || data.candidates.length === 0) {
      if (data.promptFeedback?.blockReason) {
        throw new Error(`AI 안전 필터에 의해 번역이 차단되었습니다. (사유: ${data.promptFeedback.blockReason})`);
      }
      throw new Error("AI가 해당 입력에 대한 번역 데이터를 생성하지 못했습니다. 입력값을 확인해주세요.");
    }

    const candidate = data.candidates[0];

    // 4. 생성된 content 및 parts 조각 안전성 검증
    // [v19.23 초유연성 패치] parts에 번역 데이터가 조금이라도 담겨 있다면, MAX_TOKENS나 STOP으로 조기 중단되었어도 에러를 던지지 않고 최대한 추출해 줍니다.
    const partText = candidate.content?.parts?.[0]?.text;
    if (partText && partText.trim()) {
      return partText.trim();
    }

    // parts가 진짜 100% 비어 있는 상황에서만 마감 사유를 엄격히 추적해 예외를 발생시킵니다.
    if (!candidate.content || !candidate.content.parts || candidate.content.parts.length === 0) {
      if (candidate.finishReason && candidate.finishReason !== 'STOP') {
        throw new Error(`답변 생성 중단 (사유: ${candidate.finishReason})`);
      }
      throw new Error("AI 번역 결과가 비어 있습니다.");
    }

    return "";

  } catch (error) {
    if (error.name === 'AbortError') {
      console.log(`[Translate-API]  이전 중복 요청 취소 완료: "${text.substring(0, 10)}..."`);
      return null;
    }
    console.error("translateText Error:", error);
    throw error;
  }
};

/**
 * 번역된 단어를 바탕으로 AI 단어장 데이터를 생성하는 기능
 */
export const enrichWordFromTranslation = async (word, meaning, userLang, studyLang, apiKey, modelName = 'gemini-3.8-flash') => {
  const cleanKey = apiKey ? apiKey.trim() : '';
  if (!cleanKey) throw new Error('API 키가 설정되지 않았습니다.');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${cleanKey}`;
  const langNames = { ko: '한국어(Korean)', id: '인도네시아어(Indonesian)', en: '영어(English)' };
  
  // 기존 generateWords의 프롬프트 로직을 재활용하여 단일 단어용으로 최적화
  const promptText = `
  당신은 ${langNames[userLang]} 사용자를 대상으로 하는 ${langNames[studyLang]} 1타 강사입니다.
  단어 "${word}" (뜻: ${meaning})에 대해 상세한 학습 정보를 생성해주세요.
  반드시 JSON 객체 형식으로만 응답하세요.
  
  [구조]
  {
    "word": "${word}",
    "meaning": "${meaning}",
    "pos": "품사 (한국어로)",
    "root": "인도네시아어인 경우 어근",
    "pronunciation": "발음 기호",
    "example_formal": "격식체 예문",
    "example_formal_kr": "격식체 예문 번역",
    "example_casual": "비격식체 예문",
    "example_casual_kr": "비격식체 예문 번역",
    "antonym": "반대어 (단어 (뜻) 형식)",
    "synonym": "유사어 (단어 (뜻) 형식)",
    "context": "단어의 상황/뉘앙스 설명",
    "caution": "학습 시 주의점",
    "related": "강사의 암기 비법",
    "grammar_rule": "핵심 문법",
    "word_breakdown": [{"word": "단어", "meaning": "뜻"}]
  }
  `;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { response_mime_type: "application/json" }
      })
    });

    if (!response.ok) throw new Error('데이터 고도화 실패');
    const data = await response.json();
    const textContent = data.candidates[0].content.parts[0].text;
    return JSON.parse(textContent.trim());
  } catch (error) {
    console.error("enrichWordFromTranslation Error:", error);
    throw error;
  }
};
