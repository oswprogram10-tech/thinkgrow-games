// Word sets of word_match, one per grade band, and the pure helpers that pick a game's pairs.
// A plain JS module: the game sandbox blocks JSON imports. No DOM, no SDK, so `node --test` can check it.
//
// Rules for the words (a test checks the first two):
// - A definition never contains its own term, so a pair cannot be found by spotting the same word.
// - Terms are at most 10 characters and definitions at most 30, so a card stays short on a phone.
// - Definitions are noun phrases (…것, …곳, …현상, …수), in words the grade band reads.
// The sets are a first draft: teachers should review them before wide use.

export const WORD_SETS = Object.freeze([
  {
    id: 'g12',
    label: '1~2학년',
    pairs: [
      { term: '봄', def: '새싹이 돋고 꽃이 피는 계절' },
      { term: '여름', def: '날씨가 가장 더운 계절' },
      { term: '가을', def: '곡식이 익고 나뭇잎이 물드는 계절' },
      { term: '겨울', def: '날씨가 가장 추운 계절' },
      { term: '이웃', def: '우리 집 가까이에 사는 사람들' },
      { term: '약속', def: '앞으로 할 일을 남과 미리 정한 것' },
      { term: '인사', def: '만나거나 헤어질 때 하는 예절 바른 말과 몸짓' },
      { term: '시계', def: '몇 시 몇 분인지 알려 주는 물건' },
      { term: '우체국', def: '편지나 소포를 부치는 곳' },
      { term: '소방관', def: '불을 끄고 위험에 빠진 사람을 구하는 사람' },
    ],
  },
  {
    id: 'g34',
    label: '3~4학년',
    pairs: [
      { term: '자석', def: '철로 된 물체를 끌어당기는 물체' },
      { term: '증발', def: '물이 표면에서 수증기로 바뀌어 날아가는 현상' },
      { term: '응결', def: '수증기가 차가운 물체에 닿아 물방울로 맺히는 현상' },
      { term: '화석', def: '옛날 생물의 몸이나 흔적이 돌 속에 남은 것' },
      { term: '단위분수', def: '1/2, 1/3처럼 분자가 1인 수' },
      { term: '지름', def: '원의 중심을 지나 원 위의 두 점을 이은 선분' },
      { term: '축척', def: '실제 거리를 지도에 줄여서 나타낸 정도' },
      { term: '방위', def: '동, 서, 남, 북처럼 방향을 나타내는 말' },
      { term: '촌락', def: '농사나 고기잡이를 주로 하며 사는 마을' },
      { term: '문화유산', def: '조상이 남긴 것 가운데 물려줄 가치가 있는 것' },
    ],
  },
  {
    id: 'g56',
    label: '5~6학년',
    pairs: [
      { term: '볼록 렌즈', def: '가운데가 가장자리보다 두꺼운 투명한 물체' },
      { term: '초점', def: '볼록 렌즈를 지난 빛이 모이는 곳' },
      { term: '광합성', def: '식물이 빛을 받아 스스로 양분을 만드는 일' },
      { term: '증산 작용', def: '잎의 기공을 통해 물이 수증기로 빠져나가는 일' },
      { term: '용해', def: '설탕이 물에 녹듯이 고르게 섞이는 현상' },
      { term: '약수', def: '어떤 수를 나누어떨어지게 하는 수' },
      { term: '평균', def: '자료의 값을 모두 더해 자료의 수로 나눈 값' },
      { term: '비율', def: '기준량에 대한 비교하는 양의 크기' },
      { term: '인권', def: '사람이라면 누구나 태어날 때부터 가지는 기본 권리' },
      { term: '재활용', def: '버린 물건을 고치거나 가공해 다시 쓰는 일' },
    ],
  },
].map((set) => Object.freeze({ ...set, pairs: Object.freeze(set.pairs.map((p) => Object.freeze({ ...p }))) })));

export const DEFAULT_SET_ID = 'g34';
export const DEFAULT_PAIR_COUNT = 6;
export const MIN_PAIR_COUNT = 3;
export const MAX_PAIR_COUNT = 8;

const GRADE_TO_SET = { 1: 'g12', 2: 'g12', 3: 'g34', 4: 'g34', 5: 'g56', 6: 'g56' };

/**
 * The teacher's settings from the start info `config`, checked. Unknown or bad values fall back to the defaults.
 *   config.set   'g12' | 'g34' | 'g56'          word set (wins over grade)
 *   config.grade 1..6                           picks the set of that grade band
 *   config.pairs 3..8 (default 6)               pairs per game
 */
export function readConfig(config) {
  const c = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
  let setId = DEFAULT_SET_ID;
  if (typeof c.set === 'string' && WORD_SETS.some((s) => s.id === c.set)) setId = c.set;
  else if (Number.isInteger(c.grade) && GRADE_TO_SET[c.grade]) setId = GRADE_TO_SET[c.grade];
  const set = WORD_SETS.find((s) => s.id === setId);
  let pairCount = DEFAULT_PAIR_COUNT;
  if (Number.isInteger(c.pairs)) pairCount = Math.min(MAX_PAIR_COUNT, Math.max(MIN_PAIR_COUNT, c.pairs));
  return { set, pairCount: Math.min(pairCount, set.pairs.length) };
}

/** A shuffled copy (Fisher–Yates). `random` returns a number in [0, 1). */
export function shuffle(items, random = Math.random) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `count` different pairs of `set`, picked at random for one game. */
export function pickPairs(set, count, random = Math.random) {
  return shuffle(set.pairs, random).slice(0, count);
}
