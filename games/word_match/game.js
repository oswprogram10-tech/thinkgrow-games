// word_match: match each term with its meaning. Runs inside the ThinkGrow shell (SDK) or alone as practice.
// Whether two cards form a pair is decided here, in the game (the new SDK has no server-side answer check).
import * as sdk from './thinkgrow-game-sdk.js';
import { PAIR_POINTS, buildResult } from './result.js';

const $ = (id) => document.getElementById(id);

const PAIRS = [
  { id: 1, term: '볼록 렌즈', def: '빛을 한곳으로 모으는 렌즈' },
  { id: 2, term: '초점', def: '빛이 한 점으로 모이는 위치' },
  { id: 3, term: '단위분수', def: '분자가 1인 분수' },
  { id: 4, term: '재활용', def: '쓰레기를 자원으로 다시 활용' },
];
const MISMATCH_MS = 500;
const FINISH_MS = 500;
const PROGRESS_SETTLE_MS = 1500; // how long exit waits for a progress report still in flight
// Shell error codes that do not go away when the same result is sent again.
const PERMANENT_ERRORS = new Set(['INVALID_PAYLOAD', 'PERMISSION_DENIED', 'VERSION_UNSUPPORTED', 'NOT_READY',
  'EXITED', 'RUN_ENDED', 'MESSAGE_TOO_LARGE']);

let score = 0;
let selectedTile = null;
let matchedPairs = 0;
let locked = false; // while a mismatch is shown
let playing = false;
let startedAt = null;
let endedAt = null;
let pausedMs = 0; // paused time of this run, left out of durationMs
let pauseStartedAt = null;
let finishTimer = null;
let mismatchTimer = null;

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

function setNotice(text) { $('notice').textContent = text; }

function startGame() {
  if (exited || teacherEnded || paused) return;
  if (inShell && resultSent) {
    practice = true; // the result of this session is already sent: further runs are practice
    setNotice('결과를 이미 보냈어요. 이번 판은 연습이라 결과를 보내지 않아요.');
  }
  if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
  if (mismatchTimer) { clearTimeout(mismatchTimer); mismatchTimer = null; }
  score = 0;
  matchedPairs = 0;
  selectedTile = null;
  locked = false;
  playing = true;
  startedAt = performance.now();
  endedAt = null;
  pausedMs = 0;
  pauseStartedAt = null;
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'none';
  $('scoreDisplay').innerText = '0점';

  if (canReport()) progressInFlight = sdk.reportProgress(0).catch(() => {});

  const items = [];
  PAIRS.forEach((p) => {
    items.push({ id: p.id, text: p.term, type: 'term' });
    items.push({ id: p.id, text: p.def, type: 'def' });
  });
  items.sort(() => Math.random() - 0.5);

  const grid = $('grid');
  grid.innerHTML = '';
  items.forEach((item) => {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.innerText = item.text;
    tile.dataset.id = item.id;
    tile.dataset.type = item.type;
    tile.addEventListener('click', () => onTileClick(tile));
    grid.appendChild(tile);
  });
}

function onTileClick(tile) {
  if (!playing || paused || locked || tile.classList.contains('matched') || tile === selectedTile) return;

  if (!selectedTile) {
    selectedTile = tile;
    tile.classList.add('selected');
    return;
  }
  const first = selectedTile;
  if (first.dataset.id === tile.dataset.id) {
    first.classList.remove('selected');
    first.classList.add('matched');
    tile.classList.add('matched');
    score += PAIR_POINTS;
    matchedPairs++;
    $('scoreDisplay').innerText = `${score}점`;
    selectedTile = null;
    if (canReport()) progressInFlight = sdk.reportProgress(matchedPairs / PAIRS.length).catch(() => {});
    if (matchedPairs === PAIRS.length) finishTimer = setTimeout(endGame, FINISH_MS);
  } else {
    tile.classList.add('selected');
    locked = true;
    mismatchTimer = setTimeout(() => {
      mismatchTimer = null;
      first.classList.remove('selected');
      tile.classList.remove('selected');
      selectedTile = null;
      locked = false;
    }, MISMATCH_MS);
  }
}

function stopRun() {
  playing = false;
  if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
  if (mismatchTimer) { clearTimeout(mismatchTimer); mismatchTimer = null; }
  if (pauseStartedAt !== null) { pausedMs += performance.now() - pauseStartedAt; pauseStartedAt = null; }
  if (startedAt !== null && endedAt === null) endedAt = performance.now();
}

function currentResult() {
  const durationMs = startedAt === null ? 0 : (endedAt ?? performance.now()) - startedAt - pausedMs;
  return buildResult({ matched: matchedPairs, pairCount: PAIRS.length, durationMs });
}

function setStatus(text, fail = false) {
  const el = $('sendStatus');
  el.textContent = text;
  el.classList.toggle('fail', fail);
}

function refreshButtons() {
  // In the shell, until the result is delivered the only way forward is to send it again.
  $('resendBtn').hidden = !(mustSend() && !sending && !exited);
  $('retryBtn').hidden = mustSend() || exited || teacherEnded;
  $('retryBtn').disabled = paused || exited || teacherEnded;
  $('startBtn').disabled = paused || exited || teacherEnded;
  $('exitBtn').disabled = exited || teacherEnded;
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
  const all = matchedPairs === PAIRS.length;
  $('endBadge').textContent = all ? '클리어!' : '여기까지!';
  $('endTitle').innerText = all ? '🎉 모든 짝을 찾았어요!' : `짝 ${matchedPairs}개를 찾았어요.`;
  $('finalScoreText').innerText = `${score}점`;
  if (!inShell) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (preview) setStatus('미리보기라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 판은 연습이라 결과를 보내지 않아요.');
  else if (!sending && !resultSent && !sendGaveUp) setStatus(''); // keep "보내는 중"/"보냈어요" when shown again
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'flex';
  refreshButtons();
}

async function endGame() {
  stopRun(); // also clears the finish timer, so the end runs once per run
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
  if (exited || teacherEnded) return;
  exitRequested = true;
  if (playing) {
    await endGame(); // sends the score so far
  } else if (mustSend()) {
    // Not started yet (score 0), still sending, or the earlier send failed: send what there is.
    showEnd();
    await deliver();
  }
  if (mustSend()) return; // not delivered: the player can send it again, and the game exits after that
  await finishExit();
}

async function onResendClick() {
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
  $('playerTag').innerText = `참가자: ${info.alias}${preview ? ' (미리보기)' : ''}`;
  $('hud').hidden = false;
  sdk.onEnd(() => { onTeacherEnd(); });
  sdk.onPause(() => setPaused(true));
  sdk.onResume(() => setPaused(false));
}

$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', onResendClick);
$('exitBtn').addEventListener('click', onExitClick);

connect().finally(() => { refreshButtons(); });
