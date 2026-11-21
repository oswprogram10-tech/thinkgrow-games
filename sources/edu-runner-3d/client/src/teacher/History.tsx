import { useEffect, useState } from 'react';
import { History as HistoryIcon, Trash2, Eye } from 'lucide-react';
import type { HistoryRow, Snapshot } from '../types';
import { api, toast } from '../lib';
import type { Nav } from './Maps';
import { Dashboard } from './Room';

const when = (ms: number) => new Date(ms).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

/** The finished lessons of this class (kept by the server, the newest 20), under "내 보관함". */
export function HistoryList({ nav }: { nav: Nav }) {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null); // in-screen confirmation (no confirm() in the sandbox)
  const load = () => { api<HistoryRow[]>('/history').then(setRows).catch(e => toast(e.message)); };
  useEffect(load, []);
  if (!rows || !rows.length) return null;
  const remove = async (id: string) => {
    setConfirm(null);
    try { await api(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' }); load(); } catch (e) { toast((e as Error).message); }
  };
  return (
    <section className="card mt-8 border border-slate-700/60" aria-label="지난 수업 결과">
      <h2 className="text-lg font-bold flex items-center gap-2 mb-1"><HistoryIcon className="w-5 h-5 text-indigo-400" /> 지난 수업 결과</h2>
      <p className="text-xs text-slate-400 mb-3">끝낸 수업은 이 학급에 최근 20개까지 남습니다. 새 수업을 열어도 지워지지 않습니다.</p>
      <ul className="divide-y divide-slate-700/60">
        {rows.map(r => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5" data-history-id={r.id}>
            <div className="min-w-0">
              <p className="font-semibold text-slate-100 truncate">{r.title}</p>
              <p className="text-xs text-slate-400">{when(r.endedAt)} · 학생 {r.studentCount}명 · {r.total}문항</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button className="btn btn-sec btn-sm flex items-center gap-1" onClick={() => nav.go('history', r.id)}><Eye className="w-3.5 h-3.5" /> 열어 보기</button>
              {confirm === r.id ? (
                <span className="flex items-center gap-1.5 rounded-lg border border-rose-800/70 bg-rose-950/60 px-2 py-1 text-xs text-rose-200" role="alertdialog" aria-label="결과 삭제 확인">
                  지울까요?
                  <button className="btn btn-bad btn-sm" onClick={() => remove(r.id)}>삭제</button>
                  <button className="btn btn-sec btn-sm" onClick={() => setConfirm(null)}>취소</button>
                </span>
              ) : (
                <button className="btn btn-bad btn-sm" aria-label="결과 삭제" title="결과 삭제" onClick={() => setConfirm(r.id)}><Trash2 className="w-3.5 h-3.5" /></button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One finished lesson, shown like the live dashboard (read only). */
export function HistoryView({ id, nav }: { id: string; nav: Nav }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api<Snapshot>(`/history/${encodeURIComponent(id)}`).then(setSnap).catch(e => setError(e.message)); }, [id]);
  if (error) return <div className="card"><p>{error}</p><button className="btn mt-3" onClick={() => nav.go('library')}>내 보관함으로</button></div>;
  if (!snap) return <p className="text-muted text-center py-12">결과를 불러오는 중…</p>;
  return <Dashboard s={snap} onEnd={() => {}} nav={nav} />;
}
