import React from 'react';
import { StageDefinition } from '../types/game';
import { BookOpen, Star, Play } from 'lucide-react';
import { sounds } from '../utils/audio';
import { Dialog } from './Dialog';

interface StageSelectorProps {
  /** The stages of this run (all 14, or the ones the teacher chose). */
  stages: StageDefinition[];
  currentStageId: string;
  onSelectStage: (stage: StageDefinition) => void;
  completedStages: Set<string>;
  isOpen: boolean;
  onClose: () => void;
}

const WORLDS = [
  { id: 1, name: '월드 1. 도형의 탄생', grade: '3~4학년', desc: '삼각형과 사각형, 각도' },
  { id: 2, name: '월드 2. 거울의 방', grade: '5학년', desc: '도형의 합동, 선대칭도형, 점대칭도형' },
  { id: 3, name: '월드 3. 조각과 비율', grade: '3~5학년', desc: '분수, 단위분수, 크기가 같은 분수' },
  { id: 4, name: '월드 4. 넓이 변환소', grade: '5학년', desc: '직사각형·삼각형·마름모의 넓이' },
];

export const StageSelector: React.FC<StageSelectorProps> = ({ stages, currentStageId, onSelectStage, completedStages, isOpen, onClose }) => {
  if (!isOpen) return null;
  const done = stages.filter((s) => completedStages.has(s.id)).length;

  return (
    <Dialog titleId="stage-selector-title" onClose={onClose} className="bg-white rounded-3xl shadow-2xl border-4 border-indigo-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-fadeIn">
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-700 to-violet-700 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6" aria-hidden="true" />
          <div>
            <h2 id="stage-selector-title" className="text-lg font-black">
              스테이지 고르기
            </h2>
            <p className="text-sm text-indigo-50 font-medium">
              초등 3~5학년 도형·분수·넓이 퍼즐 (깬 단계 {done}/{stages.length})
            </p>
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label="닫기"
          className="w-9 h-9 shrink-0 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-sm transition-all"
        >
          ✕
        </button>
      </div>

      <div className="p-6 overflow-y-auto flex-1 flex flex-col gap-6">
        {WORLDS.map((world) => {
          const worldStages = stages.filter((s) => s.worldId === world.id);
          if (worldStages.length === 0) return null;
          return (
            <section key={world.id} aria-labelledby={`world-${world.id}`} className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3 border-b border-slate-200 pb-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-indigo-700 text-white text-xs font-black rounded-lg">{world.grade}</span>
                  <h3 id={`world-${world.id}`} className="font-black text-slate-800 text-base">
                    {world.name}
                  </h3>
                </div>
                <span className="text-sm text-slate-600 font-medium">{world.desc}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {worldStages.map((stage) => {
                  const isSelected = stage.id === currentStageId;
                  const isDone = completedStages.has(stage.id);
                  return (
                    <button
                      key={stage.id}
                      onClick={() => {
                        sounds.playClickSound();
                        onSelectStage(stage);
                        onClose();
                      }}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`text-left p-3.5 rounded-xl border-2 transition-all flex flex-col justify-between ${
                        isSelected ? 'bg-indigo-50 border-indigo-600 shadow-md ring-2 ring-indigo-300' : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 mb-1.5">
                        <span className="font-black text-sm text-slate-800">{stage.title}</span>
                        <span className={isDone ? 'text-amber-600' : 'text-slate-400'}>
                          <Star className={`w-4 h-4 ${isDone ? 'fill-amber-400' : ''}`} aria-hidden="true" />
                          <span className="sr-only">{isDone ? '깬 단계' : '아직 안 깬 단계'}</span>
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 line-clamp-2 mb-2 font-medium">{stage.curriculumTopic}</div>
                      <div className="flex items-center justify-between text-xs font-bold text-indigo-800 bg-indigo-50/80 px-2 py-1 rounded-lg">
                        <span>{stage.type === 'fraction_scale' ? '⚖️ 분수 저울' : '📐 실루엣'}</span>
                        <span className="flex items-center gap-0.5">
                          {isDone ? '깬 단계' : '도전'} <Play className="w-2.5 h-2.5 fill-indigo-700" aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Dialog>
  );
};
