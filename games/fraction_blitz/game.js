// fraction_blitz: 30 seconds of fraction multiplication. Runs inside the ThinkGrow shell (SDK) or alone as practice.
import * as sdk from './thinkgrow-game-sdk.js';
import { ANSWER_DELAY_MS, TOTAL_TIME_SEC, buildResult, gainFor } from './result.js';

const TOTAL_TIME = TOTAL_TIME_SEC;
const $ = (id) => document.getElementById(id);

// 문제 은행 (초등 분수 곱셈 핵심 원리)
const QUESTIONS = [
  { top1: 1, bot1: 2, top2: 1, bot2: 3, correct: '1/6', options: ['1/6', '2/5', '1/5', '2/6'] },
  { top1: 2, bot1: 3, top2: 3, bot2: 4, correct: '1/2', options: ['1/2', '5/7', '6/12', '2/7'] },
  { top1: 1, bot1: 4, top2: 1, bot2: 2, correct: '1/8', options: ['1/8', '2/6', '1/6', '2/8'] },
  { top1: 3, bot1: 5, top2: 1, bot2: 3, correct: '1/5', options: ['1/5', '3/15', '4/8', '1/8'] },
  { top1: 3, bot1: 4, top2: 2, bot2: 3, correct: '1/2', options: ['1/2', '5/7', '6/7', '3/6'] },
  { top1: 2, bot1: 5, top2: 1, bot2: 4, correct: '1/10', options: ['1/10', '3/9', '2/9', '1/20'] },
];

// 게임 상태
let score = 0;
let combo = 0;
let correctCount = 0;
let answeredCount = 0;
let timerInterval = null;
let nextTimer = null;
let nextAfterResume = false; // the next question was due while paused: it comes ANSWER_DELAY_MS after the resume
let currentCorrect = '';
let playing = false;
let startedAt = null; // performance.now() at the start of the current run
let endedAt = null;
let pausedMs = 0; // paused time of this run: the 30 s clock stops, and durationMs leaves it out
let pauseStartedAt = null;
let lastReportedSec = -1;

// 셸 연결 상태
const PROGRESS_SETTLE_MS = 1500; // how long exit waits for a progress report still in flight
// Shell error codes that do not go away when the same result is sent again.
// The last four are the app's own codes (cloud/game_service.py): the room closed or restarted, or the game was withdrawn.
const PERMANENT_ERRORS = new Set(['INVALID_PAYLOAD', 'PERMISSION_DENIED', 'VERSION_UNSUPPORTED', 'NOT_READY',
  'EXITED', 'RUN_ENDED', 'MESSAGE_TOO_LARGE', 'ROOM_STOPPED', 'RUN_CHANGED', 'ROOM_NOT_JOINED', 'GAME_REVOKED']);
let inShell = false; // ready() succeeded
let preview = false; // the teacher previews the game: nothing is sent
let practice = false; // this run is practice only: nothing is sent
let paused = false; // the teacher paused the class
let resultSent = false;
let sendGaveUp = false; // the shell refused the result for good: stop offering to send again
let sending = null; // the send in flight (a promise), or null
let exitRequested = false; // the player pressed 게임 끝내기 and the game exits once the result is out
let exited = false;
let teacherEnded = false;
let progressInFlight = Promise.resolve();

const canReport = () => inShell && !preview && !practice && !exited && !teacherEnded;
const mustSend = () => inShell && !preview && !practice && !resultSent && !sendGaveUp;

/** Playing time of this run in ms, without paused time. */
function activeMs() {
  if (startedAt === null) return 0;
  const now = endedAt ?? performance.now();
  return now - startedAt - pausedMs - (pauseStartedAt !== null ? performance.now() - pauseStartedAt : 0);
}

function setNotice(text) { $('notice').textContent = text; }

function startGame() {
  if (exited || teacherEnded || paused) return;
  if (inShell && (resultSent || sendGaveUp)) {
    practice = true; // the result of this session is sent (or refused for good): further runs are practice
    setNotice(resultSent ? '결과를 이미 보냈어요. 이번 도전은 연습이라 결과를 보내지 않아요.'
      : '이번 도전은 연습이라 결과를 보내지 않아요.');
  }
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  nextAfterResume = false;
  score = 0;
  combo = 0;
  correctCount = 0;
  answeredCount = 0;
  playing = true;
  startedAt = performance.now();
  endedAt = null;
  pausedMs = 0;
  pauseStartedAt = null;
  lastReportedSec = -1;
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'none';
  $('scoreDisplay').textContent = `${score}점`;
  $('comboTag').textContent = '';
  $('timerBar').style.width = '100%';

  nextQuestion();

  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(tick, 200);
  tick();
}

/** The 30 s clock: it runs on playing time only, so a pause stops it. */
function tick() {
  if (!playing || paused) return;
  const totalMs = TOTAL_TIME * 1000;
  const left = Math.max(0, totalMs - activeMs());
  $('timerBar').style.width = `${(left / totalMs) * 100}%`;
  const sec = Math.floor((totalMs - left) / 1000);
  if (sec !== lastReportedSec && left > 0) {
    lastReportedSec = sec;
    if (canReport()) progressInFlight = sdk.reportProgress(Math.min(1, sec / TOTAL_TIME)).catch(() => {});
  }
  if (left <= 0) endGame();
}

function nextQuestion() {
  const q = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
  currentCorrect = q.correct;

  $('mathExpr').innerHTML = `
    <div class="frac"><span class="frac-top">${q.top1}</span><span class="frac-bot">${q.bot1}</span></div>
    <span>×</span>
    <div class="frac"><span class="frac-top">${q.top2}</span><span class="frac-bot">${q.bot2}</span></div>
    <span>=</span>
    <span>?</span>
  `;

  const grid = $('choicesGrid');
  grid.innerHTML = '';
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  shuffled.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.type = 'button';
    btn.innerText = opt;
    btn.addEventListener('click', () => selectAnswer(opt, btn));
    grid.appendChild(btn);
  });
}

const rational = (value) => {
  const match = String(value).trim().match(/^(-?\d+)\s*\/\s*(\d+)$/);
  return match && Number(match[2]) !== 0 ? [Number(match[1]), Number(match[2])] : null;
};

function scheduleNext() {
  if (nextTimer) clearTimeout(nextTimer);
  nextTimer = setTimeout(() => {
    nextTimer = null;
    if (!playing) return;
    if (paused) { nextAfterResume = true; return; } // keeps ANSWER_DELAY_MS of playing time between answers
    nextQuestion();
  }, ANSWER_DELAY_MS);
}

function selectAnswer(ans, btn) {
  // An answer at or after 30 s of playing time (before the timer tick ends the run) does not count:
  // result.js relies on this when it computes the maximum score.
  if (!playing || paused || activeMs() >= TOTAL_TIME * 1000) return;
  document.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });

  const left = rational(ans);
  const right = rational(currentCorrect);
  answeredCount++;
  if (ans === currentCorrect || (left && right && left[0] * right[1] === right[0] * left[1])) {
    btn.classList.add('correct');
    combo++;
    const gain = gainFor(combo);
    score += gain;
    correctCount++;
    $('comboTag').textContent = `🔥 ${combo} 콤보 달성! (+${gain}점)`;
  } else {
    btn.classList.add('wrong');
    combo = 0;
    $('comboTag').textContent = `오답! (정답: ${currentCorrect})`;
  }
  $('scoreDisplay').textContent = `${score}점`;
  scheduleNext();
}

function stopRun() {
  playing = false;
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  if (nextTimer) { clearTimeout(nextTimer); nextTimer = null; }
  nextAfterResume = false;
  if (pauseStartedAt !== null) { pausedMs += performance.now() - pauseStartedAt; pauseStartedAt = null; }
  if (startedAt !== null && endedAt === null) endedAt = performance.now();
}

function currentResult() {
  return buildResult({ score, correct: correctCount, total: answeredCount, durationMs: activeMs() });
}

function setStatus(text, fail = false) {
  const el = $('sendStatus');
  el.textContent = text;
  el.classList.toggle('fail', fail);
}

function refreshButtons() {
  // In the shell, until the result is delivered the only way forward is to send it again.
  // The resend button stays in place (disabled) while sending, so keyboard focus is not lost.
  $('resendBtn').hidden = !(mustSend() && !exited);
  $('resendBtn').disabled = !!sending || paused;
  $('retryBtn').hidden = mustSend() || exited || teacherEnded;
  $('retryBtn').disabled = paused || exited || teacherEnded;
  $('startBtn').disabled = paused || exited || teacherEnded;
  $('exitBtn').disabled = paused || exited || teacherEnded;
}

/**
 * Send the result once per run. Resolves true when nothing more is to be sent: the shell has it,
 * nothing was to be sent, or the shell refused it for good. A second call while a send is in flight
 * waits for that send instead of starting another.
 */
function deliver() {
  if (!mustSend()) return Promise.resolve(true);
  if (sending) return sending;
  setStatus('결과를 보내는 중이에요…');
  sending = (async () => {
    try {
      await sdk.submitResult(currentResult());
      resultSent = true;
    } catch (err) {
      const code = err && err.code;
      if (code === 'ALREADY_SUBMITTED') {
        resultSent = true;
      } else {
        sdk.reportError(err, 'result').catch(() => {});
        if (PERMANENT_ERRORS.has(code)) {
          sendGaveUp = true;
          setStatus('결과를 보내지 못했어요. 선생님께 알려 주세요.', true);
        } else {
          setStatus('결과를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.', true);
        }
      }
    }
    if (resultSent) setStatus('결과를 보냈어요.');
    return !mustSend();
  })();
  refreshButtons();
  return sending.finally(() => { sending = null; refreshButtons(); });
}

function showEnd() {
  $('finalScoreText').textContent = `${score}점`;
  $('finalDescText').textContent = practice ? '연습 기록이에요.' : `${answeredCount}문제 중 ${correctCount}문제를 맞혔어요.`;
  if (!inShell) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (preview) setStatus('미리보기라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 도전은 연습이라 결과를 보내지 않아요.');
  else if (!sending && !resultSent && !sendGaveUp) setStatus(''); // keep "보내는 중"/"보냈어요" when shown again
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'flex';
  refreshButtons();
}

async function endGame() {
  stopRun(); // also clears the timer, so the end runs once per run
  showEnd();
  await deliver();
}

async function finishExit() {
  if (exited) return;
  exited = true;
  refreshButtons();
  if (!inShell) return;
  // A progress report merged by the SDK may still be on its way: let it arrive before the exit.
  await Promise.race([progressInFlight, new Promise((r) => setTimeout(r, PROGRESS_SETTLE_MS))]);
  sdk.exit(sendGaveUp ? 'error' : 'completed');
}

async function onExitClick() {
  if (exited || teacherEnded || paused) return;
  exitRequested = true;
  if (playing) {
    await endGame(); // sends the score so far
  } else if (mustSend()) {
    // Not started yet (score 0), still sending, or the earlier send failed: send what there is.
    showEnd();
    await deliver();
  }
  if (mustSend() || teacherEnded) return; // not delivered (send again, then it exits), or the teacher ended the run
  await finishExit();
}

async function onResendClick() {
  if (paused) return;
  await deliver();
  if (exitRequested && !mustSend() && !teacherEnded) await finishExit();
}

async function onTeacherEnd() {
  if (teacherEnded) return;
  teacherEnded = true;
  const onEndScreen = !playing && $('endScreen').style.display === 'flex';
  stopRun();
  setPaused(false);
  setNotice('선생님이 게임을 끝냈어요.');
  if (!onEndScreen || mustSend()) showEnd();
  refreshButtons();
  await deliver(); // the score so far, once; a refusal ends with a message
}

function setPaused(value) {
  if (paused === value) return;
  paused = value;
  if (value && playing) pauseStartedAt = performance.now();
  if (!value && pauseStartedAt !== null) { pausedMs += performance.now() - pauseStartedAt; pauseStartedAt = null; }
  $('pauseScreen').hidden = !value;
  $('choicesGrid').inert = value;
  setNotice(value ? '선생님이 잠시 멈췄어요.' : ''); // the notice is a live region: screen readers hear it
  if (!value && nextAfterResume && playing) { nextAfterResume = false; scheduleNext(); }
  refreshButtons();
}

async function connect() {
  if (window.parent === window) {
    $('connectStatus').textContent = '혼자 연습하는 모드예요. 결과는 보내지 않아요.';
    return; // opened alone: practice mode
  }
  $('connectStatus').textContent = '선생님 화면과 연결하는 중이에요…';
  let info;
  try {
    info = await sdk.ready();
  } catch {
    $('connectStatus').textContent = '선생님 화면과 연결하지 못했어요. 혼자 연습하는 모드예요.';
    return; // no shell answered: practice mode
  }
  inShell = true;
  preview = info.mode === 'preview';
  $('connectStatus').textContent = preview ? '미리보기예요. 결과는 보내지 않아요.' : '';
  $('playerNameTag').textContent = `참가자: ${info.alias}${preview ? ' (미리보기)' : ''}`;
  $('hud').hidden = false;
  sdk.onEnd(() => { onTeacherEnd(); });
  sdk.onPause(() => setPaused(true));
  sdk.onResume(() => setPaused(false));
}

$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', onResendClick);
$('exitBtn').addEventListener('click', onExitClick);

$('playerNameTag').textContent = '참가자: 연습';
nextQuestion();
connect().finally(() => { refreshButtons(); });
