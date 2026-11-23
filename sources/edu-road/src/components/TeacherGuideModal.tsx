import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';
import { X, BookOpen, GraduationCap, CheckCircle2, Lightbulb, Users } from 'lucide-react';

interface TeacherGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TeacherGuideModal: React.FC<TeacherGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen, boxRef);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="teacher-guide-title"
        className="tg-panel max-w-3xl w-full p-5 sm:p-6 relative my-auto max-h-[90vh] flex flex-col tg-pop focus:outline-none"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--tg-rule)] mb-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[var(--tg-blue-tint)] flex items-center justify-center text-[var(--tg-blue-ink)]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 id="teacher-guide-title" className="text-xl font-extrabold text-[var(--tg-ink)]">
                교사용 수업 지도안
              </h2>
              <p className="text-xs text-[var(--tg-muted)] font-bold">
                초등 사회과 · 실과(정보)과 융합 수업 가이드
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="닫기"
            data-autofocus
            className="tk tk-white w-11 h-11 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto pr-2 space-y-5 text-left text-xs leading-relaxed text-[var(--tg-body)]">
          {/* Section 1: Educational Overview */}
          <div className="bg-white p-4 rounded-2xl border-2 border-[var(--tg-rule)]">
            <h3 className="font-extrabold text-sm text-[var(--tg-ink)] flex items-center gap-1.5 mb-2">
              <BookOpen className="w-4 h-4 text-[var(--tg-ink)]" />
              1. 프로그램 개발 취지 및 교육적 가치
            </h3>
            <p className="text-[var(--tg-body)]">
              본 시뮬레이션은 선 긋기로 길을 잇는 방식을 초등학교 수업에 맞추어 만든 
              <strong> 에듀테크 시뮬레이션 교구</strong>입니다. 
              학생들은 복잡한 수식 없이 도로를 긋고 지우는 직관적 조작만으로 
              <strong> '중심지의 물류 이동', '도시 교통 체증의 원인과 해결', '그래프 최단 경로 알고리즘(A*)'</strong>을 온몸으로 체득하게 됩니다.
            </p>
          </div>

          {/* Section 2: Curriculum Standard Mapping Table */}
          <div>
            <h3 className="font-extrabold text-sm text-[var(--tg-ink)] flex items-center gap-1.5 mb-2.5">
              <CheckCircle2 className="w-4 h-4 text-[var(--tg-ink)]" />
              2. 스테이지별 관련 단원·주제
            </h3>
            <div className="border-2 border-[var(--tg-rule)] rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-[0.6875rem]">
                <thead>
                  <tr className="bg-[var(--tg-soft)] border-b-2 border-[var(--tg-rule)] font-bold text-[var(--tg-body)]">
                    <th className="p-2 border-r border-[var(--tg-rule)]">스테이지</th>
                    <th className="p-2 border-r border-[var(--tg-rule)]">관련 교과 및 단원</th>
                    <th className="p-2">관련 단원·주제</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--tg-rule)]">
                  <tr>
                    <td className="p-2 font-bold text-[var(--tg-ink)] border-r border-[var(--tg-rule)] ">
                      Stage 1<br/>우리 동네 길 찾기
                    </td>
                    <td className="p-2 border-r border-[var(--tg-rule)] font-medium">
                      3학년 사회<br/>(우리 고장의 모습)
                    </td>
                    <td className="p-2 text-[var(--tg-body)]">
                      <strong>고장의 교통수단과 중심지</strong><br/>
                      • 통학 차량과 소방차의 길을 나누어 소방차가 빨리 가는 모습 살펴보기
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold text-[var(--tg-ink)] border-r border-[var(--tg-rule)] ">
                      Stage 2<br/>농촌에서 식탁까지
                    </td>
                    <td className="p-2 border-r border-[var(--tg-rule)] font-medium">
                      4학년 사회<br/>(생산과 소비/유통)
                    </td>
                    <td className="p-2 text-[var(--tg-body)]">
                      <strong>생산·유통·소비의 연결</strong><br/>
                      • 농장 → 식품 공장 → 마트 순서로 물건이 이어지고, 강에는 다리로 길을 잇기
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold text-[var(--tg-ink)] border-r border-[var(--tg-rule)] ">
                      Stage 3<br/>대도시의 출근길
                    </td>
                    <td className="p-2 border-r border-[var(--tg-rule)] font-medium">
                      5~6학년 사회<br/>(인구와 도시 문제)
                    </td>
                    <td className="p-2 text-[var(--tg-body)]">
                      <strong>도시 인구 집중과 교통 문제</strong><br/>
                      • 회전교차로·신호등·일반 교차로를 비교하며 막히는 곳 줄이기
                    </td>
                  </tr>
                  <tr>
                    <td className="p-2 font-bold text-[var(--tg-ink)] border-r border-[var(--tg-rule)] ">
                      Stage 4<br/>친환경 스마트 시티
                    </td>
                    <td className="p-2 border-r border-[var(--tg-rule)] font-medium">
                      6학년 사회 / 실과<br/>(지속가능한 발전/알고리즘)
                    </td>
                    <td className="p-2 text-[var(--tg-body)]">
                      <strong>지속가능한 교통과 환경</strong><br/>
                      • 버스(4명)와 버스 전용차로, 터널 지름길로 매연 줄이기
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[0.6875rem] text-[var(--tg-body)]">
              정확한 성취기준 코드와 문장은 학교 교육과정 문서(고시문)에서 확인해 주세요.
            </p>
          </div>

          {/* Section 3: 40-minute Class Flow Guide */}
          <div>
            <h3 className="font-extrabold text-sm text-[var(--tg-ink)] flex items-center gap-1.5 mb-2">
              <Users className="w-4 h-4 text-[var(--tg-ink)]" />
              3. 40분 수업 차시 진행 모델 (수업 흐름)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-[0.6875rem]">
              <div className="bg-white p-3 rounded-xl border-2 border-[var(--tg-rule)]">
                <span className="font-bold text-[var(--tg-ink)] block mb-1">① 도입 (7분)</span>
                실제 출퇴근 시간 막히는 도로 사진이나 소방도로 불법 주정차 뉴스를 제시하며 학습 동기 유발.
              </div>
              <div className="bg-white p-3 rounded-xl border-2 border-[var(--tg-rule)]">
                <span className="font-bold text-[var(--tg-ink)] block mb-1">② 개별/모둠 탐구 (18분)</span>
                태블릿/PC로 해당 스테이지 접속 후 <strong>[⏸ 멈춰서 생각하기]</strong>를 적극 활용하여 최적 도로망 설계.
              </div>
              <div className="bg-white p-3 rounded-xl border-2 border-[var(--tg-rule)]">
                <span className="font-bold text-[var(--tg-ink)] block mb-1">③ 모둠 토의 (10분)</span>
                '결과 보고서'의 <strong>가장 많이 막힌 곳</strong>을 비교하고, 도로를 어떻게 분산했는지 짝과 설명하기.
              </div>
              <div className="bg-white p-3 rounded-xl border-2 border-[var(--tg-rule)]">
                <span className="font-bold text-[var(--tg-ink)] block mb-1">④ 정리 및 일반화 (5분)</span>
                실제 우리 고장의 회전교차로나 버스전용차로, 외곽순환도로 사례와 연결하여 사회과 개념 정리.
              </div>
            </div>
          </div>

          {/* Section 4: Teacher Teaching Tips */}
          <div className="bg-[var(--tg-soft)] p-4 rounded-2xl border-2 border-[var(--tg-rule)]">
            <h3 className="font-extrabold text-sm text-[var(--tg-ink)] flex items-center gap-1.5 mb-1.5">
              <Lightbulb className="w-4 h-4 text-[var(--tg-ink)]" />
              4. 교사용 지도 팁 (Teacher's Tip)
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-[var(--tg-body)] text-[0.6875rem]">
              <li>
                <strong>멈춤 활용:</strong> 차가 갑자기 몰리면 아이들이 당황할 수 있어요.
                <strong>[⏸ 멈춰서 생각하기]</strong>를 누르면 시간이 멈추고, 천천히 길을 고칠 수 있다고 안내해 주세요.
              </li>
              <li>
                <strong>혼잡도 보기:</strong> 하단 <strong>[🔥 혼잡도]</strong> 버튼을 켜면 차가 밀리는 교차로가 붉게 보여요.
                "어느 교차로가 왜 빨간색일까?" 질문을 던져 주세요.
              </li>
              <li>
                <strong>소방차는 먼저 가요:</strong> 소방차는 신호등도 지나치고 다른 차보다 먼저 가요.
                그래도 길이 막히면 늦어지니, 소방차가 다닐 길을 따로 낸 모둠을 칭찬해 주세요.
              </li>
              <li>
                <strong>교차로 비교:</strong> 그냥 교차로는 한 번에 차가 한 대씩 지나가고, 신호등은 두 방향을 번갈아 보내며,
                회전교차로는 차가 멈추지 않아요. 같은 장소에 다르게 놓아 보고 비교해 보게 하세요.
              </li>
              <li>
                <strong>버스:</strong> 버스는 한 번에 4명까지 태우고, 버스 전용차로에서 더 빨리 가요. 버스 전용차로에는 다른 차가 들어갈 수 없어요.
              </li>
              <li>
                <strong>스테이지 정하기와 멈춤:</strong> 플랫폼의 설정에서 이번 수업에 할 스테이지를 정할 수 있어요.
                교사가 수업을 멈추면 게임 시간도 멈춰요.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-[var(--tg-rule)] mt-3 text-right shrink-0">
          <button
            onClick={onClose}
            className="tk tk-primary min-h-11 px-5 py-2 text-sm"
          >
            확인 및 닫기
          </button>
        </div>
      </div>
    </div>
  );
};
