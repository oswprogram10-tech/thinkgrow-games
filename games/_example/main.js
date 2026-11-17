// Example game: five sums. Shows every SDK call a game normally needs.
// The packager puts thinkgrow-game-sdk.js next to index.html.
import * as sdk from './thinkgrow-game-sdk.js';

// Synthetic questions: [a, b, wrong1, wrong2]
const QUESTIONS = [[2, 3, 4, 6], [4, 5, 8, 10], [7, 1, 9, 6], [6, 6, 11, 13], [3, 8, 10, 12]];
const POINTS = 20;

const $ = (id) => document.getElementById(id);
let game = { index: 0, score: 0, correct: 0 };
let startedAt = 0;
let paused = false;
let over = false;

function setPhase(phase) { document.body.dataset.phase = phase; }

function render() {
  const q = QUESTIONS[game.index];
  $('question').textContent = `${q[0]} + ${q[1]} = ?`;
  const options = [q[0] + q[1], q[2], q[3]].sort((x, y) => ((x * 7) % 5) - ((y * 7) % 5));
  $('choices').replaceChildren(...options.map((value) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(value);
    b.dataset.answer = String(value);
    b.disabled = paused || over;
    b.addEventListener('click', () => answer(value));
    return b;
  }));
  $('score').textContent = `${game.index + 1} / ${QUESTIONS.length} 문제 · 점수 ${game.score}`;
}

async function answer(value) {
  if (paused || over) return;
  const q = QUESTIONS[game.index];
  if (value === q[0] + q[1]) { game.score += POINTS; game.correct += 1; }
  game.index += 1;
  // Progress and resume state are best-effort: the game keeps going if they fail.
  sdk.reportProgress(game.index / QUESTIONS.length, `q${game.index}`).catch(() => {});
  sdk.saveState({ ...game }).catch(() => {});
  if (game.index < QUESTIONS.length) { render(); return; }
  await finish();
}

async function finish() {
  over = true;
  $('quiz').hidden = true;
  setPhase('submitting');
  try {
    await sdk.submitResult({
      score: game.score, maxScore: POINTS * QUESTIONS.length,
      correct: game.correct, total: QUESTIONS.length,
      durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
    });
    $('hello').textContent = `끝! ${game.correct}개 맞혔어요. 결과를 보냈습니다.`;
    setPhase('submitted');
  } catch (err) {
    $('hello').textContent = `결과를 보내지 못했습니다 (${err.code}).`;
    sdk.reportError(err, 'finish').catch(() => {});
    setPhase('submit-failed');
  }
  $('exit').hidden = false;
}

let phaseBeforePause = 'ready';
function setPaused(value) {
  if (value === paused) return;
  paused = value;
  $('notice').textContent = value ? '선생님이 잠시 멈췄어요.' : '';
  document.querySelectorAll('#choices button').forEach((b) => { b.disabled = value || over; });
  if (value) { phaseBeforePause = document.body.dataset.phase; setPhase('paused'); }
  else setPhase(phaseBeforePause);
}

async function main() {
  const info = await sdk.ready();
  $('hello').textContent = `${info.alias}님, 준비되면 시작을 누르세요. (${info.mode})`;
  const saved = await sdk.loadState();
  if (saved && Number.isInteger(saved.index) && saved.index < QUESTIONS.length) {
    game = { index: saved.index, score: saved.score | 0, correct: saved.correct | 0 };
    $('notice').textContent = `${game.index}번 문제까지 푼 기록에서 이어 합니다.`;
  }
  sdk.onPause(() => setPaused(true));
  sdk.onResume(() => setPaused(false));
  sdk.onEnd(() => {
    over = true;
    $('notice').textContent = '선생님이 게임을 끝냈어요.';
    document.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    setPhase('ended');
  });
  $('start').disabled = false;
  setPhase('ready');
}

$('start').addEventListener('click', () => {
  $('start').hidden = true;
  $('quiz').hidden = false;
  startedAt = performance.now();
  setPhase('playing');
  render();
});
$('exit').addEventListener('click', () => {
  sdk.exit('completed');
  $('exit').disabled = true;
  setPhase('exited');
});

main().catch((err) => {
  $('hello').textContent = `셸에 연결하지 못했습니다 (${err.code || err.message}).`;
  setPhase('no-shell');
});
