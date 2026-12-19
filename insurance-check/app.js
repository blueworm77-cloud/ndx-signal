/* 보험 상담 워크시트 — 진단 · 배분 · 우선순위 */

const CATS = {
  silson: {
    name: '실손의료비',
    short: '실손',
    color: '#17564a',
    reason: '병원비는 가장 자주 생기는 지출입니다. 한 개만 제대로 유지하면 충분합니다.',
  },
  cancer: {
    name: '암 진단·치료비',
    short: '암',
    color: '#7d9b8a',
    reason: '진단비만으로는 치료 기간을 못 버팁니다. 수술·항암·방사선·표적치료비에 비급여 통합치료비까지 함께 봅니다.',
  },
  vascular: {
    name: '뇌·심장 진단·치료비',
    short: '뇌·심장',
    color: '#bd8a4a',
    reason: '진단비에 순환계 통합치료비(스텐트·중재시술·재활)를 함께 얹어야 치료 기간을 버팁니다.',
  },
  life: {
    name: '사망보장(정기)',
    short: '사망보장',
    color: '#a85c3f',
    reason: '부양가족의 생활비와 부채를 남은 가족이 떠안지 않도록 준비합니다.',
  },
  accident: {
    name: '운전자·상해',
    short: '운전자',
    color: '#556b78',
    reason: '배상 책임과 형사·행정 비용은 자동차보험이 다루지 않는 영역입니다.',
  },
  care: {
    name: '간병·치매',
    short: '간병',
    color: '#c8b492',
    reason: '장기 요양은 기간이 길어 현금 흐름을 크게 흔듭니다. 작은 보장부터 시작합니다.',
  },
};

const ORDER = ['silson', 'cancer', 'vascular', 'life', 'accident', 'care'];

/* 진단비에 함께 설계하는 치료비 몫 — 2026년 특약 견적 기준 진단비 대비 비율 */
const TX_ADD = { cancer: 0.5, vascular: 0.4 };

const QUESTIONS = [
  {
    id: 'age',
    title: '연령대가 어떻게 되나요?',
    hint: '보장 필요도는 나이에 따라 크게 달라집니다.',
    options: [
      { v: '20', label: '20대' },
      { v: '30', label: '30대' },
      { v: '40', label: '40대' },
      { v: '50', label: '50대' },
      { v: '60', label: '60대 이상' },
    ],
  },
  {
    id: 'family',
    title: '부양가족이 있나요?',
    hint: '해당하는 가족을 모두 선택하세요. 없으면 ‘없음’을 고르세요.',
    multi: true,
    options: [
      { v: 'none', label: '없음 (1인 가구)' },
      { v: 'spouse', label: '배우자' },
      { v: 'child', label: '자녀' },
      { v: 'parent', label: '부모' },
    ],
  },
  {
    id: 'salary',
    title: '연 소득 구간이 어디쯤인가요?',
    hint: '소득이 끊겼을 때 필요한 금액을 가늠하기 위한 질문입니다. 대략적인 구간이면 충분합니다.',
    options: [
      { v: 'none', label: '소득 없음' },
      { v: '2000', label: '2천만 원 이상' },
      { v: '5000', label: '5천만 원 이상' },
      { v: '7000', label: '7천만 원 이상' },
      { v: 'over', label: '1억 원 이상' },
    ],
  },
  {
    id: 'budget',
    title: '월 보험료로 얼마까지 가능한가요?',
    hint: '먼저 예산을 정하고, 그 안에서 순서를 정합니다.',
    options: [
      { v: '5', label: '5만 원' },
      { v: '10', label: '10만 원' },
      { v: '15', label: '15만 원' },
      { v: '20', label: '20만 원' },
      { v: '30', label: '30만 원' },
      { v: '40', label: '40만 원' },
      { v: '50', label: '50만 원 이상' },
    ],
  },
  {
    id: 'history',
    title: '가족력이 있나요?',
    hint: '해당하는 가족력을 모두 선택하세요. 없으면 ‘해당 없음’을 고르세요.',
    multi: true,
    exclusive: ['none', 'unknown'],
    options: [
      { v: 'cancer', label: '암' },
      { v: 'cardio', label: '뇌·심혈관' },
      { v: 'none', label: '해당 없음' },
      { v: 'unknown', label: '잘 모름' },
    ],
  },
  {
    id: 'gen',
    title: '실손보험은 몇 세대인가요?',
    hint: '가입 시기로 대략 구분할 수 있습니다. 모르면 그대로 두세요.',
    options: [
      { v: '1', label: '1세대 (2009년 9월 이전)' },
      { v: '2', label: '2세대 (2009년 10월 ~ 2017년 3월)' },
      { v: '3', label: '3세대 (2017년 4월 ~ 2021년 6월)' },
      { v: '4', label: '4세대 (2021년 7월 ~ 2026년 4월)' },
      { v: '5', label: '5세대 (2026년 5월 6일 이후)' },
      { v: 'unknown', label: '잘 모름' },
    ],
  },
  {
    id: 'worry',
    title: '걱정되는 것은 무엇인가요?',
    hint: '해당하는 항목을 모두 선택하세요. 여러 개를 골라도 됩니다.',
    multi: true,
    options: [
      { v: 'medical', label: '병원비' },
      { v: 'income', label: '소득 단절' },
      { v: 'family', label: '가족 생계' },
      { v: 'care', label: '노후 간병' },
    ],
  },
];

const SILSON_NOTES = {
  1: '2009년 9월 이전에 가입한 1세대 실손은 보장이 넓지만 보험료가 가장 높습니다. 2026년 11월 23일부터 5세대 전환 시 3년간 보험료 50% 할인 대상이지만, 비중증 자기부담률 50%, 도수치료 제외 같은 보장 축소를 함께 비교해야 합니다.',
  2: '2세대 실손은 1세대보다 조금 낮은 보험료에 보장이 비교적 넓습니다. 5세대 전환 혜택과 보장 축소를 함께 따져 보세요.',
  3: '3세대는 2026년 갱신 보험료 인상 부담이 커집니다. 5세대와 보장·보험료를 나란히 놓고 전환 손익을 확인해 보세요.',
  4: '4세대는 갱신할수록 비급여 이용량에 따라 보험료가 달라집니다. 5세대와 보장·보험료를 나란히 놓고 비교해 보세요.',
  5: '이미 5세대라면 비중증 비급여 자기부담률 50%, 도수치료·체외충격파 제외 항목이 실제 치료 패턴과 맞는지 확인하세요.',
  unknown:
    '가입 시기로 세대를 확인하세요. 2009년 9월 이전은 1세대, 2017년 3월 이전은 2세대, 2021년 6월 이전은 3세대, 2026년 5월 이전은 4세대, 그 이후는 5세대입니다.',
};

const AGE_LABEL = { '20': '20대', '30': '30대', '40': '40대', '50': '50대', '60': '60대 이상' };
const FAMILY_LABEL = { none: '1인 가구', spouse: '배우자', child: '자녀', parent: '부모' };

function familyLabel(value) {
  const arr = Array.isArray(value) ? value : value ? [value] : [];
  if (!arr.length) return '';
  if (arr.includes('none')) return '1인 가구';
  return arr.map((v) => FAMILY_LABEL[v]).filter(Boolean).join('·');
}

const state = { step: 0, answers: {}, done: false, budget: 30 };
let lastResult = null;

const $ = (id) => document.getElementById(id);

/* ── 진단 ─────────────────────────────────────────────── */
function renderQuestion() {
  const q = QUESTIONS[state.step];
  $('stepLabel').textContent = `${state.step + 1} / ${QUESTIONS.length}`;
  $('progressBar').style.width = `${((state.step + 1) / QUESTIONS.length) * 100}%`;
  const bar = document.querySelector('.progress');
  bar.setAttribute('aria-valuenow', String(state.step + 1));
  $('qTitle').textContent = q.title;
  $('qHint').textContent = q.hint;
  $('backBtn').disabled = state.step === 0;

  const multi = Boolean(q.multi);
  $('nextBtn').hidden = !multi;
  $('stepTotal').hidden = multi;

  const current = multi
    ? Array.isArray(state.answers[q.id])
      ? state.answers[q.id]
      : []
    : [];

  const box = $('options');
  box.innerHTML = '';
  q.options.forEach((opt) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = multi ? 'opt opt--multi' : 'opt';
    b.textContent = opt.label;
    b.setAttribute('aria-pressed', multi ? (current.includes(opt.v) ? 'true' : 'false') : state.answers[q.id] === opt.v ? 'true' : 'false');
    b.addEventListener('click', () => (multi ? toggleMulti(q.id, opt.v) : choose(q.id, opt.v, b)));
    box.appendChild(b);
  });

  if (multi) {
    $('nextBtn').disabled = current.length === 0;
  }
  refreshChart();
}

/* 진단 도중에도 답한 문항까지는 미리 반영한다 */
function partialAnswers() {
  if (!state.answers.age) return null;
  const ans = {
    family: 'none',
    budget: state.budget,
    history: [],
    gen: '',
    worry: [],
    ...state.answers,
  };
  ans.budget = Number(ans.budget) || state.budget;
  return ans;
}

function refreshChart() {
  if (state.done) return;
  state.budget = Number(state.answers.budget) || state.budget;
  const ans = partialAnswers();
  syncBudgetChips();
  if (ans) {
    const result = compute(ans);
    renderChart(result.rows);
    renderPriority(result.plan);
  } else {
    renderChart(defaultRows());
    renderPriority(null);
  }
  highlightAge();
  highlightPremium();
}

/* 세대별 표 옆 연령 목록에서 바로 연령 선택 */
function selectAge(age) {
  state.answers.age = age;
  if (state.done) {
    finishDiagnosis(true);
    return;
  }
  /* 진단 중 연령 질문에 머물러 있으면 선택된 보기도 맞춰 둔다 */
  const q = QUESTIONS[state.step];
  if (q && q.id === 'age') {
    [...$('options').children].forEach((btn, i) => {
      btn.setAttribute('aria-pressed', q.options[i] && q.options[i].v === age ? 'true' : 'false');
    });
  }
  refreshChart();
}

function choose(id, value, btn) {
  state.answers[id] = value;
  btn.setAttribute('aria-pressed', 'true');
  setTimeout(advance, 200);
}

function advance() {
  if (state.step < QUESTIONS.length - 1) {
    state.step += 1;
    renderQuestion();
  } else {
    finishDiagnosis();
  }
}

function toggleMulti(id, value) {
  let arr = Array.isArray(state.answers[id]) ? [...state.answers[id]] : [];
  const q = QUESTIONS.find((item) => item.id === id) || QUESTIONS[state.step];
  const exclusive = q.exclusive || [];
  if (exclusive.includes(value)) {
    arr = [value];
  } else {
    arr = arr.filter((v) => !exclusive.includes(v));
    const i = arr.indexOf(value);
    if (i >= 0) arr.splice(i, 1);
    else arr.push(value);
  }
  if (arr.length) state.answers[id] = arr;
  else delete state.answers[id];

  
  [...$('options').children].forEach((btn, i) => {
    btn.setAttribute('aria-pressed', arr.includes(q.options[i].v) ? 'true' : 'false');
  });
  $('nextBtn').disabled = arr.length === 0;
}

/* 진단 답변을 구글 폼에 그대로 채워 넣는다 */
const FORM_BASE =
  'https://docs.google.com/forms/d/e/1FAIpQLSfAjfMTErIquXiqqLrywkyl0-RDKAiA8JN_c5ry642TPiOV1Q/viewform';
const FORM_ENTRY = {
  kind: '14ea639b',
  summary: '1091caa7',
};
const FORM_KIND = '내 보험 점검';
const FORM_SALARY = {
  none: '소득 없음',
  '2000': '2천만 원 이상',
  '5000': '5천만 원 이상',
  '7000': '7천만 원 이상',
  over: '1억 원 이상',
};
const FORM_SILSON = { '1': '실손 1세대', '2': '실손 2세대', '3': '실손 3세대', '4': '실손 4세대', '5': '실손 5세대' };
const FORM_WORRY_WORD = { medical: '병원비', income: '소득 단절', family: '가족 생계', care: '노후 간병' };

/* 앱에서 고른 답을 한 줄로 묶는다 */
function summaryText() {
  const a = state.answers || {};
  if (!a.age) return '';
  const parts = [AGE_LABEL[a.age]];
  if (a.family) parts.push(familyLabel(a.family));
  if (FORM_SALARY[a.salary]) parts.push('연소득 ' + FORM_SALARY[a.salary]);
  parts.push('월 ' + state.budget + '만 원');
  if (FORM_SILSON[a.gen]) parts.push(FORM_SILSON[a.gen]);
  const w = (Array.isArray(a.worry) ? a.worry : []).map((k) => FORM_WORRY_WORD[k]).filter(Boolean);
  if (w.length) parts.push('걱정 ' + w.join('·'));
  return parts.join(' · ');
}

function applyUrl() {
  const params = [
    `entry.${FORM_ENTRY.kind}=${encodeURIComponent(FORM_KIND)}`,
    summaryText() && `entry.${FORM_ENTRY.summary}=${encodeURIComponent(summaryText())}`,
  ];
  return `${FORM_BASE}?usp=pp_url&${params.filter(Boolean).join('&')}`;
}

function syncApplyLinks() {
  const url = applyUrl();
  document.querySelectorAll('.apply-btn, .apply-bottom-btn').forEach((el) => {
    el.href = url;
  });
}

function finishDiagnosis(fromHash = false) {
  state.done = true;
  state.budget = Number(state.answers.budget) || state.budget || 30;
  const result = compute(state.answers);
  lastResult = result;

  $('quizCard').hidden = true;
  $('resultCard').hidden = false;
  document.body.classList.add('is-diagnosed');

  $('resultTitle').textContent = result.type.title;
  $('resultSub').textContent = result.type.sub;
  $('resultSummary').textContent = result.summary;

  renderTags();

  const list = $('resultList');
  list.innerHTML = '';
  result.plan.filter((r) => r.amount > 0).slice(0, 3).forEach((row, i) => {
    const li = document.createElement('li');
    const pct = Math.round((row.amount / state.budget) * 100);
    li.innerHTML = `<span class="idx">${i + 1}</span><div><strong>${CATS[row.key].name} · ${formatAmount(row.amount)} (${pct}%)</strong><span class="txt">${CATS[row.key].reason}</span></div>`;
    list.appendChild(li);
  });

  const note = SILSON_NOTES[state.answers.gen] || '';
  $('silsonText').textContent = note;
  $('silsonNote').hidden = !note;

  syncBudgetChips();
  syncHash();
  renderChart(result.rows);
  highlightTable(result.plan.filter((r) => r.amount > 0).slice(0, 3).map((r) => r.key));
  highlightAge();
  highlightPremium();
  renderPriority(result.plan);
  renderPeer(state.answers);
  syncApplyLinks();

  if (!fromHash) {
    $('resultCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

/* 또래 평균과 내 예산을 나란히 보여 준다 */
function renderPeer(ans) {
  const card = $('peerCard');
  const rows = $('peerRows');
  const verdict = $('peerVerdict');
  if (!card || !rows) return;
  const mine = state.budget;
  const avg = PEER_AVG[ans.age] || PEER_AVG['40'];
  const rec = recommendRange(ans.salary);
  const max = Math.max(mine, avg, rec ? rec.high : 0, 10);

  const bar = (label, low, high, cls) => {
    const l = (low / max) * 100;
    const w = Math.max(2, ((high - low) / max) * 100);
    return `<div class="peer-row"><span class="peer-name">${label}</span>
      <span class="peer-track"><span class="peer-bar ${cls}" style="left:${l}%;width:${w}%"></span></span>
      <span class="peer-val">${low === high ? formatAmount(low) : `${formatAmount(low)}~${formatAmount(high)}`}</span></div>`;
  };

  let html = bar('내 예산', mine, mine, 'is-mine');
  html += bar('또래 평균', avg, avg, 'is-peer');
  if (rec) html += bar('소득 권장', rec.low, rec.high, 'is-rec');
  rows.innerHTML = html;

  let text = `내 예산 ${formatAmount(mine)}은 ${AGE_LABEL[ans.age]} 평균 ${formatAmount(avg)}보다 ${mine > avg ? '많습니다' : mine < avg ? '적습니다' : '같습니다'}.`;
  if (rec) {
    if (mine < rec.low) text += ` 소득 기준 권장 ${formatAmount(rec.low)}~${formatAmount(rec.high)}에는 못 미치니, 여유가 되면 이 구간까지 올리는 편이 좋습니다.`;
    else if (mine > rec.high) text += ` 소득 기준 권장 ${formatAmount(rec.low)}~${formatAmount(rec.high)}를 넘습니다. 지금 보장이 그만한 값인지 한 번 따져 보세요.`;
    else text += ` 소득 기준 권장 ${formatAmount(rec.low)}~${formatAmount(rec.high)} 안에 들어옵니다.`;
  } else {
    text += ' 소득이 없으면 실손과 3대 질병 최소 보장부터 채우는 게 먼저입니다.';
  }
  verdict.textContent = text;

  const avgBtn = $('peerAvgBtn');
  const recBtn = $('peerRecBtn');
  if (avgBtn) {
    avgBtn.hidden = false;
    avgBtn.onclick = () => setBudgetTo(Math.max(5, Math.round(avg)));
  }
  if (recBtn) {
    recBtn.hidden = !rec;
    if (rec) recBtn.onclick = () => setBudgetTo(Math.round(rec.low));
  }
  card.hidden = false;
}

function setBudgetTo(value) {
  state.budget = value;
  state.answers.budget = String(value);
  finishDiagnosis(true);
}

function renderTags() {
  const box = $('resultTags');
  box.innerHTML = '';
  [AGE_LABEL[state.answers.age], familyLabel(state.answers.family), `월 ${state.budget}만 원`]
    .filter(Boolean)
    .forEach((t) => {
      const s = document.createElement('span');
      s.className = 'tag';
      s.textContent = t;
      box.appendChild(s);
    });
}

function restart() {
  state.step = 0;
  state.answers = {};
  syncApplyLinks();
  state.done = false;
  lastResult = null;
  $('resultCard').hidden = true;
  $('quizCard').hidden = false;
  document.body.classList.remove('is-diagnosed');
  highlightPremium();
  renderPriority(null);
  if ($('shareFallback')) $('shareFallback').hidden = true;
  $('silsonNote').hidden = true;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch (e) {
    /* preview origin may block history updates */
  }
  highlightTable([]);
  highlightAge();
  renderQuestion();
  $('quizCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* ── 계산 ─────────────────────────────────────────────── */
function toArray(value) {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}

/* ── 실손 기준 보험료(2026년 공시·실적, 만 원) ───────────────
   세대·연령대를 '금감원 40대 기준 × 보험다모아 연령대 비율' 한 가지 기준으로 통일했다.
   · 40대 기준: 금융감독원 「2025년 실손의료보험 사업실적(잠정)」(2026-06-04, 보도 2026.6.4.)
     40대 남성·손해보험사 월 평균 보험료 — 1세대 6.6 / 2세대 4.9 / 3세대 3.1 / 4세대 2.2
   · 5세대(40대): 금융위원회 5세대 실손보험 출시 자료(2026-05-06) '4세대 대비 약 30% 저렴'
     → 2.2 × 0.7 = 1.54 (약 1.5). 1·2세대 대비로는 50% 이상 저렴.
   · 20·30·50·60대: 보험다모아 「연령대별 평균 보험료(1~4세대 실손의료보험)」의 세대별 연령대
     비율(해당 연령대 ÷ 40대)을 위 기준에 곱하고 소수 첫째 자리로 반올림했다.
     보험다모아 원자료(원/월, 20·30·40·50·60대): 1세대 29,284/44,453/70,527/116,095/160,139,
     2세대 19,381/28,810/42,546/66,562/92,539, 3세대 9,381/13,256/19,202/29,485/40,749,
     4세대(계약전환용) 7,587/10,566/15,336/24,269/34,171. 5세대는 4세대와 같은 연령대 비율을 쓴다.
   · 검증: 20~60대 모든 줄에서 1세대 > 2세대 > 3세대 > 4세대 > 5세대 순서가 유지된다.
     (이전 버전은 1~3세대를 보험다모아 평균, 4~5세대를 금융위 실손보험정보 중간값으로 섞어
     3세대가 4·5세대보다 싸게 나오는 역전이 있었다. 값을 고칠 때는 이 순서를 반드시 다시 확인한다.) */
const SILSON_PREMIUM = {
  '20': [2.7, 2.2, 1.5, 1.1, 0.8],
  '30': [4.2, 3.3, 2.1, 1.5, 1.1],
  '40': [6.6, 4.9, 3.1, 2.2, 1.5],
  '50': [10.9, 7.7, 4.8, 3.5, 2.4],
  '60': [15.0, 10.7, 6.6, 4.9, 3.4],
};

function silsonBase(ans) {
  const row = SILSON_PREMIUM[ans.age] || SILSON_PREMIUM['40'];
  const idx = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 }[ans.gen];
  const v = row[idx === undefined ? 3 : idx];
  return Math.round(v * 10) / 10;
}

function silsonLabel(ans) {
  return { 1: '1세대', 2: '2세대', 3: '3세대', 4: '4세대', 5: '5세대' }[ans.gen] || '4세대';
}

function compute(ans) {
  const ai = { '20': 0, '30': 1, '40': 2, '50': 3, '60': 4 }[ans.age] ?? 1;
  const w = {
    silson: 30 + (ai >= 4 ? 2 : 0),
    cancer: [14, 18, 23, 27, 25][ai],
    vascular: [8, 11, 16, 20, 16][ai],
    life: lifeWeight(ans.family),
    accident: 6,
    care: [0, 2, 8, 16, 24][ai],
  };

  const worries = toArray(ans.worry);
  const histories = toArray(ans.history);

  if (worries.includes('medical')) w.silson += 10;
  if (worries.includes('income')) {
    w.cancer += 6;
    w.vascular += 4;
  }
  if (worries.includes('family')) w.life += 10;
  if (worries.includes('care')) w.care += 8;

  if (histories.includes('cancer')) w.cancer += 8;
  if (histories.includes('cardio')) w.vascular += 8;

  const base = silsonBase(ans);
  const plan = planRows(ans, state.budget);
  const leftover = round1(plan.leftover || 0);

  const funded = plan.filter((r) => r.amount > 0);
  const rows = funded
    .map((r) => ({ key: r.key, amount: r.amount, pct: Math.round((r.amount / state.budget) * 100) }))
    .sort((a, b) => b.amount - a.amount);

  const type = pickType(ans, w);
  const top = funded[0];
  const second = funded[1];
  let summary = type.summary;
  if (top && second) {
    summary += ` 월 ${state.budget}만 원 기준으로는 ${CATS[top.key].name} ${formatAmount(top.amount)}, ${CATS[second.key].name} ${formatAmount(second.amount)} 순서로 넣는 구성이 무난합니다.`;
  } else if (top) {
    summary += ` 월 ${state.budget}만 원으로는 ${CATS[top.key].name} 하나를 제대로 유지하는 게 먼저입니다.`;
  }
  if (leftover > 0.1) {
    summary += ` 최소 가입 단위(월 1만 원 안팎)에 못 미치는 ${formatAmount(leftover)}은 억지로 나누지 않고 비워 뒀습니다.`;
  }

  const lifeRowOut = plan.find((r) => r.key === 'life');
  if (lifeRowOut && lifeRowOut.amount > 0) {
    summary += ` 사망보장은 1억 원 정기보험 요율(20년 만기·20년납)로 월 ${formatAmount(lifeRowOut.amount)}을 잡았습니다.`;
  }

  return { rows, plan, type, summary };
}

/* ── 나이대별 가입 순서와 목표 금액(만 원) ─────────────── */
/* 목표 금액은 2026년 공시·설계 견적 기준(30~40대 남, 20년납 90세만기 비갱신)의 월 보험료 수준을 만 원 단위로 잡은 값이다.
   암 3,000만 원 약 2.2만 원, 뇌혈관 1,000만 원 약 0.9만 원 + 허혈성심장 1,000만 원 약 0.6만 원. 실제 견적과는 다르다. */
const AGE_PLAN = {
  '20': [['silson', 0], ['accident', 1.0], ['cancer', 1.5], ['vascular', 1.0], ['life', 1.0]],
  '30': [['silson', 0], ['cancer', 2.2], ['vascular', 1.5], ['life', 2.0], ['accident', 1.0]],
  '40': [['silson', 0], ['cancer', 3.0], ['vascular', 2.0], ['life', 2.0], ['accident', 1.0], ['care', 1.5]],
  '50': [['silson', 0], ['cancer', 4.0], ['vascular', 4.0], ['care', 3.0], ['life', 2.0], ['accident', 1.5]],
  '60': [['silson', 0], ['cancer', 3.5], ['vascular', 3.5], ['care', 3.0], ['life', 1.5], ['accident', 1.5]],
};

/* ── 또래 평균·소득 권장 ───────────────────────────────
   또래 평균: 해빗팩토리 2025-08 무작위 추출, 개인 1인당 월 납입 보험료(만 원, 남성 기준).
   권장액: 소득 구간 하한을 월소득으로 보고 소득의 5~10%(보장성 보험 적정 비율)를 잡았다. */
const PEER_AVG = {
  '20': 8.3,
  '30': 13.6,
  '40': 20.6,
  '50': 26.4,
  '60': 30.7,
};
/* 소득 구간은 폭이 있으니 구간 중간값을 월소득으로 본다.
   2~5천 → 3,500만(월 292만), 5~7천 → 6,000만(월 500만), 7천~1억 → 8,500만(월 708만),
   1억 이상은 상한이 없어 1억 2천(월 1,000만)을 기준으로 잡았다. */
const SALARY_MONTHLY = { none: 0, '2000': 292, '5000': 500, '7000': 708, over: 1000 };

function recommendRange(salary) {
  const m = SALARY_MONTHLY[salary] || 0;
  if (!m) return null;
  return { low: round1(m * 0.05), high: round1(m * 0.1) };
}

/* 정기보험 요율 — 1억 원 · 20년 만기 · 20년납 · 순수보장형 · 표준체 · 월납 (만 원 단위, 2026년 공시 예시)
   30세 남 0.64~0.9 / 40세 남 1.32~1.8 / 50세 남 3.28~4.3 의 중간값을 쓴다. */
const TERM_RATE = { '20': 0.7, '30': 0.9, '40': 1.6, '50': 3.8, '60': 8.0 };

/* 연소득 구간별 보장 금액 배수 (기준 = 5천만 원 이하) */
const INCOME_SCALE = { none: 0.8, '2000': 0.8, '5000': 1.0, '7000': 1.2, over: 1.5 };

/* 항목별 최소 월 보험료 — 이보다 적게 배정하면 실제로 살 수 있는 상품이 없다 */
const MIN_PREMIUM = { cancer: 1.0, vascular: 0.8, life: 0.7, accident: 0.5, care: 1.0 };

const round1 = (v) => Math.round(v * 10) / 10;

/* 예산을 순서대로 채우고, 모자라면 뒤 항목은 0으로 둔다 */
function planRows(ans, budget) {
  const base = silsonBase(ans);
  const list = (AGE_PLAN[ans.age] || AGE_PLAN['40']).slice(1).map(([key, target]) => ({ key, target, held: false }));
  const hist = toArray(ans.history);
  const wry = toArray(ans.worry);
  const add = (k, d) => {
    const it = list.find((r) => r.key === k);
    if (it) it.target = Math.max(0, round1(it.target + d));
  };
  const toFront = (k) => {
    const i = list.findIndex((r) => r.key === k);
    if (i > 0) list.unshift(list.splice(i, 1)[0]);
  };

  if (hist.includes('cancer')) { add('cancer', 2); toFront('cancer'); }
  if (hist.includes('cardio')) { add('vascular', 2); toFront('vascular'); }
  if (wry.includes('income')) { add('cancer', 1); add('vascular', 1); }
  if (wry.includes('family')) add('life', 2);
  /* 간병·치매는 40대 후반부터 기본 설계에 넣는다. 20·30대는 치매 걱정을 직접 말했을 때만 더한다 */
  if (wry.includes('care')) {
    if (list.some((r) => r.key === 'care')) add('care', 2);
    else list.push({ key: 'care', target: 2.0, held: false });
  }

  /* 연소득이 높을수록 소득 단절(암·뇌심)과 사망보장에 필요한 금액이 커진다 */
  const inc = INCOME_SCALE[ans.salary];
  if (inc) {
    ['cancer', 'vascular', 'life'].forEach((k) => {
      const it = list.find((r) => r.key === k);
      if (it) it.target = Math.max(0, round1(it.target * inc));
    });
  }

  /* 사망보장은 1억 원 정기보험 요율로 계산하고, 자녀·가족 생계 걱정이 있으면 1.5억 기준으로 올린다 */
  const lifeRow = list.find((r) => r.key === 'life');
  if (lifeRow) {
    const need = wry.includes('family') || toArray(ans.family).includes('child') ? 1.5 : 1;
    const incScale = INCOME_SCALE[ans.salary] || 1;
    lifeRow.target = round1((TERM_RATE[ans.age] || 1.6) * need * incScale);
  }

  /* 암·뇌심은 진단비만이 아니라 치료비(수술·항암·방사선·약물, 통합치료비)를 함께 설계한다 */
  ['cancer', 'vascular'].forEach((k) => {
    const it = list.find((r) => r.key === k);
    if (!it || it.na) return;
    it.txRatio = TX_ADD[k] / (1 + TX_ADD[k]);
    it.target = round1(it.target * (1 + TX_ADD[k]));
  });

  /* 부양가족이 없으면(1인 가구) 사망보장은 설계 대상이 아니다 */
  const fam = toArray(ans.family);
  if (!fam.length || fam.includes('none')) {
    const it = list.find((r) => r.key === 'life');
    if (it && !it.held) { it.target = 0; it.na = true; }
  }

  const out = [];
  const silsonAmt = Math.min(base, budget);
  out.push({ key: 'silson', amount: round1(silsonAmt), target: base, partial: silsonAmt < base, held: false, na: false });
  let left = round1(budget - silsonAmt);
  list.forEach(({ key, target, held, na, txRatio }) => {
    if (held) { out.push({ key, amount: 0, target: 0, partial: false, held: true, na: false, txRatio }); return; }
    if (na) { out.push({ key, amount: 0, target: 0, partial: false, held: false, na: true, txRatio }); return; }
    if (left <= 0.1 || target <= 0) { out.push({ key, amount: 0, target, partial: false, held: false, na: false, txRatio }); return; }
    const amt = round1(Math.min(target, left));
    left = round1(left - amt);
    out.push({ key, amount: amt, target, partial: amt < target, held: false, na: false, txRatio });
  });
  /* 남은 예산은 저축으로 넘기지 않고, 이미 붙인 보장들의 금액을 비례해서 더 키운다 */
  if (left > 0.1) {
    const funded = out.filter((r) => r.amount > 0 && !r.na);
    const sum = funded.reduce((s, r) => s + r.amount, 0);
    if (funded.length && sum > 0) {
      let given = 0;
      funded.forEach((r, i) => {
        const share = i === funded.length - 1 ? round1(left - given) : round1((left * r.amount) / sum);
        r.amount = round1(r.amount + share);
        r.partial = false;
        given = round1(given + share);
      });
      left = 0;
    }
  }
  /* 최소 가입 단위보다 적게 붙은 항목은 빼고, 그 돈을 실제로 살 수 있는 항목에 다시 얹는다 */
  for (let pass = 0; pass < 3; pass += 1) {
    const thin = out.filter((r) => r.amount > 0 && !r.na && !r.held && r.amount < (MIN_PREMIUM[r.key] || 0));
    if (!thin.length) break;
    let free = 0;
    thin.forEach((r) => {
      free = round1(free + r.amount);
      r.amount = 0;
      r.partial = false;
    });
    const keep = out.filter((r) => r.amount > 0 && !r.na && !r.held);
    if (!keep.length) {
      left = round1(left + free);
      break;
    }
    const sum = keep.reduce((acc, r) => acc + r.amount, 0);
    let given = 0;
    keep.forEach((r, i) => {
      const share = i === keep.length - 1 ? round1(free - given) : round1((free * r.amount) / sum);
      r.amount = round1(r.amount + share);
      r.partial = false;
      given = round1(given + share);
    });
  }

  out.leftover = left;
  return out;
}

/* 가입 우선순위 표를 나이대 순서와 금액에 맞춰 다시 그린다 */
function renderPriority(plan) {
  const tbody = document.querySelector('.pri-table tbody');
  if (!tbody) return;
  const base = ['silson', 'cancer', 'vascular', 'life', 'accident', 'care'];
  const order = plan ? plan.map((r) => r.key).concat(base.filter((k) => !plan.some((r) => r.key === k))) : base;
  const rows = new Map([...tbody.querySelectorAll('tr[data-cat]')].map((tr) => [tr.dataset.cat, tr]));

  order.forEach((key) => {
    const tr = rows.get(key);
    if (!tr) return;
    const detail = tr.nextElementSibling && tr.nextElementSibling.classList.contains('detail-row') ? tr.nextElementSibling : null;
    tbody.appendChild(tr);
    if (detail) tbody.appendChild(detail);
  });

  let rankNo = 0;
  order.forEach((key) => {
    const tr = rows.get(key);
    if (!tr) return;
    const detail = tr.nextElementSibling && tr.nextElementSibling.classList.contains('detail-row') ? tr.nextElementSibling : null;
    const item = plan ? plan.find((r) => r.key === key) : null;
    /* 1인 가구·20·30대 간병처럼 설계 대상이 아닌 항목은 표에서 통째로 뺀다 */
    if (plan && !item) {
      tr.hidden = true;
      if (detail) detail.hidden = true;
      return;
    }
    if (item && item.na) {
      tr.hidden = true;
      if (detail) detail.hidden = true;
      return;
    }
    tr.hidden = false;
    rankNo += 1;
    const rank = tr.querySelector('.rank');
    if (rank) rank.textContent = String(rankNo);
    const cell = ensureAmtCell(tr);
    if (!item) {
      cell.textContent = '—';
      cell.classList.remove('is-funded', 'is-out');
      if (rank) rank.textContent = String(rankNo);
      return;
    }
    if (item.held) {
      cell.textContent = '이미 가입';
      cell.classList.add('is-out');
      cell.classList.remove('is-funded');
      return;
    }
    if (item.amount > 0) {
      if (item.txRatio) {
        const dx = round1(item.amount * (1 - item.txRatio));
        const tx = round1(item.amount - dx);
        cell.innerHTML = `${formatAmount(item.amount)}${item.partial ? ' (일부)' : ''}<span class="amt-split">진단 ${formatAmount(dx)} · 치료 ${formatAmount(tx)}</span>`;
      } else {
        cell.textContent = `${formatAmount(item.amount)}${item.partial ? ' (일부)' : ''}`;
      }
      cell.classList.add('is-funded');
      cell.classList.remove('is-out');
    } else {
      cell.textContent = '예산 밖';
      cell.classList.add('is-out');
      cell.classList.remove('is-funded');
    }
  });
}

function ensureAmtCell(tr) {
  let cell = tr.querySelector('.cell-amt');
  if (!cell) {
    cell = document.createElement('td');
    cell.className = 'cell-amt num';
    cell.setAttribute('data-label', '월 배분');
    tr.appendChild(cell);
    const detail = tr.nextElementSibling;
    if (detail && detail.classList.contains('detail-row')) {
      const td = detail.querySelector('td');
      if (td) td.setAttribute('colspan', '6');
    }
  }
  return cell;
}

function normalize(weights) {
  const keys = ORDER.filter((k) => weights[k] > 0);
  const total = keys.reduce((s, k) => s + weights[k], 0);
  const raw = keys.map((k) => {
    const p = (weights[k] / total) * 100;
    return { key: k, n: Math.floor(p), rem: p - Math.floor(p) };
  });
  let diff = 100 - raw.reduce((s, r) => s + r.n, 0);
  [...raw]
    .sort((a, b) => b.rem - a.rem)
    .forEach((r, i) => {
      if (i < diff) r.n += 1;
    });
  return raw.map((r) => ({ key: r.key, pct: r.n })).sort((a, b) => b.pct - a.pct);
}

function pickType(ans, w) {
  const worries = toArray(ans.worry);
  const histories = toArray(ans.history);
  if (familyHas(ans.family, 'child') && (worries.includes('family') || w.life >= 22)) {
    return {
      id: 'family',
      title: '가족 보호 우선형',
      sub: '남은 가족의 생활을 지키는 데 무게를 두는 유형입니다.',
      summary:
        '부양가족이 있다면 사망보장과 소득 보전이 먼저입니다. 보장은 싸게, 기간은 필요한 만큼만 설계하는 것이 핵심입니다.',
    };
  }
  if (worries.includes('income') || histories.includes('cancer') || histories.includes('cardio')) {
    return {
      id: 'critical',
      title: '중대질병 집중형',
      sub: '치료비와 소득 공백을 동시에 막는 유형입니다.',
      summary:
        '암·뇌·심장은 치료 기간이 길고 그동안 소득이 끊깁니다. 실손 위에 진단비를 두껍게 얹는 구성이 효율적입니다.',
    };
  }
  if (worries.includes('care') || Number(ans.age) >= 50) {
    return {
      id: 'later',
      title: '노후 대비형',
      sub: '긴 돌봄과 노후 현금 흐름을 준비하는 유형입니다.',
      summary:
        '나이가 들수록 간병 기간은 길어지고 보험료는 비싸집니다. 큰 보장보다 오래 유지할 수 있는 규모로 시작하는 편이 낫습니다.',
    };
  }
  if (Number(ans.age) <= 20 || Number(ans.budget) <= 10) {
    return {
      id: 'lean',
      title: '기본 보장 실속형',
      sub: '적은 예산으로 큰 손실부터 막는 유형입니다.',
      summary:
        '예산이 빠듯할수록 실손 하나를 제대로 유지하는 것이 가장 효율적입니다. 나머지는 소득이 늘 때 순서대로 붙이면 됩니다.',
    };
  }
  return {
    id: 'balanced',
    title: '균형 설계형',
    sub: '기본 보장을 고르게 채우는 유형입니다.',
    summary:
      '실손을 중심으로 암·뇌·심장을 같은 무게로 두는 구성이 무난합니다. 특별한 가족력이 없다면 이 순서를 유지하세요.',
  };
}

/* ── 차트 ─────────────────────────────────────────────── */
function defaultRows(budget = state.budget) {
  return normalize({
    silson: 30,
    cancer: 23,
    vascular: 16,
    life: 18,
    accident: 6,
    care: 8,
  }).map((r) => ({ ...r, amount: (budget * r.pct) / 100 }));
}

function renderChart(rows) {
  const R = 78;
  const C = 2 * Math.PI * R;
  const gap = 2.5;
  const group = $('donutSegments');
  group.innerHTML = '';
  let offset = 0;

  rows.forEach((row) => {
    const len = (row.pct / 100) * C;
    const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    circle.setAttribute('cx', '100');
    circle.setAttribute('cy', '100');
    circle.setAttribute('r', String(R));
    circle.setAttribute('stroke', CATS[row.key].color);
    circle.setAttribute('stroke-dasharray', `${Math.max(len - gap, 0.5)} ${C - Math.max(len - gap, 0.5)}`);
    circle.setAttribute('stroke-dashoffset', String(-offset));
    group.appendChild(circle);
    offset += len;
  });

  const top = rows[0];
  $('donutPct').textContent = `${top.pct}%`;
  $('donutCap').textContent = CATS[top.key].short;
  $('topName').textContent = CATS[top.key].name;
  $('topAmt').textContent = `${formatAmount(top.amount)} / 월`;

  const legend = $('legend');
  legend.innerHTML = '';
  rows.forEach((row) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="swatch" style="background:${CATS[row.key].color}"></span>
      <span class="legend-name">${CATS[row.key].name}</span>
      <span class="legend-pct num">${row.pct}%</span>
      <span class="legend-amt num">${formatAmount(row.amount)}</span>`;
    legend.appendChild(li);
  });

  $('budgetValue').textContent = `${state.budget}만 원`;
  $('chartNote').textContent = state.done
    ? `진단 결과를 반영했습니다 · ${AGE_LABEL[state.answers.age] ?? ''} · ${familyLabel(state.answers.family)} · 월 ${state.budget}만 원 기준 · 실손은 ${silsonLabel(state.answers)} 평균 ${formatAmount(silsonBase(state.answers))}을 먼저 확보하고 남은 예산을 나눕니다`
    : state.answers.age
      ? `${AGE_LABEL[state.answers.age] ?? ''} 기준 미리 계산입니다 · 월 ${state.budget}만 원 · 실손은 ${silsonLabel(partialAnswers())} 평균 ${formatAmount(silsonBase(partialAnswers()))}을 먼저 확보한 뒤 남은 예산을 나눕니다`
      : `진단 전에는 30~40대 직장인, 월 ${state.budget}만 원 기준 예시를 보여줍니다. 위에서 진단을 마치면 고객 조건에 맞게 다시 계산됩니다.`;
}

function formatAmount(v) {
  const rounded = Math.round(v * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}만 원` : `${rounded.toFixed(1)}만 원`;
}

/* ── 링크 공유 ────────────────────────────────────────── */
function buildParams() {
  const a = state.answers;
  return new URLSearchParams({
    age: a.age ?? '',
    fam: toArray(a.family).join(','),
    inc: a.salary ?? '',
    b: String(state.budget),
    h: toArray(a.history).join(','),
    gen: a.gen ?? '',
    w: toArray(a.worry).join(','),
  });
}

function syncHash() {
  try {
    history.replaceState(null, '', '#' + buildParams().toString());
  } catch (e) {
    /* preview origin may block history updates */
  }
}

function restoreFromHash() {
  const raw = location.hash.replace(/^#/, '');
  if (!raw) return false;
  const p = new URLSearchParams(raw);
  const keys = { age: 'age', family: 'fam', salary: 'inc', budget: 'b', history: 'h', gen: 'gen', worry: 'w' };
  const ans = {};
  QUESTIONS.forEach((q) => {
    const value = p.get(keys[q.id]) || '';
    if (q.multi) {
      const list = [...new Set(value.split(',').filter(Boolean))];
      ans[q.id] = list.length ? list : null;
    } else {
      ans[q.id] = value || null;
    }
  });
  const valid = QUESTIONS.every((q) => {
    const value = ans[q.id];
    if (q.multi) {
      if (!Array.isArray(value) || value.length === 0) return false;
      if (!value.every((v) => q.options.some((o) => o.v === v))) return false;
      return !(value.length > 1 && value.some((v) => (q.exclusive || []).includes(v)));
    }
    return q.options.some((o) => o.v === value);
  });
  if (!valid) return false;
  state.answers = ans;
  state.budget = Number(ans.budget) || 30;
  finishDiagnosis(true);
  return true;
}

async function shareResult() {
  const url = `${location.href.split('#')[0]}#${buildParams().toString()}`;
  const input = $('shareInput');
  input.value = url;
  $('shareFallback').hidden = false;
  let copied = false;
  try {
    await navigator.clipboard.writeText(url);
    copied = true;
  } catch (e) {
    copied = false;
  }
  $('shareLabel').textContent = copied
    ? '링크를 복사했습니다. 붙여넣기 해서 보내세요.'
    : '자동 복사가 안 되면 아래 링크를 직접 선택해 복사하세요.';
  input.focus();
  input.select();
}

/* ── 예산 칩 ──────────────────────────────────────────── */
const BUDGETS = [5, 10, 15, 20, 30, 40, 50];

function buildBudgetChips() {
  const box = $('budgetChips');
  box.innerHTML = '';
  BUDGETS.forEach((b) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip num';
    btn.textContent = `${b}만`;
    btn.setAttribute('aria-pressed', state.budget === b ? 'true' : 'false');
    btn.setAttribute('aria-label', `월 보험료 ${b}만 원`);
    btn.addEventListener('click', () => {
      if (state.done) {
        /* 진단 후에는 그래프·우선순위 표·또래 비교·진단 요약·신청 링크를 한 번에 다시 그린다 */
        setBudgetTo(b);
        return;
      }
      state.budget = b;
      state.answers.budget = b;
      syncBudgetChips();
      syncApplyLinks();
      refreshChart();
    });
    box.appendChild(btn);
  });
}

function syncBudgetChips() {
  [...$('budgetChips').children].forEach((btn, i) => {
    btn.setAttribute('aria-pressed', state.budget === BUDGETS[i] ? 'true' : 'false');
  });
}

function familyHas(value, key) {
  const arr = Array.isArray(value) ? value : value ? [value] : [];
  return arr.includes(key);
}

function lifeWeight(value) {
  const arr = Array.isArray(value) ? value : value ? [value] : [];
  if (arr.includes('none')) return 0;
  let w = 0;
  if (arr.includes('spouse')) w += 8;
  if (arr.includes('child')) w += 18;
  if (arr.includes('parent')) w += 10;
  return Math.min(w, 26);
}

/* ── 나이대 강조 ──────────────────────────────────────── */
function highlightAge() {
  document.querySelectorAll('.age-item').forEach((el) => {
    el.classList.remove('is-now');
    el.removeAttribute('aria-current');
  });
  const el = document.querySelector(`.age-item[data-age="${state.answers.age}"]`);
  if (el) {
    el.classList.add('is-now');
    el.setAttribute('aria-current', 'true');
  }
}

/* ── 표 강조 ──────────────────────────────────────────── */
function highlightTable(keys) {
  document.querySelectorAll('.pri-table tbody tr').forEach((tr) => {
    tr.classList.toggle('is-pick', keys.includes(tr.dataset.cat));
  });
}

/* ── 초기화 ───────────────────────────────────────────── */
$('backBtn').addEventListener('click', () => {
  if (state.step > 0) {
    state.step -= 1;
    renderQuestion();
  }
});

document.querySelector('#restartBtn').addEventListener('click', restart);
$('nextBtn').addEventListener('click', advance);

buildBudgetChips();
ensureAmtHeader();
const restored = restoreFromHash();
renderQuestion();
if (!restored) {
  renderChart(defaultRows());
}

/* 세대별 기준 표(row)와 나이대 가이드에서 연령·실손 세대 바로 선택 */
document.querySelectorAll('.premium-table tbody tr[data-band]').forEach((tr) => {
  tr.tabIndex = 0;
  tr.addEventListener('click', (ev) => {
    const td = ev.target.closest('td');
    if (td) {
      const idx = [...tr.querySelectorAll('td')].indexOf(td);
      if (idx >= 0 && idx < 5) state.answers.gen = String(idx + 1);
    }
    selectAge(tr.dataset.band);
  });
  tr.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    selectAge(tr.dataset.band);
  });
});

document.querySelectorAll('.age-item[data-age]').forEach((item) => {
  item.tabIndex = 0;
  item.addEventListener('click', () => selectAge(item.dataset.age));
  item.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    ev.preventDefault();
    selectAge(item.dataset.age);
  });
});

document.querySelectorAll('.row-toggle').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.getAttribute('aria-controls'));
    if (!target) return;
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    btn.textContent = open ? '자세히' : '접기';
    target.hidden = open;
  });
});

const shareBtnEl = $('shareBtn');
if (shareBtnEl) shareBtnEl.addEventListener('click', shareResult);

window.addEventListener('hashchange', () => {
  if (!restoreFromHash() && !location.hash) {
    restart();
  }
});

function highlightPremium() {
  const age = state.answers.age;
  document.querySelectorAll('.premium-table tbody tr').forEach((tr) => {
    tr.classList.toggle('is-active', Boolean(age) && tr.dataset.band === age);
  });
  /* 정기보험 표에서도 지금 고른 나이 줄을 짚어 준다 */
  document.querySelectorAll('.term-table tbody tr').forEach((tr) => {
    tr.classList.toggle('is-active', Boolean(age) && tr.dataset.band === age);
  });
  const pick = $('premiumPick');
  if (!pick) return;
  const tr = age ? document.querySelector(`.premium-table tbody tr[data-band="${age}"]`) : null;
  if (!tr) { pick.hidden = true; pick.textContent = ''; return; }
  const cells = [...tr.querySelectorAll('td')].map((td) => td.textContent.trim());
  const gen4 = cells[3];
  const gen5 = cells[4] || (Number(cells[3]) * 0.7).toFixed(1);
  const ageLabel = tr.querySelector('th').textContent.trim();
  pick.hidden = false;
  pick.textContent = `${ageLabel} 기준 — 4세대 ${gen4}만 원, 5세대 ${gen5}만 원 수준입니다.`;
}


function ensureAmtHeader() {
  const head = document.querySelector('.pri-table thead tr');
  if (!head || head.querySelector('.cell-amt-head')) return;
  const th = document.createElement('th');
  th.scope = 'col';
  th.className = 'cell-amt-head';
  th.textContent = '월 배분'.replace('분', '분');
  th.textContent = '월 배분';
  head.appendChild(th);
}

/* 하단 신청 버튼도 진단 답변을 채운 링크로 */
if (document.readyState !== "loading") syncApplyLinks();
else document.addEventListener("DOMContentLoaded", syncApplyLinks);
