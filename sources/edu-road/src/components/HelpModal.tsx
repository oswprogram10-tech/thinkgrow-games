import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { X, HelpCircle } from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen, boxRef);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-title"
        className="bg-white rounded-3xl shadow-2xl border-4 border-slate-200 max-w-xl w-full p-6 relative my-auto animate-in zoom-in-95 duration-200 focus:outline-none"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
              <HelpCircle className="w-5 h-5" />
            </div>
            <h2 id="help-title" className="text-lg font-black text-slate-800 tracking-tight">
              🎮 게임 조작 방법 및 규칙
            </h2>
          </div>

          <button
            onClick={onClose}
            aria-label="닫기"
            data-autofocus
            className="p-1.5 rounded-lg text-slate-600 hover:text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5 text-left text-xs text-slate-700 leading-relaxed">
          {/* Rule 1 */}
          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl">🛣️</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">
                1. 원터치 도로 그리기
              </strong>
              마우스 왼쪽 버튼을 누른 채 드래그하거나, 태블릿 터치스크린을 손가락으로 쓱 문지르면 즉시 도로가 만들어집니다.
            </div>
          </div>

          {/* Rule 2 */}
          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl">❌</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">
                2. 도로 철거 및 타일 회수
              </strong>
              마우스 우클릭(또는 툴바의 <strong>[지우개]</strong> 버튼)으로 도로를 문지르면 즉시 도로가 철거되고 도로 타일이 환불됩니다.
            </div>
          </div>

          {/* Rule 3 */}
          <div className="flex items-start gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200">
            <span className="text-2xl">🎨</span>
            <div>
              <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">
                3. 색상과 아이콘 매칭
              </strong>
              출발지와 목적지는 같은 색상과 심볼로 짝지어집니다.<br/>
              • 🌾 노란 농장 ➔ 🏪 노란 마트<br/>
              • 🚒 빨간 소방서 ➔ 🔥 빨간 화재 현장<br/>
              • 🏠 주택 ➔ 🏫 초등학교<br/>
              짝이 되는 건물에는 왼쪽 위에 같은 번호(1, 2…)가 붙어 있어요.
            </div>
          </div>

          {/* Rule 4 */}
          <div className="flex items-start gap-3 bg-amber-50 p-3 rounded-2xl border border-amber-200">
            <span className="text-2xl">⏸️</span>
            <div>
              <strong className="text-sm font-extrabold text-amber-900 block mb-0.5">
                4. 멈춰서 생각하기 (초등 맞춤 기능)
              </strong>
              차가 갑자기 많아져도 당황하지 마세요! 상단 우측의 <strong>[⏸ 멈춰서 생각하기]</strong>를 누르면 시간이 멈추며, 차분하게 도로를 지우고 새로 그릴 수 있습니다.
            </div>
          </div>

          {/* Rule 5 */}
          <div className="flex items-start gap-3 bg-red-50 p-3 rounded-2xl border border-red-200">
            <span className="text-2xl">🚨</span>
            <div>
              <strong className="text-sm font-extrabold text-red-900 block mb-0.5">
                5. 과부하 경보와 교통 마비
              </strong>
              목적지 건물에 물품 요구 핀이 5개 이상 쌓이면 빨간색 위험 타이머가 돌아갑니다. 타이머가 다 차기 전에 길을 뚫어 배송을 완료하세요!
            </div>
          </div>
        </div>

        <div className="mt-3 text-left text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-200">
          <strong className="text-sm font-extrabold text-slate-800 block mb-0.5">⌨️ 키보드로 하기</strong>
          판을 Tab으로 고른 뒤 화살표로 칸을 옮기고, Enter로 지금 도구를 써요. Shift와 화살표를 함께 누르면 길을 이어 그려요. Delete는 지워요. 스페이스는 멈춤, 1·2·3은 속도, R은 도로, E는 지우개예요.
        </div>

        <div className="mt-4 pt-3 border-t border-slate-200 text-right">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs transition-all cursor-pointer"
          >
            잘 알겠어요! 시작하기
          </button>
        </div>
      </div>
    </div>
  );
};
