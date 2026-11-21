// src/components/editor/TeacherCMS.tsx
// Teacher's own drawer stage. Only on the standalone screens (the game opened alone, no ThinkGrow shell).
import React, { useState } from 'react';
import { StageData, ContainerSlotData, ItemData } from '../../types/game';
import { X, Plus, Trash2, Play } from 'lucide-react';
import { sound } from '../../utils/audio';
import { Dialog } from '../hud/Dialog';

interface TeacherCMSProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadCustomStage: (stage: StageData) => void;
}

interface DraftContainer { id: string; label: string; tag: string }
interface DraftItem { id: string; name: string; tag: string; hint: string }

const MAX_CONTAINERS = 4;
const MIN_CONTAINERS = 2;
const MAX_ITEMS = 10;
const MIN_ITEMS = 2;

// crypto.randomUUID needs a secure origin (https or localhost); a page opened over plain http has none.
let counter = 0;
const newId = (prefix: string) => {
  counter += 1;
  const random = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${random}_${counter}`;
};

/** Problems that would make the stage unplayable; empty when it can start. */
export function draftProblems(containers: DraftContainer[], items: DraftItem[]): string[] {
  const problems: string[] = [];
  const tags = new Set(containers.map((c) => c.tag));
  if (containers.some((c) => !c.label.trim())) problems.push('이름이 빈 서랍이 있어요.');
  const labels = containers.map((c) => c.label.trim()).filter(Boolean);
  if (new Set(labels).size !== labels.length) problems.push('이름이 같은 서랍이 있어요.');
  if (containers.some((c) => !items.some((it) => it.tag === c.tag))) problems.push('낱말이 하나도 없는 서랍이 있어요. 낱말을 넣거나 서랍을 지워 주세요.');
  if (items.some((it) => !it.name.trim())) problems.push('이름이 빈 낱말 카드가 있어요.');
  if (items.some((it) => !tags.has(it.tag))) problems.push('넣을 서랍이 없는 낱말 카드가 있어요.');
  return problems;
}

export const TeacherCMS: React.FC<TeacherCMSProps> = ({ isOpen, onClose, onLoadCustomStage }) => {
  const [title, setTitle] = useState('우리 반 맞춤형 단어 서랍');
  const [subject, setSubject] = useState<'과학' | '국어' | '수학' | '통합'>('국어');
  const [guideQuestion, setGuideQuestion] = useState('단어들의 성격을 생각하며 알맞은 서랍에 나누어 담아보세요!');
  const [containers, setContainers] = useState<DraftContainer[]>([
    { id: 'custom_slot_1', label: '봄 서랍', tag: 'spring' },
    { id: 'custom_slot_2', label: '여름 서랍', tag: 'summer' },
  ]);
  const [items, setItems] = useState<DraftItem[]>([
    { id: 'item_1', name: '개나리', tag: 'spring', hint: '봄에 활짝 피는 노란 꽃이에요.' },
    { id: 'item_2', name: '수박', tag: 'summer', hint: '여름철 시원하게 먹는 과일이에요.' },
    { id: 'item_3', name: '진달래', tag: 'spring', hint: '봄 동산에 피어나는 분홍빛 꽃이에요.' },
    { id: 'item_4', name: '선풍기', tag: 'summer', hint: '더운 여름 시원한 바람을 쐬어요.' },
  ]);

  if (!isOpen) return null;

  const problems = draftProblems(containers, items);

  const updateContainer = (index: number, label: string) =>
    setContainers((prev) => prev.map((c, i) => (i === index ? { ...c, label } : c)));
  const updateItem = (index: number, patch: Partial<DraftItem>) =>
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));

  const handleAddContainer = () => {
    if (containers.length >= MAX_CONTAINERS) return;
    // A fresh tag every time: a tag made from the count could repeat after a drawer is removed.
    setContainers((prev) => {
      let n = prev.length + 1;
      while (prev.some((c) => c.label.trim() === `서랍 ${n}`)) n += 1;
      return [...prev, { id: newId('custom_slot'), label: `서랍 ${n}`, tag: newId('tag') }];
    });
  };

  const handleRemoveContainer = (index: number) => {
    if (containers.length <= MIN_CONTAINERS) return;
    const removed = containers[index];
    const rest = containers.filter((_, i) => i !== index);
    setContainers(rest);
    // Cards that went into the removed drawer move to the first drawer instead of being left with no drawer.
    setItems((prev) => prev.map((it) => (it.tag === removed.tag ? { ...it, tag: rest[0].tag } : it)));
  };

  const handleAddItem = () => {
    if (items.length >= MAX_ITEMS) return;
    setItems((prev) => [...prev, { id: newId('custom_item'), name: `단어 ${prev.length + 1}`, tag: containers[0].tag, hint: '' }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= MIN_ITEMS) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const buildStageObject = (): StageData => {
    const slotCount = containers.length;
    const spacing = 1400 / (slotCount + 1);
    const startX = 260 + spacing;
    const width = Math.min(360, Math.floor(spacing - 40)); // drawers never overlap

    const builtContainers: ContainerSlotData[] = containers.map((c, idx) => ({
      slot_id: c.id,
      label: c.label.trim(),
      sub_label: `분류: ${c.label.trim()}`,
      accept_tags: [c.tag],
      // Room for exactly the cards that belong here, so every stage can be cleared.
      capacity: Math.max(1, items.filter((it) => it.tag === c.tag).length),
      pos: [startX + idx * spacing, 800],
      width,
      height: 220,
      theme: 'binder',
    }));

    const builtItems: ItemData[] = items.map((it, idx) => ({
      item_id: it.id,
      name: it.name.trim(),
      tag: it.tag,
      size_value: 2,
      hint_motion: 'paper_flutter',
      hint_text: it.hint.trim() || '낱말의 뜻을 떠올려 보세요.',
      init_pos: [400 + (idx % 5) * 280, 260 + Math.floor(idx / 5) * 150],
      init_rotation: -8 + ((idx * 5) % 16),
      custom_icon: 'word_card',
    }));

    return {
      stage_id: `CUSTOM_${Date.now()}`,
      chapter_id: 'CUSTOM',
      stage_title: title.trim() || '우리 반 서랍장',
      subject,
      theme_space: '선생님이 만든 우리 반 서랍장',
      description: '제시된 기준에 맞추어 카드를 바른 서랍에 분류해 보세요.',
      guide_question: guideQuestion,
      containers: builtContainers,
      items: builtItems,
      primary_rule: {
        rule_id: 'RULE_CUSTOM_PRIMARY',
        rule_name: '맞춤형 범주 분류',
        type: 'category',
        target_property: 'tag',
        clear_message: '모든 단어 카드를 바른 서랍에 깔끔하게 분류했습니다!',
        concept_summary: '우리가 정한 기준에 맞게 사물과 낱말을 정돈할 수 있어요.',
      },
    };
  };

  const handleStartPlay = () => {
    if (problems.length > 0) return;
    sound.playClick();
    onLoadCustomStage(buildStageObject());
    onClose();
  };

  const input = 'rounded-xl border border-stone-300 bg-white text-stone-800 text-sm focus:ring-2 focus:ring-amber-500';

  return (
    <Dialog labelledBy="cms-title" onClose={onClose} className="max-w-[880px] bg-[#FAF8F5] rounded-3xl border-4 border-amber-400 shadow-2xl">
      <div className="bg-[#EFE7D8] px-5 sm:px-8 py-4 flex items-center justify-between gap-3 border-b-2 border-[#D8CEBA]">
        <div>
          <h2 id="cms-title" className="text-2xl font-black text-stone-800">✏️ 우리 반 서랍장 만들기</h2>
          <p className="text-sm text-stone-700 mt-0.5">낱말과 서랍을 입력하고 바로 해 볼 수 있어요. (이 기기에서만, 저장되지 않아요)</p>
        </div>
        <button
          onClick={() => {
            sound.playClick();
            onClose();
          }}
          aria-label="닫기"
          className="w-10 h-10 shrink-0 rounded-full bg-stone-200 hover:bg-stone-300 flex items-center justify-center text-stone-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 sm:p-8 space-y-6 overflow-y-auto">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="sm:col-span-2 block text-sm font-bold text-stone-700">
            스테이지 제목
            <input type="text" value={title} maxLength={30} onChange={(e) => setTitle(e.target.value)} className={`mt-1 w-full px-3.5 py-2 font-bold ${input}`} />
          </label>
          <label className="block text-sm font-bold text-stone-700">
            과목
            <select value={subject} onChange={(e) => setSubject(e.target.value as typeof subject)} className={`mt-1 w-full px-3 py-2 font-bold ${input}`}>
              <option value="국어">국어</option>
              <option value="과학">과학</option>
              <option value="수학">수학</option>
              <option value="통합">통합</option>
            </select>
          </label>
        </div>

        <label className="block text-sm font-bold text-stone-700">
          학생에게 던질 질문
          <input type="text" value={guideQuestion} maxLength={80} onChange={(e) => setGuideQuestion(e.target.value)} className={`mt-1 w-full px-3.5 py-2 ${input}`} />
        </label>

        <fieldset>
          <div className="flex items-center justify-between mb-2">
            <legend className="text-sm font-bold text-stone-800">🗄️ 서랍 ({MIN_CONTAINERS}~{MAX_CONTAINERS}칸)</legend>
            {containers.length < MAX_CONTAINERS && (
              <button onClick={handleAddContainer} className="flex items-center gap-1 text-sm font-bold text-amber-900 bg-amber-100 px-3 py-1.5 rounded-lg hover:bg-amber-200">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>서랍 추가</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {containers.map((cont, idx) => (
              <div key={cont.id} className="bg-white border border-stone-200 rounded-xl p-3 flex items-center gap-2 shadow-sm">
                <span className="w-7 h-7 rounded-lg bg-stone-100 flex items-center justify-center font-bold text-stone-700 text-sm shrink-0">{idx + 1}</span>
                <input
                  type="text"
                  value={cont.label}
                  maxLength={12}
                  aria-label={`${idx + 1}번 서랍 이름`}
                  onChange={(e) => updateContainer(idx, e.target.value)}
                  placeholder="서랍 이름 (예: 봄 서랍)"
                  className={`flex-1 min-w-0 px-2.5 py-1.5 font-bold ${input}`}
                />
                {containers.length > MIN_CONTAINERS && (
                  <button onClick={() => handleRemoveContainer(idx)} aria-label={`${idx + 1}번 서랍 지우기`} className="p-2 text-stone-600 hover:text-red-700 rounded-lg hover:bg-red-50">
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <div className="flex items-center justify-between mb-2">
            <legend className="text-sm font-bold text-stone-800">🏷️ 낱말 카드 (최대 {MAX_ITEMS}개)</legend>
            {items.length < MAX_ITEMS && (
              <button onClick={handleAddItem} className="flex items-center gap-1 text-sm font-bold text-amber-900 bg-amber-100 px-3 py-1.5 rounded-lg hover:bg-amber-200">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>낱말 추가</span>
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {items.map((it, idx) => (
              <div key={it.id} className="bg-white border border-stone-200 rounded-xl p-2.5 flex flex-wrap items-center gap-2 shadow-sm">
                <span className="text-sm font-bold text-stone-600 w-5 text-center">{idx + 1}</span>
                <input
                  type="text"
                  value={it.name}
                  maxLength={12}
                  aria-label={`${idx + 1}번 낱말`}
                  onChange={(e) => updateItem(idx, { name: e.target.value })}
                  placeholder="낱말"
                  className={`w-28 px-2 py-1.5 font-bold ${input}`}
                />
                <select
                  value={it.tag}
                  aria-label={`${idx + 1}번 낱말을 넣을 서랍`}
                  onChange={(e) => updateItem(idx, { tag: e.target.value })}
                  className={`w-36 px-2 py-1.5 font-bold ${input}`}
                >
                  {containers.map((c, ci) => (
                    <option key={c.id} value={c.tag}>
                      {c.label.trim() || `${ci + 1}번 서랍`}에 넣기
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={it.hint}
                  maxLength={60}
                  aria-label={`${idx + 1}번 낱말 힌트`}
                  onChange={(e) => updateItem(idx, { hint: e.target.value })}
                  placeholder="관찰 힌트 (선택)"
                  className={`flex-1 min-w-[10rem] px-2.5 py-1.5 ${input}`}
                />
                {items.length > MIN_ITEMS && (
                  <button onClick={() => handleRemoveItem(idx)} aria-label={`${idx + 1}번 낱말 지우기`} className="p-2 text-stone-600 hover:text-red-700 rounded-lg hover:bg-red-50">
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </fieldset>

        {problems.length > 0 && (
          <ul role="alert" className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm font-bold text-red-800 list-disc list-inside">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="bg-[#EFE7D8] px-5 sm:px-8 py-4 flex items-center justify-end border-t-2 border-[#D8CEBA]">
        <button
          onClick={handleStartPlay}
          disabled={problems.length > 0}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-base shadow-md active:scale-95 transition-all"
        >
          <Play className="w-4 h-4 fill-white" aria-hidden="true" />
          <span>만든 서랍장으로 해 보기</span>
        </button>
      </div>
    </Dialog>
  );
};
