// fraction_blitz: 30 seconds of fraction multiplication. Runs inside the ThinkGrow shell (SDK) or alone as practice.
import * as sdk from './thinkgrow-game-sdk.js';
import { ANSWER_DELAY_MS, TOTAL_TIME_SEC, buildResult, gainFor } from './result.js';
import { DEFAULT_LEVEL, makeQuestion, parts, sameValue, speak, text } from './fractions.js';

const TOTAL_TIME = TOTAL_TIME_SEC;
const $ = (id) => document.getElementById(id);

// 게임 상태
let score = 0;
let combo = 0;
let correctCount = 0;
let answeredCount = 0;
let timeLeft = TOTAL_TIME;
let timerInterval = null;
let nextTimer = null;
let current = null; // { key, left, right, answer, choices }
let level = DEFAULT_LEVEL;
let playing = false;
let startedAt = null; // performance.now() at the start of the current run
let endedAt = null;

// 셸 연결 상태
let inShell = false; // ready() succeeded
let practice = false; // this run is practice only: nothing is sent
let resultSent = false;
let sending = false;
let exited = false;
let teacherEnded = false;

const canReport = () => inShell && !practice && !exited;
const mustSend = () => inShell && !practice && !resultSent;

function setNotice(text) { $('notice').textContent = text; }

function startGame() {
  if (exited || teacherEnded) return;
  if (inShell && resultSent) {
    practice = true; // the result of this session is already sent: further runs are practice
    setNotice('결과를 이미 보냈어요. 이번 도전은 연습이라 결과를 보내지 않아요.');
  }
  score = 0;
  combo = 0;
  correctCount = 0;
  answeredCount = 0;
  timeLeft = TOTAL_TIME;
  playing = true;
  startedAt = performance.now();
  endedAt = null;
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'none';
  $('scoreDisplay').innerText = `${score}점`;
  $('comboTag').innerText = '';
  $('timerBar').style.width = '100%';

  if (canReport()) sdk.reportProgress(0).catch(() => {});

  nextQuestion();

  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    timeLeft--;
    $('timerBar').style.width = `${(timeLeft / TOTAL_TIME) * 100}%`;
    if (canReport()) sdk.reportProgress(Math.min(1, (TOTAL_TIME - timeLeft) / TOTAL_TIME)).catch(() => {});
    if (timeLeft <= 0) endGame();
  }, 1000);
}

/** A fraction drawn as in the textbook: whole number, stacked fraction, or both (mixed number). */
function fractionNode(f) {
  const p = parts(f);
  const wrap = document.createElement('span');
  wrap.className = 'num';
  if (p.whole || p.n === 0) {
    const w = document.createElement('span');
    w.className = 'whole';
    w.textContent = String(p.whole);
    wrap.appendChild(w);
  }
  if (p.n) {
    const box = document.createElement('span');
    box.className = 'frac';
    const top = document.createElement('span');
    top.className = 'frac-top';
    top.textContent = String(p.n);
    const bot = document.createElement('span');
    bot.className = 'frac-bot';
    bot.textContent = String(p.d);
    box.append(top, bot);
    wrap.appendChild(box);
  }
  return wrap;
}

function symbol(value) {
  const s = document.createElement('span');
  s.textContent = value;
  return s;
}

function nextQuestion() {
  current = makeQuestion(level, Math.random, current?.key ?? null);
  const expr = $('mathExpr');
  expr.replaceChildren(fractionNode(current.left), symbol('×'), fractionNode(current.right), symbol('='), symbol('?'));
  expr.setAttribute('aria-label', `${speak(current.left)} 곱하기 ${speak(current.right)}, 계산 결과는?`);

  const grid = $('choicesGrid');
  grid.replaceChildren(...current.choices.map((value) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', speak(value));
    btn.appendChild(fractionNode(value));
    btn.addEventListener('click', () => selectAnswer(value, btn));
    return btn;
  }));
}

function selectAnswer(ans, btn) {
  // An answer at or after the 30 s mark (before the timer tick ends the run) does not count:
  // result.js relies on this when it computes the maximum score.
  if (!playing || performance.now() - startedAt >= TOTAL_TIME * 1000) return;
  document.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });

  answeredCount++;
  if (sameValue(ans, current.answer)) {
    btn.classList.add('correct');
    combo++;
    const gain = gainFor(combo);
    score += gain;
    correctCount++;
    $('comboTag').innerText = `🔥 ${combo} 콤보 달성! (+${gain}점)`;
  } else {
    btn.classList.add('wrong');
    combo = 0;
    $('comboTag').innerText = `오답! (정답: ${text(current.answer)})`;
  }
  $('scoreDisplay').innerText = `${score}점`;

  if (nextTimer) clearTimeout(nextTimer);
  nextTimer = setTimeout(() => {
    nextTimer = null;
    if (playing && timeLeft > 0) nextQuestion();
  }, ANSWER_DELAY_MS);
}

function stopRun() {
  playing = false;
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  if (startedAt !== null && endedAt === null) endedAt = performance.now();
}

function currentResult() {
  const durationMs = startedAt === null ? 0 : (endedAt ?? performance.now()) - startedAt;
  return buildResult({ score, correct: correctCount, total: answeredCount, durationMs });
}

function setStatus(text, fail = false) {
  const el = $('sendStatus');
  el.textContent = text;
  el.classList.toggle('fail', fail);
}

function refreshEndButtons() {
  // In the shell, until the result is delivered the only way forward is to send it again.
  $('resendBtn').hidden = !(mustSend() && !sending);
  $('retryBtn').hidden = mustSend() || exited;
}

/** Send the result once per run. Returns true when the shell has it (or when nothing is to be sent). */
async function deliver() {
  if (!mustSend()) return true;
  if (sending) return false;
  sending = true;
  setStatus('결과를 보내는 중…');
  refreshEndButtons();
  try {
    await sdk.submitResult(currentResult());
    resultSent = true;
  } catch (err) {
    if (err && err.code === 'ALREADY_SUBMITTED') {
      resultSent = true;
    } else {
      setStatus(`결과를 보내지 못했습니다 (${(err && err.code) || '오류'}). 다시 보내 주세요.`, true);
      sdk.reportError(err, 'result').catch(() => {});
    }
  } finally {
    sending = false;
  }
  if (resultSent) setStatus('결과를 보냈습니다.');
  refreshEndButtons();
  return resultSent;
}

function showEnd() {
  $('finalScoreText').innerText = `${score}점`;
  $('finalDescText').innerText = practice ? '연습 기록이에요.' : `${answeredCount}문제 중 ${correctCount}문제를 맞혔어요.`;
  if (!inShell) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 도전은 연습이라 결과를 보내지 않아요.');
  else setStatus('');
  $('endScreen').style.display = 'flex';
  refreshEndButtons();
}

async function endGame() {
  stopRun();
  showEnd();
  await deliver();
}

async function onExitClick() {
  if (exited || teacherEnded) return;
  if (playing) {
    await endGame();
  } else if (mustSend()) {
    // Not started yet (score 0) or the earlier send failed: send what there is.
    showEnd();
    await deliver();
  }
  if (mustSend()) return; // not delivered: the player can send it again
  exited = true;
  document.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  if (inShell) sdk.exit('completed');
}

function onTeacherEnd() {
  teacherEnded = true;
  stopRun();
  document.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  setNotice('선생님이 게임을 끝냈습니다');
}

async function connect() {
  if (window.parent === window) return; // opened alone: practice mode
  try {
    const info = await sdk.ready();
    inShell = true;
    $('playerNameTag').innerText = `참가자: ${info.alias}`;
    $('hud').hidden = false;
    sdk.onEnd(onTeacherEnd);
  } catch {
    inShell = false; // no shell answered: practice mode
  }
}

$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', deliver);
$('exitBtn').addEventListener('click', onExitClick);

$('playerNameTag').innerText = '참가자: 연습';
nextQuestion();
connect().finally(() => { $('startBtn').disabled = false; });
