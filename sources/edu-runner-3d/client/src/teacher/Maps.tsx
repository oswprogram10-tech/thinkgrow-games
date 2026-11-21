import { useEffect, useRef, useState } from 'react';
import {
  BookOpen, Flame, User, Copy, Play, Rocket,
  Trash2, Edit3, Plus, Sparkles, Tag, Share2, Download
} from 'lucide-react';
import type { Library, SavedMap, QuizMap, RoomInfo } from '../types';
import { api, toast, gamePath, decodeText, downloadJson } from '../lib';
import { PublishModal } from './Share';
import { HistoryList } from './History';

export interface Nav { go: (v: 'library' | 'share' | 'myshares' | 'editor' | 'room' | 'history', arg?: unknown) => void }

const GRID = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5';

/* ---------- 맵 카드 ---------- */
export function MapCard({ m, mode, nav, onChanged, lib }: { m: SavedMap; mode: 'mine' | 'hub'; nav: Nav; onChanged: () => void; lib: Library | null }) {
  const [confirmDelete, setConfirmDelete] = useState(false); // in-screen confirmation (no confirm() in the sandbox)
  const [publishing, setPublishing] = useState(false);
  const run = async (fn: () => Promise<void>) => { try { await fn(); } catch (e) { toast((e as Error).message); } };
  const forkable = m.allowFork || m.mine;

  return (
    <div className="card flex flex-col justify-between border border-slate-700/60 bg-slate-800/90 shadow-lg transition-all hover:border-slate-500">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex flex-wrap gap-1.5">
            <span className="chip bg-indigo-900/60 text-indigo-300 font-semibold">{m.gradeLevel}</span>
            <span className="chip bg-emerald-900/60 text-emerald-300 font-semibold">{m.subject}</span>
            <span className="chip bg-slate-700 text-slate-300">{m.license}</span>
          </div>
          <span className="flex items-center gap-1 text-xs font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-900/70 border border-slate-700/50">
            <Tag className="w-3 h-3" />
            #{m.shareSlug}
          </span>
        </div>

        <h3 className="text-lg font-bold text-white mb-1.5 line-clamp-1">{m.title}</h3>
        <p className="text-sm text-slate-400 mb-3 line-clamp-2 min-h-[2.5rem]">
          {m.description || '단원 형성평가용 퀴즈 세트입니다.'}
        </p>

        {m.sharedFrom && (
          <p className="text-[11px] text-amber-300 mb-2 flex items-center gap-1" data-shared-from={m.sharedFrom.id}>
            <Download className="w-3 h-3" /> {m.sharedFrom.authorName ? `${m.sharedFrom.authorName} 선생님의 나눔에서 가져옴` : '선생님의 나눔에서 가져옴'}
          </p>
        )}
        {m.tags && m.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {m.tags.map(tag => (
              <span key={tag} className="text-[11px] bg-slate-900/60 text-slate-400 px-2 py-0.5 rounded-md border border-slate-700/40">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between border-t border-slate-700/60 pt-2.5 mb-3 text-xs text-slate-400">
          <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5 text-indigo-400" /> {m.questions.length}문항</span>
          <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-slate-400" /> {m.authorName || '선생님'}</span>
          <span className="flex items-center gap-1 text-amber-400 font-medium"><Flame className="w-3.5 h-3.5 text-amber-500" /> {m.playCount}회</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            className="btn btn-ok btn-sm flex-1 flex items-center justify-center gap-1.5 shadow-sm"
            onClick={() => run(async () => nav.go('room', await api<RoomInfo>('/rooms', { method: 'POST', body: { mapId: m.id } })))}
          >
            <Rocket className="w-3.5 h-3.5" /> 즉시 방 만들기
          </button>
          <button
            className="btn btn-sec btn-sm flex items-center justify-center gap-1"
            title="미리 플레이"
            onClick={() => { location.href = gamePath('play.html?map=' + encodeURIComponent(m.id)); }} // same window: new windows are blocked in the sandbox
          >
            <Play className="w-3.5 h-3.5 text-emerald-400" /> 연습
          </button>

          {mode === 'mine' ? (
            <>
              <button
                className="btn btn-sec btn-sm flex items-center justify-center gap-1"
                onClick={() => nav.go('editor', m)}
                title="퀴즈 수정"
              >
                <Edit3 className="w-3.5 h-3.5 text-sky-400" />
              </button>
              {lib && (
                <button className="btn btn-sec btn-sm flex items-center justify-center gap-1 text-indigo-300" title="나눔에 올리기" onClick={() => setPublishing(true)}>
                  <Share2 className="w-3.5 h-3.5" /> 나눔에 올리기
                </button>
              )}
              <button
                className="btn btn-sec btn-sm flex items-center justify-center gap-1"
                title="파일로 내보내기 (다른 학급에서 가져오기)"
                aria-label="파일로 내보내기"
                onClick={() => run(async () => downloadJson(`edurun-map-${m.shareSlug || 'map'}.json`, await api(`/maps/${encodeURIComponent(m.id)}/export`)))}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                className="btn btn-bad btn-sm flex items-center justify-center"
                title="삭제"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          ) : forkable && (
            <button
              className="btn btn-sec btn-sm flex items-center justify-center gap-1 text-indigo-300"
              onClick={() => run(async () => { await api(`/maps/${m.id}/fork`, { method: 'POST' }); toast('내 보관함으로 복제(Fork)되었습니다.'); onChanged(); })}
            >
              <Copy className="w-3.5 h-3.5" /> 복제
            </button>
          )}
        </div>
        {publishing && lib && <PublishModal lib={lib} map={m} onClose={() => setPublishing(false)} />}
        {confirmDelete && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-rose-800/70 bg-rose-950/60 px-3 py-2 text-xs text-rose-200" role="alertdialog" aria-label="삭제 확인">
            <span>정말 삭제할까요?</span>
            <span className="flex gap-1.5">
              <button className="btn btn-bad btn-sm" onClick={() => { setConfirmDelete(false); run(async () => { await api('/maps/' + m.id, { method: 'DELETE' }); onChanged(); }); }}>삭제</button>
              <button className="btn btn-sec btn-sm" onClick={() => setConfirmDelete(false)}>취소</button>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- 파일에서 가져오기 (다른 학급에서 내보낸 맵) ---------- */
function ImportFile({ onDone }: { onDone: () => void }) {
  const file = useRef<HTMLInputElement>(null);
  const pick = async (f: File) => {
    try {
      const data = JSON.parse(decodeText(await f.arrayBuffer()));
      await api('/maps/import', { method: 'POST', body: { data } }); // the server checks it like a save
      toast('맵을 가져왔습니다.');
      onDone();
    } catch (e) { toast(e instanceof SyntaxError ? '에듀런 맵 파일이 아닙니다.' : (e as Error).message); }
  };
  return (
    <>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ''; }} />
      <button className="btn btn-sec flex items-center gap-1.5 whitespace-nowrap" onClick={() => file.current?.click()}>
        <Download className="w-4 h-4 rotate-180" /> 파일에서 가져오기
      </button>
    </>
  );
}

/* ---------- 내 보관함 ---------- */
export function Library({ nav, lib }: { nav: Nav; lib: Library | null }) {
  const [list, setList] = useState<SavedMap[]>([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    api<SavedMap[]>('/maps?sort=latest')
      .then(setList)
      .catch(e => toast(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-400" /> 내 퀴즈 보관함
          </h2>
          <p className="text-sm text-slate-400">이 학급의 퀴즈 맵입니다(같은 학급 선생님과 함께 봅니다). 내가 만든 맵은 고치거나 지울 수 있고, 다른 맵은 복제해서 고칠 수 있습니다. 다른 학급에서 쓰려면 ⬇ 파일로 내보낸 뒤 그 학급에서 가져오세요.</p>
        </div>
        <ImportFile onDone={load} />
        <button className="btn flex items-center gap-1.5 whitespace-nowrap shadow-md shadow-indigo-600/30" onClick={() => nav.go('editor')}>
          <Plus className="w-4 h-4" /> 새 퀴즈 만들기
        </button>
      </div>

      {loading ? (
        <p className="text-muted py-8 text-center">보관함을 불러오는 중…</p>
      ) : (
        <div className={GRID}>
          {list.map(m => <MapCard key={m.id} m={m} mode={m.mine ? 'mine' : 'hub'} nav={nav} onChanged={load} lib={lib} />)}
          {!list.length && (
            <div className="col-span-full card text-center py-12 border border-dashed border-slate-700">
              <Sparkles className="w-10 h-10 text-indigo-400 mx-auto mb-2 opacity-80" />
              <p className="text-slate-300 font-semibold mb-1">아직 보관 중인 퀴즈가 없습니다.</p>
              <p className="text-sm text-slate-500 mb-4">새로운 퀴즈를 직접 만들어 보세요!</p>
              <div className="flex justify-center gap-3">
                <button className="btn btn-sm" onClick={() => nav.go('editor')}>새 퀴즈 만들기</button>
              </div>
            </div>
          )}
        </div>
      )}
      <HistoryList nav={nav} />
    </>
  );
}

export type { QuizMap };
