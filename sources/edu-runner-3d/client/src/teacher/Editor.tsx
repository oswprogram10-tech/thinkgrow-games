import { useRef, useState } from 'react';
import {
  Save, Upload, Download, ArrowUp, ArrowDown,
  Copy, Trash2, Plus, Sparkles, Share2
} from 'lucide-react';
import type { Library, Meta, QuizMap, Question, SavedMap } from '../types';
import { api, toast, uuid, csvImport, decodeText, downloadCsv } from '../lib';

const MAX_TEXT = 200; // a statement or an explanation (the server refuses longer ones)
const Count = ({ n, max }: { n: number; max: number }) => (
  <span className={`block text-right text-xs ${n >= max ? 'font-bold text-ink' : 'text-gray-600'}`}>{n}/{max}</span>
);
import { PublishModal } from './Share';

const blankQ = (): Question => ({ id: uuid(), statement: '', correctAnswer: 'O', explanation: '' });
const blankMap = (): QuizMap => ({
  title: '', description: '', gradeLevel: '초등 3~4학년', subject: '과학', tags: [], license: 'CC-BY-NC', allowFork: true,
  // unlimited hearts by default: with hearts, three obstacles end the run of a student who knows every answer
  rules: { timeLimit: 7, speed: 'NORMAL', maxLives: 0, theme: 'DESERT', shuffle: false, chaser: true, keepGoing: true, waitAtGate: false, gaps: true },
  questions: [
    { id: uuid(), statement: '지구는 둥근 공 모양이다.', correctAnswer: 'O', explanation: '지구는 약간 타원형에 가까운 둥근 공 모양입니다.' },
    { id: uuid(), statement: '달은 스스로 빛을 내는 천체이다.', correctAnswer: 'X', explanation: '달은 햇빛을 반사하여 밝게 보이는 것입니다.' },
    { id: uuid(), statement: '물은 100도에서 끓는다. (1기압 기준)', correctAnswer: 'O', explanation: '1기압에서 순수한 물의 끓는점은 100℃입니다.' }
  ],
});

function Select({ id, value, items, onChange }: { id?: string; value: string; items: string[]; onChange: (v: string) => void }) {
  return (
    <select
      id={id}
      className="text-sm"
      value={value}
      onChange={e => onChange(e.target.value)}
    >
      {items.map(x => <option key={x} value={x}>{x}</option>)}
    </select>
  );
}

const ROW = 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3';

/* ---------- 퀴즈 에디터 (QuizEditor) ---------- */
export function QuizEditor({ initial, meta, lib }: { initial?: SavedMap; meta: Meta; lib: Library | null }) {
  const [d, setD] = useState<QuizMap>(() => (initial ? structuredClone(initial) : blankMap()));
  const [pub, setPub] = useState(false); // the "나눔에 올리기" window (only with the app's sharing)
  const [tagText, setTagText] = useState(() => (initial ? initial.tags.join(', ') : ''));
  const file = useRef<HTMLInputElement>(null);
  const r = d.rules;

  const setRules = (p: Partial<QuizMap['rules']>) => setD({ ...d, rules: { ...r, ...p } });
  const setQs = (qs: Question[]) => setD({ ...d, questions: qs.length ? qs : [blankQ()] });
  const patchQ = (i: number, p: Partial<Question>) => setQs(d.questions.map((q, k) => (k === i ? { ...q, ...p } : q)));
  const swap = (i: number, j: number) => {
    if (j < 0 || j >= d.questions.length) return;
    const a = [...d.questions];
    [a[i], a[j]] = [a[j], a[i]];
    setQs(a);
  };

  const persist = async (draft: QuizMap): Promise<boolean> => {
    if (!draft.title.trim()) {
      toast('퀴즈 제목을 입력해 주세요.');
      return false;
    }
    if (!draft.questions.some(q => q.statement.trim())) {
      toast('최소 1개 이상의 지문을 입력해 주세요.');
      return false;
    }
    const body = draft;
    try {
      const saved = draft.id
        ? await api<SavedMap>('/maps/' + draft.id, { method: 'PUT', body })
        : await api<SavedMap>('/maps', { method: 'POST', body });
      setD(saved);
      toast('보관함에 저장되었습니다.');
      return true;
    } catch (e) {
      toast((e as Error).message);
      return false;
    }
  };

  // CSV 일괄 임포트
  const importCsv = async (f: File) => {
    try {
      const { questions: qs, skipped } = csvImport(decodeText(await f.arrayBuffer()));
      if (!qs.length) return toast('유효한 문항이 없습니다. 형식: 지문, O 또는 X, 해설');
      // the file is read asynchronously: add to the questions as they are now, not as they were when the file was picked
      setD(cur => { const kept = cur.questions.filter(q => q.statement.trim()); return { ...cur, questions: kept.concat(qs) }; });
      toast(`${qs.length}개 문항을 가져왔습니다.` + (skipped ? ` 읽지 못한 줄 ${skipped}개는 건너뛰었습니다(정답 칸에 O 또는 X가 없음).` : ''));
    } catch (e) {
      toast('CSV 파일을 읽는 중 오류가 발생했습니다.');
    }
  };

  // CSV 템플릿 다운로드 기능
  const downloadTemplate = () => {
    const rows = [
      ['지문', '정답(O 또는 X)', '오답시 해설'],
      ['달은 스스로 빛을 내는 발광체이다.', 'X', '달은 스스로 빛을 내지 못하고 햇빛을 반사합니다.'],
      ['지구는 타원형에 가까운 둥근 모양이다.', 'O', '지구 자전 원심력으로 인해 약간 납작한 타원체입니다.'],
      ['물은 1기압에서 100도에 끓는다.', 'O', '1기압 기준 순수한 물의 끓는점은 100℃입니다.']
    ];
    downloadCsv('edurun-ox-template.csv', rows);
    toast('CSV 양식 템플릿이 다운로드되었습니다.');
  };

  const oxBtn = (on: boolean, isO: boolean) =>
    `flex-1 cursor-pointer rounded-full border-2 border-ink py-2.5 text-sm font-black text-ink transition-transform active:scale-[0.955] ${
      on ? (isO ? 'bg-mint' : 'bg-orange') : 'bg-paper'
    }`;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h2 className="text-3xl font-black flex items-center gap-2">
            <Sparkles className="h-7 w-7" /> {d.id ? '퀴즈 세트 편집' : '신규 퀴즈 세트 제작'}
          </h2>
          <p className="text-sm text-gray-600">문항 지문과 O/X 정답, 3D 러닝 주행 룰을 설정합니다.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-sec btn-sm" onClick={downloadTemplate} title="CSV 템플릿 다운로드">
            <Download className="w-3.5 h-3.5" /> 양식 받기
          </button>
          <button className="btn btn-sec btn-sm" onClick={() => file.current?.click()}>
            <Upload className="w-3.5 h-3.5" /> CSV 가져오기
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => persist(d)}>
            <Save className="w-3.5 h-3.5" /> 저장
          </button>
          {lib && d.id && d.mine !== false && (
            <button className="btn btn-sec btn-sm" onClick={() => setPub(true)} title="저장한 내용을 다른 선생님과 나눕니다">
              <Share2 className="w-3.5 h-3.5" /> 나눔에 올리기
            </button>
          )}
        </div>
      </div>

      <input
        ref={file}
        type="file"
        accept=".csv,.txt"
        hidden
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) importCsv(f);
          e.target.value = '';
        }}
      />

      {/* 기본 정보 및 게임 룰 설정 패널 */}
      <div className="card mb-6">
        <label htmlFor="map-title">퀴즈 세트 제목</label>
        <input
          id="map-title"
          maxLength={60}
          placeholder="예: 초등 4학년 1학기 과학 - 지구와 달 형성평가"
          value={d.title}
          onChange={e => setD({ ...d, title: e.target.value })}
          className="text-base font-semibold"
        />

        <div className="mt-4 border-t-2 border-ink pt-4">
          <h4 className="mb-3 text-base font-black">📚 맵 정보</h4>
          <div className="mb-3">
            <label htmlFor="map-desc">설명 및 수업 활용 팁</label>
            <textarea
              id="map-desc"
              rows={2}
              maxLength={300}
              placeholder="예: 초등 4학년 1학기 과학 단원 마무리 5분 형성평가용으로 적합합니다."
              value={d.description}
              onChange={e => setD({ ...d, description: e.target.value })}
            />
          </div>
          <div className={ROW}>
            <div>
              <label htmlFor="map-grade">대상 학년군</label>
              <Select id="map-grade" value={d.gradeLevel} items={meta.GRADES} onChange={v => setD({ ...d, gradeLevel: v })} />
            </div>
            <div>
              <label htmlFor="map-subject">교과 분류</label>
              <Select id="map-subject" value={d.subject} items={meta.SUBJECTS} onChange={v => setD({ ...d, subject: v })} />
            </div>
            <div>
              <label htmlFor="map-license">라이선스</label>
              <Select id="map-license" value={d.license} items={meta.LICENSES} onChange={v => setD({ ...d, license: v })} />
            </div>
            <div>
              <label htmlFor="map-tags">태그 (쉼표로 구분)</label>
              <input
                id="map-tags"
                className="text-sm"
                placeholder="지구와달, 형성평가"
                value={tagText}
                onChange={e => { setTagText(e.target.value); setD({ ...d, tags: e.target.value.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean) }); }}
              />
            </div>
            <div>
              <label>복제</label>
              <label className="!mt-0 flex cursor-pointer items-center gap-2 py-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-black"
                  checked={d.allowFork}
                  onChange={e => setD({ ...d, allowFork: e.target.checked })}
                />
                이 학급의 다른 선생님이 복제해 고칠 수 있게 허용
              </label>
            </div>
          </div>
        </div>

        <div className="mt-4 border-t-2 border-ink pt-4">
          <h4 className="mb-3 text-base font-black">🏃 3D 러닝 룰 커스터마이징</h4>
          <div className={ROW}>
            <div>
              <label htmlFor="map-time">갈림길까지 생각할 시간 (5~30초, 저학년은 길게)</label>
              <div className="flex items-center gap-2">
                <input
                  id="map-time"
                  type="range"
                  min={5}
                  max={30}
                  value={r.timeLimit}
                  onChange={e => setRules({ timeLimit: +e.target.value })}
                  className="flex-1 cursor-pointer accent-black"
                />
                <span className="num w-10 text-right text-lg">{r.timeLimit}초</span>
              </div>
            </div>

            <div>
              <label htmlFor="map-speed">시작 달리기 속도</label>
              <Select
                id="map-speed"
                value={r.speed}
                items={['SLOW', 'NORMAL', 'FAST']}
                onChange={v => setRules({ speed: v as typeof r.speed })}
              />
            </div>

            <div>
              <label htmlFor="map-lives">하트(라이프)</label>
              <Select
                id="map-lives"
                value={String(r.maxLives)}
                items={['0', '1', '2', '3', '4', '5']}
                onChange={v => setRules({ maxLives: +v })}
              />
              <span className="text-xs text-gray-600">{r.maxLives === 0 ? '완주 보장(무제한)' : r.keepGoing ? `오답·장애물 ${r.maxLives}번이면 점수가 멈춤` : `오답·장애물 ${r.maxLives}번이면 탈락`}</span>
            </div>

            <div>
              <label htmlFor="map-theme">3D 트랙 테마</label>
              <Select
                id="map-theme"
                value={r.theme}
                items={['DESERT', 'FOREST', 'SPACE']}
                onChange={v => setRules({ theme: v as typeof r.theme })}
              />
            </div>

            <div>
              <label htmlFor="map-shuffle">문항 셔플</label>
              <select
                id="map-shuffle"
                className="text-sm"
                value={r.shuffle ? '1' : '0'}
                onChange={e => setRules({ shuffle: e.target.value === '1' })}
              >
                <option value="0">순서대로 출제</option>
                <option value="1">무작위 셔플 출제</option>
              </select>
            </div>

            <div>
              <label htmlFor="map-out">하트를 다 잃으면</label>
              <select
                id="map-out"
                className="text-sm"
                value={r.keepGoing ? '1' : '0'}
                disabled={r.maxLives === 0}
                onChange={e => setRules({ keepGoing: e.target.value === '1' })}
              >
                <option value="1">끝까지 풀기 (점수만 멈춤)</option>
                <option value="0">탈락 (거기서 끝)</option>
              </select>
              <span className="text-xs text-gray-600">{r.maxLives === 0 ? '하트 무제한이라 쓰이지 않습니다.' : r.keepGoing ? '모든 학생이 모든 문항을 풉니다.' : '탈락한 학생은 남은 문항을 풀지 못합니다.'}</span>
            </div>

            <div>
              <label htmlFor="map-chaser">뒤쫓는 로봇</label>
              <select
                id="map-chaser"
                className="text-sm"
                value={r.chaser === false ? '0' : '1'}
                onChange={e => setRules({ chaser: e.target.value === '1' })}
              >
                <option value="1">나옴</option>
                <option value="0">안 나옴 (저학년)</option>
              </select>
              <span className="text-xs text-gray-600">{r.chaser === false ? '부딪힐 때마다 하트가 하나 줄어듭니다.' : '부딪히면 바짝 쫓아오고, 4초 안에 또 부딪히면 잡혀 하트가 줄어듭니다.'}</span>
            </div>

            <div>
              <label htmlFor="map-gaps">길의 틈</label>
              <select
                id="map-gaps"
                className="text-sm"
                value={r.gaps === false ? '0' : '1'}
                onChange={e => setRules({ gaps: e.target.value === '1' })}
              >
                <option value="1">있음 (점프로 넘기)</option>
                <option value="0">없음 (저학년)</option>
              </select>
              <span className="text-xs text-gray-600">{r.gaps === false ? '길이 끊기지 않습니다. 모퉁이와 장애물은 그대로입니다.' : '빠지면 장애물에 부딪힌 것과 같고, 건너편에서 다시 달립니다.'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 문항 리스트 */}
      <div className="rounded-[32px] border-2 border-ink bg-ice p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="mb-0 flex items-center gap-2 text-xl font-black">
          <span>문항 리스트</span>
          <span className="chip bg-paper">총 {d.questions.length}문항</span>
        </h3>
        <button
          className="btn btn-sec btn-sm"
          onClick={() => setQs([...d.questions, blankQ()])}
        >
          <Plus className="w-3.5 h-3.5" /> 문항 추가
        </button>
      </div>

      <div className="space-y-3">
        {d.questions.map((q, i) => (
          <div
            className="grid grid-cols-1 md:grid-cols-[48px_1fr_150px_1fr_auto] items-start gap-2.5 card !p-3"
            key={q.id}
          >
            <div className="num flex items-center justify-center pt-2 text-2xl md:flex-col">
              Q{i + 1}
            </div>

            <div>
              <textarea
                rows={2}
                maxLength={MAX_TEXT}
                aria-label={`${i + 1}번 문항 지문`}
                placeholder="지문 (예: 달은 스스로 빛을 내는 천체이다.)"
                value={q.statement}
                onChange={e => patchQ(i, { statement: e.target.value })}
                className="text-sm"
              />
              <Count n={Array.from(q.statement).length} max={MAX_TEXT} />
            </div>

            <div className="flex gap-1.5 pt-0.5">
              <button
                type="button"
                className={oxBtn(q.correctAnswer === 'O', true)}
                onClick={() => patchQ(i, { correctAnswer: 'O' })}
              >
                ⭕ O
              </button>
              <button
                type="button"
                className={oxBtn(q.correctAnswer === 'X', false)}
                onClick={() => patchQ(i, { correctAnswer: 'X' })}
              >
                ❌ X
              </button>
            </div>

            <div>
              <textarea
                rows={2}
                maxLength={MAX_TEXT}
                aria-label={`${i + 1}번 문항 해설`}
                placeholder="해설 (틀렸을 때 달리는 화면에 잠깐, 끝난 뒤 결과 화면에 다시 나옵니다)"
                value={q.explanation}
                onChange={e => patchQ(i, { explanation: e.target.value })}
                className="text-sm"
              />
              <Count n={Array.from(q.explanation).length} max={MAX_TEXT} />
            </div>

            <div className="flex md:flex-col gap-1 pt-1 justify-end">
              <div className="flex gap-1">
                <button
                  className="btn btn-sec btn-sm !px-2.5"
                  title="위로 이동"
                  onClick={() => swap(i, i - 1)}
                  disabled={i === 0}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  className="btn btn-sec btn-sm !px-2.5"
                  title="아래로 이동"
                  onClick={() => swap(i, i + 1)}
                  disabled={i === d.questions.length - 1}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex gap-1">
                <button
                  className="btn btn-sec btn-sm !px-2.5"
                  title="문항 복제"
                  onClick={() => { const a = [...d.questions]; a.splice(i + 1, 0, { ...q, id: uuid() }); setQs(a); }}
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  className="btn btn-bad btn-sm !px-2.5"
                  title="삭제"
                  onClick={() => setQs(d.questions.filter((_, k) => k !== i))}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      </div>

      <div className="flex justify-center pb-12 pt-6">
        <button
          className="btn btn-sec px-8"
          onClick={() => setQs([...d.questions, blankQ()])}
        >
          <Plus className="w-5 h-5" /> 새 문항 추가하기
        </button>
      </div>

      {pub && lib && d.id && <PublishModal lib={lib} map={d as SavedMap} onClose={() => setPub(false)} />}
    </>
  );
}
