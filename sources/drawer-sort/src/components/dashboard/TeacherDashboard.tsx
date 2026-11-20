// src/components/dashboard/TeacherDashboard.tsx
import React, { useState } from 'react';
import { StageData } from '../../types/game';
import { Play, PlusCircle, BookOpen, Sparkles, Volume2, VolumeX, Cat } from 'lucide-react';
import { sound } from '../../utils/audio';

interface TeacherDashboardProps {
  stages: StageData[];
  onSelectStageAndPlay: (stageIndex: number) => void;
  onOpenTeacherBuilder: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  stages,
  onSelectStageAndPlay,
  onOpenTeacherBuilder,
  isMuted,
  onToggleMute,
}) => {
  const [activeTab, setActiveTab] = useState<'ALL' | 'SCI' | 'KOR' | 'MATH' | 'FINAL'>('ALL');
  const count = (subject: string) => stages.filter((s) => s.subject === subject).length;
  const catSeconds = stages.map((s) => s.cat_gimmick_interval || 18);
  const catMin = Math.min(...catSeconds);
  const catMax = Math.max(...catSeconds);
  const catRange = catMin === catMax ? `${catMin}초` : `${catMin}~${catMax}초`;

  const filteredStages = stages.filter((stage) => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'SCI') return stage.subject === '과학';
    if (activeTab === 'KOR') return stage.subject === '국어';
    if (activeTab === 'MATH') return stage.subject === '수학';
    if (activeTab === 'FINAL') return stage.subject === '통합';
    return true;
  });

  const getSubjectBadge = (subject: string) => {
    switch (subject) {
      case '과학':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300';
      case '국어':
        return 'bg-amber-100 text-amber-800 border-amber-300';
      case '수학':
        return 'bg-sky-100 text-sky-800 border-sky-300';
      default:
        return 'bg-purple-100 text-purple-800 border-purple-300';
    }
  };

  const getCurriculumCode = (stageId: string) => {
    if (stageId.startsWith('SCI')) return '[4과01-02] [4과07-01] 물질의 성질과 상태';
    if (stageId.startsWith('KOR')) return '[4국04-02] 낱말의 분류와 국어사전';
    if (stageId.startsWith('MATH')) return '[4수04-01] 다양한 변화 규칙 찾기';
    return '[통합 융합] 과학·국어·수학 단원 종합 마무리';
  };

  return (
    <div className="w-full h-screen bg-[#F7F4EB] text-stone-900 flex flex-col overflow-y-auto select-none">
      {/* 1. Dashboard Top Header Bar */}
      <header className="bg-[#EFE7D8] border-b-2 border-[#D8CEBA] px-4 sm:px-10 py-5 sticky top-0 z-30 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center text-2xl shadow-sm">
            🗄️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-xs font-black bg-amber-200 text-amber-900 border border-amber-300">
                교사용 수업 관리 센터
              </span>
              <span className="text-xs text-stone-600 font-bold">2022 개정 교육과정 연계</span>
            </div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight">
              정리 퍼즐 — 수업 대시보드
            </h1>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Mute button */}
          <button
            onClick={() => {
              sound.playClick();
              onToggleMute();
            }}
            className="p-3 rounded-2xl bg-white hover:bg-stone-50 text-stone-700 border-2 border-stone-300 shadow-sm transition-colors"
            aria-label={isMuted ? '소리 켜기' : '소리 끄기'}
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-500" /> : <Volume2 className="w-5 h-5 text-stone-700" />}
          </button>

          {/* Teacher Stage CMS */}
          <button
            onClick={() => {
              sound.playClick();
              onOpenTeacherBuilder();
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white hover:bg-stone-50 text-stone-800 font-bold text-sm border-2 border-stone-300 shadow-sm transition-colors"
          >
            <PlusCircle className="w-4 h-4 text-amber-600" />
            <span>나만의 서랍장 제작</span>
          </button>

          {/* Start Game Direct */}
          <button
            onClick={() => {
              sound.playClick();
              onSelectStageAndPlay(0);
            }}
            className="flex items-center gap-2 px-6 py-2.5 rounded-2xl bg-stone-900 hover:bg-stone-800 text-white font-extrabold text-base shadow-md active:scale-95 transition-all"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>첫 단계부터 시작</span>
          </button>
        </div>
      </header>

      {/* 2. Main Dashboard Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-10 space-y-8">
        {/* Banner */}
        <section className="bg-gradient-to-r from-amber-700 via-amber-700 to-amber-800 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-black/20 px-3 py-1 rounded-full text-sm font-bold text-white">
              <Sparkles className="w-4 h-4 text-yellow-200" aria-hidden="true" />
              <span>혼자 열었을 때만 보이는 교사용 화면</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">물건과 낱말을 기준에 맞게 정리하는 분류 퍼즐</h2>
            <p className="text-white text-base font-medium leading-relaxed">
              학생 입장과 결과 모으기는 ThinkGrow 수업 화면에서 합니다. 이 화면에서는 단계를 미리 해 보거나 우리 반 서랍장을 만들어 시연할 수 있어요.
            </p>
          </div>
        </section>

        {/* 3. Stage Navigation Tabs */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xl font-black text-stone-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-600" />
                <span>2022 개정 교육과정 연계 수업 단원 (총 {stages.length}개 스테이지)</span>
              </h3>
              <p className="text-xs text-stone-600 font-bold mt-0.5">
                원하는 단원을 선택하여 교실 화면에서 시연하거나 학생 과제로 시작할 수 있습니다.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 bg-[#EFE7D8] p-1.5 rounded-2xl border border-[#D8CEBA]">
              {[
                { id: 'ALL', label: `전체 (${stages.length})` },
                { id: 'SCI', label: `과학 (${count('과학')})` },
                { id: 'KOR', label: `국어 (${count('국어')})` },
                { id: 'MATH', label: `수학 (${count('수학')})` },
                { id: 'FINAL', label: `통합 파이널 (${count('통합')})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    sound.playClick();
                    setActiveTab(tab.id as any);
                  }}
                  className={`px-4 py-1.5 rounded-xl font-black text-xs transition-all ${
                    activeTab === tab.id
                      ? 'bg-amber-700 text-white shadow-sm'
                      : 'text-stone-700 hover:bg-stone-200/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stages Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredStages.map((stage) => {
              const stageIndex = stages.findIndex((s) => s.stage_id === stage.stage_id);

              return (
                <div
                  key={stage.stage_id}
                  className="bg-white rounded-3xl border-2 border-stone-200 hover:border-amber-400 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold border ${getSubjectBadge(
                          stage.subject
                        )}`}
                      >
                        {stage.subject}
                      </span>
                      <span className="text-xs font-bold text-stone-600">
                        오브젝트 {stage.items.length}종 • 서랍 {stage.containers.length}칸
                      </span>
                    </div>

                    {/* Title */}
                    <h4 className="text-lg font-black text-stone-900 group-hover:text-amber-700 transition-colors">
                      {stage.stage_title}
                    </h4>
                    <p className="text-xs text-stone-600 font-bold mt-1 line-clamp-1">{stage.theme_space}</p>

                    {/* Curriculum tag */}
                    <div className="bg-stone-50 rounded-xl p-2.5 border border-stone-200 mt-3 space-y-1">
                      <span className="text-xs font-black text-amber-800 block">
                        {getCurriculumCode(stage.stage_id)}
                      </span>
                      <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                        {stage.description}
                      </p>
                    </div>

                    {/* Rules Summary */}
                    <div className="mt-3 space-y-1 text-xs">
                      <div className="flex items-start gap-1.5 text-stone-700">
                        <span className="font-extrabold text-amber-600 shrink-0">★1 기본:</span>
                        <span className="truncate">{stage.primary_rule.rule_name}</span>
                      </div>
                      <div className="flex items-start gap-1.5 text-stone-700">
                        <span className="font-extrabold text-amber-800 shrink-0">★2:</span>
                        <span className="truncate">한 번도 틀리지 않고 정리</span>
                      </div>
                    </div>
                  </div>

                  {/* Start Button */}
                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-600 flex items-center gap-1">
                      <span>방해 기믹:</span>
                      <Cat className="w-3.5 h-3.5 text-amber-600" />
                      <span>{stage.cat_gimmick_interval || 18}초</span>
                    </span>

                    <button
                      onClick={() => {
                        sound.playClick();
                        onSelectStageAndPlay(stageIndex);
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-extrabold text-xs shadow-sm active:scale-95 transition-all"
                    >
                      <Play className="w-3.5 h-3.5 fill-white" />
                      <span>이 스테이지 시작</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Classroom Pedagogy & Gimmick Insights */}
        <section className="bg-[#EFE7D8] border-2 border-[#D8CEBA] rounded-3xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0 font-bold">
              💡
            </div>
            <div>
              <h4 className="font-extrabold text-stone-900 text-sm">넌버벌(Non-verbal) 관찰 유도</h4>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                글자 암기가 아니라 물체를 클릭/흔들었을 때의 둔탁함, 출렁임, 부유 모션을 관찰하여 분류 기준을 스스로 추론하도록 지도하세요.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-200 text-emerald-900 flex items-center justify-center shrink-0 font-bold">
              🐱
            </div>
            <div>
              <h4 className="font-extrabold text-stone-900 text-sm">장난꾸러기 고양이 발 기믹</h4>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                {catRange} 동안 아무것도 하지 않거나 연속 3번 잘못 넣으면 고양이 앞발이 등장합니다. 발이 다가오기 전 탭하여 쫓아내는 상호작용으로 주의를 환기합니다.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sky-200 text-sky-900 flex items-center justify-center shrink-0 font-bold">
              🌟
            </div>
            <div>
              <h4 className="font-extrabold text-stone-900 text-sm">다른 기준으로 생각해 보기</h4>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                정리를 마치면 "생각해 보기" 질문이 나옵니다. 같은 물건을 다른 기준으로 나누면 어떻게 될지 함께 이야기해 보세요. 별 2개는 한 번도 틀리지 않고 정리했을 때 받습니다.
              </p>
            </div>
          </div>
        </section>
      </main>

    </div>
  );
};
