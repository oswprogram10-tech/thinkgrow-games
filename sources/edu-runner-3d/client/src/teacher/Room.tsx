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
    <div className="mx-auto rounded-[32px] border-2 border-ink bg-lemon p-6 text-center sm:p-10">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-4 py-1.5 text-sm font-bold">
        <Sparkles className="h-4 w-4" /> 교실 대기실 (화면에 띄워 두세요)
      </div>

      <h1 className="mb-3 text-4xl font-black sm:text-5xl">{s.title}</h1>
      <p className="mb-4 text-base font-bold sm:text-lg">
        학생들은 이 학급의 게임 화면을 열면 바로 이 수업에 들어옵니다. 모두 모이면 시작하세요.
      </p>
      <p className="mx-auto mb-6 max-w-3xl rounded-[24px] border-2 border-ink bg-paper px-5 py-2.5 text-sm font-bold sm:rounded-full sm:text-base">
        학생에게 화면의 <b>「✋ 준비됐어요」</b>를 누르게 해 주세요. 크롬북·컴퓨터는 이 버튼을 눌러야 방향키로 움직일 수 있습니다.
      </p>

      <div className="mx-auto mb-6 flex max-w-3xl items-end justify-center gap-8" aria-hidden="true">
        <div className="flex items-end gap-2"><span className="num text-7xl sm:text-8xl">{online}</span><span className="pb-1 text-base font-black sm:text-xl">접속</span></div>
        <div className="flex items-end gap-2"><span className="num text-7xl sm:text-8xl">{ready}</span><span className="pb-1 text-base font-black sm:text-xl">준비 완료</span></div>
      </div>

      {/* 실시간 접속 학생 명단 */}
      <div className="card mx-auto my-6 max-w-3xl text-left">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-3">
          <h3 className="mb-0 flex items-center gap-2 text-base font-black">
            <Users className="h-4 w-4" />
            현재 접속한 학생
            <span className="font-black">({online}명 · 준비 {ready}명)</span>
          </h3>
          <span className="text-xs text-gray-600">학생이 들어오면 즉시 나타납니다</span>
        </div>

        <div className="flex max-h-[160px] min-h-[80px] flex-wrap content-start items-start gap-2 overflow-y-auto p-1">
          {s.students.map(x => (
            <span
              key={x.studentId}
              className={`animate-pop rounded-full border-2 px-3 py-1 text-sm font-bold ${
                x.connected
                  ? (x.ready ? 'border-ink bg-mint text-ink' : 'border-ink bg-paper text-ink')
                  : 'border-dashed border-gray-600 bg-paper text-gray-600'
              }`}
            >
              {x.connected && x.ready && '✋ '}
              {x.nickname}
              {!x.connected && ' (오프라인)'}
            </span>
          ))}
          {!s.students.length && (
            <p className="w-full py-4 text-center text-sm text-gray-600">
              학생들이 대기실에 입장하기를 기다리는 중입니다…
            </p>
          )}
        </div>
      </div>

      {/* 제어 버튼 그룹 */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button className="btn btn-sec" onClick={goFullscreen}>
          <Maximize className="h-4 w-4" /> 전체 화면
        </button>
        <button
          className="btn btn-primary min-h-16 px-10 text-xl"
          onClick={onStart}
          disabled={online === 0}
        >
          <Play className="h-5 w-5 fill-current" /> 게임 시작!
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

  const stoppedOrOut = c.stopped > 0 ? c.stopped : s.students.filter(x => x.out).length;
  return (
    <div className="space-y-5">
      {/* 상단 헤더 & 컨트롤 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink pb-4">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className={`chip !m-0 text-sm ${s.status === 'RUNNING' ? 'bg-mint' : 'bg-paper'}`}>
              {s.status === 'RUNNING' ? '● 실시간 레이스 중' : '■ 수업 종료됨'}
            </span>
            {s.endedAt ? <span className="text-xs text-gray-600">{new Date(s.endedAt).toLocaleString('ko-KR')}</span> : null}
          </div>
          <h2 className="flex items-center gap-2 text-3xl font-black">
            <Trophy className="h-7 w-7" /> {s.title}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {s.status === 'RUNNING' ? (
            confirmEnd ? (
              <span className="flex flex-wrap items-center gap-2 rounded-[24px] border-2 border-ink bg-lemon px-4 py-2 text-sm font-bold text-ink" role="alertdialog" aria-label="종료 확인">
                수업을 종료하고 결과를 마감할까요?
                <button className="btn btn-bad btn-sm" onClick={() => { setConfirmEnd(false); onEnd(); }}>종료</button>
                <button className="btn btn-sec btn-sm" onClick={() => setConfirmEnd(false)}>취소</button>
              </span>
            ) : (
              <button className="btn btn-bad" onClick={() => setConfirmEnd(true)}>
                <Square className="h-3.5 w-3.5" /> 게임 강제 종료
              </button>
            )
          ) : (
            <button className="btn btn-sec" onClick={() => nav.go('library')}>
              내 보관함으로
            </button>
          )}
          <button className="btn btn-sec" onClick={download}>
            <Download className="h-3.5 w-3.5" /> 성적표 내려받기 (CSV)
          </button>
        </div>
      </div>

      {/* 실시간 생존 / 완주 현황 타일 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-[24px] border-2 border-ink bg-mint p-4" title={`완주: ${c.finished}명`}>
          <div className="num text-5xl">{c.finished}</div>
          <div className="mt-2 flex items-center gap-1.5 text-base font-black"><CheckCircle2 className="h-4 w-4" /> 완주</div>
          <div className="mt-1 text-xs font-bold">완주: <b>{c.finished}명 ({pct(c.finished, t)}%)</b></div>
        </div>
        <div className="rounded-[24px] border-2 border-ink bg-toy p-4" title={`레이스 중: ${c.racing}명`}>
          <div className="num text-5xl">{c.racing}</div>
          <div className="mt-2 flex items-center gap-1.5 text-base font-black"><Play className="h-4 w-4" /> 달리는 중</div>
          <div className="mt-1 text-xs font-bold">달리는 중: <b>{c.racing}명 ({pct(c.racing, t)}%)</b></div>
        </div>
        <div className="rounded-[24px] border-2 border-ink bg-orange p-4" title={`탈락: ${c.eliminated}명`}>
          <div className="num text-5xl">{c.eliminated}</div>
          <div className="mt-2 flex items-center gap-1.5 text-base font-black"><AlertTriangle className="h-4 w-4" /> 탈락</div>
          <div className="mt-1 text-xs font-bold">탈락: <b>{c.eliminated}명 ({pct(c.eliminated, t)}%)</b></div>
        </div>
        <div className="rounded-[24px] border-2 border-ink bg-lilac p-4" title={`미완주 종료: ${c.stopped}명`}>
          <div className="num text-5xl">{stoppedOrOut}</div>
          <div className="mt-2 text-base font-black">{c.stopped > 0 ? '미완주 종료' : '하트 다 씀'}</div>
          <div className="mt-1 text-xs font-bold">총 참여: <b>{s.studentCount}명</b></div>
        </div>
      </div>

      {/* 기획서 명세 4.3: 실시간 트랙 진행 게이지 (Track Progress Gauge) */}
      {s.status === 'RUNNING' && ( /* where the runners are now: only while the race is on (after it every count is 0) */
      <div className="card p-4">
        <h4 className="mb-3 text-sm font-black">실시간 트랙 위치 게이지</h4>
        <div className="flex items-center justify-between gap-1 overflow-x-auto pb-2">
          <div className="flex min-w-[50px] flex-col items-center text-center">
            <span className="text-xs font-bold">출발 (S)</span>
            <div className={`num my-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink text-sm ${(gateDistribution[0] || 0) > 0 ? 'bg-toy' : 'bg-paper'}`}>
              {gateDistribution[0] || 0}
            </div>
            <span className="text-xs text-gray-600">Q1 전</span>
          </div>

          {Array.from({ length: s.total }).map((_, idx) => (
            <div key={idx} className="flex min-w-[60px] flex-1 items-center">
              <div className="relative h-0.5 flex-1 bg-ink">
                {gateDistribution[idx] > 0 && (
                  <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-ink bg-toy motion-safe:animate-ping" />
                )}
              </div>
              <div className="flex flex-col items-center text-center">
                <span className="num text-xs">Q{idx + 1}</span>
                <div className={`num my-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink text-sm ${
                  (gateDistribution[idx + 1] || 0) > 0 ? 'bg-toy' : 'bg-paper'
                }`}>
                  {gateDistribution[idx + 1] || 0}
                </div>
                <span className="text-xs text-gray-600">통과</span>
              </div>
            </div>
          ))}

          <div className="relative h-0.5 flex-1 bg-ink">
            {gateDistribution[s.total] > 0 && (
              <div className="absolute -top-2 left-1/2 h-4 w-4 -translate-x-1/2 rounded-full border-2 border-ink bg-toy motion-safe:animate-ping" />
            )}
          </div>

          <div className="flex min-w-[50px] flex-col items-center text-center">
            <span className="flex items-center gap-0.5 text-xs font-black">
              <Flag className="h-3 w-3" /> 결승
            </span>
            <div className="num my-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-ink bg-mint text-sm">
              {c.finished}
            </div>
            <span className="text-xs font-bold">완주</span>
          </div>
        </div>
      </div>
      )}

      {/* 기획서 명세 4.3: 취약 개념 자동 브리핑 경고 카드 */}
      {weakQuestions.length > 0 && (
        <div className="rounded-[24px] border-2 border-ink bg-orange p-4 text-ink">
          <div className="mb-2 flex items-center gap-2 text-base font-black">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            ⚠️ 취약 개념 브리핑 (정답률 60% 미만 문항 감지)
          </div>
          <div className="space-y-1.5 text-sm">
            {weakQuestions.map(w => (
              <div key={w.index} className="flex items-start gap-2 rounded-[14px] border-2 border-ink bg-paper p-2">
                <span className="shrink-0 font-black">Q{w.index + 1} (정답률 {w.rate}%):</span>
                <span>{w.statement}</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs font-bold">
            💡 수업 마무리 시 위 문항의 핵심 개념을 재안내하여 학생들의 결손을 보완하세요.
          </p>
        </div>
      )}

      {/* 문항별 정답률 통계 & 학생별 순위 그리드 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 문항별 정답률 통계 바 */}
        <div className="card">
          <h3 className="mb-3 flex flex-wrap items-center justify-between gap-1 text-lg font-black">
            <span>문항별 실시간 정답률</span>
            <span className="text-xs font-normal text-gray-600">정답률 60% 미만은 주황색 표시</span>
          </h3>

          <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {s.stats.map(x => (
              <div key={x.index} className="rounded-[16px] border-2 border-ink bg-paper p-2.5">
                <div className="mb-1.5 flex items-start justify-between gap-2 text-sm">
                  <span className="line-clamp-1 font-bold">
                    Q{x.index + 1}. {x.statement}
                  </span>
                  <span className="shrink-0 font-black">
                    {x.rate === null ? '응답 대기' : `${x.rate}% (${x.correct}/${x.answered}명)`}
                    {x.noAnswer ? <span className="ml-1 text-xs text-gray-600">무응답 {x.noAnswer}</span> : null}
                  </span>
                </div>
                <div className={`bar ${x.rate !== null && x.rate < 60 ? 'bad' : ''}`}>
                  <i style={{ width: `${x.rate || 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 실시간 학생 현황 테이블 */}
        <div className="card">
          <h3 className="mb-3 flex flex-wrap items-center justify-between gap-2 text-lg font-black">
            <span>학생 현황</span>
            <label className="!m-0 flex cursor-pointer items-center gap-1.5 text-xs font-bold">
              <input type="checkbox" className="h-4 w-4 accent-black" checked={hideScores} onChange={e => setHideScores(e.target.checked)} />
              점수 숨기기 (화면에 띄울 때)
            </label>
          </h3>

          <div className="max-h-[360px] overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-ink text-xs font-black text-ink">
                <tr>
                  <th className="px-1 py-2">닉네임</th>
                  <th className="px-1 py-2">진행도</th>
                  <th className="px-1 py-2 text-center">정답</th>
                  <th className="px-1 py-2 text-center">하트</th>
                  {!hideScores && <th className="px-1 py-2 text-right">점수</th>}
                  <th className="px-1 py-2 text-center">상태</th>
                </tr>
              </thead>
              <tbody>
                {sortedStudents.map(st => (
                  <tr key={st.studentId} className="border-b-2 border-ink">
                    <td className="px-1 py-2 font-bold">
                      {st.nickname}
                      {!st.connected && s.status !== 'FINISHED' && <span className="ml-1 text-xs text-gray-600" title="연결 끊김">📴</span>}
                    </td>
                    <td className="w-24 px-1 py-2">
                      <div className="bar h-3">
                        <i style={{ width: `${pct(st.qIndex, s.total)}%` }} />
                      </div>
                    </td>
                    <td className="num px-1 py-2 text-center text-base">{st.correct}/{s.total}</td>
                    <td className="px-1 py-2 text-center font-bold">{s.unlimitedLives ? '∞' : st.lives}❤</td>
                    {!hideScores && <td className="num px-1 py-2 text-right text-lg">{st.score}</td>}
                    <td className="px-1 py-2 text-center">
                      {st.eliminated ? (
                        <span className="chip !m-0 bg-orange">탈락</span>
                      ) : st.finished ? (
                        <span className="chip !m-0 bg-mint">완주{st.out && <span className="font-normal"> (하트 0)</span>}</span>
                      ) : st.out ? (
                        <span className="chip !m-0 bg-lilac">{s.status === 'FINISHED' ? '수업 종료(하트 0)' : '하트 0 · 계속 풀기'}</span>
                      ) : (
                        <span className="chip !m-0 bg-toy">{s.status === 'FINISHED' ? '수업 종료(미완주)' : '러닝 중'}</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!sortedStudents.length && (
                  <tr>
                    <td colSpan={hideScores ? 5 : 6} className="py-6 text-center text-gray-600">접속한 학생이 없습니다.</td>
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

  if (dropped) return <div className="card"><p>수업 방이 새로 열려 이 화면의 연결이 끝났습니다.</p><button className="btn btn-primary mt-3" onClick={() => location.reload()}>다시 열기</button></div>;
  if (error) return <div className="card"><p>{error}</p><button className="btn btn-primary mt-3" onClick={() => nav.go('library')}>내 보관함으로</button></div>;
  if (snap === null) return <div className="card"><p>열려 있는 수업이 없습니다.</p><button className="btn btn-primary mt-3" onClick={() => nav.go('library')}>내 보관함으로</button></div>;
  if (!snap || !sock) return <p className="py-12 text-center text-gray-600">관제 서버에 연결하는 중…</p>;

  // While the connection is down Socket.IO would keep a press and send it on reconnect (a race starting by surprise): refuse it now.
  const emit = (ev: string) => {
    if (!sock.connected) return toast('연결이 끊겨 있습니다. 다시 연결되면 눌러 주세요.');
    sock.emit(ev, {}, (r: { error?: string }) => r?.error && toast(r.error));
  };

  return (
    <>
      {!online && <p className="mb-3 rounded-full border-2 border-ink bg-lemon px-3 py-1 text-center text-sm font-bold" role="status">연결이 끊겼습니다. 다시 연결하는 중…</p>}
      {snap.status === 'WAITING'
        ? <Lobby s={snap} onStart={() => emit('game:start_signal')} />
        : <Dashboard s={snap} onEnd={() => emit('game:end')} nav={nav} />}
    </>
  );
}
