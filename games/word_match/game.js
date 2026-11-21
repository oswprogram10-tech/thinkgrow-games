// word_match: match each term with its meaning. Runs inside the ThinkGrow shell (SDK) or alone as practice.
// Whether two cards form a pair is decided here, in the game (the new SDK has no server-side answer check).
import * as sdk from './thinkgrow-game-sdk.js';
import { MISS_PENALTY, buildResult, scoreOf } from './result.js';
import { pickPairs, readConfig, shuffle } from './words.js';

const $ = (id) => document.getElementById(id);

const MISMATCH_MS = 900; // a wrong pair stays marked this long, so it can be read
const FINISH_MS = 500;
const PROGRESS_SETTLE_MS = 1500; // how long exit waits for a progress report still in flight
// Shell error codes that do not go away when the same result is sent again.
// The last four are the app's own codes (cloud/game_service.py): the room closed or restarted, or the game was withdrawn.
const PERMANENT_ERRORS = new Set(['INVALID_PAYLOAD', 'PERMISSION_DENIED', 'VERSION_UNSUPPORTED', 'NOT_READY',
  'EXITED', 'RUN_ENDED', 'MESSAGE_TOO_LARGE', 'ROOM_STOPPED', 'RUN_CHANGED', 'ROOM_NOT_JOINED', 'GAME_REVOKED']);

let wordConfig = readConfig(null); // the word set and pair count (teacher config in the shell)
let deck = []; // the pairs of this run
const pairOf = new WeakMap(); // card -> index of its pair in deck (kept out of the DOM)
let selectedTile = null;
let matchedPairs = 0;
let mistakes = 0;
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
let focusBeforePause = null; // given back on resume (inert drops it)

const canReport = () => inShell && !preview && !practice && !exited && !teacherEnded;
const mustSend = () => inShell && !preview && !practice && !resultSent && !sendGaveUp;

function setNotice(text) { $('notice').textContent = text; }

function startGame() {
  if (exited || teacherEnded || paused) return;
  if (inShell && (resultSent || sendGaveUp)) {
    practice = true; // the result of this session is sent (or refused for good): further runs are practice
    setNotice(resultSent ? '결과를 이미 보냈어요. 이번 판은 연습이라 결과를 보내지 않아요.'
      : '이번 판은 연습이라 결과를 보내지 않아요.');
  }
  if (finishTimer) { clearTimeout(finishTimer); finishTimer = null; }
  if (mismatchTimer) { clearTimeout(mismatchTimer); mismatchTimer = null; }
  matchedPairs = 0;
  mistakes = 0;
  selectedTile = null;
  locked = false;
  playing = true;
  startedAt = performance.now();
  endedAt = null;
  pausedMs = 0;
  pauseStartedAt = null;
  showScreen('board');
  setFeedback('');
  showScore();

  if (canReport()) progressInFlight = sdk.reportProgress(0).catch(() => {});

  deck = pickPairs(wordConfig.set, wordConfig.pairCount);
  // Terms on the left, definitions on the right, each column in its own random order.
  for (const type of ['term', 'def']) {
    const column = $(type === 'term' ? 'terms' : 'defs');
    column.replaceChildren(...shuffle(deck.map((p, index) => ({ index, text: p[type] }))).map((item) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `tile ${type}`;
      tile.textContent = item.text;
      tile.setAttribute('aria-pressed', 'false');
      pairOf.set(tile, item.index);
      tile.addEventListener('click', () => onTileClick(tile));
      return tile;
    }));
  }
  $('terms').querySelector('.tile').focus();
}

/** Show one of the three screens: start, board or end. */
function showScreen(name) {
  $('startScreen').hidden = name !== 'start';
  $('board').hidden = name !== 'board';
  $('endScreen').hidden = name !== 'end';
}

function setFeedback(text, kind = '') {
  const el = $('feedback');
  el.textContent = text;
  el.className = `feedback ${kind}`;
}

const isTerm = (tile) => tile.classList.contains('term');

function select(tile, on) {
  tile.setAttribute('aria-pressed', on ? 'true' : 'false');
}

function showScore() {
  $('scoreDisplay').textContent = `${scoreOf(matchedPairs, mistakes)}점`;
  $('missDisplay').textContent = `틀린 횟수 ${mistakes}`;
}

function onTileClick(tile) {
  if (!playing || paused || locked || tile.classList.contains('matched')) return;
  if (tile === selectedTile) { // a second press puts the card down again
    select(tile, false);
    selectedTile = null;
    return;
  }
  if (!selectedTile || isTerm(selectedTile) === isTerm(tile)) {
    // the first card, or another card of the same column: that one is chosen instead (no penalty)
    if (selectedTile) select(selectedTile, false);
    selectedTile = tile;
    select(tile, true);
    return;
  }
  const first = selectedTile;
  const [term, def] = isTerm(first) ? [first, tile] : [tile, first];
  selectedTile = null;
  if (pairOf.get(first) === pairOf.get(tile)) {
    for (const t of [first, tile]) {
      select(t, false);
      t.classList.add('matched');
      t.disabled = true;
    }
    matchedPairs++;
    showScore();
    setFeedback(`짝이에요! ${term.textContent}: ${def.textContent}. 지금 ${scoreOf(matchedPairs, mistakes)}점.`, 'good');
    if (canReport()) progressInFlight = sdk.reportProgress(matchedPairs / deck.length).catch(() => {});
    if (matchedPairs === deck.length) finishTimer = setTimeout(endGame, FINISH_MS);
    else ($('terms').querySelector('.tile:not(.matched)') || $('defs').querySelector('.tile:not(.matched)')).focus();
  } else {
    mistakes++;
    showScore();
    setFeedback(`짝이 아니에요. ${MISS_PENALTY}점이 깎였어요. "${term.textContent}"의 뜻을 다시 찾아보세요.`, 'bad');
    select(tile, false);
    select(first, false);
    first.classList.add('wrong');
    tile.classList.add('wrong');
    locked = true;
    mismatchTimer = setTimeout(() => {
      mismatchTimer = null;
      first.classList.remove('wrong');
      tile.classList.remove('wrong');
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
  return buildResult({ matched: matchedPairs, mistakes, pairCount: deck.length || wordConfig.pairCount, durationMs });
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
  const all = deck.length > 0 && matchedPairs === deck.length;
  $('endBadge').textContent = all ? '클리어!' : '여기까지!';
  $('endTitle').textContent = all ? '모든 짝을 찾았어요!' : `짝 ${matchedPairs}개를 찾았어요.`;
  $('finalScoreText').textContent = `${scoreOf(matchedPairs, mistakes)}점`;
  $('finalDetail').textContent = `맞춘 짝 ${matchedPairs}개 · 틀린 횟수 ${mistakes}번`;
  if (!inShell) setStatus('연습 모드라 결과를 보내지 않아요.');
  else if (preview) setStatus('미리보기라 결과를 보내지 않아요.');
  else if (practice) setStatus('이번 판은 연습이라 결과를 보내지 않아요.');
  else if (!sending && !resultSent && !sendGaveUp) setStatus(''); // keep "보내는 중"/"보냈어요" when shown again
  showReview();
  const wasShown = !$('endScreen').hidden;
  showScreen('end');
  refreshButtons();
  if (!wasShown) $('endTitle').focus();
}

/** All pairs of the run again, found ones marked, so the end screen doubles as a review. */
function showReview() {
  const found = new Set();
  for (const t of $('terms').querySelectorAll('.tile.matched')) found.add(pairOf.get(t));
  $('reviewList').replaceChildren(...deck.map((p, index) => {
    const li = document.createElement('li');
    const ok = found.has(index);
    li.className = ok ? 'found' : 'missed';
    const b = document.createElement('b');
    b.textContent = p.term;
    li.append(ok ? '✓ ' : '· ', b, ` : ${p.def}${ok ? '' : ' (못 찾음)'}`);
    return li;
  }));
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
  const onEndScreen = !playing && !$('endScreen').hidden;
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
  if (value) focusBeforePause = document.activeElement;
  $('pauseScreen').hidden = !value;
  $('board').inert = value;
  setNotice(value ? '선생님이 잠시 멈췄어요.' : ''); // the notice is a live region: screen readers hear it
  refreshButtons();
  if (!value && focusBeforePause && document.contains(focusBeforePause) && !focusBeforePause.disabled) focusBeforePause.focus();
  if (!value) focusBeforePause = null;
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
  wordConfig = readConfig(info.config);
  showWordSet();
  preview = info.mode === 'preview';
  $('connectStatus').textContent = preview ? '미리보기예요. 결과는 보내지 않아요.' : '';
  $('playerTag').textContent = `참가자: ${info.alias}${preview ? ' (미리보기)' : ''}`;
  $('hud').hidden = false;
  sdk.onEnd(() => { onTeacherEnd(); });
  sdk.onPause(() => setPaused(true));
  sdk.onResume(() => setPaused(false));
}

function showWordSet() {
  $('setBadge').textContent = `${wordConfig.set.label} 낱말 · ${wordConfig.pairCount}쌍`;
}

$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', onResendClick);
$('exitBtn').addEventListener('click', onExitClick);

showWordSet();
connect().finally(() => { refreshButtons(); });
