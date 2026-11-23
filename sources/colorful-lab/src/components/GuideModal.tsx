import React from 'react';
import { X, Gamepad2, Sparkles, ShieldCheck } from 'lucide-react';
import { soundEngine } from '../utils/audio';
import { useDialog } from './useDialog';

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ isOpen, onClose }) => {
  const dialogRef = useDialog<HTMLDivElement>(isOpen, onClose);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
        className="relative w-full max-w-xl bg-white rounded-2xl border-4 border-slate-900 shadow-2xl p-6 lab-card max-h-[85vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 mb-4 border-b-2 border-slate-200">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-100 border-2 border-slate-900 rounded-xl">
              <Gamepad2 className="w-5 h-5 text-indigo-700" />
            </div>
            <div>
              <h2 id="guide-title" className="font-jua text-xl text-slate-900">
                연구원 조작 & 실험 안내서
              </h2>
              <p className="font-gowun text-sm text-slate-600">
                『컬러풀 랩』을 더욱 신나게 즐기는 방법!
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="p-1.5 bg-slate-100 hover:bg-rose-100 border-2 border-slate-900 rounded-xl text-slate-800 lab-btn"
            aria-label="닫기"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 font-gowun text-sm text-slate-700">
          {/* 1. 조작법 */}
          <div className="p-3.5 bg-indigo-50/70 border-2 border-indigo-200 rounded-xl">
            <h3 className="font-jua text-sm text-indigo-950 mb-2 flex items-center gap-1.5">
              <span>🎮 조작 방법</span>
            </h3>
            <ul className="space-y-1.5 list-disc list-inside leading-relaxed">
              <li>
                <strong>캐릭터 이동 (PC)</strong>: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300">W, A, S, D</code> 또는 키보드 방향키
              </li>
              <li>
                <strong>물감 칠하기 (PC)</strong>: 마우스 왼쪽 버튼을 누른 채 움직이기 (오른쪽 버튼: 지우개)
              </li>
              <li>
                <strong>키보드만으로</strong>: 실험실 화면을 Tab으로 고른 뒤 방향키로 움직이고, <code className="bg-white px-1.5 py-0.5 rounded border border-slate-300">스페이스바</code>를 누르고 있으면 붓 끝(점선 동그라미)에 칠해져요
              </li>
              <li>
                <strong>태블릿 / 스마트보드</strong>: 좌측 하단 가상 조이스틱으로 이동하고, 손가락이나 펜으로 사물을 직접 문질러 칠하기
              </li>
            </ul>
          </div>

          {/* 2. 안전한 실험실 환경 */}
          <div className="p-3.5 bg-emerald-50 border-2 border-emerald-200 rounded-xl">
            <h3 className="font-jua text-sm text-emerald-950 mb-1.5 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>안심 실험실 (패널티 제로!)</span>
            </h3>
            <p className="leading-relaxed text-emerald-900">
              틀린 물감을 칠해도 캐릭터의 체력이 닳거나 게임 오버가 되지 않습니다!
              언제든지 <span className="font-bold underline">지우개 스펀지</span>로 닦아내거나 다른 색을 덧칠해 마음껏 다시 실험해 보세요.
            </p>
          </div>

          {/* 3. 과학 물감 속성표 */}
          <div className="p-3.5 bg-amber-50 border-2 border-amber-200 rounded-xl">
            <h3 className="font-jua text-sm text-amber-950 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-700" />
              <span>과학 물감 다섯 가지</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              <div className="p-2 bg-white rounded-lg border border-amber-200">
                <strong>❄️ 냉각 / 🔥 가열</strong>: 물을 단단한 얼음(고체)으로 얼리거나 수증기(기체)로 끓여 상승 기류 발생
              </div>
              <div className="p-2 bg-white rounded-lg border border-amber-200">
                <strong>🧲 자석 N극 / S극</strong>: 같은 극끼리는 밀어내고, 다른 극끼리는 끌어당겨요
              </div>
              <div className="p-2 bg-white rounded-lg border border-amber-200">
                <strong>🧪 지시약 & 제산제</strong>: 지시약의 색으로 산성·염기성을 알아보고, 제산제(염기성)로 산성을 약하게 해요
              </div>
              <div className="p-2 bg-white rounded-lg border border-amber-200">
                <strong>⚡ 구리(도체) & 고무(부도체)</strong>: 전지의 (+)극에서 부품을 지나 (-)극까지 전선을 이어 닫힌 회로를 만들어요
              </div>
            </div>
          </div>
        </div>

        {/* Footer Button */}
        <div className="mt-5 text-center">
          <button
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-jua text-sm rounded-xl lab-btn"
          >
            연구소 탐험 시작하기! 🚀
          </button>
        </div>
      </div>
    </div>
  );
};
