import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { 
  Users, Play, Maximize, Download, Square, 
  AlertTriangle, CheckCircle2, Flag, 
  Sparkles, Trophy
} from 'lucide-react';
import type { Snapshot } from '../types';
import { api, toast, downloadCsv, gameSocketPath, today } from '../lib';
import type { Nav } from './Maps';

const pct = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);

/* ---------- 대기실 화면 (Host Lobby & Projection View) ---------- */
function Lobby({ s, onStart }: { s: Snapshot; onStart: () => void }) {
  const online = s.students.filter(x => x.connected).length;
  const ready = s.students.filter(x => x.connected && x.ready).length;
  // The page address and the code are not needed: students open this game from the class and land in this lesson.
  const goFullscreen = () => {
    // Fullscreen is only a convenience; a refusal (or no support) must not become an error.
    try { document.documentElement.requestFullscreen?.()?.catch(() => toast('전체 화면을 켜지 못했습니다.')); } catch { toast('전체 화면을 켜지 못했습니다.'); }
  };

  return (
    <div className="max-w-4xl mx-auto text-center py-4">
      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-900/60 border border-indigo-700/50 text-indigo-300 text-xs font-semibold mb-3">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 교실 대기실 (화면에 띄워 두세요)
      </div>

      <h1 className="text-3xl font-extrabold text-white mb-2">{s.title}</h1>
      <p className="text-slate-300 text-sm mb-6">
        학생들은 이 학급의 게임 화면을 열면 바로 이 수업에 들어옵니다. 모두 모이면 시작하세요.
      </p>
      <p className="text-amber-200 text-sm mb-6">
        학생에게 화면의 <b>「✋ 준비됐어요」</b>를 누르게 해 주세요. 크롬북·컴퓨터는 이 버튼을 눌러야 방향키로 움직일 수 있습니다.
      </p>

      {/* 실시간 접속 학생 명단 */}
      <div className="card max-w-3xl mx-auto my-6 border border-slate-700/80 bg-slate-800/80 text-left">
        <div className="flex items-center justify-between pb-3 border-b border-slate-700/70 mb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            현재 접속한 학생
            <span className="text-indigo-400 font-mono">({online}명 · 준비 {ready}명)</span>
          </h3>
          <span className="text-xs text-slate-400">학생이 들어오면 즉시 나타납니다</span>
        </div>

        <div className="min-h-[80px] max-h-[160px] overflow-y-auto flex flex-wrap content-start items-start gap-2 p-1">
          {s.students.map(x => (
            <span
              key={x.studentId}
              className={`animate-pop px-3 py-1 rounded-full text-xs font-bold transition-all shadow-sm ${
                x.connected
                  ? 'bg-indigo-600 text-white border border-indigo-400/30'
                  : 'bg-slate-700 text-slate-400 border border-slate-600'
              }`}
            >
              {x.connected && x.ready && '✋ '}
              {x.nickname}
              {!x.connected && ' (오프라인)'}
            </span>
          ))}
          {!s.students.length && (
            <p className="text-slate-400 text-xs py-4 w-full text-center">
              학생들이 대기실에 입장하기를 기다리는 중입니다…
            </p>
          )}
        </div>
      </div>

      {/* 제어 버튼 그룹 */}
      <div className="flex justify-center gap-3 mt-6">
        <button className="btn btn-sec flex items-center gap-1.5" onClick={goFullscreen}>
          <Maximize className="w-4 h-4" /> 전체 화면
        </button>
        <button
          className="btn btn-ok flex items-center gap-2 px-10 py-3 text-lg font-bold shadow-lg shadow-emerald-700/40"
          onClick={onStart}
          disabled={online === 0}
        >
          <Play className="w-5 h-5 fill-current" /> 게임 시작!
        </button>
      </div>
    </div>
  );
}

/* ---------- 성적표 내보내기 ---------- */
function exportSheet(s: Snapshot) {
  const rows: (string | number)[][] = [
    ['순위(정답수→점수)', '닉네임', '획득 점수', '정답수', '총 문항수', '남은 라이프', '상태']
  ];
  const sorted = [...s.students].sort((a, b) => b.correct - a.correct || b.score - a.score);
  sorted.forEach((x, i) => {
    rows.push([
      i + 1,
      x.nickname,
      x.score,
      x.correct,
      s.total,
      s.unlimitedLives ? '∞' : x.lives,
      (x.eliminated ? '탈락' : x.finished ? '완주' : s.status === 'FINISHED' ? '수업 종료(미완주)' : '진행 중') + (x.out ? ' (하트 소진 뒤 계속)' : '')
    ]);
  });

  rows.push([]);
  rows.push(['문항 번호', '지문', '정답률(%)', '정답수', '응답자수', '무응답수(가운데 길)']);
  s.stats.forEach(x => {
    rows.push([
      `Q${x.index + 1}`,
      x.statement,
      x.rate ?? '-',
      x.correct,
      x.answered,
      x.noAnswer ?? 0
    ]);
  });

  if (s.students.some(x => x.answers)) {
    rows.push([]);
    rows.push(['학생별 응답 (O·X, - 는 무응답, 빈칸은 도달 못 함)']);
    rows.push(['닉네임', ...s.stats.map(x => `Q${x.index + 1}`)]);
    sorted.forEach(x => rows.push([x.nickname, ...s.stats.map((_, i) => {
      const a = x.answers?.[i];
      return !a ? '' : `${a.choice ?? '-'}${a.isCorrect ? '(정답)' : ''}`;
    })]));
  }

  downloadCsv(`edurun-results-${today()}.csv`, rows);
  toast('성적표 CSV 파일을 내려받았습니다.');
}

/* ---------- 실시간 관제 및 결과 대시보드 (Live Monitor & Report) ---------- */
export function Dashboard({ s, onEnd, nav }: { s: Snapshot; onEnd: () => void; nav: Nav }) {
  const [confirmEnd, setConfirmEnd] = useState(false); // in-screen confirmation (no confirm() in the sandbox)
  // A finished lesson is saved with every student's answers: the CSV is made from that copy.
  const download = async () => {
    try { exportSheet(s.historyId && !s.students.some(x => x.answers) ? await api<Snapshot>(`/history/${encodeURIComponent(s.historyId)}`) : s); }
    catch (e) { toast((e as Error).message); }
  };
  const [hideScores, setHideScores] = useState(false); // for the class screen: no score ranking in front of everyone
  const c = s.count, t = s.studentCount || 1;
  // Right answers first (what the lesson measures), then score (coins count in it too); by name when scores are hidden.
  const sortedStudents = [...s.students].sort(hideScores
    ? (a, b) => a.nickname.localeCompare(b.nickname, 'ko')
    : (a, b) => b.correct - a.correct || b.score - a.score);

  // 40% 이상 오답률(=정답률 60% 미만) 취약 개념
  const weakQuestions = s.stats.filter(st => st.answered >= 1 && st.rate !== null && st.rate < 60);

  // 각 문항 게이트별 머물고 있는 학생 수 집계 (트랙 진행 게이지용)
  const gateDistribution: Record<number, number> = {};
  s.students.forEach(st => {
    if (s.status === 'RUNNING' && !st.finished && !st.eliminated) {
      gateDistribution[st.qIndex] = (gateDistribution[st.qIndex] || 0) + 1;
    }
  });

  return (
    <div className="space-y-5">
      {/* 상단 헤더 & 컨트롤 */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-700/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`chip text-xs font-bold ${s.status === 'RUNNING' ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-300'}`}>
              {s.status === 'RUNNING' ? '● 실시간 레이스 중' : '■ 수업 종료됨'}
            </span>
            {s.endedAt ? <span className="text-xs text-slate-400 ml-2">{new Date(s.endedAt).toLocaleString('ko-KR')}</span> : null}
          </div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-6 h-6 text-amber-400" /> {s.title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {s.status === 'RUNNING' ? (
            confirmEnd ? (
              <span className="flex items-center gap-2 rounded-lg border border-rose-800/70 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200" role="alertdialog" aria-label="종료 확인">
                수업을 종료하고 결과를 마감할까요?
                <button className="btn btn-bad btn-sm" onClick={() => { setConfirmEnd(false); onEnd(); }}>종료</button>
                <button className="btn btn-sec btn-sm" onClick={() => setConfirmEnd(false)}>취소</button>
              </span>
            ) : (
              <button className="btn btn-bad flex items-center gap-1.5 text-xs" onClick={() => setConfirmEnd(true)}>
                <Square className="w-3.5 h-3.5" /> 게임 강제 종료
              </button>
            )
          ) : (
            <button className="btn btn-sec flex items-center gap-1.5 text-xs" onClick={() => nav.go('library')}>
              내 보관함으로
            </button>
          )}
          <button className="btn btn-sec flex items-center gap-1.5 text-xs" onClick={download}>
            <Download className="w-3.5 h-3.5" /> 성적표 내려받기 (CSV)
          </button>
        </div>
      </div>

      {/* 실시간 생존 / 완주 현황 통계 바 */}
      <div className="card border border-slate-700/80 bg-slate-800/90 p-4">
        <h4 className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">실시간 학생 완주 / 러닝 현황</h4>
        <div className="flex h-5 overflow-hidden rounded-lg bg-slate-900 mb-2">
          <div className="bg-emerald-500 transition-all duration-300" style={{ width: `${pct(c.finished, t)}%` }} title={`완주: ${c.finished}명`} />
          <div className="bg-indigo-500 transition-all duration-300" style={{ width: `${pct(c.racing, t)}%` }} title={`레이스 중: ${c.racing}명`} />
          <div className="bg-rose-500 transition-all duration-300" style={{ width: `${pct(c.eliminated, t)}%` }} title={`탈락: ${c.eliminated}명`} />
          <div className="bg-slate-500 transition-all duration-300" style={{ width: `${pct(c.stopped, t)}%` }} title={`미완주 종료: ${c.stopped}명`} />
        </div>
        <div className="flex flex-wrap items-center justify-between text-xs text-slate-300 font-medium">
          <span className="flex items-center gap-1.5 text-emerald-400"><CheckCircle2 className="w-3.5 h-3.5" /> 완주: <b>{c.finished}명 ({pct(c.finished, t)}%)</b></span>
          <span className="flex items-center gap-1.5 text-indigo-400"><Play className="w-3.5 h-3.5" /> 달리는 중: <b>{c.racing}명 ({pct(c.racing, t)}%)</b></span>
          <span className="flex items-center gap-1.5 text-rose-400"><AlertTriangle className="w-3.5 h-3.5" /> 탈락: <b>{c.eliminated}명 ({pct(c.eliminated, t)}%)</b></span>
          {c.stopped > 0 && <span className="text-slate-300">미완주 종료: <b>{c.stopped}명</b></span>}
          <span className="text-slate-400">총 참여: <b>{s.studentCount}명</b></span>
        </div>
      </div>

      {/* 기획서 명세 4.3: 실시간 트랙 진행 게이지 (Track Progress Gauge) */}
      <div className="card border border-slate-700/80 bg-slate-800/90 p-4">
        <h4 className="text-xs font-bold text-slate-400 mb-3 uppercase tracking-wider">실시간 트랙 위치 게이지</h4>
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
          <div className="flex flex-col items-center text-center min-w-[50px]">
            <span className="text-[11px] font-bold text-slate-400">출발 (S)</span>
            <div className="w-7 h-7 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center text-xs font-mono font-bold my-1">
              {gateDistribution[0] || 0}
            </div>
            <span className="text-[10px] text-slate-400">Q1 전</span>
          </div>

          {Array.from({ length: s.total }).map((_, idx) => (
            <div key={idx} className="flex-1 flex items-center min-w-[60px]">
              <div className="flex-1 h-1 bg-slate-700 relative">
                {gateDistribution[idx] > 0 && (
                  <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-indigo-500 animate-ping opacity-75" />
                )}
              </div>
              <div className="flex flex-col items-center text-center">
                <span className="text-[10px] text-slate-400">Q{idx + 1}</span>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold my-1 border ${
                  (gateDistribution[idx + 1] || 0) > 0 
                    ? 'bg-indigo-600 border-indigo-400 text-white' 
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}>
                  {gateDistribution[idx + 1] || 0}
                </div>
                <span className="text-[10px] text-slate-400">통과</span>
              </div>
            </div>
          ))}

          <div className="flex-1 h-1 bg-slate-700 relative">
            {gateDistribution[s.total] > 0 && (
              <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-indigo-500 animate-ping opacity-75" />
            )}
          </div>

          <div className="flex flex-col items-center text-center min-w-[50px]">
            <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-0.5">
              <Flag className="w-3 h-3" /> 결승
            </span>
            <div className="w-7 h-7 rounded-full bg-emerald-700 border border-emerald-500 text-white flex items-center justify-center text-xs font-mono font-bold my-1">
              {c.finished}
            </div>
            <span className="text-[10px] text-emerald-400 font-bold">완주</span>
          </div>
        </div>
      </div>

      {/* 기획서 명세 4.3: 취약 개념 자동 브리핑 경고 카드 */}
      {weakQuestions.length > 0 && (
        <div className="rounded-xl border border-rose-800/80 bg-rose-950/60 p-4 shadow-lg text-rose-200">
          <div className="flex items-center gap-2 font-bold text-sm text-rose-300 mb-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ⚠️ 취약 개념 브리핑 (정답률 60% 미만 문항 감지)
          </div>
          <div className="space-y-1.5 text-xs">
            {weakQuestions.map(w => (
              <div key={w.index} className="flex items-start gap-2 bg-rose-900/30 p-2 rounded-lg border border-rose-800/40">
                <span className="font-bold text-rose-400 shrink-0">Q{w.index + 1} (정답률 {w.rate}%):</span>
                <span>{w.statement}</span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-rose-400/80 mt-2">
            💡 수업 마무리 시 위 문항의 핵심 개념을 재안내하여 학생들의 결손을 보완하세요.
          </p>
        </div>
      )}

      {/* 문항별 정답률 통계 & 학생별 순위 그리드 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 문항별 정답률 통계 바 */}
        <div className="card border border-slate-700/80 bg-slate-800/90">
          <h3 className="text-base font-bold text-white mb-3 flex items-center justify-between">
            <span>문항별 실시간 정답률</span>
            <span className="text-xs text-slate-400 font-normal">정답률 60% 미만은 붉은색 표시</span>
          </h3>

          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {s.stats.map(x => (
              <div key={x.index} className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-700/50">
                <div className="flex items-start justify-between gap-2 text-xs mb-1.5">
                  <span className="font-semibold text-slate-200 line-clamp-1">
                    Q{x.index + 1}. {x.statement}
                  </span>
                  <span className={`font-mono font-bold shrink-0 ${x.rate !== null && x.rate < 60 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {x.rate === null ? '응답 대기' : `${x.rate}% (${x.correct}/${x.answered}명)`}
                    {x.noAnswer ? <span className="ml-1 text-amber-300">무응답 {x.noAnswer}</span> : null}
                  </span>
                </div>
                <div className="bar bg-slate-800 h-2">
                  <i 
                    className={`h-full ${x.rate !== null && x.rate < 60 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                    style={{ width: `${x.rate || 0}%` }} 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 실시간 학생 현황 테이블 */}
        <div className="card border border-slate-700/80 bg-slate-800/90">
          <h3 className="text-base font-bold text-white mb-3 flex items-center justify-between">
            <span>학생 현황</span>
            <label className="!m-0 flex items-center gap-1.5 text-xs text-slate-300 font-normal cursor-pointer">
              <input type="checkbox" className="w-4 h-4" checked={hideScores} onChange={e => setHideScores(e.target.checked)} />
              점수 숨기기 (화면에 띄울 때)
            </label>
          </h3>

          <div className="max-h-[360px] overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[11px] text-slate-400 border-b border-slate-700/80 uppercase">
                <tr>
                  <th className="py-2 px-1">닉네임</th>
                  <th className="py-2 px-1">진행도</th>
                  <th className="py-2 px-1 text-center">정답</th>
                  <th className="py-2 px-1 text-center">하트</th>
                  {!hideScores && <th className="py-2 px-1 text-right">점수</th>}
                  <th className="py-2 px-1 text-center">상태</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {sortedStudents.map(st => (
                  <tr key={st.studentId} className="hover:bg-slate-700/30">
                    <td className="py-2 px-1 font-semibold text-slate-200">
                      {st.nickname}
                      {!st.connected && s.status !== 'FINISHED' && <span className="text-[10px] text-slate-400 ml-1" title="연결 끊김">📴</span>}
                    </td>
                    <td className="py-2 px-1 w-24">
                      <div className="bar bg-slate-900 h-2">
                        <i style={{ width: `${pct(st.qIndex, s.total)}%` }} />
                      </div>
                    </td>
                    <td className="py-2 px-1 text-center font-mono">{st.correct}/{s.total}</td>
                    <td className="py-2 px-1 text-center font-mono text-rose-400">{s.unlimitedLives ? '∞' : st.lives}❤</td>
                    {!hideScores && <td className="py-2 px-1 text-right font-mono font-bold text-amber-400">{st.score}</td>}
                    <td className="py-2 px-1 text-center">
                      {st.eliminated ? (
                        <span className="text-rose-400 font-bold">탈락</span>
                      ) : st.finished ? (
                        <span className="text-emerald-400 font-bold">완주{st.out && <span className="text-amber-300 font-normal"> (하트 0)</span>}</span>
                      ) : st.out ? (
                        <span className="text-amber-300">{s.status === 'FINISHED' ? '수업 종료(하트 0)' : '하트 0 · 계속 풀기'}</span>
                      ) : (
                        <span className="text-indigo-400">{s.status === 'FINISHED' ? '수업 종료(미완주)' : '러닝 중'}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!sortedStudents.length && (
                  <tr>
                    <td colSpan={hideScores ? 5 : 6} className="py-6 text-center text-slate-400">접속한 학생이 없습니다.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 룸 컴포넌트 래퍼 ---------- */
export function Room({ nav }: { nav: Nav }) {
  const [snap, setSnap] = useState<Snapshot | null | undefined>(undefined); // undefined: not heard yet, null: no lesson
  const [sock, setSock] = useState<Socket | null>(null);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(true);
  const [dropped, setDropped] = useState(false); // the room was reopened: this page's connection is over

  useEffect(() => {
    setSnap(undefined);
    setError('');
    // WebSocket first, polling when that is not possible. Socket.IO reconnects by itself; every connect says hello again.
    const s = io({ path: gameSocketPath(), transports: ['websocket', 'polling'], tryAllTransports: true });
    const join = () => s.emit('host:join', {}, (res: { error?: string; snapshot?: Snapshot | null }) => {
      if (res.error) setError(res.error);
      else { setError(''); setSnap(res.snapshot ?? null); }
    });
    s.on('connect', () => { setOnline(true); join(); });
    s.on('disconnect', (reason: string) => { setOnline(false); if (reason === 'io server disconnect') setDropped(true); }); // no reconnect after that
    s.on('dashboard:update', (x: Snapshot | null) => setSnap(x));
    setSock(s);
    return () => { s.disconnect(); };
  }, []);

  if (dropped) return <div className="card"><p>수업 방이 새로 열려 이 화면의 연결이 끝났습니다.</p><button className="btn mt-3" onClick={() => location.reload()}>다시 열기</button></div>;
  if (error) return <div className="card"><p>{error}</p><button className="btn mt-3" onClick={() => nav.go('library')}>내 보관함으로</button></div>;
  if (snap === null) return <div className="card"><p>열려 있는 수업이 없습니다.</p><button className="btn mt-3" onClick={() => nav.go('library')}>내 보관함으로</button></div>;
  if (!snap || !sock) return <p className="text-muted text-center py-12">관제 서버에 연결하는 중…</p>;

  const emit = (ev: string) => sock.emit(ev, {}, (r: { error?: string }) => r?.error && toast(r.error));

  return (
    <>
      {!online && <p className="text-center text-xs text-amber-300 mb-3" role="status">연결이 끊겼습니다. 다시 연결하는 중…</p>}
      {snap.status === 'WAITING'
        ? <Lobby s={snap} onStart={() => emit('game:start_signal')} />
        : <Dashboard s={snap} onEnd={() => emit('game:end')} nav={nav} />}
    </>
  );
}
