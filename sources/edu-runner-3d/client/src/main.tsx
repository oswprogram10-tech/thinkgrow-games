import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { BookOpen, PlusCircle, Share2, Sparkles, User } from 'lucide-react';
import type { Meta, RoomInfo, SavedMap } from './types';
import { api, getLibrary, toast } from './lib';
import { Library, type Nav } from './teacher/Maps';
import { QuizEditor } from './teacher/Editor';
import { Hub, MyShares } from './teacher/Share';
import { Room } from './teacher/Room';
import { HistoryView } from './teacher/History';

// No login and no join screen here: the gateway already knows who the teacher is and which class this is.
type View = { name: 'library' } | { name: 'editor'; map?: SavedMap } | { name: 'room'; room: RoomInfo } | { name: 'share' } | { name: 'myshares' } | { name: 'history'; id: string };
const TABS: { id: View['name']; label: string; icon: typeof BookOpen; sharing?: boolean }[] = [
  { id: 'library', label: '내 보관함', icon: BookOpen },
  { id: 'editor', label: '퀴즈 만들기', icon: PlusCircle },
  { id: 'share', label: '나눔', icon: Sparkles, sharing: true },
  { id: 'myshares', label: '내 나눔', icon: Share2, sharing: true },
];

function Suite() {
  const [view, setView] = useState<View>({ name: 'library' });
  const [meta, setMeta] = useState<Meta | null>(null);
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const opened = useRef(false);
  // The sharing tabs exist only when the app gave this game the library for question sets (a teacher of an installed game).
  const lib = getLibrary();
  const who = window.TgClient?.me?.display_name || window.ThinkgrowGame?.display_name || '';
  useEffect(() => { api<Meta>('/meta').then(setMeta).catch(e => toast(e.message)); }, []);
  useEffect(() => {
    let cancelled = false;
    api<RoomInfo[]>('/rooms').then(list => {
      if (cancelled) return;
      setRooms(list);
      // Back from a reload (or from practice): a lesson that is still going on is shown again at once.
      if (!opened.current) {
        opened.current = true;
        const live = list.find(r => r.status !== 'FINISHED');
        if (live) setView({ name: 'room', room: live });
      }
    }).catch(e => toast(e.message));
    return () => { cancelled = true; };
  }, [view.name]);

  const nav: Nav = {
    go: (v, arg) => {
      setView(v === 'editor' ? { name: 'editor', map: arg as SavedMap | undefined } : v === 'room' ? { name: 'room', room: arg as RoomInfo } : v === 'history' ? { name: 'history', id: String(arg) } : ({ name: v } as View));
    },
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 py-3 shadow-md">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => nav.go('library')}>
            <span className="text-2xl">🏃</span>
            <div>
              <strong className="text-lg font-extrabold text-white tracking-tight">에듀런 3D</strong>
              <span className="ml-1.5 hidden sm:inline text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-900/80 text-indigo-300 border border-indigo-700/50">
                교사용
              </span>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1">
            {TABS.filter(t => !t.sharing || lib).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`flex items-center gap-1.5 whitespace-nowrap cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  view.name === id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
                onClick={() => nav.go(id)}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {who && (
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300 bg-slate-800/80 border border-slate-700/60 px-3 py-1.5 rounded-xl">
              <User className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-semibold">{who}</span>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] p-4 sm:p-6 pb-20">
        {view.name !== 'room' && rooms.length > 0 && (
          <section className="card mb-6" aria-label="내 수업">
            <h2 className="font-bold mb-3">진행한 수업으로 돌아가기</h2>
            <div className="flex flex-wrap gap-2">
              {rooms.map(room => (
                <button key={room.title} className="btn btn-sec text-xs" onClick={() => nav.go('room', room)}>
                  {room.title} · {room.status === 'FINISHED' ? '결과 보기' : room.status === 'WAITING' ? '대기실' : '관제 재개'}
                </button>
              ))}
            </div>
          </section>
        )}
        {view.name === 'library' && <Library nav={nav} lib={lib} />}
        {view.name === 'editor' && meta && <QuizEditor key={view.map?.id ?? 'new'} initial={view.map} meta={meta} lib={lib} />}
        {view.name === 'share' && lib && <Hub lib={lib} nav={nav} />}
        {view.name === 'myshares' && lib && <MyShares lib={lib} />}
        {view.name === 'room' && <Room nav={nav} />}
        {view.name === 'history' && <HistoryView key={view.id} id={view.id} nav={nav} />}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Suite />);
