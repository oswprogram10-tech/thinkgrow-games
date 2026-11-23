// word_match: match each term with its meaning. Runs inside the ThinkGrow shell (SDK) or alone as practice.
// Two sources of pairs:
// - the built-in word sets (words.js): the game knows the pairs and decides itself;
// - the teacher's content set (sdk.loadContent, permission "content"): one matching item per round, the
//   game gets the cards without the answers and asks the shell (the app server) with sdk.checkAnswer.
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
let teacherSet = null; // the teacher's content set (no answers), or null for the built-in words
let rounds = []; // this run: [{ title, itemId?, pairCount, left: [card], right: [card] }]
let roundIndex = 0;
let roundMatched = 0;
let foundPairs = []; // [{ round, left, right }] texts of the pairs found this run
const pairOf = new WeakMap(); // built-in words: card -> index of its pair (kept out of the DOM)
const cardIdOf = new WeakMap(); // teacher content: card -> its opaque id from the shell
let selectedTile = null;
let matchedPairs = 0;
let mistakes = 0;
let locked = false; // while a pair is being checked or a mismatch is shown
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
  foundPairs = [];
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

  rounds = teacherSet ? teacherSet.items.map((item) => ({
    title: item.title, itemId: item.id, pairCount: item.pairCount,
    left: item.left.map((c) => ({ id: c.id, text: c.text })), right: item.right.map((c) => ({ id: c.id, text: c.text })),
  })) : [(() => {
    const deck = pickPairs(wordConfig.set, wordConfig.pairCount);
    return { title: '', pairCount: deck.length, left: deck.map((p, index) => ({ index, text: p.term })),
      right: deck.map((p, index) => ({ index, text: p.def })) };
  })()];
  showRound(0);
}

const totalPairs = () => rounds.reduce((sum, r) => sum + r.pairCount, 0);

/** Lay out round `index`: left cards (terms) and right cards (meanings), each column in its own random order. */
function showRound(index) {
  roundIndex = index;
  roundMatched = 0;
  setFeedback(''); // the "next item" message belongs to the round that just ended
  const round = rounds[index];
  $('roundTitle').hidden = !teacherSet;
  $('roundTitle').textContent = teacherSet ? `문항 ${index + 1}/${rounds.length}${round.title ? ` · ${round.title}` : ''}` : '';
  $('termHead').textContent = teacherSet ? '왼쪽' : '낱말';
  $('defHead').textContent = teacherSet ? '오른쪽' : '뜻';
  for (const [side, type] of [['left', 'term'], ['right', 'def']]) {
    $(type === 'term' ? 'terms' : 'defs').replaceChildren(...shuffle(round[side]).map((card) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `tile ${type}`;
      tile.textContent = card.text;
      tile.setAttribute('aria-pressed', 'false');
      if (card.id !== undefined) cardIdOf.set(tile, card.id);
      else pairOf.set(tile, card.index);
      tile.addEventListener('click', () => onTileClick(tile));
      return tile;
    }));
  }
  // the two columns share their rows (CSS subgrid): one row for the heading, then one per line of cards
  const lines = Math.max(round.left.length, round.right.length);
  const board = document.querySelector('.board');
  board.style.setProperty('--rows', String(lines + 1));
  board.style.setProperty('--rows-wide', String(Math.ceil(lines / 2) + 1)); // phone held sideways: two cards a line
  $('terms').querySelector('.tile').focus();
}

/** Are the two cards a pair? The game knows for its own words; for teacher content the shell (server) decides. */
function isPair(term, def) {
  if (!teacherSet) return Promise.resolve(pairOf.get(term) === pairOf.get(def));
  return sdk.checkAnswer(rounds[roundIndex].itemId, cardIdOf.get(term), cardIdOf.get(def));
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
  const total = rounds.length ? totalPairs() : 0;
  $('progressFill').style.width = `${total ? Math.round((matchedPairs / total) * 100) : 0}%`;
}

async function onTileClick(tile) {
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
  const run = startedAt;
  locked = true;
  tile.classList.add('checking');
  first.classList.add('checking');
  let pair;
  try {
    pair = await isPair(term, def);
  } catch {
    pair = null; // the shell could not answer: no penalty, choose again
  }
  tile.classList.remove('checking');
  first.classList.remove('checking');
  if (!playing || startedAt !== run) return; // the run ended (or restarted) while asking
  locked = false;
  if (pair === null) {
    select(first, false);
    setFeedback('짝인지 확인하지 못했어요. 다시 골라 주세요.', 'bad');
    return;
  }
  if (pair) {
    for (const t of [first, tile]) {
      select(t, false);
      t.classList.add('matched');
      t.disabled = true;
    }
    matchedPairs++;
    roundMatched++;
    foundPairs.push({ round: roundIndex, left: term.textContent, right: def.textContent });
    showScore();
    setFeedback(`짝이에요! ${term.textContent}: ${def.textContent}. 지금 ${scoreOf(matchedPairs, mistakes)}점.`, 'good');
    if (canReport()) progressInFlight = sdk.reportProgress(matchedPairs / totalPairs()).catch(() => {});
    if (roundMatched < rounds[roundIndex].pairCount) {
      ($('terms').querySelector('.tile:not(.matched)') || $('defs').querySelector('.tile:not(.matched)')).focus();
    } else if (roundIndex + 1 < rounds.length) {
      locked = true;
      setFeedback(`문항 ${roundIndex + 1}을 다 풀었어요! 다음 문항으로 넘어가요.`, 'good');
      finishTimer = setTimeout(() => { finishTimer = null; locked = false; showRound(roundIndex + 1); }, FINISH_MS * 2);
    } else {
      finishTimer = setTimeout(endGame, FINISH_MS);
    }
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
  return buildResult({ matched: matchedPairs, mistakes, pairCount: rounds.length ? totalPairs() : plannedPairs(), durationMs });
}

/** Pairs a run will have, before it starts (a result sent before the start still needs a total). */
function plannedPairs() {
  return teacherSet ? teacherSet.items.reduce((sum, item) => sum + item.pairCount, 0) : wordConfig.pairCount;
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
  const all = rounds.length > 0 && matchedPairs === totalPairs();
  $('endBadge').textContent = all ? '클리어!' : '여기까지!';
  $('endBadge').classList.toggle('clear', all);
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

/**
 * The pairs of the run again, so the end screen doubles as a review. Built-in words: every pair, found ones marked.
 * Teacher content: the found pairs and, per item, how many were missed (the game never learns the answers).
 */
function showReview() {
  const line = (cls, mark, left, rest) => {
    const li = document.createElement('li');
    li.className = cls;
    const b = document.createElement('b');
    b.textContent = left;
    li.append(b, rest); // the ✓ / – mark is drawn by CSS (li.found / li.missed), not read out twice
    return li;
  };
  if (!teacherSet) {
    const found = new Set(foundPairs.map((f) => f.left));
    const round = rounds[0];
    $('reviewList').replaceChildren(...(round ? round.left : []).map((card) => {
      const def = round.right.find((d) => d.index === card.index).text;
      return found.has(card.text) ? line('found', '✓ ', card.text, ` : ${def}`) : line('missed', '· ', card.text, ` : ${def} (못 찾음)`);
    }));
    return;
  }
  const rows = [];
  rounds.forEach((round, i) => {
    for (const f of foundPairs.filter((p) => p.round === i)) rows.push(line('found', '✓ ', f.left, ` : ${f.right}`));
    const missed = round.pairCount - foundPairs.filter((p) => p.round === i).length;
    if (missed > 0) rows.push(line('missed', '· ', `문항 ${i + 1}${round.title ? ` ${round.title}` : ''}`, ` : 못 찾은 짝 ${missed}개`));
  });
  $('reviewList').replaceChildren(...rows);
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
  if (Array.isArray(info.permissions) && info.permissions.includes('content')) {
    try {
      teacherSet = usableSet(await sdk.loadContent());
    } catch {
      teacherSet = null; // the shell has no content for this game: the built-in words
    }
  }
  showWordSet();
  preview = info.mode === 'preview';
  $('connectStatus').textContent = preview ? '미리보기예요. 결과는 보내지 않아요.' : '';
  $('playerTag').textContent = `참가자: ${info.alias}${preview ? ' (미리보기)' : ''}`;
  $('hud').hidden = false;
  sdk.onEnd(() => { onTeacherEnd(); });
  sdk.onPause(() => setPaused(true));
  sdk.onResume(() => setPaused(false));
}

/** The teacher's set with only the matching items a round can use, or null. */
function usableSet(set) {
  if (!set || !Array.isArray(set.items)) return null;
  const items = set.items.filter((item) => item && item.type === 'matching' && Number.isInteger(item.pairCount)
    && item.pairCount >= 1 && Array.isArray(item.left) && Array.isArray(item.right)
    && item.pairCount <= Math.min(item.left.length, item.right.length));
  return items.length ? { ...set, items } : null;
}

function showWordSet() {
  $('setBadge').textContent = teacherSet
    ? `선생님 문항 · ${teacherSet.title || '문항 세트'} · 문항 ${teacherSet.items.length}개 · 짝 ${plannedPairs()}개`
    : `${wordConfig.set.label} 낱말 · ${wordConfig.pairCount}쌍`;
}

$('startBtn').addEventListener('click', startGame);
$('retryBtn').addEventListener('click', startGame);
$('resendBtn').addEventListener('click', onResendClick);
$('exitBtn').addEventListener('click', onExitClick);

showWordSet();
connect().finally(() => { refreshButtons(); });
