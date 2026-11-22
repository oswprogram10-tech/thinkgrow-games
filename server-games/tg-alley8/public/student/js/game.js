/**
 * 『8번 골목』 (The 8th Alley) - 학생용 3D 무봉제 보행 루프 클라이언트
 * Three.js (WebGL) + Web Audio API + WebSocket
 */

(function () {
  'use strict';

  // --- 튜토리얼 퀴즈 (0번 골목 전용) ---
  const TUTORIAL_QUIZ = {
    id: 0,
    subject: "연습",
    question: "여기는 연습 골목이에요. 알림판 문제가 맞으면(O) 앞으로, 틀리면(X) 뒤로 걸어가요. 앞으로 걸어가서 1번 골목으로 가 보세요!",
    answer: "O",
    explanation: "연습 골목에서는 앞으로 걸어가면 돼요. 문제가 맞으면(O) 앞으로, 틀리면(X) 뒤로 돌아서 걸어가요."
  };

  // --- 1~8번 골목의 문제: 서버가 학생마다 정해 보낸다(과목과 질문만. 정답은 서버만 알고, 판정도 서버가 한다) ---
  let questions = [];

  // --- WebSocket 교사 서버 연동 (TgClient.socket: 끊기면 스스로 다시 붙는다) ---
  let sessionId = null;        // join_ok를 받은 뒤의 내 id (이 값이 있어야 움직일 수 있다)
  let joinedRunId = null;      // 마지막으로 입장한 판(run)
  let playerName = '익명';
  let wsHandle = null;
  // 서버에 보낼 것: 고른 통로(choose)는 판정을 기다리는 동안 pendingChoice로, 다시 하기(retry)·다시 플레이(replay)는
  // 끊긴 동안 outbox에 모아 두었다가 같은 판에 다시 붙으면 보낸다(새 판이면 버린다).
  let outbox = [];
  let pendingChoice = null;    // { stage, choice }
  let joinedHere = false;      // 지금 연결에서 join_ok를 받았나(받기 전에는 모아 둔다: 새 판인지 모른다)
  let sessionEndedNow = false;

  // 수업 설정(교사가 정함): 틀렸을 때 1번부터(restart) 또는 그 골목만(retry). 섞기는 서버가 문제를 정할 때 쓴다.
  let settings = { shuffle: true, onWrong: 'restart' };
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function quizFor(stage) {
    if (stage === 0) return TUTORIAL_QUIZ;
    return questions[stage - 1] || { subject: '', question: '선생님 서버에서 문제를 받는 중이에요.' };
  }
  function applySettings(value) {
    if (!value || typeof value !== 'object') return;
    settings = { shuffle: value.shuffle !== false, onWrong: value.onWrong === 'retry' ? 'retry' : 'restart' };
    const rule = document.getElementById('rule-wrong');
    if (rule) rule.textContent = settings.onWrong === 'retry' ? '틀리면 그 골목을 다시 해요.' : '틀리면 1번 골목부터 다시 해요.';
  }

  // 소리로 읽어 주기(기기에 한국어 음성이 있을 때). 없으면 읽기 버튼을 숨긴다.
  const canSpeak = 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';
  function speak(text) {
    if (!canSpeak || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch { /* 읽어 주지 못해도 게임은 계속된다 */ }
  }
  function stopSpeaking() { if (canSpeak) { try { window.speechSynthesis.cancel(); } catch { /* ignore */ } } }

  /** 버튼에 포커스(창이 열리면 키보드로 바로 누를 수 있게) */
  function focusSoon(id) {
    setTimeout(() => { const el = document.getElementById(id); if (el && el.offsetParent !== null) el.focus(); }, 60);
  }
  /** 시작·일시정지 덮개: 숨길 때는 inert로 Tab·화면 읽기에서도 빼고, 보일 때는 시작 버튼에 포커스 */
  function setBlocker(on) {
    const blocker = document.getElementById('blocker');
    if (!blocker) return;
    blocker.style.opacity = on ? '1' : '0';
    blocker.style.pointerEvents = on ? 'auto' : 'none';
    blocker.inert = !on;
    if (on && blocker.style.display !== 'none') focusSoon('start-btn');
  }

  // 포인터 잠금: 허용되지 않거나 브라우저가 막으면 잠금 없이 계속 플레이한다
  // (이동은 키보드, 시선은 마우스를 누른 채 끌기).
  const lockState = { fallback: false };
  let graphicsLost = false; // 3D 화면(WebGL)을 잃었다: 배너가 그 안내를 계속 보여 준다

  function showConn(text, ok) {
    const dot = document.getElementById('server-status-dot');
    const pill = document.getElementById('server-status-pill');
    const txt = document.getElementById('server-status-text');
    if (dot) dot.style.background = ok ? '#57f287' : '#ff6b6e';
    if (pill) pill.style.borderColor = ok ? 'rgba(87, 242, 135, 0.45)' : 'rgba(255, 107, 110, 0.45)';
    if (txt) txt.textContent = text;
    const banner = document.getElementById('conn-banner');
    if (banner) banner.style.display = ((!ok && sessionId) || graphicsLost) ? 'block' : 'none';
  }

  function releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
    if (lockState.fallback && window._game) window._game.isLocked = false;
  }

  function requestLock(game) {
    const fail = () => {
      lockState.fallback = true;
      if (game) {
        game.isLocked = true;
        setBlocker(false);
      }
    };
    try {
      lockState.fallback = false;
      const result = document.body.requestPointerLock();
      if (result && typeof result.catch === 'function') result.catch(fail);
    } catch (e) {
      fail();
    }
  }

  function showSessionEnded(on) {
    sessionEndedNow = on;
    if (on) { releaseLock(); pendingChoice = null; hideJudgeWait(); }
    const endModal = document.getElementById('session-ended-modal');
    if (endModal) endModal.style.display = on ? 'flex' : 'none';
  }

  function applyQuestions(list) {
    if (!Array.isArray(list) || list.length !== 8) return;
    const changed = JSON.stringify(list) !== JSON.stringify(questions);
    questions = list.map((q) => ({ subject: String(q.subject || ''), question: String(q.question || '') }));
    if (changed && window._game) window._game.updateQuizDisplays();
  }

  function send(data) {
    return !!(joinedHere && wsHandle && wsHandle.isOpen && wsHandle.send(JSON.stringify(data)));
  }
  /** 모아 둔 다시 하기·다시 플레이를 차례대로 보낸다(보내지 못한 것부터는 남긴다). 보낸 것이 있었으면 true. */
  function flushOutbox() {
    let sent = false;
    while (outbox.length && send(outbox[0])) { outbox.shift(); sent = true; }
    return sent;
  }
  /** 다시 하기·다시 플레이: 앞에 모아 둔 것을 먼저 보내고 지금 보내거나, 같은 판에 다시 붙을 때 보낸다. */
  function sendOut(data) {
    flushOutbox();
    if (!outbox.length && send(data)) return;
    if (outbox.length < 20 && !outbox.some((d) => d.type === data.type)) outbox.push(data);
  }
  function sendChoice() {
    if (pendingChoice) send({ type: 'choose', stage: pendingChoice.stage, choice: pendingChoice.choice });
  }

  function onJoinOk(msg) {
    const game = window._game;
    const firstTime = joinedRunId === null;
    const newRun = !firstTime && msg.run_id !== joinedRunId;
    sessionId = msg.sessionId;
    joinedRunId = msg.run_id;
    joinedHere = true;
    applySettings(msg.settings);
    applyQuestions(msg.questions);
    showConn('🟢 선생님 게임 서버 연결됨', true);
    const p = msg.progress || { stage: 0, status: 'playing', attempts: 0 };
    if (firstTime) {
      document.getElementById('lobby-modal').style.display = 'none';
      document.getElementById('blocker').style.display = 'flex';
      setBlocker(p.status !== 'finished'); // 이미 탈출했으면 승리 화면이 앞에 있다(그 버튼에 포커스)
      if (game) game.restoreProgress(p, msg.wrong);
    } else if (newRun && game) {
      // 선생님이 방을 다시 열었다: 새 판이 시작된다. 옛 판에 보내려던 것은 버린다.
      outbox = [];
      pendingChoice = null;
      hideJudgeWait();
      releaseLock();
      document.getElementById('explanation-modal').style.display = 'none';
      document.getElementById('victory-screen').style.display = 'none';
      game.restoreProgress(p, msg.wrong);
      game.startTime = Date.now();
      document.getElementById('blocker').style.display = 'flex';
      setBlocker(true);
    } else if (game) {
      // 같은 판에 다시 붙었다. 판정을 기다리던 통로가 있으면: 서버도 그 골목에 있으면 다시 묻고,
      // 아니면(판정은 났는데 답을 못 받음) 서버가 아는 자리로 맞춘다.
      // 끊긴 동안 누른 다시 하기·다시 플레이를 먼저 보낸다. 보냈으면 서버의 자리가 그만큼 바뀌므로, 기다리던
      // 통로는 서버가 그 골목을 시작한 뒤(최소 시간)에 다시 묻는다. 맞지 않으면 서버가 자리를 알려 준다.
      const flushed = flushOutbox();
      if (pendingChoice) {
        if (flushed) setTimeout(sendChoice, 450);
        else if (p.stage === pendingChoice.stage && p.status === 'playing') sendChoice();
        else { pendingChoice = null; hideJudgeWait(); game.restoreProgress(p, msg.wrong); }
      } else if (!flushed && !(p.status === 'wrong' && game.sessionStatus === 'wrong')
                 && (p.stage !== game.currentStage || p.status !== game.sessionStatus)) {
        game.restoreProgress(p, msg.wrong);
      }
    }
    showSessionEnded(msg.sessionEnded === true);
  }

  function wsStart() {
    wsHandle = TgClient.socket('ws/student', {
      onopen: function () {
        joinedHere = false;
        wsHandle.send(JSON.stringify({ type: 'student_join' }));
      },
      onmessage: function (e) {
        let msg;
        try { msg = JSON.parse(e.data); } catch { return; }
        const game = window._game;
        if (msg.type === 'join_ok') {
          onJoinOk(msg);
        } else if (msg.type === 'join_error') {
          showConn('입장할 수 없어요: ' + (msg.reason || ''), false);
        } else if (msg.type === 'questions') {
          applyQuestions(msg.questions);
        } else if (msg.type === 'judged') {
          if (game && pendingChoice && msg.stage === pendingChoice.stage) {
            pendingChoice = null;
            hideJudgeWait();
            game.applyVerdict(msg);
          }
        } else if (msg.type === 'settings_update') {
          applySettings(msg.settings); // 오답 규칙은 다음 오답부터 쓰인다
        } else if (msg.type === 'session_ended') {
          showSessionEnded(true);
        } else if (msg.type === 'progress_sync') {
          // 서버가 받지 않은 것(골목이 다름, 너무 빠름 등): 서버가 아는 자리로 맞춘다.
          pendingChoice = null;
          hideJudgeWait();
          applyQuestions(msg.questions);
          if (game && msg.progress) game.restoreProgress(msg.progress, msg.wrong);
        }
      },
      onclose: function (e) {
        joinedHere = false;
        if (e && e.code === 4001) {
          // 같은 계정이 다른 화면에서 열렸다: 이 화면은 멈춘다(다시 붙으면 서로 밀어내기 때문).
          wsHandle.close();
          sessionId = null;
          outbox = [];
          pendingChoice = null;
          hideJudgeWait();
          releaseLock();
          const txt = document.getElementById('server-status-text');
          if (txt) txt.textContent = '다른 화면에서 접속해서 이 화면은 멈췄어요.';
          const banner = document.getElementById('conn-banner');
          if (banner) { banner.textContent = '다른 화면에서 접속해서 이 화면은 멈췄어요.'; banner.style.display = 'block'; }
          return;
        }
        showConn('🔴 연결이 끊겼어요. 다시 연결하는 중...', false);
      },
    });
  }

  // 판정을 기다리는 동안(보통 아주 짧다) 0.4초가 넘으면 "확인하는 중"을 보인다.
  let judgeWaitTimer = null;
  function showJudgeWaitSoon() {
    clearTimeout(judgeWaitTimer);
    judgeWaitTimer = setTimeout(() => { const el = document.getElementById('judge-wait'); if (el) el.style.display = 'block'; }, 400);
  }
  function hideJudgeWait() {
    clearTimeout(judgeWaitTimer);
    const el = document.getElementById('judge-wait');
    if (el) el.style.display = 'none';
  }

  // --- 사운드 시스템 (Web Audio API) ---
  const AMBIENT_GAIN = 0.04;
  class SoundManager {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.ambientNode = null;
    }

    init() {
      if (!this.ctx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        this.startAmbience();
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      // The ambient noise is one endless node, not a sound per event: mute it here too.
      if (this.ambientNode) this.ambientNode.gain.value = this.muted ? 0 : AMBIENT_GAIN;
      return this.muted;
    }

    startAmbience() {
      if (!this.ctx || this.ambientNode) return;
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : AMBIENT_GAIN;

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      whiteNoise.start(0);
      this.ambientNode = gain;
    }

    playFootstep(isSprinting) {
      if (this.muted || !this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const freq = isSprinting ? 120 : 95;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, this.ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.09);
    }

    playCorrect() {
      if (this.muted || !this.ctx) return;
      const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.1);
        gain.gain.setValueAtTime(0.0, this.ctx.currentTime + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + idx * 0.1 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.1 + 0.6);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + idx * 0.1);
        osc.stop(this.ctx.currentTime + idx * 0.1 + 0.65);
      });
    }

    playWrong() {
      if (this.muted || !this.ctx) return;
      [185.0, 196.0].forEach(freq => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.46);
      });
    }

    playWhoosh() {
      if (this.muted || !this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(80, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(280, this.ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.25);
    }

    playVictory() {
      if (this.muted || !this.ctx) return;
      const fanfare = [523.25, 659.25, 783.99, 1046.50];
      fanfare.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + idx * 0.14);
        gain.gain.setValueAtTime(0.2, this.ctx.currentTime + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + idx * 0.14 + 0.8);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(this.ctx.currentTime + idx * 0.14);
        osc.stop(this.ctx.currentTime + idx * 0.14 + 0.85);
      });
    }

    playShutter() {
      if (this.muted || !this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(75, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(22, this.ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.35, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.38);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);

      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(320, this.ctx.currentTime + 0.04);
      osc2.frequency.exponentialRampToValueAtTime(140, this.ctx.currentTime + 0.5);
      gain2.gain.setValueAtTime(0.1, this.ctx.currentTime + 0.04);
      gain2.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.55);
      osc2.connect(gain2);
      gain2.connect(this.ctx.destination);
      osc2.start(this.ctx.currentTime + 0.04);
      osc2.stop(this.ctx.currentTime + 0.6);
    }
  }

  const sound = new SoundManager();

  // 알림판에서 문제 글이 들어가는 칸(1024×512 캔버스): 과목 칸 아래부터 정답 안내 띠 위까지.
  const BOARD_TEXT = { top: 198, bottom: 402, width: 900 };

  /** 줄 나누기: 띄어쓰기에서 먼저 나누고, 한 낱말이 한 줄보다 길면 글자 단위로 나눈다. */
  function wrapText(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    const fits = (t) => ctx.measureText(t).width <= maxWidth;
    for (const word of text.split(/(\s+)/)) {
      if (!word) continue;
      if (fits(line + word)) { line += word; continue; }
      if (line.trim()) lines.push(line.trimEnd());
      line = word.trimStart();
      while (line && !fits(line)) {
        const chars = Array.from(line);
        let n = chars.length - 1;
        while (n > 1 && !fits(chars.slice(0, n).join(''))) n -= 1;
        lines.push(chars.slice(0, n).join(''));
        line = chars.slice(n).join('');
      }
    }
    if (line.trim()) lines.push(line.trimEnd());
    return lines.length ? lines : [''];
  }

  // --- 절차적 텍스처 생성기 ---
  const TextureGenerator = {
    createBrick() {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#6d2621';
      ctx.fillRect(0, 0, 512, 512);
      const rows = 16, cols = 8;
      const rowHeight = 512 / rows, colWidth = 512 / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2 === 0) ? 0 : colWidth / 2;
        for (let c = -1; c <= cols; c++) {
          const x = c * colWidth + offset;
          const y = r * rowHeight;
          const rVar = Math.floor(135 + (Math.random() * 40 - 20));
          const gVar = Math.floor(45 + (Math.random() * 20 - 10));
          const bVar = Math.floor(38 + (Math.random() * 20 - 10));
          ctx.fillStyle = `rgb(${rVar}, ${gVar}, ${bVar})`;
          ctx.fillRect(x + 2, y + 2, colWidth - 4, rowHeight - 4);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          if (Math.random() > 0.4) {
            ctx.fillRect(x + 4, y + 4, (colWidth - 8) * Math.random(), (rowHeight - 8) * Math.random());
          }
        }
      }
      return new THREE.CanvasTexture(canvas);
    },

    createAsphalt() {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#22262c';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 20000; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        const shade = Math.floor(20 + Math.random() * 45);
        ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.5)`;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
      ctx.strokeStyle = '#111417';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 492);
      return new THREE.CanvasTexture(canvas);
    },

    createPlasterWall() {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#838891';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 4000; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        const alpha = Math.random() * 0.15;
        ctx.fillStyle = Math.random() > 0.5 ? `rgba(40,40,40,${alpha})` : `rgba(220,220,220,${alpha})`;
        ctx.fillRect(x, y, 4 + Math.random() * 8, 4 + Math.random() * 8);
      }
      return new THREE.CanvasTexture(canvas);
    },

    createSignTexture(stageNumber) {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = stageNumber === 0 ? '#10ac84' : '#0984e3';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 12;
      ctx.strokeRect(16, 16, 480, 224);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 42px "Malgun Gothic", sans-serif';
      ctx.fillText(stageNumber === 0 ? '우리 동네 연습 골목' : '우리 동네 안심 귀갓길', 256, 75);
      ctx.font = stageNumber === 0 ? '900 68px "Malgun Gothic", sans-serif' : '900 88px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#ffeaa7';
      ctx.fillText(stageNumber === 0 ? '연습 골목' : `${stageNumber}번 골목`, 256, 165);
      return new THREE.CanvasTexture(canvas);
    },

    createQuizBoardTexture(quiz, stageNum) {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 512;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#1e272e';
      ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeStyle = stageNum === 0 ? '#10ac84' : '#f1c40f';
      ctx.lineWidth = 12;
      ctx.strokeRect(16, 16, 992, 480);
      ctx.fillStyle = stageNum === 0 ? '#10ac84' : '#d63031';
      ctx.fillRect(28, 28, 968, 80);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 40px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(stageNum === 0 ? '[알림판] 연습 골목 - 게임 방법' : `[알림판] ${stageNum}번 골목 - O/X 문제`, 50, 68);

      // 과목 칸은 글자 폭에 맞춘다(넘치면 글자를 줄인다).
      const subjectText = `과목: ${quiz.subject || '-'}`;
      let subjectSize = 30;
      ctx.font = `bold ${subjectSize}px "Malgun Gothic", sans-serif`;
      while (ctx.measureText(subjectText).width > 860 && subjectSize > 16) {
        subjectSize -= 2;
        ctx.font = `bold ${subjectSize}px "Malgun Gothic", sans-serif`;
      }
      const chipW = Math.min(900, Math.max(220, ctx.measureText(subjectText).width + 40));
      ctx.fillStyle = '#0984e3';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(50, 130, chipW, 50, 12) : ctx.rect(50, 130, chipW, 50);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(subjectText, 50 + chipW / 2, 155);

      // 문제는 과목 칸과 아래 띠 사이에 다 들어가게: 길면 글자를 줄이고, 그래도 넘치면 끝을 "…"로.
      const board = TextureGenerator.layoutQuestion(ctx, quiz.question);
      ctx.fillStyle = '#f5f6fa';
      ctx.font = `bold ${board.size}px "Malgun Gothic", sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      board.lines.forEach((line, i) => ctx.fillText(line, 60, BOARD_TEXT.top + i * board.lineHeight));

      ctx.fillStyle = '#2d3436';
      ctx.fillRect(28, 410, 968, 74);
      ctx.fillStyle = '#ffeaa7';
      ctx.font = '900 32px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('[ 맞으면 O: 앞으로 ⬆ ]       |       [ 틀리면 X: 뒤로 ⬇ ]', 512, 447);

      return new THREE.CanvasTexture(canvas);
    },

    /** Lines of a question on the board: the largest size (38px down to 22px) at which it fits. */
    layoutQuestion(ctx, text) {
      const height = BOARD_TEXT.bottom - BOARD_TEXT.top;
      let last = null;
      for (let size = 38; size >= 22; size -= 2) {
        ctx.font = `bold ${size}px "Malgun Gothic", sans-serif`;
        const lineHeight = Math.round(size * 1.42);
        const lines = wrapText(ctx, String(text || ''), BOARD_TEXT.width);
        last = { size, lineHeight, lines, cut: false };
        if (lines.length * lineHeight <= height) return last;
      }
      // still too long at the smallest size (only an old saved quiz can be): keep what fits and end with "…"
      const keep = Math.max(1, Math.floor(height / last.lineHeight));
      const lines = last.lines.slice(0, keep);
      const chars = Array.from(lines[keep - 1]);
      while (chars.length && ctx.measureText(chars.join('') + '…').width > BOARD_TEXT.width) chars.pop();
      lines[keep - 1] = chars.join('') + '…';
      return { ...last, lines, cut: true };
    },

    createCorridorSign(text, isGreen) {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = isGreen ? '#1d7a43' : '#b03024'; // 흰 글자와 대비 4.5 이상
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 500, 116);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 42px "Malgun Gothic", sans-serif';
      ctx.fillText(text, 256, 64);
      return new THREE.CanvasTexture(canvas);
    },

    createAwning(color1, color2) {
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const stripeW = 32;
      for (let x = 0; x < 256; x += stripeW * 2) {
        ctx.fillStyle = color1; ctx.fillRect(x, 0, stripeW, 256);
        ctx.fillStyle = color2; ctx.fillRect(x + stripeW, 0, stripeW, 256);
      }
      for (let y = 0; y < 256; y += 4) {
        ctx.fillStyle = 'rgba(0,0,0,0.03)'; ctx.fillRect(0, y, 256, 2);
      }
      return new THREE.CanvasTexture(canvas);
    },

    createBunsikStore() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f5ecd7'; ctx.fillRect(0, 0, 1024, 680);
      ctx.strokeStyle = '#e0d2b4'; ctx.lineWidth = 2;
      for (let y = 0; y < 680; y += 40) ctx.strokeRect(0, y, 1024, 40);

      ctx.fillStyle = '#b71540'; ctx.fillRect(30, 24, 964, 140);
      ctx.strokeStyle = '#ffeaa7'; ctx.lineWidth = 8;
      ctx.strokeRect(36, 30, 952, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 78px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('골 목 분 식', 512, 94);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(50, 190, 420, 440);
      const warmGrad = ctx.createLinearGradient(50, 190, 50, 630);
      warmGrad.addColorStop(0, 'rgba(255, 121, 63, 0.7)');
      warmGrad.addColorStop(1, 'rgba(255, 177, 66, 0.25)');
      ctx.fillStyle = warmGrad; ctx.fillRect(55, 195, 410, 430);
      ctx.fillStyle = '#bdc3c7'; ctx.fillRect(60, 460, 400, 70);
      ctx.fillStyle = '#e74c3c'; ctx.fillRect(75, 470, 170, 50);
      ctx.fillStyle = '#f1c40f'; ctx.fillRect(265, 470, 180, 50);

      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 14;
      ctx.strokeRect(50, 190, 420, 340);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(58, 198, 404, 80);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(500, 190, 470, 440);
      ctx.fillStyle = 'rgba(255, 220, 120, 0.35)';
      ctx.fillRect(508, 198, 454, 424);
      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 10;
      ctx.strokeRect(508, 198, 220, 424);
      ctx.strokeRect(732, 198, 224, 424);
      ctx.fillStyle = '#ecf0f1'; ctx.fillRect(748, 360, 14, 130);
      return new THREE.CanvasTexture(canvas);
    },

    createStationeryStore() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#eaf2f8'; ctx.fillRect(0, 0, 1024, 680);
      ctx.strokeStyle = '#d4e6f1'; ctx.lineWidth = 2;
      for (let y = 0; y < 680; y += 40) ctx.strokeRect(0, y, 1024, 40);

      ctx.fillStyle = '#0984e3'; ctx.fillRect(30, 24, 964, 140);
      ctx.strokeStyle = '#ffeaa7'; ctx.lineWidth = 8;
      ctx.strokeRect(36, 30, 952, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 78px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('무 지 개 문 구', 512, 94);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(50, 190, 480, 440);
      ctx.fillStyle = 'rgba(116, 185, 255, 0.3)';
      ctx.fillRect(58, 198, 464, 424);
      ctx.fillStyle = '#d2b48c';
      ctx.fillRect(70, 340, 440, 16); ctx.fillRect(70, 470, 440, 16);

      const toyColors = ['#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#fd79a8'];
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = toyColors[i % toyColors.length];
        ctx.fillRect(85 + i * 60, 280 + (i % 2) * 15, 45, 60 - (i % 2) * 15);
      }
      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 12;
      ctx.strokeRect(50, 190, 480, 440);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(560, 190, 410, 440);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.fillRect(568, 198, 394, 424);
      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 10;
      ctx.strokeRect(568, 198, 195, 424); ctx.strokeRect(767, 198, 195, 424);
      return new THREE.CanvasTexture(canvas);
    },

    createSuperStore() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f8f9fa'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#20bf6b'; ctx.fillRect(30, 24, 964, 140);
      ctx.strokeStyle = '#f7b731'; ctx.lineWidth = 8;
      ctx.strokeRect(36, 30, 952, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 78px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('신 흥 슈 퍼', 512, 94);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(50, 190, 924, 440);
      ctx.fillStyle = 'rgba(46, 213, 115, 0.25)'; ctx.fillRect(58, 198, 908, 424);
      const drinkColors = ['#eb3b5a', '#20bf6b', '#3867d6', '#f7b731', '#8854d0', '#2d98da'];
      for (let shelf = 0; shelf < 3; shelf++) {
        const shelfY = 270 + shelf * 100;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(70, shelfY + 50, 540, 10);
        for (let col = 0; col < 11; col++) {
          ctx.fillStyle = drinkColors[(shelf * 3 + col) % drinkColors.length];
          ctx.fillRect(80 + col * 48, shelfY, 32, 50);
        }
      }
      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 10;
      ctx.strokeRect(58, 198, 290, 424); ctx.strokeRect(352, 198, 290, 424); ctx.strokeRect(646, 198, 320, 424);
      return new THREE.CanvasTexture(canvas);
    },

    createLaundryStore() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f1f2f6'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#2c3e50'; ctx.fillRect(30, 24, 964, 140);
      ctx.strokeStyle = '#00d2d3'; ctx.lineWidth = 8;
      ctx.strokeRect(36, 30, 952, 128);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 78px "Malgun Gothic", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('행 복 세 탁', 512, 94);

      ctx.fillStyle = '#1e272e'; ctx.fillRect(50, 190, 530, 440);
      ctx.fillStyle = 'rgba(0, 210, 211, 0.25)'; ctx.fillRect(58, 198, 514, 424);
      ctx.fillStyle = '#bdc3c7'; ctx.fillRect(70, 250, 490, 10);

      const suitColors = ['#34495e', '#2c3e50', '#7f8c8d', '#2980b9'];
      for (let s = 0; s < 6; s++) {
        const suitX = 90 + s * 78;
        ctx.fillStyle = suitColors[s % suitColors.length];
        ctx.fillRect(suitX + 8, 275, 48, 240);
      }
      ctx.strokeStyle = '#2c3e50'; ctx.lineWidth = 12;
      ctx.strokeRect(50, 190, 530, 440);
      ctx.strokeRect(618, 198, 344, 424);
      return new THREE.CanvasTexture(canvas);
    },

    createHouse1() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#8b2e2b'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#95a5a6'; ctx.fillRect(0, 230, 1024, 25);
      ctx.fillStyle = '#1b4332'; ctx.fillRect(75, 270, 305, 400);
      ctx.strokeStyle = '#2d6a4f'; ctx.lineWidth = 8; ctx.strokeRect(75, 270, 305, 400);
      ctx.fillStyle = '#1e272e'; ctx.fillRect(460, 280, 500, 360);
      ctx.fillStyle = '#ffeaa7'; ctx.fillRect(470, 290, 480, 340);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
      for (let bx = 495; bx <= 930; bx += 38) {
        ctx.beginPath(); ctx.moveTo(bx, 290); ctx.lineTo(bx, 630); ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    },

    createHouse2() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#d2d7de'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#2d3436'; ctx.fillRect(60, 265, 290, 405);
      ctx.fillStyle = '#1e272e'; ctx.fillRect(410, 275, 550, 370);
      ctx.fillStyle = '#fff4cc'; ctx.fillRect(420, 285, 530, 350);
      ctx.strokeStyle = '#dfe4ea'; ctx.lineWidth = 7;
      for (let bx = 445; bx <= 930; bx += 36) {
        ctx.beginPath(); ctx.moveTo(bx, 285); ctx.lineTo(bx, 635); ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    },

    createHouse3() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#934437'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#a0522d'; ctx.fillRect(65, 275, 320, 385);
      ctx.fillStyle = '#d63031'; ctx.fillRect(395, 340, 38, 55);
      ctx.fillStyle = '#1e272e'; ctx.fillRect(460, 280, 490, 360);
      ctx.fillStyle = '#fff0d4'; ctx.fillRect(470, 290, 470, 340);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
      for (let bx = 490; bx <= 920; bx += 40) {
        ctx.beginPath(); ctx.moveTo(bx, 290); ctx.lineTo(bx, 630); ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    },

    createHouse4() {
      const canvas = document.createElement('canvas');
      canvas.width = 1024; canvas.height = 680;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#dcdde1'; ctx.fillRect(0, 0, 1024, 680);
      ctx.fillStyle = '#2f3640'; ctx.fillRect(60, 265, 310, 405);
      ctx.fillStyle = '#1e272e'; ctx.fillRect(430, 275, 530, 370);
      ctx.fillStyle = '#ffeaa7'; ctx.fillRect(440, 285, 510, 350);
      ctx.strokeStyle = '#2f3640'; ctx.lineWidth = 7;
      for (let by = 305; by <= 620; by += 28) {
        ctx.beginPath(); ctx.moveTo(440, by); ctx.lineTo(950, by); ctx.stroke();
      }
      return new THREE.CanvasTexture(canvas);
    }
  };

  // --- 8번 골목 게임 메인 클래스 ---
  class AlleyGame {
    constructor() {
      this.currentStage = 0; // 0번 = 튜토리얼
      this.attemptsCount = 0;
      this.sessionStatus = 'playing';
      this.startTime = Date.now();
      this.isLocked = false;
      this.isTransitioning = false;
      // 판이 바뀌거나 서버 기준으로 다시 맞추면 1 늘어난다: 그 전에 건 전환 타이머는 아무것도 하지 않는다.
      this.epoch = 0;

      // 물리 및 카메라
      this.playerPos = new THREE.Vector3(0, 1.6, -10);
      this.playerVel = new THREE.Vector3();
      this.yaw = Math.PI; // 골목길 앞쪽(+Z)을 향해 봄
      this.pitch = 0;
      this.headBobTimer = 0;
      this.stepTimer = 0;

      this.keys = { forward: false, backward: false, left: false, right: false, turnLeft: false, turnRight: false, sprint: false };
      this.sound = sound; // 시험에서 소리 상태를 보려고 둔다
      this.quizFor = quizFor; // 시험용: 골목에 나온 문제
      // 시험용: 알림판에 문제가 어떻게 들어가는지(글자 크기, 줄)
      this.boardLayout = (text) => TextureGenerator.layoutQuestion(document.createElement('canvas').getContext('2d'), text);

      // Three.js 코어
      this.scene = null;
      this.camera = null;
      this.renderer = null;

      // 텍스처 캐시
      this.textures = {};

      // 3D 메시 참조
      this.quizBoardMesh = null;
      this.stageSignMesh = null;
      this.shutterFront = null;
      this.shutterBack = null;
      this.exitLight = null;

      // 셔터 닫힘 상태
      this.shutterFrontClosed = false;
      this.shutterBackClosed = false;

      this.init();
    }

    init() {
      this.setupScene();
      this.setupTextures();
      this.buildWorld();
      this.setupControls();
      this.setupUIEvents();
      this.loadStage(0);

      this.lastTime = performance.now();
      requestAnimationFrame(this.animate.bind(this));
      window._game = this;
    }

    setupScene() {
      const container = document.getElementById('canvas-container');
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0c0f14);
      this.scene.fog = new THREE.FogExp2(0x0c0f14, 0.018);

      this.camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 200);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.position.copy(this.playerPos);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      // 픽셀 비율은 1.5까지(고해상도 화면에서 GPU가 그릴 점이 2배 대신 1.5배로)
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      container.appendChild(this.renderer.domElement);
      // 그래픽 메모리가 모자라 3D 화면을 잃으면 멈춘 화면만 남는다: 무엇을 하면 되는지 알려 준다.
      const banner = document.getElementById('conn-banner');
      const connText = banner ? banner.textContent : '';
      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        graphicsLost = true;
        if (banner) { banner.textContent = '화면을 그리지 못하고 있어요. 새로고침해 주세요.'; banner.style.display = 'block'; }
      });
      this.renderer.domElement.addEventListener('webglcontextrestored', () => {
        graphicsLost = false;
        if (banner) { banner.textContent = connText; banner.style.display = 'none'; }
      });

      const handleResize = () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        this.renderer.render(this.scene, this.camera); // 덮여 있어 그리기를 멈춘 동안에도 빈 캔버스가 비치지 않게
      };
      window.addEventListener('resize', handleResize);
      window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

      const ambientLight = new THREE.AmbientLight(0x273c75, 0.85);
      this.scene.add(ambientLight);
    }

    setupTextures() {
      this.textures.brick = TextureGenerator.createBrick();
      this.textures.brick.wrapS = THREE.RepeatWrapping; this.textures.brick.wrapT = THREE.RepeatWrapping;
      this.textures.brick.repeat.set(6, 2);

      this.textures.asphalt = TextureGenerator.createAsphalt();
      this.textures.asphalt.wrapS = THREE.RepeatWrapping; this.textures.asphalt.wrapT = THREE.RepeatWrapping;
      this.textures.asphalt.repeat.set(2, 12);

      this.textures.plaster = TextureGenerator.createPlasterWall();
      this.textures.plaster.wrapS = THREE.RepeatWrapping; this.textures.plaster.wrapT = THREE.RepeatWrapping;
      this.textures.plaster.repeat.set(5, 2);

      this.textures.bunsik = TextureGenerator.createBunsikStore();
      this.textures.stationery = TextureGenerator.createStationeryStore();
      this.textures.super = TextureGenerator.createSuperStore();
      this.textures.laundry = TextureGenerator.createLaundryStore();

      this.textures.house1 = TextureGenerator.createHouse1();
      this.textures.house2 = TextureGenerator.createHouse2();
      this.textures.house3 = TextureGenerator.createHouse3();
      this.textures.house4 = TextureGenerator.createHouse4();

      this.textures.signForward = TextureGenerator.createCorridorSign('⬆ 맞으면(O) 앞으로', true);
      this.textures.signBackward = TextureGenerator.createCorridorSign('⬇ 틀리면(X) 뒤로', false);
    }

    buildWorld() {
      const alleyGroup = new THREE.Group();
      const streetWidth = 4.4;
      const streetLength = 28; // Z = -14 to +14
      const wallH = 4.0;

      // 1. 아스팔트 바닥
      const floorGeo = new THREE.PlaneGeometry(streetWidth, streetLength);
      const floorMat = new THREE.MeshStandardMaterial({ map: this.textures.asphalt, roughness: 0.9 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(0, 0, 0);
      alleyGroup.add(floor);

      // 도로 중앙 점선
      const lineGeo = new THREE.PlaneGeometry(0.12, streetLength);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 });
      const roadLine = new THREE.Mesh(lineGeo, lineMat);
      roadLine.rotation.x = -Math.PI / 2;
      roadLine.position.set(0, 0.01, 0);
      alleyGroup.add(roadLine);

      // 2. 좌측 붉은 벽돌 담벼락
      const leftWallGeo = new THREE.BoxGeometry(0.3, wallH, streetLength);
      const leftWallMat = new THREE.MeshStandardMaterial({ map: this.textures.brick, roughness: 0.75 });
      const leftWall = new THREE.Mesh(leftWallGeo, leftWallMat);
      leftWall.position.set(-streetWidth / 2 - 0.15, wallH / 2, 0);
      alleyGroup.add(leftWall);

      // 3. 우측 시멘트/주택가 외벽
      const rightWallGeo = new THREE.BoxGeometry(0.3, wallH, streetLength);
      const rightWallMat = new THREE.MeshStandardMaterial({ map: this.textures.plaster, roughness: 0.85 });
      const rightWall = new THREE.Mesh(rightWallGeo, rightWallMat);
      rightWall.position.set(streetWidth / 2 + 0.15, wallH / 2, 0);
      alleyGroup.add(rightWall);

      // 4. 좌측 상점가 (골목분식, 무지개문구, 신흥슈퍼, 행복세탁)
      const shopMat1 = new THREE.MeshStandardMaterial({ map: this.textures.bunsik, roughness: 0.8 });
      const shop1 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), shopMat1);
      shop1.position.set(-2.18, 1.65, -9.5);
      shop1.rotation.y = Math.PI / 2;
      alleyGroup.add(shop1);

      const shopMat2 = new THREE.MeshStandardMaterial({ map: this.textures.stationery, roughness: 0.8 });
      const shop2 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), shopMat2);
      shop2.position.set(-2.18, 1.65, -4.5);
      shop2.rotation.y = Math.PI / 2;
      alleyGroup.add(shop2);

      const shopMat3 = new THREE.MeshStandardMaterial({ map: this.textures.super, roughness: 0.8 });
      const shop3 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), shopMat3);
      shop3.position.set(-2.18, 1.65, 4.5);
      shop3.rotation.y = Math.PI / 2;
      alleyGroup.add(shop3);

      const shopMat4 = new THREE.MeshStandardMaterial({ map: this.textures.laundry, roughness: 0.8 });
      const shop4 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), shopMat4);
      shop4.position.set(-2.18, 1.65, 9.5);
      shop4.rotation.y = Math.PI / 2;
      alleyGroup.add(shop4);

      // 5. 우측 주택가 (주택 1~4)
      const hMat1 = new THREE.MeshStandardMaterial({ map: this.textures.house1, roughness: 0.85, side: THREE.DoubleSide });
      const h1 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), hMat1);
      h1.position.set(2.18, 1.65, -9.5);
      h1.rotation.y = -Math.PI / 2;
      alleyGroup.add(h1);

      const hMat2 = new THREE.MeshStandardMaterial({ map: this.textures.house2, roughness: 0.85, side: THREE.DoubleSide });
      const h2 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), hMat2);
      h2.position.set(2.18, 1.65, -4.5);
      h2.rotation.y = -Math.PI / 2;
      alleyGroup.add(h2);

      const hMat3 = new THREE.MeshStandardMaterial({ map: this.textures.house3, roughness: 0.85, side: THREE.DoubleSide });
      const h3 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), hMat3);
      h3.position.set(2.18, 1.65, 4.5);
      h3.rotation.y = -Math.PI / 2;
      alleyGroup.add(h3);

      const hMat4 = new THREE.MeshStandardMaterial({ map: this.textures.house4, roughness: 0.85, side: THREE.DoubleSide });
      const h4 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.3), hMat4);
      h4.position.set(2.18, 1.65, 9.5);
      h4.rotation.y = -Math.PI / 2;
      alleyGroup.add(h4);

      // 6. 중앙 퀴즈 게시판 3D 메시 & 골목 표지판 (Z = 0)
      const quiz = TUTORIAL_QUIZ;
      const boardTex = TextureGenerator.createQuizBoardTexture(quiz, 0);
      this.quizBoardMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 1.8),
        new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide })
      );
      this.quizBoardMesh.position.set(-2.15, 1.85, 0);
      this.quizBoardMesh.rotation.y = Math.PI / 2;
      alleyGroup.add(this.quizBoardMesh);

      const signTex = TextureGenerator.createSignTexture(0);
      this.stageSignMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.8),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      this.stageSignMesh.position.set(-2.14, 3.15, 0);
      this.stageSignMesh.rotation.y = Math.PI / 2;
      alleyGroup.add(this.stageSignMesh);

      // 퀴즈 전용 조명
      const spot = new THREE.SpotLight(0xfffae6, 2.2, 9, Math.PI / 4, 0.3);
      spot.position.set(-0.2, 3.2, 0);
      spot.target = this.quizBoardMesh;
      alleyGroup.add(spot);

      // 7. 가로등 3개
      this.addStreetLamp(alleyGroup, -1.65, -7);
      this.addStreetLamp(alleyGroup, 1.65, 0);
      this.addStreetLamp(alleyGroup, -1.65, 7);

      // 8. 전방 직진 연결 통로 (참/O 출구 통로, Z = +14 ~ +26)
      this.buildForwardCorridor(alleyGroup);

      // 9. 후방 유턴 연결 통로 (거짓/X 출구 통로, Z = -14 ~ -26)
      this.buildBackwardCorridor(alleyGroup);

      this.scene.add(alleyGroup);
    }

    addStreetLamp(parent, x, z) {
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.12, 5.5, 12),
        new THREE.MeshStandardMaterial({ color: 0x57606f, roughness: 0.8 })
      );
      pole.position.set(x, 2.75, z);
      parent.add(pole);

      const lampHead = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xffea79 })
      );
      lampHead.position.set(x > 0 ? x - 0.3 : x + 0.3, 5.2, z);
      parent.add(lampHead);

      const light = new THREE.PointLight(0xfff1c5, 1.3, 14);
      light.position.set(x > 0 ? x - 0.3 : x + 0.3, 5.0, z);
      parent.add(light);
    }

    buildForwardCorridor(parent) {
      const corridorW = 4.4, corridorL = 12, wallH = 4.0;
      const zMid = 20;
      const cMat = new THREE.MeshStandardMaterial({ color: 0x474e54, roughness: 0.95 });

      const fl = new THREE.Mesh(new THREE.PlaneGeometry(corridorW, corridorL), cMat);
      fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, zMid); parent.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(corridorW, corridorL), cMat);
      ce.rotation.x = Math.PI / 2; ce.position.set(0, 3.6, zMid); parent.add(ce);

      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, corridorL), cMat);
      wL.position.set(-corridorW / 2 - 0.15, wallH / 2, zMid); parent.add(wL);
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, corridorL), cMat);
      wR.position.set(corridorW / 2 + 0.15, wallH / 2, zMid); parent.add(wR);

      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.6),
        new THREE.MeshBasicMaterial({ map: this.textures.signForward })
      );
      signMesh.position.set(0, 3.2, 14.1);
      parent.add(signMesh);

      const cLight = new THREE.PointLight(0xffb142, 1.2, 12);
      cLight.position.set(0, 3.2, zMid);
      parent.add(cLight);

      this.exitLight = cLight;

      const shutterMat = new THREE.MeshStandardMaterial({ color: 0x636e72, metalness: 0.7, roughness: 0.4 });
      this.shutterFront = new THREE.Mesh(new THREE.BoxGeometry(corridorW + 0.2, 3.6, 0.2), shutterMat);
      this.shutterFront.position.set(0, 5.5, 16.0);
      parent.add(this.shutterFront);
    }

    buildBackwardCorridor(parent) {
      const corridorW = 4.4, corridorL = 12, wallH = 4.0;
      const zMid = -20;
      const cMat = new THREE.MeshStandardMaterial({ color: 0x3d4449, roughness: 0.95 });

      const fl = new THREE.Mesh(new THREE.PlaneGeometry(corridorW, corridorL), cMat);
      fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, zMid); parent.add(fl);
      const ce = new THREE.Mesh(new THREE.PlaneGeometry(corridorW, corridorL), cMat);
      ce.rotation.x = Math.PI / 2; ce.position.set(0, 3.6, zMid); parent.add(ce);

      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, corridorL), cMat);
      wL.position.set(-corridorW / 2 - 0.15, wallH / 2, zMid); parent.add(wL);
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.3, wallH, corridorL), cMat);
      wR.position.set(corridorW / 2 + 0.15, wallH / 2, zMid); parent.add(wR);

      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.6),
        new THREE.MeshBasicMaterial({ map: this.textures.signBackward })
      );
      signMesh.position.set(0, 3.2, -14.1);
      signMesh.rotation.y = Math.PI;
      parent.add(signMesh);

      const cLight = new THREE.PointLight(0xff9f43, 1.2, 12);
      cLight.position.set(0, 3.2, zMid);
      parent.add(cLight);

      const shutterMat = new THREE.MeshStandardMaterial({ color: 0x636e72, metalness: 0.7, roughness: 0.4 });
      this.shutterBack = new THREE.Mesh(new THREE.BoxGeometry(corridorW + 0.2, 3.6, 0.2), shutterMat);
      this.shutterBack.position.set(0, 5.5, -16.0);
      parent.add(this.shutterBack);
    }

    loadStage(stageNum) {
      this.currentStage = stageNum;
      this.drawStage(stageNum);

      // 셔터 상태 초기화 (열림)
      if (this.shutterFront) this.shutterFront.position.y = 5.5;
      if (this.shutterBack) this.shutterBack.position.y = 5.5;
      this.shutterFrontClosed = false;
      this.shutterBackClosed = false;

      // 8번 골목인 경우 출구 조명 밝기 강화
      if (stageNum === 8 && this.exitLight) {
        this.exitLight.intensity = 3.5;
        this.exitLight.color.setHex(0xffea79);
      }
    }

    /** 골목 번호·알림판·표지판·문제 띠만 다시 그린다(셔터와 위치는 그대로: 문제가 새로 와도 쓴다). */
    drawStage(stageNum) {

      const hudStageNum = document.getElementById('hud-stage-num');
      const hudStageMax = document.getElementById('hud-stage-max');
      const hudProgress = document.getElementById('hud-progress-fill');

      if (stageNum === 0) {
        if (hudStageNum) hudStageNum.innerText = '연습';
        if (hudStageMax) hudStageMax.innerText = '';
        if (hudProgress) hudProgress.style.width = '0%';
      } else {
        if (hudStageNum) hudStageNum.innerText = Math.min(stageNum, 8);
        if (hudStageMax) hudStageMax.innerText = '/ 8';
        if (hudProgress) hudProgress.style.width = `${(Math.min(stageNum, 8) / 8) * 100}%`;
      }

      // 0번은 튜토리얼 퀴즈, 1~8번은 기본 8문항 매핑
      const quiz = quizFor(stageNum);
      this.showQuestionBand(stageNum, quiz);
      // 새 텍스처로 바꿀 때 예전 것은 GPU에서 내린다(그러지 않으면 골목을 바꿀 때마다 두 장씩 쌓인다).
      const swapMap = (mesh, texture) => {
        const old = mesh.material.map;
        mesh.material.map = texture;
        mesh.material.needsUpdate = true;
        if (old && old !== texture) old.dispose();
      };
      if (this.quizBoardMesh) swapMap(this.quizBoardMesh, TextureGenerator.createQuizBoardTexture(quiz, stageNum));
      if (this.stageSignMesh) swapMap(this.stageSignMesh, TextureGenerator.createSignTexture(stageNum));
    }

    /** 화면 아래(휴대폰은 위) 문제 띠: 3D 알림판을 읽기 어려워도 문제를 크게 보고 들을 수 있게(aria-live). */
    showQuestionBand(stageNum, quiz) {
      const text = quiz && quiz.question ? quiz.question : '';
      const stageEl = document.getElementById('qb-stage');
      const subjectEl = document.getElementById('qb-subject');
      const textEl = document.getElementById('qb-text');
      if (!textEl) return;
      const subject = quiz && quiz.subject ? quiz.subject : '';
      const key = `${stageNum}|${subject}|${text}`;
      if (this.bandKey === key) return; // 같은 내용이면 다시 읽히지 않게 그대로 둔다
      this.bandKey = key;
      stopSpeaking();
      stageEl.textContent = stageNum === 0 ? '연습 골목' : `${stageNum}번 골목`;
      subjectEl.textContent = subject;
      textEl.textContent = text;
    }

    currentQuestionText() {
      const quiz = quizFor(this.currentStage);
      return quiz ? `${this.currentStage === 0 ? '연습 골목' : `${this.currentStage}번 골목`}. ${quiz.question}` : '';
    }

    updateQuizDisplays() {
      this.drawStage(this.currentStage);
    }

    restoreProgress(progress, wrong) {
      if (!progress || typeof progress !== 'object') return false;
      const stage = Number(progress.stage);
      const attempts = Number(progress.attempts);
      const validStatuses = ['playing', 'wrong', 'finished'];
      if (!Number.isInteger(stage) || stage < 0 || stage > 8) return false;

      this.sessionStatus = validStatuses.includes(progress.status) ? progress.status : 'playing';
      this.resetStage = null;
      const reopen = this.sessionStatus === 'wrong' && wrong && Number.isInteger(wrong.stage) ? wrong : null;
      if (this.sessionStatus === 'wrong' && !reopen) {
        // 오답 상태인데 그 판정을 모른다(서버가 다시 켜짐 등): 그 골목을 다시 하는 것으로 한다.
        sendOut({ type: 'retry' });
        this.sessionStatus = 'playing';
      }
      this.currentStage = stage;
      this.attemptsCount = Number.isInteger(attempts) && attempts >= 0 ? attempts : 0;
      this.epoch += 1; // 진행 중이던 전환 타이머는 이제 맞지 않는다
      this.playerPos.set(0, 1.6, -10);
      this.playerVel.set(0, 0, 0);
      this.yaw = Math.PI;
      this.pitch = 0;
      this.isTransitioning = false;
      this.loadStage(stage);

      if (this.sessionStatus === 'finished') {
        const stats = document.getElementById('victory-stats');
        const victory = document.getElementById('victory-screen');
        if (stats) stats.innerText = `틀린 횟수: ${this.attemptsCount}회 | 이미 탈출했어요`;
        if (victory) victory.style.display = 'flex';
        focusSoon('victory-restart-btn');
      }
      // 해설 창이 열린 채 새로고침했거나 다시 붙었다: 서버가 다시 보내 준 판정으로 해설 창을 다시 띄운다.
      if (reopen) { releaseLock(); this.showWrongModal(reopen.stage, reopen); }
      return true;
    }

    setupControls() {
      const blocker = document.getElementById('blocker');
      const startBtn = document.getElementById('start-btn');

      startBtn.addEventListener('click', () => {
        sound.init();
        requestLock(this);
      });

      document.addEventListener('pointerlockchange', () => {
        if (document.pointerLockElement === document.body) {
          this.isLocked = true;
          setBlocker(false);
        } else {
          this.isLocked = false;
          this.releaseKeys();
          const modalOpen = document.getElementById('explanation-modal').style.display === 'flex' ||
                            document.getElementById('victory-screen').style.display === 'flex';
          if (!modalOpen) {
            startBtn.innerText = '이어서 걷기';
            setBlocker(true);
          }
        }
      });

      document.addEventListener('pointerlockerror', () => {
        // 잠금이 거부됐다(권한 없음 등): 잠금 없이 계속 플레이한다.
        lockState.fallback = true;
        this.isLocked = true;
        setBlocker(false);
      });

      document.addEventListener('mousemove', (e) => {
        if (!this.isLocked) return;
        if (lockState.fallback && !(e.buttons & 1)) return; // 잠금이 없으면 마우스를 누른 채 끌 때만 회전
        const sensitivity = 0.0022;
        this.yaw -= e.movementX * sensitivity;
        this.pitch -= e.movementY * sensitivity;
        this.pitch = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, this.pitch));
      });

      // 키보드만으로도 할 수 있게: ←/→와 Q/E는 돌기, A/D는 옆걸음, R은 알림판 쪽 보기, T는 문제 듣기.
      window.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return; // 브라우저 단축키(Ctrl+R 등)는 게임이 받지 않는다
        switch (e.code) {
          case 'KeyW': case 'ArrowUp': this.keys.forward = true; break;
          case 'KeyS': case 'ArrowDown': this.keys.backward = true; break;
          case 'KeyA': this.keys.left = true; break;
          case 'KeyD': this.keys.right = true; break;
          case 'KeyQ': case 'ArrowLeft': this.keys.turnLeft = true; break;
          case 'KeyE': case 'ArrowRight': this.keys.turnRight = true; break;
          case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = true; break;
          case 'KeyR': if (this.isLocked) this.faceBoard(); break;
          case 'KeyT': if (this.isLocked) speak(this.currentQuestionText()); break;
        }
      });

      window.addEventListener('keyup', (e) => {
        switch (e.code) {
          case 'KeyW': case 'ArrowUp': this.keys.forward = false; break;
          case 'KeyS': case 'ArrowDown': this.keys.backward = false; break;
          case 'KeyA': this.keys.left = false; break;
          case 'KeyD': this.keys.right = false; break;
          case 'KeyQ': case 'ArrowLeft': this.keys.turnLeft = false; break;
          case 'KeyE': case 'ArrowRight': this.keys.turnRight = false; break;
          case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = false; break;
        }
      });

      // 다른 창으로 가거나 iframe 밖을 누르면 keyup이 오지 않는다: 돌아왔을 때 혼자 걸어가지 않게 놓는다.
      window.addEventListener('blur', () => this.releaseKeys());
      document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseKeys(); });

      // 모바일 & 태블릿 터치 컨트롤러 바인딩
      this.setupTouchControls();
    }

    setupTouchControls() {
      // 화면 폭이 아니라 포인터 종류로 판단한다(좁은 PC 창에서 터치 패드가 뜨지 않게).
      const media = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
      const isTouch = media('(any-pointer: coarse)') || ('ontouchstart' in window);
      const hasMouse = media('(any-pointer: fine)');
      const touchContainer = document.getElementById('touch-controls');
      if (!touchContainer) return;

      if (isTouch) {
        touchContainer.style.display = 'flex';
        document.body.classList.add('touch'); // 문제 띠를 방향 패드와 겹치지 않는 자리로
        const guideBar = document.getElementById('guide-bar');
        if (guideBar) {
          const touchGuide = '<div><span class="key-tag">터치</span> 패드로 걷기 · 화면 끌어 돌기</div>';
          // 터치와 키보드가 함께 있는 기기(터치 크롬북)는 두 안내를 모두 보인다.
          guideBar.innerHTML = hasMouse ? guideBar.innerHTML + touchGuide : touchGuide;
        }
      }

      const bindTouchBtn = (elemId, keyProp) => {
        const btn = document.getElementById(elemId);
        if (!btn) return;
        const startAction = (e) => {
          if (e.cancelable) e.preventDefault();
          this.keys[keyProp] = true;
          btn.classList.add('pressed');
        };
        const endAction = (e) => {
          if (e.cancelable) e.preventDefault();
          this.keys[keyProp] = false;
          btn.classList.remove('pressed');
        };
        btn.addEventListener('touchstart', startAction, { passive: false });
        btn.addEventListener('touchend', endAction, { passive: false });
        btn.addEventListener('touchcancel', endAction, { passive: false });
        btn.addEventListener('mousedown', startAction);
        btn.addEventListener('mouseup', endAction);
        btn.addEventListener('mouseleave', endAction);
      };

      bindTouchBtn('btn-touch-up', 'forward');
      bindTouchBtn('btn-touch-down', 'backward');
      bindTouchBtn('btn-touch-left', 'left');
      bindTouchBtn('btn-touch-right', 'right');
      bindTouchBtn('btn-touch-forward', 'forward');

      // U턴 버튼: 180도 즉시 회전 (yaw + PI)
      const uTurnBtn = document.getElementById('btn-touch-uturn');
      if (uTurnBtn) {
        const doUTurn = (e) => {
          if (e.cancelable) e.preventDefault();
          this.yaw += Math.PI;
          uTurnBtn.classList.add('pressed');
          setTimeout(() => uTurnBtn.classList.remove('pressed'), 200);
        };
        uTurnBtn.addEventListener('touchstart', doUTurn, { passive: false });
        uTurnBtn.addEventListener('click', doUTurn);
      }

      // 화면 터치 드래그로 시선 회전 (Touch Look)
      // 손가락을 identifier로 구별한다: 방향 패드를 누르고 있는 손가락(touches[0])이 아니라
      // 화면에 새로 댄 손가락을 따라가야 걸으면서 방향을 틀 수 있다.
      let lookId = null;
      let lastTouchX = 0;
      let lastTouchY = 0;
      // 버튼과 덮개 창(스크롤하려고 끄는 손가락) 위의 터치는 시선을 돌리지 않는다.
      const notLookArea = (el) => !(el instanceof Element) || !!el.closest('#touch-controls, .hud-btn, #question-band, #lobby-modal, #blocker, #explanation-modal, #victory-screen, #session-ended-modal');
      const findTouch = (list, id) => { for (const t of list) if (t.identifier === id) return t; return null; };

      window.addEventListener('touchstart', (e) => {
        if (lookId !== null) return;
        for (const t of e.changedTouches) {
          if (notLookArea(t.target)) continue;
          lookId = t.identifier;
          lastTouchX = t.clientX;
          lastTouchY = t.clientY;
          return;
        }
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (lookId === null) return;
        const touch = findTouch(e.changedTouches, lookId);
        if (!touch) return;
        const dx = touch.clientX - lastTouchX;
        const dy = touch.clientY - lastTouchY;
        lastTouchX = touch.clientX;
        lastTouchY = touch.clientY;

        const touchSensitivity = 0.0035;
        this.yaw -= dx * touchSensitivity;
        this.pitch -= dy * touchSensitivity;
        this.pitch = Math.max(-Math.PI / 2.3, Math.min(Math.PI / 2.3, this.pitch));
      }, { passive: true });

      const endLook = (e) => { if (lookId !== null && findTouch(e.changedTouches, lookId)) lookId = null; };
      window.addEventListener('touchend', endLook, { passive: true });
      window.addEventListener('touchcancel', endLook, { passive: true });
      this.releaseLook = () => { lookId = null; };
    }

    /** 알림판(옆벽 x=-2.15, z=0) 쪽으로 돈다 */
    faceBoard() {
      const dx = -2.15 - this.playerPos.x;
      const dz = 0 - this.playerPos.z;
      this.yaw = Math.atan2(-dx, -dz);
      this.pitch = 0;
    }

    /** 눌려 있던 키·터치 버튼을 모두 놓는다(창 밖으로 포커스가 나가면 keyup이 오지 않는다). */
    releaseKeys() {
      for (const k of Object.keys(this.keys)) this.keys[k] = false;
      if (this.releaseLook) this.releaseLook();
      document.querySelectorAll('#touch-controls .pressed').forEach((el) => el.classList.remove('pressed'));
    }

    setupUIEvents() {
      const soundBtn = document.getElementById('btn-sound');
      const soundIcon = document.getElementById('sound-icon');
      soundBtn.addEventListener('click', () => {
        const isMuted = sound.toggleMute();
        soundIcon.innerText = isMuted ? '🔇' : '🔊';
      });

      // 읽어 주기 버튼(음성이 없는 기기에서는 숨김)
      const qbSpeak = document.getElementById('qb-speak');
      const explSpeak = document.getElementById('modal-speak-btn');
      if (!canSpeak) { if (qbSpeak) qbSpeak.hidden = true; if (explSpeak) explSpeak.hidden = true; }
      // 누른 뒤 포커스를 놓아, 걷는 동안 Space·Enter가 다시 읽기를 누르지 않게 한다
      if (qbSpeak) qbSpeak.addEventListener('click', () => { speak(this.currentQuestionText()); qbSpeak.blur(); });
      if (explSpeak) explSpeak.addEventListener('click', () => speak(this.explanationSpeech));

      document.getElementById('modal-retry-btn').addEventListener('click', () => {
        document.getElementById('explanation-modal').style.display = 'none';
        sendOut({ type: 'retry' });
        this.resetAfterMistake();
        requestLock(this);
      });

      document.getElementById('victory-restart-btn').addEventListener('click', () => {
        document.getElementById('victory-screen').style.display = 'none';
        // 승리 후 다시 하기: 연습 골목을 건너뛰고 1번 골목부터. 새 문제는 서버가 보낸다(기록은 그대로).
        this.currentStage = 1;
        this.resetStage = 1;
        sendOut({ type: 'replay' });
        this.resetAfterMistake();
        this.startTime = Date.now();
        this.attemptsCount = 0;
        requestLock(this);
      });

      // 이름은 관문이 알려 준다(TgClient.me). 입력 화면도 룸 코드도 없다.
      const me = TgClient.me;
      playerName = me && me.display_name ? me.display_name : '익명';
      document.getElementById('hud-player-name').textContent = '👤 ' + playerName;
      document.getElementById('lobby-player').textContent = '👤 ' + playerName;
      wsStart();
    }

    // 통로 진입 판정 (물리적 연속 보행 루프): 통로 끝에 닿으면 어느 통로인지 서버에 알리고 판정을 기다린다.
    checkCorridorTransition() {
      if (this.isTransitioning || pendingChoice) return;
      const z = this.playerPos.z;
      if (z < 18.0 && z > -18.0) return;
      const choice = z >= 18.0 ? 'O' : 'X';
      this.isTransitioning = true;
      // 고른 쪽 셔터를 내린다(맞으면 그 뒤로 지나가고, 틀리면 막힌다)
      const shutter = choice === 'O' ? this.shutterFront : this.shutterBack;
      if (shutter) shutter.position.y = 1.8;
      pendingChoice = { stage: this.currentStage, choice };
      showJudgeWaitSoon();
      sendChoice(); // 끊겨 있으면 다시 붙을 때 보낸다
    }

    /** 서버의 판정: 맞으면 다음 골목(또는 탈출), 틀리면 해설 창. */
    applyVerdict(v) {
      const k = this.currentStage;
      if (v.stage !== k) return;
      if (v.correct) this.passCorridor(v.choice, k, v.next || {});
      else this.triggerWrongAnswer(k, v);
    }

    passCorridor(choice, k, next) {
      sound.playCorrect();
      sound.playShutter();
      // 지나간 통로의 셔터가 닫힌다(0.6초 동안 그 앞에 머문다)
      if (choice === 'O') this.shutterFrontClosed = true; else this.shutterBackClosed = true;
      if (next.status === 'finished') {
        this.sessionStatus = 'finished';
        this.triggerVictory();
        return;
      }
      const epoch = this.epoch;
      setTimeout(() => {
        if (epoch !== this.epoch) return;
        if (k === 0) this.startTime = Date.now(); // 걸린 시간은 1번 골목부터 잰다
        this.sessionStatus = 'playing';
        this.loadStage(Number.isInteger(next.stage) ? next.stage : k + 1);
        // 다음 골목 입구(Z = -10)에서 앞(+Z)을 보고 시작한다. 뒤 셔터는 loadStage가 연 채로 둔다(5dbb30d:
        // 닫혀 있으면 뒤 통로에 닿지 못해 정답이 X인 골목을 지나갈 수 없었다).
        this.playerPos.z = -10.0;
        if (choice === 'X') this.yaw = Math.PI;
        this.isTransitioning = false;
      }, 600);
    }

    triggerWrongAnswer(k, v) {
      sound.playWrong();
      this.attemptsCount++;
      if (Array.isArray(v.questions)) applyQuestions(v.questions); // 1번부터 다시: 새 문제
      releaseLock();
      this.showWrongModal(k, v);
      this.isTransitioning = false;
    }

    /** k번 골목의 오답 해설 창(서버의 판정 v: 내 선택, 정답, 해설, 돌아갈 골목) */
    showWrongModal(k, v) {
      this.sessionStatus = 'wrong';
      const quiz = quizFor(k);
      const question = v.question || quiz.question;
      const explanation = v.explanation || (k === 0 ? TUTORIAL_QUIZ.explanation : '');
      const resetStage = v.next && Number.isInteger(v.next.stage) ? v.next.stage : (k === 0 ? 0 : 1);
      this.resetStage = resetStage;

      const modal = document.getElementById('explanation-modal');
      document.getElementById('modal-question-text').innerText = `"${question}"`;
      document.getElementById('modal-user-choice').innerText = v.choice === 'O' ? '앞으로 (O)' : '뒤로 (X)';
      document.getElementById('modal-correct-choice').innerText = v.answer === 'O' ? '앞으로 (O)' : '뒤로 (X)';
      document.getElementById('modal-explanation-text').innerText = explanation;
      this.explanationSpeech = `${question} 정답은 ${v.answer === 'O' ? '오, 맞아요' : '엑스, 틀려요'}. ${explanation}`;

      const retryBtn = document.getElementById('modal-retry-btn');
      if (k === 0) retryBtn.innerText = '연습 골목 다시 하기';
      else if (resetStage === k) retryBtn.innerText = `${k}번 골목 다시 하기`;
      else retryBtn.innerText = '1번 골목부터 다시 하기';

      modal.style.display = 'flex';
      focusSoon('modal-retry-btn');
    }

    resetAfterMistake() {
      // 오답 때 서버가 정한 골목으로 돌아간다(승리 뒤 다시 하기는 1번 골목).
      const targetStage = this.resetStage != null ? this.resetStage : (this.currentStage === 0 ? 0 : 1);
      this.resetStage = null;
      stopSpeaking();
      // 다시 시작하는 동안(0.25초) 예전 위치로 같은 판정이 되풀이되지 않게 막는다.
      this.isTransitioning = true;

      const fadeOverlay = document.getElementById('fade-overlay');
      fadeOverlay.style.opacity = '1';
      sound.playWhoosh();

      const epoch = this.epoch;
      setTimeout(() => {
        if (epoch !== this.epoch) { fadeOverlay.style.opacity = '0'; return; }
        this.sessionStatus = 'playing';
        this.loadStage(targetStage);
        this.playerPos.set(0, 1.6, -10);
        this.playerVel.set(0, 0, 0);
        this.yaw = Math.PI;
        this.pitch = 0;

        setTimeout(() => {
          fadeOverlay.style.opacity = '0';
          this.isTransitioning = false;
        }, 200);
      }, 250);
    }

    triggerVictory() {
      sound.playVictory();
      const elapsedSec = Math.floor((Date.now() - this.startTime) / 1000);
      const minutes = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
      const seconds = String(elapsedSec % 60).padStart(2, '0');

      releaseLock();

      const victoryScreen = document.getElementById('victory-screen');
      document.getElementById('victory-stats').innerText = `틀린 횟수: ${this.attemptsCount}회 | 걸린 시간: ${minutes}분 ${seconds}초`;
      victoryScreen.style.display = 'flex';
      focusSoon('victory-restart-btn');
      this.isTransitioning = false;
    }

    updatePlayerPhysics(delta) {
      if (!this.isLocked || !sessionId) return;

      const turn = (this.keys.turnRight ? 1 : 0) - (this.keys.turnLeft ? 1 : 0);
      if (turn) this.yaw -= turn * 2.2 * delta;

      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.x = this.pitch;

      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0; forward.normalize();

      const up = new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(forward, up).normalize();

      const moveDir = new THREE.Vector3();
      if (this.keys.forward) moveDir.add(forward);
      if (this.keys.backward) moveDir.sub(forward);
      if (this.keys.right) moveDir.add(right);
      if (this.keys.left) moveDir.sub(right);

      const isMoving = moveDir.lengthSq() > 0;
      const isSprinting = this.keys.sprint && this.keys.forward;
      const targetSpeed = isSprinting ? 6.5 : 3.8;

      if (isMoving) {
        moveDir.normalize();
        this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, moveDir.x * targetSpeed, delta * 9.0);
        this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, moveDir.z * targetSpeed, delta * 9.0);

        const stepRate = isSprinting ? 14 : 9.5;
        this.headBobTimer += delta * stepRate;
        this.stepTimer += delta * (isSprinting ? 3.6 : 2.4);
        if (this.stepTimer > 1.0) {
          sound.playFootstep(isSprinting);
          this.stepTimer = 0;
        }
      } else {
        this.playerVel.x = THREE.MathUtils.lerp(this.playerVel.x, 0, delta * 12.0);
        this.playerVel.z = THREE.MathUtils.lerp(this.playerVel.z, 0, delta * 12.0);
        this.headBobTimer = 0;
      }

      this.playerPos.x += this.playerVel.x * delta;
      this.playerPos.z += this.playerVel.z * delta;

      // ── 지능형 충돌 및 이동 제한 ─────────────────────────────────
      // 1. 좌우 벽면 제한
      this.playerPos.x = Math.max(-1.45, Math.min(1.45, this.playerPos.x));

      // 2. 닫힌 셔터에 의한 역주행 차단
      if (this.shutterBackClosed && this.playerPos.z < -15.5) {
        this.playerPos.z = -15.5;
      }
      if (this.shutterFrontClosed && this.playerPos.z > 15.5) {
        this.playerPos.z = 15.5;
      }

      // 전체 Z 이동 한계 (통로 깊이까지 보행 가능)
      this.playerPos.z = Math.max(-24.0, Math.min(24.0, this.playerPos.z));

      // 3. 통로를 걸어서 다음 스테이지로 진입 감지
      this.checkCorridorTransition();

      // 카메라 반영
      // 움직임 줄이기를 켠 기기에서는 머리 흔들림이 없다
      const bob = reduceMotion ? 0 : 1;
      this.camera.position.x = this.playerPos.x + Math.cos(this.headBobTimer * 0.5) * 0.02 * bob;
      this.camera.position.y = this.playerPos.y + Math.sin(this.headBobTimer) * 0.04 * bob;
      this.camera.position.z = this.playerPos.z;
    }

    sceneCovered() {
      if (document.hidden) return true;
      const shown = (id) => { const el = document.getElementById(id); return !!el && el.style.display === 'flex'; };
      if (shown('victory-screen') || shown('explanation-modal') || shown('session-ended-modal')) return true;
      const lobby = document.getElementById('lobby-modal');
      if (lobby && lobby.style.display !== 'none') return true;
      const blocker = document.getElementById('blocker');
      return !!blocker && blocker.style.display === 'flex' && blocker.style.opacity === '1';
    }

    animate(now) {
      requestAnimationFrame(this.animate.bind(this));
      const delta = Math.min((now - this.lastTime) / 1000, 0.1);
      this.lastTime = now;
      this.updatePlayerPhysics(delta);
      // 탭이 숨었거나 3D가 창에 덮여 안 보이면 그리지 않는다(저사양 기기의 전지와 열)
      if (!this.sceneCovered()) this.renderer.render(this.scene, this.camera);
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new AlleyGame();
  });

})();
