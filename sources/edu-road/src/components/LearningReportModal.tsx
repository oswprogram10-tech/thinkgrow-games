import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import type { StageData, StageResultStats } from '../types/game';
import { 
  Trophy, 
  AlertTriangle, 
  RotateCcw, 
  ArrowRight, 
  MapPin, 
  HelpCircle 
} from 'lucide-react';

// Korean object particle: 을 after a final consonant, 를 otherwise
function objectParticle(word: string): string {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return '를';
  return (code - 0xac00) % 28 === 0 ? '를' : '을';
}

interface LearningReportModalProps {
  isOpen: boolean;
  result: StageResultStats | null;
  stage: StageData;
  onRetry: () => void; // start over from scratch
  onRetryKeepRoads: () => void;
  onNextStage?: () => void;
  hasNextStage: boolean;
  onSelectStageList: () => void;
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
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen && result !== null, boxRef);
  if (!isOpen || !result) return null;

  const isSuccess = result.isSuccess;
  const name = result.failedBuildingName ?? '목적지';
  const showBottleneck = result.bottleneckWaitScore > 1.5 && result.bottleneckTile !== null;

  let title = '🎉 고장 연결망 설계 미션 성공!';
  let line = '주민들의 이동과 물류 수송 목표를 안전하고 효율적으로 달성했습니다!';
  if (!isSuccess) {
    if (result.reason === 'pollution_overflow') {
      title = '🌫️ 대기 오염이 너무 심해졌어요';
      line = '차가 오래 서 있으면 매연이 늘어나요. 막히는 곳을 풀어 볼까요?';
    } else if (result.cause === 'unconnected') {
      title = `🚧 ${name}까지 가는 길이 없어요`;
      line = `${name}${objectParticle(name)} 출발지와 같은 색 건물에 길로 이어 주세요.`;
    } else {
      title = '🚨 길이 막혔어요';
      line = '차가 한곳에 몰렸어요. 길을 하나 더 내거나 회전교차로를 써 볼까요?';
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        className="bg-white rounded-3xl shadow-2xl border-4 max-w-xl w-full p-6 text-center relative my-auto animate-in zoom-in-95 duration-200 focus:outline-none"
      >
        {/* Result Status Banner */}
        <div className="mb-4">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-3 shadow-md">
            {isSuccess ? (
              <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                <Trophy className="w-9 h-9" />
              </div>
            ) : (
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center text-red-700">
                <AlertTriangle className="w-9 h-9 motion-safe:animate-bounce" />
              </div>
            )}
          </div>

          <span className="inline-block text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full mb-1 bg-slate-100 text-slate-700">
            {stage.grade_tag} 학습 결과 보고서
          </span>

          <h2 id="report-title" className={`text-2xl font-black tracking-tight ${isSuccess ? 'text-emerald-700' : 'text-red-700'}`}>
            {title}
          </h2>

          <p className="text-xs text-slate-600 mt-1">
            {line}
          </p>
        </div>

        {/* Key Stats Cards */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl">
            <span className="text-[0.6875rem] font-bold text-slate-500 block mb-0.5">총 수송 완료</span>
            <span className="text-lg font-black text-slate-800">
              {result.score} <span className="text-xs font-normal text-slate-500">/ {result.targetScore}회</span>
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl">
            <span className="text-[0.6875rem] font-bold text-slate-500 block mb-0.5">도시 운영 기간</span>
            <span className="text-lg font-black text-slate-800">
              {result.inGameDays} <span className="text-xs font-normal text-slate-500">일차</span>
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 p-3 rounded-2xl">
            <span className="text-[0.6875rem] font-bold text-slate-500 block mb-0.5">달성률</span>
            <span className="text-lg font-black text-emerald-700">
              {Math.min(100, Math.round((result.score / result.targetScore) * 100))}%
            </span>
          </div>
        </div>

        {/* Bottleneck Feedback Analysis (only when cars really piled up) */}
        {showBottleneck && (
          <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 text-left mb-4">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-800 mb-1">
              <MapPin className="w-4 h-4 text-amber-600" />
              <span>시각적 병목(Bottleneck) 분석 리포트</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              이번 시뮬레이션에서 가장 차가 많이 밀렸던 곳은{' '}
              <strong className="text-amber-900 bg-amber-200/80 px-1.5 py-0.5 rounded">
                [{result.bottleneckName}]
              </strong>
              이었어요! 격자에 빨간 동그라미로 표시했어요.
            </p>
            <p className="text-[0.6875rem] text-slate-600 mt-1">
              💡 교차로에 회전교차로나 우회 도로를 만들면 차들이 멈추지 않고 분산될 수 있습니다.
            </p>
          </div>
        )}

        {/* Inquiry & Discussion Questions (수업 연계 토의 질문) */}
        <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-4 text-left mb-5">
          <div className="flex items-center gap-1.5 text-xs font-black text-indigo-900 mb-2">
            <HelpCircle className="w-4 h-4 text-indigo-600" />
            <span>💡 수업 시간 모둠 토의 질문 (함께 이야기해 보아요)</span>
          </div>

          <div className="space-y-3">
            {stage.discussion_prompts.map((item, idx) => (
              <div key={idx} className="bg-white/80 p-3 rounded-xl border border-indigo-100">
                <p className="text-xs font-bold text-slate-800 mb-1">
                  Q{idx + 1}. {item.question}
                </p>
                <p className="text-[0.6875rem] text-indigo-700 leading-relaxed">
                  ✏️ <strong>학습 해설:</strong> {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onRetryKeepRoads}
            data-autofocus
            className="flex-1 min-w-[10rem] min-h-11 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-sm shadow-md transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>길은 그대로 두고 다시 해보기</span>
          </button>

          {isSuccess && hasNextStage && (
            <button
              onClick={onNextStage}
              className="flex-1 min-w-[10rem] min-h-11 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-md transition-all cursor-pointer"
            >
              <span>다음 스테이지로</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={onRetry}
            className="min-h-11 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm transition-all cursor-pointer"
          >
            처음부터
          </button>

          <button
            onClick={onSelectStageList}
            className="min-h-11 px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm transition-all cursor-pointer"
          >
            목록으로
          </button>
        </div>
      </div>
    </div>
  );
};
