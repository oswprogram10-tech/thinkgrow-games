import React, { useRef, useState } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { describeOutcome } from './outcome';
import type { StageData, StageResultStats } from '../types/game';
import { Trophy, AlertTriangle, RotateCcw, ArrowRight, MapPin, HelpCircle } from 'lucide-react';

// One discussion question; its explanation stays hidden until "해설 보기" is pressed (closed again each time the report opens).
const DiscussionItem: React.FC<{ index: number; question: string; explanation: string }> = ({ index, question, explanation }) => {
  const [open, setOpen] = useState(false);
  const panelId = `report-explanation-${index}`;
  return (
    <div className="bg-white p-3 rounded-xl border-2 border-[var(--tg-rule)]">
      <p className="text-sm font-bold text-[var(--tg-ink)] mb-2">
        Q{index + 1}. {question}
      </p>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className={`tk tk-white ${open ? 'tk-on' : ''} min-h-11 px-3 text-xs`}
      >
        {open ? '해설 닫기' : '해설 보기'}
      </button>
      <p id={panelId} hidden={!open} className="text-xs text-[var(--tg-blue-ink)] bg-[var(--tg-blue-tint)] rounded-lg p-2 leading-relaxed mt-2">
        ✏️ <strong>해설:</strong> {explanation}
      </p>
    </div>
  );
};

// A stat card: coloured header strip, white body with a matching 2px border.
const Stat: React.FC<{ label: string; border: string; head: string; headInk: string; children: React.ReactNode }> = ({ label, border, head, headInk, children }) => (
  <div className="rounded-2xl border-2 overflow-hidden bg-white" style={{ borderColor: border }}>
    <div className="px-1.5 py-1 text-[0.6875rem] font-bold" style={{ background: head, color: headInk }}>{label}</div>
    <div className="px-1.5 py-2 text-lg font-extrabold text-[var(--tg-ink)]">{children}</div>
  </div>
);

interface LearningReportModalProps {
  isOpen: boolean;
  result: StageResultStats | null;
  stage: StageData;
  onRetry: () => void; // start over from scratch
  onRetryKeepRoads: () => void;
  onNextStage?: () => void;
  hasNextStage: boolean;
  onSelectStageList: () => void;
  // Esc: back to the outcome banner.
  onClose?: () => void;
}

export const LearningReportModal: React.FC<LearningReportModalProps> = ({
  isOpen,
  result,
  stage,
  onRetry,
  onRetryKeepRoads,
  onNextStage,
  hasNextStage,
  onSelectStageList,
  onClose,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen && result !== null, boxRef);
  if (!isOpen || !result) return null;

  const isSuccess = result.isSuccess;
  const showBottleneck = result.bottleneckWaitScore > 1.5 && result.bottleneckTile !== null;
  const { title, line } = describeOutcome(result);
  const nextIsPrimary = isSuccess && hasNextStage;
  const BTN = 'tk min-h-11 px-4 py-2 text-sm font-extrabold w-full sm:w-auto';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose?.();
        }
      }}
    >
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="tg-panel max-w-xl w-full p-5 sm:p-6 text-center relative my-auto tg-pop focus:outline-none"
      >
        <div className="mb-4">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-3 ${isSuccess ? 'bg-[var(--tg-green-tint)] text-[var(--tg-green-ink)]' : 'bg-[var(--tg-red-tint)] text-[var(--tg-red-ink)]'}`}>
            {isSuccess ? <Trophy aria-hidden="true" className="w-9 h-9" /> : <AlertTriangle aria-hidden="true" className="w-9 h-9 motion-safe:animate-bounce" />}
          </div>

          <div>
            <span className="tg-chip text-xs font-bold bg-[var(--tg-soft)] text-[var(--tg-muted)] mb-1">
              {stage.grade_tag} 결과 보고서
            </span>
          </div>

          <h2 id="report-title" className={`text-3xl font-extrabold ${isSuccess ? 'text-[var(--tg-green-ink)]' : 'text-[var(--tg-red-ink)]'}`}>
            {title}
          </h2>

          <p className="text-sm text-[var(--tg-body)] mt-1">{line}</p>
        </div>

        {/* Key Stats Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-5">
          <Stat label="총 수송 완료" border="#e6b400" head="var(--tg-yellow)" headInk="var(--tg-yellow-ink)">
            {result.score} <span className="text-xs font-medium text-[var(--tg-muted)]">/ {result.targetScore}회</span>
          </Stat>
          <Stat label="도시 운영 기간" border="var(--tg-blue)" head="var(--tg-blue)" headInk="#08324a">
            {result.inGameDays} <span className="text-xs font-medium text-[var(--tg-muted)]">일차</span>
          </Stat>
          <Stat label="달성률" border="#58cc02" head="#58cc02" headInk="#1a3a00">
            <span className="text-[var(--tg-green-ink)]">{Math.min(100, Math.round((result.score / result.targetScore) * 100))}%</span>
          </Stat>
        </div>

        {/* Bottleneck Feedback Analysis (only when cars really piled up) */}
        {showBottleneck && (
          <div className="bg-white border-2 border-[var(--tg-rule)] rounded-2xl p-4 text-left mb-4">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--tg-red-ink)] mb-1">
              <MapPin aria-hidden="true" className="w-4 h-4" />
              <span>가장 많이 막힌 곳</span>
            </div>
            <p className="text-sm text-[var(--tg-body)] leading-relaxed">
              차가 가장 많이 밀린 곳은{' '}
              <strong className="text-[var(--tg-red-ink)] bg-[var(--tg-red-tint)] px-1.5 py-0.5 rounded-md">
                [{result.bottleneckName}]
              </strong>
              이었어요! 격자에 빨간 동그라미로 표시했어요.
            </p>
            <p className="text-xs text-[var(--tg-muted)] mt-1">
              💡 회전교차로를 놓거나 길을 하나 더 내면 덜 막힐 수 있어요.
            </p>
          </div>
        )}

        {/* Inquiry & Discussion Questions (수업 연계 토의 질문) */}
        <div className="bg-[var(--tg-soft)] border-2 border-[var(--tg-rule)] rounded-2xl p-3 text-left mb-5">
          <div className="flex items-center gap-1.5 text-sm font-extrabold text-[var(--tg-ink)] mb-2">
            <HelpCircle aria-hidden="true" className="w-4 h-4 text-[var(--tg-blue-ink)]" />
            <span>💡 함께 이야기해 보아요</span>
          </div>

          <div className="space-y-2.5">
            {stage.discussion_prompts.map((item, idx) => (
              <DiscussionItem key={idx} index={idx} question={item.question} explanation={item.explanation} />
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onRetryKeepRoads}
            data-autofocus={nextIsPrimary ? undefined : ''}
            className={`${BTN} ${nextIsPrimary ? 'tk-white' : 'tk-primary'} sm:flex-1 sm:min-w-[10rem]`}
          >
            <RotateCcw aria-hidden="true" className="w-4 h-4" />
            <span>길은 그대로 두고 다시 해보기</span>
          </button>

          {nextIsPrimary && (
            <button
              onClick={onNextStage}
              data-autofocus
              className={`${BTN} tk-primary sm:flex-1 sm:min-w-[10rem]`}
            >
              <span>다음 스테이지로</span>
              <ArrowRight aria-hidden="true" className="w-4 h-4" />
            </button>
          )}

          <button onClick={onRetry} className={`${BTN} tk-white`}>
            처음부터
          </button>

          <button onClick={onSelectStageList} className={`${BTN} tk-white`}>
            목록으로
          </button>
        </div>
      </div>
    </div>
  );
};
