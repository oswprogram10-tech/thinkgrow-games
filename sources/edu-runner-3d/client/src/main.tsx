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
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex cursor-pointer items-center gap-2" onClick={() => nav.go('library')}>
            <span className="num text-3xl text-paper" aria-hidden="true">EDURUN</span>
            <span className="num rounded-full bg-paper px-2.5 py-1 text-sm text-ink" aria-hidden="true">3D</span>
            <span className="sr-only">에듀런 3D</span>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            {TABS.filter(t => !t.sharing || lib).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`flex min-h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-bold text-ink transition-transform active:scale-[0.955] ${
                  view.name === id ? 'bg-lemon' : 'bg-paper'
                }`}
                onClick={() => nav.go(id)}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {who && (
            <div className="hidden items-center gap-2 rounded-full border-2 border-paper px-3 py-1 text-xs font-bold text-paper sm:flex">
              <User className="h-3.5 w-3.5" />
              <span>{who}</span>
            </div>
          )}
        </div>
      </header>

      <div className="m-3 rounded-[32px] bg-paper text-ink">
      <main className="mx-auto max-w-[1240px] p-5 pb-20 sm:p-8">
        {view.name !== 'room' && rooms.length > 0 && (
          <section className="mb-6 rounded-[24px] border-2 border-ink bg-lemon p-5" aria-label="내 수업">
            <h2 className="mb-3 font-black">진행한 수업으로 돌아가기</h2>
            <div className="flex flex-wrap gap-2">
              {rooms.map(room => (
                <button key={room.title} className="btn btn-sec btn-sm" onClick={() => nav.go('room', room)}>
                  {room.title} · {room.status === 'FINISHED' ? '결과 보기' : room.status === 'WAITING' ? '대기실' : '관제 재개'}
                </button>
              ))}
            </div>
          </section>
        )}
        {view.name === 'library' && <Library nav={nav} lib={lib} />}
        {view.name === 'editor' && meta && <QuizEditor key={view.map?.id ?? 'new'} initial={view.map} meta={meta} lib={lib} />}
        {view.name === 'share' && lib && <Hub lib={lib} />}
        {view.name === 'myshares' && lib && <MyShares lib={lib} />}
        {view.name === 'room' && <Room nav={nav} />}
        {view.name === 'history' && <HistoryView key={view.id} id={view.id} nav={nav} />}
      </main>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<Suite />);
