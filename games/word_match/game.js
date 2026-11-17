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

let score = 0;
let selectedTile = null;
let matchedPairs = 0;
let locked = false; // while a mismatch is shown
let playing = false;
let startedAt = null;
let endedAt = null;
let finishTimer = null;
let mismatchTimer = null;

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
  $('startScreen').style.display = 'none';
  $('endScreen').style.display = 'none';
  $('scoreDisplay').innerText = '0점';

  if (canReport()) sdk.reportProgress(0).catch(() => {});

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
  if (!playing || locked || tile.classList.contains('matched') || tile === selectedTile) return;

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
    if (canReport()) sdk.reportProgress(matchedPairs / PAIRS.length).catch(() => {});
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
  if (startedAt !== null && endedAt === null) endedAt = performance.now();
}

function currentResult() {
  const durationMs = startedAt === null ? 0 : (endedAt ?? performance.now()) - startedAt;
  return buildResult({ matched: matchedPairs, pairCount: PAIRS.length, durationMs });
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
  $('endTitle').innerText = matchedPairs === PAIRS.length ? '🎉 모든 짝을 찾았습니다!' : `짝 ${matchedPairs}개를 찾았어요.`;
  $('finalScoreText').innerText = `${score}점`;
  if (!inShell) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 판은 연습이라 결과를 보내지 않아요.');
  else setStatus('');
  $('endScreen').style.display = 'flex';
  refreshEndButtons();
}

async function endGame() {
  finishTimer = null;
  stopRun();
  showEnd();
  await deliver();
}

async function onExitClick() {
  if (exited || teacherEnded) return;
  if (playing) {
    await endGame(); // sends the score so far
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
    $('playerTag').innerText = `참가자: ${info.alias}`;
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

connect().finally(() => { $('startBtn').disabled = false; });
