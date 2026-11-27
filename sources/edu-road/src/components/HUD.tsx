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
  // Outcome banner: sits between the play area and the tool bar.
  banner?: React.ReactNode;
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
  banner,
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
  const pollutionColor = pollutionLevel > 70 ? 'bg-[var(--tg-red)]' : pollutionLevel > 40 ? 'bg-[var(--tg-yellow)]' : 'bg-[var(--tg-green-bright)]';

  // Toy-key sizes: 40px (36px on short phone screens) icon keys, 44px (40px) tool keys.
  const ICON_KEY = 'tk tk-white w-10 h-10 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 shrink-0';
  const TEXT_KEY = 'tk tk-white whitespace-nowrap min-h-10 [@media(max-height:500px)]:min-h-9 px-3 text-xs';
  const SPEED_KEY = 'tk tk-toggle tk-white whitespace-nowrap min-h-9 px-2.5 text-xs';
  const TOOL_KEY = 'tk tk-toggle tk-white tk-flat shrink-0 whitespace-nowrap min-h-11 [@media(max-height:500px)]:min-h-10 px-3 text-xs font-extrabold';
  const CHIP = 'tg-chip bg-[var(--tg-rule)] text-[var(--tg-ink)] text-[0.6875rem]';

  return (
    <>
      {/* Top Header Bar */}
      <header className="relative z-30 shrink-0 bg-white border-b-2 border-[var(--tg-rule)] px-3 py-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 select-none">
        {/* Left: Stage Title & Grade Badge */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onOpenStageSelect}
            className={TEXT_KEY}
            title="스테이지 목록 보기"
            aria-label="스테이지 목록 보기"
          >
            <Map aria-hidden="true" className="w-4 h-4" />
            <span className="hidden sm:inline [@media(max-height:500px)]:hidden">스테이지</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="tg-chip shrink-0 whitespace-nowrap text-xs bg-[var(--tg-blue-tint)] text-[var(--tg-blue-ink)] [@media(max-height:500px)]:hidden">
                {stage.grade_tag}
              </span>
              <h1 className="truncate whitespace-nowrap text-base font-extrabold text-[var(--tg-ink)]">
                {stage.title}
              </h1>
            </div>
            <p className="text-xs text-[var(--tg-muted)] hidden lg:block [@media(max-height:500px)]:hidden truncate max-w-xs">
              {stage.curriculum_topic}
            </p>
          </div>
        </div>

        {/* Center: Delivery Goal & Calendar */}
        <div className="flex items-center gap-4 sm:gap-6">
          {/* Goal Progress: thick bar with a light highlight stripe */}
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs font-bold text-[var(--tg-body)] hidden md:inline [@media(max-height:500px)]:hidden">🎯 목표 수송</span>
            <div className="relative w-24 sm:w-32 lg:w-44 h-4 bg-[var(--tg-rule)] rounded-full overflow-hidden">
              <div
                className="relative h-full bg-[var(--tg-green-bright)] transition-all duration-300 rounded-full"
                style={{ width: `${progressRatio * 100}%` }}
              >
                <div className="absolute top-[3px] left-2 right-2 h-1 rounded-full bg-white/40" />
              </div>
            </div>
            <span className="text-sm font-extrabold text-[var(--tg-ink)]">
              {score} <span className="font-bold text-[var(--tg-muted)]">/ {targetScore}</span>
            </span>
          </div>

          {/* Calendar & Weekly Upgrade Clock */}
          <div className="hidden 2xl:flex items-center gap-2 bg-[var(--tg-soft)] px-3 py-1 rounded-xl border-2 border-[var(--tg-rule)] text-xs">
            <span className="whitespace-nowrap font-bold text-[var(--tg-body)]">
              📅 {weekNumber}주차 ({currentDayName}요일)
            </span>
            <div className="w-12 h-2 bg-[var(--tg-rule)] rounded-full overflow-hidden" title="이번 주 교통 시설 카드까지 진행도">
              <div
                className="h-full bg-[var(--tg-blue)] transition-all rounded-full"
                style={{ width: `${weekProgressPercent}%` }}
              />
            </div>
          </div>

          {/* Eco / Pollution Gauge (Stage 4): green -> yellow -> red by level, with the number */}
          {stage.has_pollution_meter && (
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Leaf aria-hidden="true" className="w-4 h-4 text-[var(--tg-green-ink)]" />
              <span className="text-xs font-bold text-[var(--tg-body)]">대기 오염도:</span>
              <div className="relative w-24 h-4 bg-[var(--tg-rule)] rounded-full overflow-hidden">
                <div
                  className={`relative h-full transition-all duration-300 rounded-full ${pollutionColor} ${pollutionLevel > 70 ? 'motion-safe:animate-pulse' : ''}`}
                  style={{ width: `${pollutionLevel}%` }}
                >
                  <div className="absolute top-[3px] left-2 right-2 h-1 rounded-full bg-white/40" />
                </div>
              </div>
              <span className={`text-sm font-extrabold ${pollutionLevel > 70 ? 'text-[var(--tg-red-ink)]' : 'text-[var(--tg-ink)]'}`}>
                {Math.round(pollutionLevel)}%
              </span>
            </div>
          )}
        </div>

        {/* Right: Speed Controls & Classroom Utilities */}
        <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
          {/* Speed controls: a row of toy keys, the chosen speed in the blue state */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onSetGameSpeed(0)}
              aria-pressed={gameSpeed === 0}
              className={SPEED_KEY}
              title="시간을 멈추고 안전하게 도로를 수정합니다"
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden 2xl:inline">⏸ 멈춰서 생각하기</span>
              <span className="2xl:hidden">멈춤</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(1)}
              aria-pressed={gameSpeed === 1}
              className={SPEED_KEY}
              title="보통 속도"
            >
              <Play className="w-3.5 h-3.5" />
              <span>1x</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(2)}
              aria-pressed={gameSpeed === 2}
              className={SPEED_KEY}
              title="빠른 속도"
            >
              <FastForward className="w-3.5 h-3.5" />
              <span>2x</span>
            </button>

            <button
              onClick={() => onSetGameSpeed(3)}
              aria-pressed={gameSpeed === 3}
              className={SPEED_KEY}
              title="초고속"
            >
              <span>3x</span>
            </button>
          </div>

          {/* Restart Stage Button */}
          <button
            onClick={onRestartStage}
            className={ICON_KEY}
            title="스테이지 다시 시작"
            aria-label="스테이지 다시 시작"
          >
            <RotateCcw aria-hidden="true" className="w-4 h-4" />
          </button>

          {/* Sound Toggle (muted shows a red icon, not a role colour change of the key) */}
          <button
            onClick={onToggleMute}
            className={ICON_KEY}
            title={isMuted ? '음소거 해제' : '음소거'}
            aria-label="음소거"
            aria-pressed={isMuted}
          >
            {isMuted ? <VolumeX aria-hidden="true" className="w-4 h-4 text-[var(--tg-red-ink)]" /> : <Volume2 aria-hidden="true" className="w-4 h-4" />}
          </button>

          {/* Teacher's Curriculum Guide (not shown in a student run) */}
          {onOpenTeacherGuide && (
            <button
              onClick={onOpenTeacherGuide}
              className={TEXT_KEY}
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
              className="tk tk-danger tk-flat whitespace-nowrap min-h-10 [@media(max-height:500px)]:min-h-9 px-3 text-xs"
              title="지금까지의 결과를 보내고 게임을 끝냅니다"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>게임 끝내기</span>
            </button>
          )}

          {/* Help Button */}
          <button
            onClick={onOpenHelp}
            className={ICON_KEY}
            title="게임 도움말"
            aria-label="게임 도움말"
          >
            <HelpCircle aria-hidden="true" className="w-4 h-4" />
          </button>
        </div>
      </header>

      {children}

      {banner}

      {/* Bottom Toolbar (in the layout flow, so it never covers the grid; scrolls sideways on narrow screens) */}
      <div className="relative z-30 shrink-0 flex justify-center px-2 pt-1 pb-2 select-none">
      <footer className="max-w-full overflow-x-auto bg-white px-2 sm:px-3 py-1.5 rounded-2xl border-2 border-[var(--tg-rule)] flex items-center gap-1.5 sm:gap-2">
        {/* Tool: Road */}
        <button
          onClick={() => onSelectTool('road')}
          aria-pressed={activeTool === 'road'}
          className={TOOL_KEY}
          title="기본 도로 그리기 (물/산 위 드래그 시 다리/터널 자동 건설)"
        >
          <span className="text-base">🛣️</span>
          <span>도로</span>
          <span className={`${resources.road_tiles <= 5 ? 'tg-chip bg-[var(--tg-red)] text-white text-[0.6875rem] motion-safe:animate-bounce' : CHIP}`}>
            {resources.road_tiles}
          </span>
        </button>

        {/* Tool: Eraser */}
        <button
          onClick={() => onSelectTool('eraser')}
          aria-pressed={activeTool === 'eraser'}
          className={TOOL_KEY}
          title="도로 지우기 (마우스 우클릭으로도 즉시 철거 & 타일 회수 가능)"
        >
          <span className="text-base">❌</span>
          <span>지우개</span>
        </button>

        <div className="shrink-0 h-6 w-0.5 rounded-full bg-[var(--tg-rule)]" />

        {/* Special Infrastructure Tools */}
        {/* Roundabout */}
        <button
          onClick={() => onSelectTool('roundabout')}
          aria-pressed={activeTool === 'roundabout'}
          className={TOOL_KEY}
          disabled={resources.roundabouts <= 0 && activeTool !== 'roundabout'}
          title="회전교차로 (신호등 없이 차량이 원활히 회전 합류)"
        >
          <span className="text-base">🔄</span>
          <span className="sr-only sm:not-sr-only">회전교차로</span>
          <span className={CHIP}>{resources.roundabouts}</span>
        </button>

        {/* Traffic Light */}
        <button
          onClick={() => onSelectTool('traffic_light')}
          aria-pressed={activeTool === 'traffic_light'}
          className={TOOL_KEY}
          disabled={resources.traffic_lights <= 0 && activeTool !== 'traffic_light'}
          title="스마트 신호등 (사거리 충돌 방지 및 순차 통행 제어)"
        >
          <span className="text-base">🚥</span>
          <span className="sr-only sm:not-sr-only">신호등</span>
          <span className={CHIP}>{resources.traffic_lights}</span>
        </button>

        {/* Bridge */}
        <button
          onClick={() => onSelectTool('bridge')}
          aria-pressed={activeTool === 'bridge'}
          className={TOOL_KEY}
          disabled={resources.bridges <= 0 && activeTool !== 'bridge'}
          title="하천 대교 (강을 직선으로 건너는 다리)"
        >
          <span className="text-base">🌉</span>
          <span className="sr-only sm:not-sr-only">다리</span>
          <span className={CHIP}>{resources.bridges}</span>
        </button>

        {/* Tunnel */}
        <button
          onClick={() => onSelectTool('tunnel')}
          aria-pressed={activeTool === 'tunnel'}
          className={TOOL_KEY}
          disabled={resources.tunnels <= 0 && activeTool !== 'tunnel'}
          title="산악 터널 (산을 뚫어 최단거리 개통)"
        >
          <span className="text-base">🚇</span>
          <span className="sr-only sm:not-sr-only">터널</span>
          <span className={CHIP}>{resources.tunnels}</span>
        </button>

        {/* Bus Lane */}
        <button
          onClick={() => onSelectTool('bus_lane')}
          aria-pressed={activeTool === 'bus_lane'}
          className={TOOL_KEY}
          disabled={resources.bus_lanes <= 0 && activeTool !== 'bus_lane'}
          title="버스 전용차로 (대중교통 우선 통행 및 정체 해소)"
        >
          <span className="text-base">🚌</span>
          <span className="sr-only sm:not-sr-only">버스차로</span>
          <span className={CHIP}>{resources.bus_lanes}</span>
        </button>

        <div className="shrink-0 h-6 w-0.5 rounded-full bg-[var(--tg-rule)]" />

        {/* Congestion Heatmap Toggle */}
        <button
          onClick={onToggleHeatmap}
          aria-pressed={showHeatmap}
          className={`${TOOL_KEY} gap-1`}
          title="어디가 막히는지 색으로 보기 (켜기/끄기)"
        >
          <Flame aria-hidden="true" className="w-4 h-4" />
          <span className="sr-only md:not-sr-only">혼잡도</span>
        </button>
      </footer>
      </div>
    </>
  );
};
