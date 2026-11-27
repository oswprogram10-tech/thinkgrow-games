// fraction_blitz: a timed run of fraction multiplication. Runs inside the ThinkGrow shell (SDK) or alone as practice.
import * as sdk from './thinkgrow-game-sdk.js';
import { RIGHT_DELAY_MS, THINK_MS, TOTAL_TIME_SEC, WRONG_DELAY_MS, buildResult, gainFor, runSeconds } from './result.js';
import { DEFAULT_LEVEL, LEVELS, explain, makeQuestion, parts, sameValue, speak, text } from './fractions.js';

const $ = (id) => document.getElementById(id);
const TICK_MS = 100;
const REVIEW_MAX = 5; // wrong answers listed on the end screen

// 게임 상태
let seconds = TOTAL_TIME_SEC; // length of a run
let level = DEFAULT_LEVEL;
let score = 0;
let combo = 0;
let correctCount = 0;
let answeredCount = 0;
let mistakes = []; // { left, right, answer, chosen }
let current = null; // { key, left, right, answer, choices }
let questionNo = 0; // picks the colour pair: card and page colours change with every question
const PALETTES = 4; // [data-palette] rules in index.html
let playing = false;
let phase = 'idle'; // think (choices locked) | answer | feedback
let enableAt = 0; // play time when the choices unlock
let nextAt = 0; // play time of the next question
let lastSecond = -1;
let ticker = null;

// Play clock: performance.now() minus pauses. Every rule (unlock, next question, end) reads it.
let startedAt = null;
let endedPlayMs = null;
let paused = false;
let pausedAt = 0;
let pausedTotal = 0;
const playMs = () => {
  if (startedAt === null) return 0;
  if (endedPlayMs !== null) return endedPlayMs;
  return (paused ? pausedAt : performance.now()) - startedAt - pausedTotal;
};

// 셸 연결 상태
let inShell = false; // ready() succeeded
let mode = 'practice'; // start info mode: only 'play' (a student run) is recorded
let practice = false; // this run is practice only: nothing is sent
let resultSent = false;
let resultDue = false; // a run in a recorded session ended (time up or 게임 끝내기): its result must reach the shell
let sending = false;
let exitWanted = false; // 게임 끝내기 was confirmed while the result was still on its way
let exited = false;
let teacherEnded = false;

const recording = () => inShell && mode === 'play';
const canReport = () => recording() && !practice && !exited;
const mustSend = () => recording() && !practice && !resultSent;

function setNotice(message) { $('notice').textContent = message; }

/**
 * Teacher settings from the start info: config.seconds (20..120, default 30) and
 * config.level (1 단위분수 × 단위분수, 2 진분수 × 진분수, 3 자연수 × 진분수; default 2).
 * Anything else is ignored.
 */
function applyConfig(config) {
  const c = config && typeof config === 'object' ? config : {};
  seconds = runSeconds(c.seconds);
  level = Object.hasOwn(LEVELS, String(c.level)) ? Number(c.level) : DEFAULT_LEVEL;
  showSettings();
}

function showSettings() {
  $('settingsText').textContent = `${LEVELS[level]} · ${seconds}초`;
  $('timeText').textContent = String(seconds);
  $('timerWrap').setAttribute('aria-valuemax', String(seconds));
  $('timerWrap').setAttribute('aria-valuenow', String(seconds));
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Play a CSS animation class again from the start (index.html, "Motion"). */
function replay(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth; // restart the animation
  el.classList.add(cls);
}

/** "+12" rising next to the score. */
function floatGain(gain) {
  if (reduceMotion()) return;
  const chip = document.createElement('span');
  chip.className = 'gain';
  chip.setAttribute('aria-hidden', 'true');
  chip.textContent = `+${gain}`;
  document.querySelector('.who').appendChild(chip);
  setTimeout(() => chip.remove(), 600);
}

/** Read out by screen readers (visually hidden live region). */
function announce(message, region = 'announce') {
  const el = $(region);
  el.textContent = '';
  requestAnimationFrame(() => { el.textContent = message; });
}

/** While the start or end screen is up, the game behind it can be neither seen, read nor focused. */
function setCovered(on) {
  document.querySelector('.game-container').classList.toggle('covered', on);
  for (const el of document.querySelectorAll('.game-container > :not(.screen-overlay)')) el.inert = on;
}

function startGame() {
  if (exited || teacherEnded || paused) return;
  if (inShell && resultSent) {
    practice = true; // the result of this session is already sent: further runs are practice
    setNotice('결과를 이미 보냈어요. 이번 도전은 연습이라 결과를 보내지 않아요.');
  }
  score = 0;
  combo = 0;
  correctCount = 0;
  answeredCount = 0;
  questionNo = 0;
  mistakes = [];
  playing = true;
  startedAt = performance.now();
  endedPlayMs = null;
  $('timerWrap').setAttribute('aria-valuemax', String(seconds));
  pausedTotal = 0;
  lastSecond = -1;
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'none';
  setCovered(false);
  $('scoreDisplay').innerText = `${score}점`;
  drawTally();
  $('comboTag').innerText = '';

  if (canReport()) sdk.reportProgress(0).catch(() => {});
  nextQuestion();
  drawClock(0);
  if (ticker) clearInterval(ticker);
  ticker = setInterval(tick, TICK_MS);
}

/** Runs every TICK_MS. Deadlines are compared with the play clock, so late ticks never add time. */
function tick() {
  if (!playing || paused) return;
  const t = playMs();
  if (t >= seconds * 1000) { endGame(); return; }
  drawClock(t);
  if (phase === 'think' && t >= enableAt) unlockChoices();
  else if (phase === 'feedback' && t >= nextAt) nextQuestion();
}

function drawClock(t, report = true) {
  const left = Math.max(0, seconds * 1000 - t);
  $('timerWrap').style.setProperty('--p', String(left / (seconds * 1000)));
  const whole = Math.floor(t / 1000);
  if (whole !== lastSecond) {
    lastSecond = whole;
    const secondsLeft = Math.ceil(left / 1000);
    $('timeText').textContent = String(secondsLeft);
    $('timerWrap').setAttribute('aria-valuenow', String(secondsLeft));
    if (report && playing && secondsLeft === 10 && seconds > 10) announce('10초 남았어요.');
    if (report && playing && secondsLeft <= 5 && secondsLeft > 0) replay($('timeText'), 'bump'); // the last five seconds pulse
    if (report && canReport() && whole > 0) sdk.reportProgress(Math.min(1, t / (seconds * 1000))).catch(() => {});
  }
}

function setChoicesEnabled(on) {
  document.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = !on; });
}

function unlockChoices() {
  phase = 'answer';
  setChoicesEnabled(!paused);
  // Keyboard players keep their place: the first choice takes the focus the old (removed) buttons had.
  const active = document.activeElement;
  if (!paused && (!active || active === document.body || $('choicesGrid').contains(active))) {
    document.querySelector('.choice-btn')?.focus({ preventScroll: true });
  }
}

/** Keys 1-4 press the choices in reading order (left to right, top to bottom). */
function onKey(event) {
  // A held key repeats: only a fresh press answers, so holding "1" cannot answer the next question blind.
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || phase !== 'answer' || paused) return;
  const n = Number(event.key);
  if (!Number.isInteger(n) || n < 1 || n > 4) return;
  const btn = document.querySelectorAll('.choice-btn')[n - 1];
  if (btn && !btn.disabled) { event.preventDefault(); btn.click(); }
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
  document.body.dataset.palette = String(questionNo % PALETTES);
  questionNo += 1;
  current = makeQuestion(level, Math.random, current?.key ?? null);
  const expr = $('mathExpr');
  expr.replaceChildren(fractionNode(current.left), symbol('×'), fractionNode(current.right), symbol('='), symbol('?'));
  const question = `${speak(current.left)} 곱하기 ${speak(current.right)}, 계산 결과는?`;
  expr.setAttribute('aria-label', question);
  if (playing) announce(question);

  const grid = $('choicesGrid');
  replay(expr, 'enter');
  grid.replaceChildren(...current.choices.map((value, i) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn enter';
    btn.style.setProperty('--i', String(i));
    btn.type = 'button';
    btn.disabled = true; // unlocked after THINK_MS
    btn.setAttribute('aria-label', `${i + 1}번, ${speak(value)}`);
    const hint = document.createElement('span');
    hint.className = 'key-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = String(i + 1);
    btn.append(hint, fractionNode(value));
    btn.addEventListener('click', () => selectAnswer(value, btn));
    return btn;
  }));
  $('comboTag').innerText = '';
  phase = 'think';
  enableAt = playMs() + THINK_MS;
}

function selectAnswer(value, btn) {
  // Only an unlocked question, before the end, counts. result.js relies on this for the maximum score.
  const t = playMs();
  if (!playing || paused || phase !== 'answer' || t >= seconds * 1000) return;
  phase = 'feedback';
  setChoicesEnabled(false);

  answeredCount += 1;
  if (sameValue(value, current.answer)) {
    btn.classList.add('correct');
    combo += 1;
    const gain = gainFor(combo);
    score += gain;
    correctCount += 1;
    $('comboTag').innerText = combo >= 2 ? `🔥 ${combo} 콤보! (+${gain}점)` : `정답! (+${gain}점)`;
    replay($('comboTag'), 'show');
    replay($('rightCount'), 'bump');
    floatGain(gain);
    announce(`정답! ${gain}점.`, 'announceFeedback');
    nextAt = t + RIGHT_DELAY_MS;
  } else {
    btn.classList.add('wrong');
    document.querySelectorAll('.choice-btn').forEach((b, i) => {
      if (sameValue(current.choices[i], current.answer)) b.classList.add('answer');
    });
    combo = 0;
    mistakes.push({ left: current.left, right: current.right, answer: current.answer, chosen: value });
    $('comboTag').innerText = `오답! 정답은 ${text(current.answer)} · ${explain(current.left, current.right)}`;
    replay($('comboTag'), 'show');
    replay($('wrongCount'), 'bump');
    announce(`오답! 정답은 ${speak(current.answer)}.`, 'announceFeedback');
    nextAt = t + WRONG_DELAY_MS;
  }
  $('scoreDisplay').innerText = `${score}점`;
  drawTally();
}

/** The ✓/✗ counts at the top right of the card. */
function drawTally() {
  $('rightCount').textContent = String(correctCount);
  $('wrongCount').textContent = String(answeredCount - correctCount);
}

function stopRun() {
  if (playing) endedPlayMs = Math.min(playMs(), seconds * 1000);
  playing = false;
  phase = 'idle';
  setChoicesEnabled(false);
  if (ticker) { clearInterval(ticker); ticker = null; }
  if (endedPlayMs !== null) drawClock(endedPlayMs, false);
}

function currentResult() {
  return buildResult({ score, correct: correctCount, total: answeredCount, durationMs: startedAt === null ? 0 : playMs(), seconds });
}

function setPaused(on) {
  if (on === paused || exited) return;
  if (on) {
    pausedAt = performance.now();
    paused = true;
    document.querySelector('.game-container').classList.add('paused');
    setChoicesEnabled(false);
    $('startBtn').disabled = true;
    setNotice('선생님이 잠시 멈췄어요.');
  } else {
    pausedTotal += performance.now() - pausedAt;
    paused = false;
    document.querySelector('.game-container').classList.remove('paused');
    if (phase === 'answer') {
      setChoicesEnabled(true);
      // Disabling the focused choice dropped the focus: give it back to keyboard players.
      if (document.activeElement === document.body) document.querySelector('.choice-btn')?.focus({ preventScroll: true });
    }
    $('startBtn').disabled = teacherEnded;
    setNotice('');
  }
}

function setStatus(text, fail = false) {
  const el = $('sendStatus');
  el.textContent = text;
  el.classList.toggle('fail', fail);
}

function refreshEndButtons() {
  // In a recorded run, until the result is delivered the only way forward is to send it again.
  $('resendBtn').hidden = !(resultDue && mustSend() && !sending);
  $('retryBtn').hidden = (resultDue && mustSend()) || exited || teacherEnded;
  $('resendBtn').disabled = exited;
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
  if (resultSent && exitWanted) leave();
  return resultSent;
}

/** The final score counts up from 0 (450 ms, easing out). Screen readers get the final value at once. */
function countUp(el, to, ms = 450) {
  el.setAttribute('aria-label', `${to}점`);
  if (reduceMotion() || to <= 0) { el.textContent = `${to}점`; return; }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / ms);
    el.textContent = `${Math.round(to * (1 - (1 - t) ** 3))}점`;
    if (t < 1 && el.isConnected) requestAnimationFrame(step);
  };
  el.textContent = '0점';
  requestAnimationFrame(step);
}

function showEnd() {
  countUp($('finalScoreText'), score);
  $('finalDescText').innerText = `${answeredCount}문제 중 ${correctCount}문제를 맞혔어요.${practice ? ' (연습)' : ''}`;
  const review = $('reviewList');
  review.replaceChildren(...mistakes.slice(0, REVIEW_MAX).map((m, i) => {
    const li = document.createElement('li');
    li.style.setProperty('--i', String(i));
    li.textContent = `${text(m.left)} × ${text(m.right)} = ${text(m.answer)} (고른 답 ${text(m.chosen)})`;
    return li;
  }));
  $('reviewBox').hidden = mistakes.length === 0;
  if (!recording()) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 도전은 연습이라 결과를 보내지 않아요.');
  else if (teacherEnded && !resultDue) setStatus('선생님이 끝내서 이번 점수는 기록되지 않아요.');
  else if (!sending && !resultSent) setStatus('');
  closeExitAsk(); // a question asked before the run ended no longer applies
  $('endScreen').style.display = 'flex';
  setCovered(true);
  refreshEndButtons();
  const first = ['resendBtn', 'retryBtn'].map($).find((b) => !b.hidden && !b.disabled);
  (first ?? $('endScreen')).focus({ preventScroll: true });
  first?.scrollIntoView({ block: 'nearest' }); // inside the end screen when it has to scroll
}

async function endGame() {
  stopRun();
  if (mustSend()) resultDue = true;
  showEnd();
  await deliver();
}

function leave() {
  exited = true;
  exitWanted = false;
  closeExitAsk();
  document.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  refreshEndButtons();
  if (inShell) sdk.exit('completed');
}

function closeExitAsk() {
  $('exitAsk').hidden = true;
  $('exitBtn').hidden = false;
}

/** 게임 끝내기: one press asks, the second (끝내기) ends. A dialog box is not possible in the sandbox. */
function onExitClick() {
  if (exited || teacherEnded) return;
  if (!mustSend() || (resultDue && sending)) { exitNow(); return; } // nothing new would be recorded
  $('exitAskText').textContent = playing || startedAt === null
    ? `정말 끝낼까요? 지금 점수 ${score}점이 기록되고 다시 기록할 수 없어요.`
    : '정말 끝낼까요?';
  $('exitBtn').hidden = true;
  $('exitAsk').hidden = false;
  $('exitYes').focus();
}

async function exitNow() {
  if (exited || teacherEnded) return;
  closeExitAsk();
  if (playing) {
    await endGame();
  } else if (mustSend()) {
    if (sending) { exitWanted = true; return; } // leave when the send in flight succeeds
    // Not started yet (score 0) or the earlier send failed: send what there is.
    resultDue = true;
    if ($('endScreen').style.display !== 'flex') showEnd();
    await deliver();
  }
  if (mustSend()) { exitWanted = true; return; } // not delivered: leave once 다시 보내기 succeeds
  leave();
}

function onTeacherEnd() {
  teacherEnded = true;
  const hadRun = startedAt !== null;
  stopRun();
  closeExitAsk();
  if (hadRun && $('endScreen').style.display !== 'flex') showEnd();
  // Only a result already due (its send failed) may still be sent; nothing else can be pressed.
  document.querySelectorAll('button').forEach((b) => { if (b.id !== 'resendBtn') b.disabled = true; });
  refreshEndButtons();
  setNotice('선생님이 게임을 끝냈어요.');
}

async function connect() {
  if (window.parent === window) return; // opened alone: practice mode
  const slow = setTimeout(() => setNotice('선생님 화면과 연결하는 중…'), 800);
  try {
    const info = await sdk.ready();
    inShell = true;
    mode = info.mode;
    applyConfig(info.config);
    $('playerNameTag').innerText = `참가자: ${info.alias ?? ''}`;
    $('hud').hidden = false;
    sdk.onPause(() => setPaused(true));
    sdk.onResume(() => setPaused(false));
    sdk.onEnd(onTeacherEnd);
    if (mode === 'preview') setNotice('미리보기예요. 결과는 기록되지 않아요.');
    else if (mode !== 'play') setNotice('연습 실행이에요. 결과는 기록되지 않아요.');
    else setNotice('');
  } catch (err) {
    inShell = false; // no shell answered: practice mode
    setNotice(`선생님 화면과 연결하지 못했어요 (${(err && err.code) || '오류'}). 기록되지 않는 연습 모드로 해요.`);
  } finally {
    clearTimeout(slow);
  }
}

document.addEventListener('keydown', onKey);
showSettings();
setCovered(true);
$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', deliver);
$('exitBtn').addEventListener('click', onExitClick);
$('exitYes').addEventListener('click', exitNow);
$('exitNo').addEventListener('click', () => { closeExitAsk(); $('exitBtn').focus(); });

if (window.parent === window) $('playerNameTag').innerText = '참가자: 연습';
connect().finally(() => {
  $('startBtn').disabled = paused || teacherEnded;
  if (!$('startBtn').disabled) $('startBtn').focus({ preventScroll: true });
});
