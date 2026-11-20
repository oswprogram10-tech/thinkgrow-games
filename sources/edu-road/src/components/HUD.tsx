import React from 'react';
import { 
  Play, 
  Pause, 
  FastForward, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  BookOpen, 
  RotateCcw, 
  Flame, 
  Map, 
  Leaf,
  LogOut
} from 'lucide-react';
import type { StageData, ToolType } from '../types/game';

interface HUDProps {
  stage: StageData;
  score: number;
  gameSpeed: number;
  elapsedSeconds: number;
  pollutionLevel: number;
  activeTool: ToolType;
  resources: {
    road_tiles: number;
    bridges: number;
    tunnels: number;
    roundabouts: number;
    traffic_lights: number;
    bus_lanes: number;
  };
  showHeatmap: boolean;
  onSetGameSpeed: (speed: number) => void;
  onSelectTool: (tool: ToolType) => void;
  onToggleHeatmap: () => void;
  onRestartStage: () => void;
  onOpenStageSelect: () => void;
  onOpenTeacherGuide?: () => void;
  // Student run inside the ThinkGrow shell: send the result and leave.
  onFinishGame?: () => void;
  finishDisabled?: boolean;
  onOpenHelp: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  // The play area, laid out between the top bar and the tool bar so neither covers the grid.
  children?: React.ReactNode;
}

export const HUD: React.FC<HUDProps> = ({
  stage,
  score,
  gameSpeed,
  elapsedSeconds,
  pollutionLevel,
  activeTool,
  resources,
  showHeatmap,
  onSetGameSpeed,
  onSelectTool,
  onToggleHeatmap,
  onRestartStage,
  onOpenStageSelect,
  onOpenTeacherGuide,
  onFinishGame,
  finishDisabled,
  onOpenHelp,
  isMuted,
  onToggleMute,
  children,
}) => {
  // Compute Day and Week
  // 1 week = 60s, 1 day = ~8.57s
  const dayIndex = Math.floor((elapsedSeconds % 60) / (60 / 7));
  const weekNumber = Math.floor(elapsedSeconds / 60) + 1;
  const daysOfWeek = ['월', '화', '수', '목', '금', '토', '일'];
  const currentDayName = daysOfWeek[Math.min(dayIndex, 6)];

  // Next weekly upgrade progress (0% ~ 100%)
  const weekProgressPercent = Math.min(100, Math.floor(((elapsedSeconds % 60) / 60) * 100));

  const targetScore = stage.clear_condition.target_score;
  const progressRatio = Math.min(1, score / targetScore);

  return (
    <>
      {/* Top Header Bar */}
      <header className="relative z-30 shrink-0 bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200 px-3 py-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 select-none">
        {/* Left: Stage Title & Grade Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <button 
            onClick={onOpenStageSelect}
            className="shrink-0 whitespace-nowrap min-h-10 [@media(max-height:500px)]:min-h-9 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-sm border border-emerald-200 transition-all cursor-pointer"
            title="스테이지 목록 보기"
            aria-label="스테이지 목록 보기"
          >
            <Map aria-hidden="true" className="w-4 h-4 text-emerald-700" />
            <span className="hidden sm:inline [@media(max-height:500px)]:hidden">스테이지</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="shrink-0 whitespace-nowrap px-2 py-0.5 rounded text-xs font-semibold bg-blue-100 text-blue-700 [@media(max-height:500px)]:hidden">
                {stage.grade_tag}
              </span>
              <h1 className="truncate whitespace-nowrap text-base font-extrabold text-slate-800 tracking-tight">
                {stage.title}
              </h1>
            </div>
            <p className="text-xs text-slate-500 hidden lg:block [@media(max-height:500px)]:hidden truncate max-w-xs">
              {stage.curriculum_topic}
            </p>
          </div>
        </div>

        {/* Center: Delivery Goal & Calendar */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Goal Progress */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold text-slate-600 mb-0.5">
              <span>🎯 목표 수송:</span>
              <span className="text-emerald-700 font-extrabold text-sm">{score}</span>
              <span className="text-slate-600">/ {targetScore}</span>
            </div>
            <div className="w-24 sm:w-32 lg:w-44 h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
              <div 
                className="h-full bg-emerald-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressRatio * 100}%` }}
              />
            </div>
          </div>

          {/* Calendar & Weekly Upgrade Clock */}
          <div className="hidden 2xl:flex items-center gap-2 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200 text-xs">
            <span className="whitespace-nowrap font-bold text-slate-700">
              📅 {weekNumber}주차 ({currentDayName}요일)
            </span>
            <div className="w-12 h-1.5 bg-slate-300 rounded-full overflow-hidden" title="주간 인프라 지원까지 진행도">
              <div 
                className="h-full bg-amber-500 transition-all"
                style={{ width: `${weekProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Eco / Pollution Gauge (Stage 4) */}
          {stage.has_pollution_meter && (
            <div className="flex flex-col items-center">
              <div className="flex items-center gap-1 whitespace-nowrap text-xs font-bold text-slate-700">
                <Leaf aria-hidden="true" className="w-3.5 h-3.5 text-emerald-700" />
                <span>대기 오염도:</span>
                <span className={`font-extrabold ${pollutionLevel > 70 ? 'text-red-700' : 'text-slate-700'}`}>
                  {Math.round(pollutionLevel)}%
                </span>
              </div>
              <div className="w-24 h-2.5 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                <div 
                  className={`h-full transition-all duration-300 rounded-full ${
                    pollutionLevel > 70 ? 'bg-red-500 motion-safe:animate-pulse' : pollutionLevel > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${pollutionLevel}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right: Speed Controls & Classroom Utilities */}
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {/* Elementary-friendly Speed Controls */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-inner">
            <button
              onClick={() => onSetGameSpeed(0)}
              aria-pressed={gameSpeed === 0}
              className={`whitespace-nowrap min-h-9 flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                gameSpeed === 0 
                  ? 'bg-amber-700 text-white shadow-sm ring-2 ring-offset-2 ring-slate-900' 
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
              title="시간을 멈추고 안전하게 도로를 수정합니다"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">⏸ 멈춰서 생각하기</span>
              <span className="2xl:hidden">멈춤</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(1)}
              aria-pressed={gameSpeed === 1}
              className={`whitespace-nowrap min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                gameSpeed === 1 
                  ? 'bg-emerald-700 text-white shadow-sm ring-2 ring-offset-2 ring-slate-900' 
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
              title="보통 속도"
            >
              <Play className="w-3.5 h-3.5 inline mr-0.5" />
              <span>1x</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(2)}
              aria-pressed={gameSpeed === 2}
              className={`whitespace-nowrap min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                gameSpeed === 2 
                  ? 'bg-blue-600 text-white shadow-sm ring-2 ring-offset-2 ring-slate-900' 
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
              title="빠른 속도"
            >
              <FastForward className="w-3.5 h-3.5 inline mr-0.5" />
              <span>2x</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(3)}
              aria-pressed={gameSpeed === 3}
              className={`whitespace-nowrap min-h-9 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                gameSpeed === 3 
                  ? 'bg-purple-600 text-white shadow-sm ring-2 ring-offset-2 ring-slate-900' 
                  : 'text-slate-600 hover:bg-slate-200'
              }`}
              title="초고속"
            >
              <span>3x</span>
            </button>
          </div>

          {/* Restart Stage Button */}
          <button
            onClick={onRestartStage}
            className="min-h-10 [@media(max-height:500px)]:min-h-9 min-w-10 flex items-center justify-center p-1.5 rounded-xl text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer"
            title="스테이지 다시 시작"
            aria-label="스테이지 다시 시작"
          >
            <RotateCcw aria-hidden="true" className="w-4 h-4" />
          </button>

          {/* Sound Toggle */}
          <button
            onClick={onToggleMute}
            className="min-h-10 [@media(max-height:500px)]:min-h-9 min-w-10 flex items-center justify-center p-1.5 rounded-xl text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer"
            title={isMuted ? '음소거 해제' : '음소거'}
            aria-label="음소거"
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeX aria-hidden="true" className="w-4 h-4 text-red-700" /> : <Volume2 aria-hidden="true" className="w-4 h-4" />}
          </button>

          {/* Teacher's Curriculum Guide (not shown in a student run) */}
          {onOpenTeacherGuide && (
            <button
              onClick={onOpenTeacherGuide}
              className="whitespace-nowrap min-h-10 [@media(max-height:500px)]:min-h-9 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs border border-indigo-200 transition-all cursor-pointer"
              title="교육과정 연계 수업 지도안"
              aria-label="교사 지도안"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="sr-only xl:not-sr-only">교사 지도안</span>
            </button>
          )}

          {/* Student run: end the game and send the result */}
          {onFinishGame && (
            <button
              onClick={onFinishGame}
              disabled={finishDisabled}
              className="whitespace-nowrap min-h-10 [@media(max-height:500px)]:min-h-9 flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs transition-all cursor-pointer"
              title="지금까지의 결과를 보내고 게임을 끝냅니다"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>게임 끝내기</span>
            </button>
          )}

          {/* Help Button */}
          <button
            onClick={onOpenHelp}
            className="min-h-10 [@media(max-height:500px)]:min-h-9 min-w-10 flex items-center justify-center p-1.5 rounded-xl text-slate-600 hover:text-slate-800 hover:bg-slate-100 transition-all cursor-pointer"
            title="게임 도움말"
            aria-label="게임 도움말"
          >
            <HelpCircle aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      </header>

      {children}

      {/* Bottom Toolbar (in the layout flow, so it never covers the grid; scrolls sideways on narrow screens) */}
      <div className="relative z-30 shrink-0 flex justify-center px-2 pt-1 pb-2 select-none">
      <footer className="max-w-full overflow-x-auto bg-white/95 backdrop-blur-md px-2 sm:px-3 py-1.5 rounded-2xl shadow-xl border border-slate-200 flex items-center gap-1.5 sm:gap-2">
        {/* Tool: Road */}
        <button
          onClick={() => onSelectTool('road')}
          aria-pressed={activeTool === 'road'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'road'
              ? 'bg-slate-800 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
          }`}
          title="기본 도로 그리기 (물/산 위 드래그 시 다리/터널 자동 건설)"
        >
          <span className="text-base">🛣️</span>
          <span>도로</span>
          <span className={`px-1.5 py-0.5 rounded-full text-[0.625rem] font-black ${
            resources.road_tiles <= 5 ? 'bg-red-700 text-white motion-safe:animate-bounce' : 'bg-slate-200 text-slate-800'
          }`}>
            {resources.road_tiles}
          </span>
        </button>

        {/* Tool: Eraser */}
        <button
          onClick={() => onSelectTool('eraser')}
          aria-pressed={activeTool === 'eraser'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'eraser'
              ? 'bg-red-700 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : 'bg-slate-100 hover:bg-red-50 hover:text-red-700 text-slate-700'
          }`}
          title="도로 지우기 (마우스 우클릭으로도 즉시 철거 & 타일 회수 가능)"
        >
          <span className="text-base">❌</span>
          <span>지우개</span>
        </button>

        <div className="shrink-0 h-6 w-px bg-slate-200" />

        {/* Special Infrastructure Tools */}
        {/* Roundabout */}
        <button
          onClick={() => onSelectTool('roundabout')}
          aria-pressed={activeTool === 'roundabout'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'roundabout'
              ? 'bg-amber-700 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : resources.roundabouts > 0
                ? 'bg-slate-100 hover:bg-amber-50 text-slate-700'
                : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-600'
          }`}
          disabled={resources.roundabouts <= 0 && activeTool !== 'roundabout'}
          title="회전교차로 (신호등 없이 차량이 원활히 회전 합류)"
        >
          <span className="text-base">🔄</span>
          <span className="sr-only sm:not-sr-only">회전교차로</span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] bg-slate-200 text-slate-800 font-black">
            {resources.roundabouts}
          </span>
        </button>

        {/* Traffic Light */}
        <button
          onClick={() => onSelectTool('traffic_light')}
          aria-pressed={activeTool === 'traffic_light'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'traffic_light'
              ? 'bg-emerald-700 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : resources.traffic_lights > 0
                ? 'bg-slate-100 hover:bg-emerald-50 text-slate-700'
                : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-600'
          }`}
          disabled={resources.traffic_lights <= 0 && activeTool !== 'traffic_light'}
          title="스마트 신호등 (사거리 충돌 방지 및 순차 통행 제어)"
        >
          <span className="text-base">🚥</span>
          <span className="sr-only sm:not-sr-only">신호등</span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] bg-slate-200 text-slate-800 font-black">
            {resources.traffic_lights}
          </span>
        </button>

        {/* Bridge */}
        <button
          onClick={() => onSelectTool('bridge')}
          aria-pressed={activeTool === 'bridge'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'bridge'
              ? 'bg-blue-600 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : resources.bridges > 0
                ? 'bg-slate-100 hover:bg-blue-50 text-slate-700'
                : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-600'
          }`}
          disabled={resources.bridges <= 0 && activeTool !== 'bridge'}
          title="하천 대교 (강을 직선으로 건너는 다리)"
        >
          <span className="text-base">🌉</span>
          <span className="sr-only sm:not-sr-only">다리</span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] bg-slate-200 text-slate-800 font-black">
            {resources.bridges}
          </span>
        </button>

        {/* Tunnel */}
        <button
          onClick={() => onSelectTool('tunnel')}
          aria-pressed={activeTool === 'tunnel'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'tunnel'
              ? 'bg-stone-700 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : resources.tunnels > 0
                ? 'bg-slate-100 hover:bg-stone-50 text-slate-700'
                : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-600'
          }`}
          disabled={resources.tunnels <= 0 && activeTool !== 'tunnel'}
          title="산악 터널 (산을 뚫어 최단거리 개통)"
        >
          <span className="text-base">🚇</span>
          <span className="sr-only sm:not-sr-only">터널</span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] bg-slate-200 text-slate-800 font-black">
            {resources.tunnels}
          </span>
        </button>

        {/* Bus Lane */}
        <button
          onClick={() => onSelectTool('bus_lane')}
          aria-pressed={activeTool === 'bus_lane'}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            activeTool === 'bus_lane'
              ? 'bg-teal-700 text-white shadow-md scale-105 ring-2 ring-offset-2 ring-slate-900'
              : resources.bus_lanes > 0
                ? 'bg-slate-100 hover:bg-teal-50 text-slate-700'
                : 'opacity-40 cursor-not-allowed bg-slate-50 text-slate-600'
          }`}
          disabled={resources.bus_lanes <= 0 && activeTool !== 'bus_lane'}
          title="버스 전용차로 (대중교통 우선 통행 및 정체 해소)"
        >
          <span className="text-base">🚌</span>
          <span className="sr-only sm:not-sr-only">버스차로</span>
          <span className="px-1.5 py-0.5 rounded-full text-[0.625rem] bg-slate-200 text-slate-800 font-black">
            {resources.bus_lanes}
          </span>
        </button>

        <div className="shrink-0 h-6 w-px bg-slate-200" />

        {/* Congestion Heatmap Toggle */}
        <button
          onClick={onToggleHeatmap}
          aria-pressed={showHeatmap}
          className={`shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
            showHeatmap
              ? 'bg-orange-700 text-white shadow-md ring-2 ring-offset-2 ring-slate-900'
              : 'bg-slate-100 hover:bg-orange-50 text-slate-700'
          }`}
          title="교통 혼잡도 히트맵 및 병목 지점 표시 ON/OFF"
        >
          <Flame aria-hidden="true" className={`w-4 h-4 ${showHeatmap ? 'text-white' : 'text-orange-700'}`} />
          <span className="sr-only md:not-sr-only">혼잡도</span>
        </button>
      </footer>
      </div>
    </>
  );
};
