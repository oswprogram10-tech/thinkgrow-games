import { useEffect, useRef, useState } from 'react';
import { Search, Sparkles, Globe, X, Tag, User, BookOpen, Download, Flag, ArrowLeft, Share2, Undo2, CheckCircle2 } from 'lucide-react';
import type { Library, QuizMap, SavedMap, ShareDetail, ShareRow } from '../types';
import { SHARE_GRADES, SHARE_KIND, SHARE_SUBJECTS, api, previewOf, shareError, shareGrade, shareSubject, toast } from '../lib';
import type { Nav } from './Maps';

// Everything that comes from the sharing (titles, descriptions, tags, questions, names) was written by another
// teacher. It is only ever put on the screen as React text, never as markup.

const GRID = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';
const when = (iso: string) => (iso ? iso.slice(0, 10) : '');
const STATUS: Record<string, string> = { published: '나눔 중', withdrawn: '철회함', hidden: '운영자가 숨김' };

/* ---------- 나눔 목록의 카드 ---------- */
function ShareCard({ row, imported, onOpen }: { row: ShareRow; imported: boolean; onOpen: () => void }) {
  return (
    <div className="card flex flex-col justify-between border border-slate-700/60 bg-slate-800/90 shadow-lg" data-share-id={row.id}>
      <div>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {row.grade_band && <span className="chip bg-indigo-900/60 text-indigo-300 font-semibold">{row.grade_band}</span>}
          {row.subject && <span className="chip bg-emerald-900/60 text-emerald-300 font-semibold">{row.subject}</span>}
          {row.is_owner && <span className="chip bg-sky-900/60 text-sky-300">내가 올림</span>}
          {imported && <span className="chip bg-amber-900/60 text-amber-300">이미 가져옴</span>}
        </div>
        <h3 className="text-lg font-bold text-white mb-1.5 line-clamp-1">{row.title}</h3>
        <p className="text-sm text-slate-400 mb-3 line-clamp-2 min-h-[2.5rem]">{row.description || '설명이 없습니다.'}</p>
        {row.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {row.tags.map(tag => <span key={tag} className="text-[11px] bg-slate-900/60 text-slate-400 px-2 py-0.5 rounded-md border border-slate-700/40">#{tag}</span>)}
          </div>
        )}
      </div>
      <div>
        <div className="flex items-center justify-between border-t border-slate-700/60 pt-2.5 mb-3 text-xs text-slate-400">
          <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> {row.author_name} 선생님</span>
          <span className="flex items-center gap-1"><Download className="w-3.5 h-3.5 text-amber-500" /> 가져간 횟수 {row.import_count}</span>
        </div>
        <button className="btn btn-sm w-full" onClick={onOpen}>자세히 보기</button>
      </div>
    </div>
  );
}

/* ---------- 신고 창 ---------- */
const REASONS = ['학생 이름 등 개인정보가 들어 있어요', '다른 사람의 저작물을 허락 없이 옮긴 것 같아요', '초등학생에게 알맞지 않은 내용이에요', '내용이 틀리거나 맵으로 쓸 수 없어요', '기타'];

function ReportModal({ lib, row, onClose }: { lib: Library; row: ShareRow; onClose: () => void }) {
  const [reason, setReason] = useState(REASONS[0]);
  const [more, setMore] = useState('');
  const [busy, setBusy] = useState(false);
  const text = more.trim() ? `${reason}: ${more.trim()}` : reason;
  const send = async () => {
    setBusy(true);
    try {
      const r = await lib.report(row.id, text);
      toast(r.already_reported ? '이미 신고하셨습니다. 운영자가 살펴봅니다.' : '신고했습니다. 운영자가 살펴봅니다.');
      onClose();
    } catch (e) { toast(shareError(e)); setBusy(false); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" role="dialog" aria-label="신고">
      <div className="w-full max-w-md rounded-2xl bg-slate-800 border border-slate-700 shadow-2xl p-6">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-700">
          <h2 className="text-lg font-bold text-white flex items-center gap-2"><Flag className="w-4 h-4 text-rose-400" /> 이 자료 신고하기</h2>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700" aria-label="닫기"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-xs text-slate-400 mb-3">「{row.title}」에 문제가 있으면 알려 주세요. 운영자가 확인합니다.</p>
        <div className="space-y-1.5 mb-3">
          {REASONS.map(x => (
            <label key={x} className="flex items-center gap-2 cursor-pointer text-sm text-slate-200 !mt-0 !mb-0">
              <input type="radio" name="report-reason" checked={reason === x} onChange={() => setReason(x)} className="!w-auto" /> {x}
            </label>
          ))}
        </div>
        <textarea rows={2} maxLength={400} placeholder="더 알려 주실 내용(선택)" value={more} onChange={e => setMore(e.target.value)} />
        <div className="flex justify-end gap-2.5 mt-4">
          <button className="btn btn-sec btn-sm" onClick={onClose}>취소</button>
          <button className="btn btn-bad btn-sm" disabled={busy} onClick={send}>신고하기</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 자료 자세히 보기 ---------- */
function ShareDetailView({ lib, row, importedIds, onBack, onImported }: { lib: Library; row: ShareRow; importedIds: string[]; onBack: () => void; onImported: (id: string) => void; nav?: Nav }) {
  const [detail, setDetail] = useState<ShareDetail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let cancelled = false;
    lib.get(row.id).then(d => { if (!cancelled) setDetail(d); }).catch(e => { if (!cancelled) setError(shareError(e)); });
    return () => { cancelled = true; };
  }, [lib, row.id]);

  const already = importedIds.includes(row.id) || done;
  const preview = detail ? previewOf(detail.data) : null;

  const doImport = async () => {
    setBusy(true);
    try {
      // Counted as an import by the app; the game server checks the body again like a save.
      const got = await lib.get(row.id, { purpose: 'import' });
      await api('/maps/import', { method: 'POST', body: { data: got.data, source: { id: row.id, author_name: row.author_name } } });
      setDone(true);
      onImported(row.id);
      toast('내 보관함으로 가져왔습니다.');
    } catch (e) { toast((e as { code?: string }).code ? shareError(e) : (e as Error).message); }
    setBusy(false);
  };

  return (
    <>
      <button className="btn btn-sec btn-sm mb-4 flex items-center gap-1" onClick={onBack}><ArrowLeft className="w-3.5 h-3.5" /> 목록으로</button>
      <div className="card border border-slate-700/70 bg-slate-800/80 mb-5" id="share-detail">
        <div className="flex flex-wrap gap-1.5 mb-2">
          {row.grade_band && <span className="chip bg-indigo-900/60 text-indigo-300 font-semibold">{row.grade_band}</span>}
          {row.subject && <span className="chip bg-emerald-900/60 text-emerald-300 font-semibold">{row.subject}</span>}
        </div>
        <h2 className="text-2xl font-bold text-white mb-1">{row.title}</h2>
        <p className="text-sm text-slate-400 mb-1">{row.author_name} 선생님 · {when(row.published_at)} · 가져간 횟수 {row.import_count}</p>
        <p className="text-sm text-slate-300 mb-3 whitespace-pre-wrap">{row.description || '설명이 없습니다.'}</p>
        {row.tags.length > 0 && <div className="flex flex-wrap gap-1 mb-3">{row.tags.map(t => <span key={t} className="text-[11px] bg-slate-900/60 text-slate-400 px-2 py-0.5 rounded-md border border-slate-700/40">#{t}</span>)}</div>}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-700/60">
          <button className="btn btn-ok flex items-center gap-1.5" disabled={busy || !preview || row.is_owner} onClick={doImport}>
            <Download className="w-4 h-4" /> {already ? '다시 가져오기' : '내 보관함으로 가져오기'}
          </button>
          {already && <span className="text-xs text-amber-300 flex items-center gap-1" id="already-imported"><CheckCircle2 className="w-3.5 h-3.5" /> 이미 가져옴 · 다시 가져오면 사본이 하나 더 생깁니다.</span>}
          {row.is_owner && <span className="text-xs text-slate-400">내가 올린 자료입니다.</span>}
          {!row.is_owner && <button className="btn btn-sec btn-sm flex items-center gap-1 ml-auto" onClick={() => setReport(true)}><Flag className="w-3.5 h-3.5 text-rose-400" /> 신고</button>}
        </div>
        <p className="text-xs text-slate-500 mt-2">가져온 맵은 내 학급의 독립된 사본입니다. 고쳐도 원본은 바뀌지 않고, 원본이 철회돼도 남습니다.</p>
      </div>

      {error && <p className="text-rose-300 text-sm" role="alert">{error}</p>}
      {!error && !preview && <p className="text-muted py-6 text-center">문항을 불러오는 중…</p>}
      {preview && (
        <div className="card border border-slate-700/70 bg-slate-800/80" aria-label="문항 미리보기">
          <h3 className="font-bold mb-3 flex items-center gap-2"><BookOpen className="w-4 h-4 text-indigo-400" /> 문항 {preview.questions.length}개 (미리보기)</h3>
          <ol className="space-y-2">
            {preview.questions.map((q, i) => (
              <li key={i} className="rounded-lg bg-slate-900/60 border border-slate-700/50 px-3 py-2 text-sm">
                <div className="flex items-start gap-2"><span className="font-mono text-slate-400">Q{i + 1}</span><span className="flex-1 text-slate-100 whitespace-pre-wrap">{q.statement}</span>
                  <span className={'font-black ' + (q.answer === 'O' ? 'text-emerald-400' : 'text-rose-400')}>{q.answer}</span></div>
                {q.explanation && <p className="text-xs text-slate-400 mt-1 ml-7 whitespace-pre-wrap">{q.explanation}</p>}
              </li>
            ))}
          </ol>
        </div>
      )}
      {report && <ReportModal lib={lib} row={row} onClose={() => setReport(false)} />}
    </>
  );
}

/* ---------- 나눔 탭 ---------- */
export function Hub({ lib, nav }: { lib: Library; nav: Nav }) {
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState('');
  const [subject, setSubject] = useState('');
  const [rows, setRows] = useState<ShareRow[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<ShareRow | null>(null);
  const [importedIds, setImportedIds] = useState<string[]>([]);
  const seq = useRef(0);

  const load = (more: string | null) => {
    const mine = ++seq.current;
    setLoading(true); setError('');
    lib.list({ kind: SHARE_KIND, q: q.trim() || undefined, grade_band: grade || undefined, subject: subject || undefined, cursor: more || undefined })
      .then(r => { if (mine !== seq.current) return; setRows(prev => (more ? [...prev, ...r.items] : r.items)); setCursor(r.next_cursor); })
      .catch(e => { if (mine === seq.current) setError(shareError(e)); })
      .finally(() => { if (mine === seq.current) setLoading(false); });
  };
  useEffect(() => { const t = setTimeout(() => load(null), 250); return () => clearTimeout(t); }, [q, grade, subject]); // eslint-disable-line react-hooks/exhaustive-deps
  // The maps of this class that came from a share (so "이미 가져옴" can show).
  useEffect(() => {
    api<SavedMap[]>('/maps?mine=1').then(list => setImportedIds(list.map(m => m.sharedFrom?.id).filter((x): x is string => !!x))).catch(() => { /* only a hint */ });
  }, [open]);

  if (open) return <ShareDetailView lib={lib} row={open} importedIds={importedIds} nav={nav} onBack={() => setOpen(null)} onImported={id => setImportedIds(prev => [...prev, id])} />;

  const chip = (value: string, current: string, set: (v: string) => void) => (
    <button key={value} className={'btn btn-sm m-0.5 text-xs ' + (current === value ? 'bg-indigo-600 text-white font-bold' : 'btn-sec text-slate-300')} onClick={() => set(current === value ? '' : value)}>{value}</button>
  );

  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2"><Sparkles className="w-6 h-6 text-amber-400" /> 선생님들의 맵 나눔</h2>
        <p className="text-sm text-slate-400">이 게임을 쓰는 다른 선생님이 올린 맵을 찾아 내 보관함으로 가져옵니다. 가져온 맵은 내 학급의 독립된 사본입니다.</p>
      </div>
      <div className="card mb-6 border border-slate-700/70 bg-slate-800/80">
        <div className="relative mb-3">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input className="pl-9" placeholder="제목, 설명, 태그로 찾기…" maxLength={100} value={q} onChange={e => setQ(e.target.value)} aria-label="검색어" />
        </div>
        <div className="space-y-2 pt-2 border-t border-slate-700/60">
          <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-semibold text-slate-400 min-w-[36px]">학년:</span>{SHARE_GRADES.map(x => chip(x, grade, setGrade))}</div>
          <div className="flex flex-wrap items-center gap-1.5"><span className="text-xs font-semibold text-slate-400 min-w-[36px]">교과:</span>{SHARE_SUBJECTS.map(x => chip(x, subject, setSubject))}</div>
        </div>
      </div>
      {error && <p className="text-rose-300 text-sm mb-3" role="alert">{error}</p>}
      <div className={GRID}>
        {rows.map(row => <ShareCard key={row.id} row={row} imported={importedIds.includes(row.id)} onOpen={() => setOpen(row)} />)}
        {!loading && !error && !rows.length && (
          <div className="col-span-full card text-center py-12"><Search className="w-8 h-8 text-slate-500 mx-auto mb-2" /><p className="text-muted">조건에 맞는 나눔 맵이 없습니다.</p></div>
        )}
      </div>
      {loading && <p className="text-muted py-6 text-center">나눔 맵을 찾는 중…</p>}
      {!loading && cursor && <div className="text-center mt-5"><button className="btn btn-sec" onClick={() => load(cursor)}>더 보기</button></div>}
    </>
  );
}

/* ---------- 나눔에 올리기 창 ---------- */
export function PublishModal({ lib, map, onClose }: { lib: Library; map: SavedMap; onClose: () => void }) {
  const [f, setF] = useState({ title: map.title.slice(0, 80), description: map.description || '', grade: shareGrade(map.gradeLevel), subject: shareSubject(map.subject), tags: map.tags.join(', ') });
  const [rights, setRights] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [busy, setBusy] = useState(false);
  const tags = f.tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean);
  const problem = !f.title.trim() ? '제목을 입력해 주세요.' : tags.length > 10 ? '태그는 10개까지입니다.' : tags.some(t => Array.from(t).length > 20) ? '태그는 20자까지입니다.' : '';

  const submit = async () => {
    setBusy(true);
    try {
      const data = await api<unknown>(`/maps/${map.id}/export`); // the saved map, without anything that names a person or a class
      const r = await lib.publish({
        kind: SHARE_KIND, title: f.title.trim(), description: f.description.trim(), subject: f.subject, grade_band: f.grade, tags, data,
        rights_confirmed: rights, privacy_reviewed: privacy,
      });
      toast(r.revived ? '다시 나눔을 시작했습니다.' : r.already_published ? '같은 내용이 이미 나눔 중입니다.' : '나눔에 올렸습니다.');
      onClose();
    } catch (e) { toast((e as { code?: string }).code ? shareError(e) : (e as Error).message); setBusy(false); }
  };

  const select = (value: string, items: string[], set: (v: string) => void, label: string) => (
    <select className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-slate-100 text-sm" value={value} onChange={e => set(e.target.value)} aria-label={label}>
      <option value="">선택 안 함</option>
      {items.map(x => <option key={x} value={x}>{x}</option>)}
    </select>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" role="dialog" aria-label="나눔에 올리기">
      <div className="max-h-[92vh] w-full max-w-xl overflow-auto rounded-2xl bg-slate-800 border border-slate-700 shadow-2xl p-6">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-700">
          <div className="flex items-center gap-2"><Globe className="w-5 h-5 text-indigo-400" /><h2 className="text-xl font-bold text-white">나눔에 올리기</h2></div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700" aria-label="닫기"><X className="w-5 h-5" /></button>
        </div>
        <p className="text-xs text-slate-400 mb-4">이 게임을 쓰는 다른 선생님들이 찾아서 가져갈 수 있습니다. 아래 정보와 문항이 올라갑니다. 학급, 학생, 내 계정에 관한 정보는 올라가지 않습니다.</p>
        <div className="space-y-4 text-sm">
          <div><label className="text-xs font-bold text-slate-300">제목 (80자까지)</label><input maxLength={80} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-xs font-bold text-slate-300">학년군</label>{select(f.grade, SHARE_GRADES, v => setF({ ...f, grade: v }), '학년군')}</div>
            <div><label className="text-xs font-bold text-slate-300">교과</label>{select(f.subject, SHARE_SUBJECTS, v => setF({ ...f, subject: v }), '교과')}</div>
          </div>
          <div><label className="text-xs font-bold text-slate-300">설명 (500자까지)</label><textarea rows={2} maxLength={500} value={f.description} onChange={e => setF({ ...f, description: e.target.value })} /></div>
          <div>
            <label className="text-xs font-bold text-slate-300">태그 (쉼표로 구분, 10개까지)</label>
            <div className="relative"><Tag className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" /><input className="pl-9 text-sm" value={f.tags} onChange={e => setF({ ...f, tags: e.target.value })} /></div>
          </div>
          <p className="text-xs text-slate-400">문항 {map.questions.length}개와 규칙(제한 시간, 속도, 하트, 테마)이 함께 올라갑니다. 저장한 내용이 올라가니, 고친 것이 있으면 먼저 저장해 주세요.</p>
          <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 space-y-2">
            <label className="flex items-start gap-2 cursor-pointer text-xs text-amber-300 font-semibold !mt-0 !mb-0">
              <input type="checkbox" className="w-4 h-4 mt-0.5 !w-4" checked={rights} onChange={e => setRights(e.target.checked)} />
              내가 만들었거나 나눌 권리가 있는 자료입니다. 타인의 저작권을 침해하지 않으며 건전한 교육 콘텐츠임을 서약합니다.
            </label>
            <label className="flex items-start gap-2 cursor-pointer text-xs text-amber-300 font-semibold !mt-0 !mb-0">
              <input type="checkbox" className="w-4 h-4 mt-0.5 !w-4" checked={privacy} onChange={e => setPrivacy(e.target.checked)} />
              학생 이름·사진 등 개인정보가 들어 있지 않습니다.
            </label>
          </div>
          <p className="text-xs text-rose-300">올린 것은 고칠 수 없습니다. 고치려면 철회하고 다시 올리세요.</p>
          {problem && <p className="text-xs text-rose-300" role="alert">{problem}</p>}
        </div>
        <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-700">
          <button className="btn btn-sec btn-sm" onClick={onClose}>취소</button>
          <button className="btn btn-sm flex items-center gap-1.5" id="publish-submit" disabled={busy || !rights || !privacy || !!problem} onClick={submit}><Sparkles className="w-4 h-4" /> 나눔에 올리기</button>
        </div>
      </div>
    </div>
  );
}

/* ---------- 내 나눔 ---------- */
export function MyShares({ lib }: { lib: Library }) {
  const [rows, setRows] = useState<ShareRow[] | null>(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null); // in-screen confirmation (no confirm() in the sandbox)
  const load = () => { lib.mine().then(r => setRows(r.items.filter(x => x.kind === SHARE_KIND))).catch(e => setError(shareError(e))); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  const withdraw = async (id: string) => {
    setConfirm(null);
    try { await lib.withdraw(id); toast('나눔을 철회했습니다. 이미 가져간 선생님의 맵은 그대로 남습니다.'); load(); } catch (e) { toast(shareError(e)); }
  };
  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2"><Share2 className="w-6 h-6 text-indigo-400" /> 내 나눔</h2>
        <p className="text-sm text-slate-400">내가 올린 맵입니다. 올린 것은 고칠 수 없고, 철회할 수 있습니다. 철회해도 이미 가져간 선생님의 사본은 남습니다.</p>
      </div>
      {error && <p className="text-rose-300 text-sm" role="alert">{error}</p>}
      {!rows && !error && <p className="text-muted py-8 text-center">불러오는 중…</p>}
      {rows && !rows.length && <div className="card text-center py-12 border border-dashed border-slate-700"><p className="text-slate-300">아직 올린 맵이 없습니다. 내 보관함의 맵에서 「나눔에 올리기」를 눌러 보세요.</p></div>}
      <div className="space-y-3">
        {rows?.map(r => {
          const status = r.status ?? 'published';
          return (
            <div key={r.id} className="card border border-slate-700/60 bg-slate-800/90 flex flex-wrap items-center justify-between gap-3" data-share-id={r.id} data-status={status}>
              <div className="min-w-0">
                <h3 className="font-bold text-white truncate">{r.title}</h3>
                <p className="text-xs text-slate-400">{when(r.published_at)} · 가져간 횟수 {r.import_count}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={'chip ' + (status === 'published' ? 'bg-emerald-900/60 text-emerald-300' : status === 'hidden' ? 'bg-rose-900/60 text-rose-300' : 'bg-slate-700 text-slate-300')}>{STATUS[status] ?? status}</span>
                {status === 'published' && confirm !== r.id && <button className="btn btn-sec btn-sm flex items-center gap-1" onClick={() => setConfirm(r.id)}><Undo2 className="w-3.5 h-3.5" /> 철회</button>}
                {confirm === r.id && (
                  <span className="flex items-center gap-1.5 rounded-lg border border-rose-800/70 bg-rose-950/60 px-3 py-1.5 text-xs text-rose-200" role="alertdialog" aria-label="철회 확인">
                    나눔을 철회할까요?
                    <button className="btn btn-bad btn-sm" onClick={() => withdraw(r.id)}>철회</button>
                    <button className="btn btn-sec btn-sm" onClick={() => setConfirm(null)}>취소</button>
                  </span>
                )}
              </div>
              {status === 'hidden' && <p className="w-full text-xs text-rose-300">운영자가 이 자료를 숨겼습니다. 다른 선생님에게 보이지 않고, 같은 내용은 다시 올릴 수 없습니다.</p>}
            </div>
          );
        })}
      </div>
    </>
  );
}

export type { QuizMap };
