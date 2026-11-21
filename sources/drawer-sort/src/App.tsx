// src/App.tsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { STAGES_DATA } from './data/stages';
import { StageData, PlacedItemState, CatActionState, EvaluationResult, ContainerSlotData, ItemData } from './types/game';
import { CanvasViewport, GetCoords } from './components/game/CanvasViewport';
import { TopHUD } from './components/hud/TopHUD';
import { ItemGraphic } from './components/items/ItemGraphic';
import { CatPawGimmick } from './components/game/CatPawGimmick';
import { HintModal } from './components/hud/HintModal';
import { ConceptCardModal } from './components/hud/ConceptCardModal';
import { StageSelectModal } from './components/hud/StageSelectModal';
import { ConfirmEndModal } from './components/hud/ConfirmEndModal';
import { TeacherCMS } from './components/editor/TeacherCMS';
import { TeacherDashboard } from './components/dashboard/TeacherDashboard';
import { EndNotice, EndState } from './components/hud/EndNotice';
import { sound } from './utils/audio';
import { connect, progress, finish, leave, onEnd, onPause, onResume, ShellInfo } from './thinkgrow';
import { computeResult, countCleared, allCleared } from './result';
import { findTargetContainer, placeInContainer, isStageCleared, starsFor } from './board';
import { parseConfig } from './config';

const ALL_STAGE_IDS = STAGES_DATA.map((stage) => stage.stage_id);
// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;
const DEFAULT_CAT_SECONDS = 18;
const WRONG_IN_A_ROW_BEFORE_CAT = 3;
// A press that moves less than this (virtual px) is a tap: it picks the item instead of dragging it.
const TAP_SLOP = 12;

type Shell = ShellInfo | { status: 'booting' };

interface Drag {
  itemId: string;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

function initialItems(stage: StageData): Record<string, PlacedItemState> {
  const out: Record<string, PlacedItemState> = {};
  for (const item of stage.items) {
    out[item.item_id] = {
      item_id: item.item_id,
      x: item.init_pos[0],
      y: item.init_pos[1],
      rotation: item.init_rotation ?? rand(-12, 12),
      slot_id: null,
      slot_index: null,
      is_snapped: false,
    };
  }
  return out;
}

export const App: React.FC = () => {
  // ThinkGrow shell: 'standalone' = opened alone (teacher screens), 'connected' = a run inside the shell.
  const [shell, setShell] = useState<Shell>({ status: 'booting' });
  const inShell = shell.status === 'connected';
  const mode = shell.status === 'connected' ? shell.mode : '';
  const reports = inShell && mode === 'play'; // only a student run sends progress and a result
  const settings = useMemo(
    () => parseConfig(shell.status === 'connected' ? shell.config : undefined, ALL_STAGE_IDS),
    [shell],
  );
  // Stages that count for the result (teacher-made custom stages never do).
  const runStageIds = inShell ? settings.stageIds : ALL_STAGE_IDS;
  const runStageIdsRef = useRef(runStageIds);
  runStageIdsRef.current = runStageIds;

  // Navigation (the dashboard exists only when the game is opened alone)
  const [viewMode, setViewMode] = useState<'DASHBOARD' | 'GAME'>('DASHBOARD');
  const [customStages, setCustomStages] = useState<StageData[]>([]);
  const stages = useMemo<StageData[]>(
    () =>
      inShell
        ? settings.stageIds.map((id) => STAGES_DATA.find((s) => s.stage_id === id)).filter((s): s is StageData => !!s)
        : [...customStages, ...STAGES_DATA],
    [inShell, settings, customStages],
  );
  const [currentStageId, setCurrentStageId] = useState<string>(STAGES_DATA[0].stage_id);
  const currentStage = stages.find((s) => s.stage_id === currentStageId) ?? stages[0];
  const [stageProgress, setStageProgress] = useState<Record<string, number>>({});
  const clearedRef = useRef<Record<string, number>>({});

  // Board
  const [itemsState, setItemsState] = useState<Record<string, PlacedItemState>>(() => initialItems(STAGES_DATA[0]));
  const itemsRef = useRef(itemsState);
  const setItems = useCallback((next: Record<string, PlacedItemState>) => {
    itemsRef.current = next;
    setItemsState(next);
  }, []);
  const [zOrder, setZOrder] = useState<string[]>([]);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedItemId;
  const [shakingSlotId, setShakingSlotId] = useState<string | null>(null);
  const wrongDropsRef = useRef(0); // this attempt: decides ★1 or ★2
  const wrongInARowRef = useRef(0); // calls the cat
  const getCoordsRef = useRef<GetCoords | null>(null);

  // Cat paw
  const [catState, setCatState] = useState<CatActionState>('IDLE');
  const catStateRef = useRef(catState);
  catStateRef.current = catState;
  const catTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastInteractionRef = useRef<number>(Date.now());

  // Windows
  const [isHintOpen, setIsHintOpen] = useState(false);
  const [isStageSelectOpen, setIsStageSelectOpen] = useState(false);
  const [isTeacherCMSOpen, setIsTeacherCMSOpen] = useState(false);
  const [isConfirmEndOpen, setIsConfirmEndOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);

  // Run state inside the shell
  const [endState, setEndState] = useState<EndState | null>(null);
  const [paused, setPaused] = useState(false);
  const startedAtRef = useRef<number>(Date.now());
  const pausedMsRef = useRef(0);
  const pausedAtRef = useRef<number | null>(null);
  const sendingRef = useRef<'idle' | 'sending' | 'sent'>('idle');
  const teacherEndedRef = useRef(false);

  // Screen reader announcements (aria-live)
  const [announcement, setAnnouncement] = useState('');
  const announce = useCallback((text: string) => {
    // The same text twice in a row is still read out.
    setAnnouncement((prev) => (prev === text ? `${text} ` : text));
  }, []);

  // ---------------------------------------------------------------- shell
  const startConnect = useCallback(() => {
    setShell({ status: 'booting' });
    void connect().then((info) => {
      if (info.status === 'connected') {
        const cfg = parseConfig(info.config, ALL_STAGE_IDS);
        setCurrentStageId(cfg.stageIds[0]);
        setViewMode('GAME');
        startedAtRef.current = Date.now();
        onEnd(() => {
          teacherEndedRef.current = true;
          // A result that is being sent or was sent keeps its own notice.
          if (sendingRef.current === 'idle') setEndState('ended');
        });
        onPause(() => {
          pausedAtRef.current ??= Date.now();
          setPaused(true);
        });
        onResume(() => {
          if (pausedAtRef.current !== null) pausedMsRef.current += Date.now() - pausedAtRef.current;
          pausedAtRef.current = null;
          lastInteractionRef.current = Date.now();
          setPaused(false);
        });
      }
      setShell(info);
    });
  }, []);

  useEffect(() => {
    startConnect();
  }, [startConnect]);

  // ---------------------------------------------------------------- stage
  const clearCatTimer = () => {
    if (catTimerRef.current) clearTimeout(catTimerRef.current);
    catTimerRef.current = null;
  };

  const resetStage = useCallback(
    (stage: StageData) => {
      setItems(initialItems(stage));
      setZOrder(stage.items.map((i) => i.item_id));
      dragRef.current = null;
      setDraggingItemId(null);
      setSelectedItemId(null);
      setShakingSlotId(null);
      wrongDropsRef.current = 0;
      wrongInARowRef.current = 0;
      setEvaluation(null);
      clearCatTimer();
      setCatState('IDLE');
      lastInteractionRef.current = Date.now();
    },
    [setItems],
  );

  useEffect(() => {
    if (currentStage) resetStage(currentStage);
  }, [currentStage, resetStage]);

  const itemById = useMemo(() => new Map(currentStage.items.map((i) => [i.item_id, i])), [currentStage]);
  const containerById = useMemo(() => new Map(currentStage.containers.map((c) => [c.slot_id, c])), [currentStage]);

  // ---------------------------------------------------------------- cat
  const catEnabled = !(inShell && settings.cat === false);
  const catSeconds =
    inShell && typeof settings.cat === 'number' ? settings.cat : currentStage.cat_gimmick_interval || DEFAULT_CAT_SECONDS;
  const anyWindowOpen = isHintOpen || isStageSelectOpen || isTeacherCMSOpen || isConfirmEndOpen || evaluation !== null;
  // No cat while the student reads a window, while the teacher has paused or ended the run, or after the result.
  const catBlocked = !catEnabled || viewMode !== 'GAME' || anyWindowOpen || paused || endState !== null;
  const catBlockedRef = useRef(catBlocked);
  catBlockedRef.current = catBlocked;

  const startCat = useCallback(
    (warnMs: number) => {
      clearCatTimer();
      setCatState('WARNING');
      announce('고양이가 나타났어요! 고양이를 누르거나 Esc 키를 눌러 쫓아내세요.');
      catTimerRef.current = setTimeout(() => {
        catTimerRef.current = null;
        // Chased away during the warning? Then it does not come in.
        setCatState((s) => (s === 'WARNING' ? 'SWIPE_IN' : s));
      }, warnMs);
    },
    [announce],
  );

  useEffect(() => {
    if (catBlocked) {
      clearCatTimer();
      if (catStateRef.current === 'WARNING' || catStateRef.current === 'SWIPE_IN') setCatState('IDLE');
    } else {
      lastInteractionRef.current = Date.now(); // reading time does not count as doing nothing
    }
  }, [catBlocked]);

  useEffect(() => {
    if (catBlocked) return undefined;
    const timer = setInterval(() => {
      if (catStateRef.current !== 'IDLE') return;
      if ((Date.now() - lastInteractionRef.current) / 1000 >= catSeconds) startCat(1200);
    }, 1000);
    return () => clearInterval(timer);
  }, [catBlocked, catSeconds, startCat]);

  useEffect(() => () => clearCatTimer(), []);

  const handleCatPawStrike = () => {
    const state = itemsRef.current;
    const loose = Object.keys(state).filter((id) => !state[id].is_snapped && dragRef.current?.itemId !== id);
    if (loose.length > 0) {
      const id = loose[Math.floor(Math.random() * loose.length)];
      const t = state[id];
      sound.playReject();
      setItems({
        ...state,
        [id]: { ...t, x: clamp(t.x + rand(-80, 80), 300, 1600), y: clamp(t.y + rand(-40, 40), 240, 450), rotation: rand(-15, 15) },
      });
      announce('고양이가 물건을 흐트러뜨렸어요.');
    }
    setCatState('SWIPE_OUT');
  };

  const handleCatDefended = useCallback(() => {
    clearCatTimer();
    setCatState('SCARED_OFF');
    lastInteractionRef.current = Date.now();
    announce('고양이를 쫓아냈어요!');
  }, [announce]);

  const handleCatGone = useCallback(() => {
    setCatState('IDLE');
    lastInteractionRef.current = Date.now(); // the next cat waits a full interval again
  }, []);

  // ---------------------------------------------------------------- moves
  const triggerHintFeedback = (item: ItemData) => {
    switch (item.hint_motion) {
      case 'rigid_knock':
        sound.playSolidKnock();
        break;
      case 'liquid_slosh':
        sound.playLiquidSlosh();
        break;
      case 'gas_float':
        sound.playGasFloat();
        break;
      case 'metal_clink':
        sound.playMetalClink();
        break;
      default:
        sound.playGrab();
    }
  };

  const blocked = paused || endState !== null;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;

  const checkStageClear = (next: Record<string, PlacedItemState>) => {
    if (!isStageCleared(currentStage, next)) return;
    const stars = starsFor(wrongDropsRef.current);
    const stageId = currentStage.stage_id;
    const ids = runStageIdsRef.current;
    const before = clearedRef.current[stageId] || 0;
    clearedRef.current = { ...clearedRef.current, [stageId]: Math.max(before, stars) };
    if (reports && before === 0 && ids.includes(stageId)) {
      progress(countCleared(clearedRef.current, ids), ids.length, stageId);
    }
    setStageProgress(clearedRef.current);
    setEvaluation({ starsEarned: stars, wrongDrops: wrongDropsRef.current, allCleared: allCleared(clearedRef.current, ids) });
    announce(`정리 완료! 별 ${stars}개를 받았어요.`);
  };

  /** Put an item into a drawer (dropped there, or chosen with the keyboard / a tap). */
  const tryPlace = (itemId: string, container: ContainerSlotData) => {
    const item = itemById.get(itemId);
    if (!item) return;
    setSelectedItemId(null);
    const result = placeInContainer(itemsRef.current, currentStage, itemId, container);
    if (result.outcome === 'snapped' && result.next) {
      sound.playSnapSuccess();
      wrongInARowRef.current = 0;
      setItems(result.next);
      announce(`${item.name}, ${container.label}에 넣었어요. 맞아요!`);
      checkStageClear(result.next);
      return;
    }

    sound.playReject();
    setShakingSlotId(container.slot_id);
    setTimeout(() => setShakingSlotId(null), 350);
    if (result.outcome === 'wrong') {
      wrongDropsRef.current += 1;
      wrongInARowRef.current += 1;
      announce(`${item.name}은 ${container.label}에 들어가지 않아요. 다시 생각해 보세요.`);
    } else {
      announce(`${container.label}은 자리가 다 찼어요.`);
    }
    const cur = itemsRef.current[itemId];
    setItems({
      ...itemsRef.current,
      [itemId]: {
        ...cur,
        x: clamp(container.pos[0] + rand(-50, 50), 200, 1720),
        y: 460 + rand(0, 40),
        rotation: rand(-15, 15),
        slot_id: null,
        slot_index: null,
        is_snapped: false,
      },
    });
    if (wrongInARowRef.current >= WRONG_IN_A_ROW_BEFORE_CAT && catStateRef.current === 'IDLE' && !catBlockedRef.current) {
      wrongInARowRef.current = 0; // one cat per three wrong drops in a row, not one per drop after that
      startCat(800);
    }
  };

  const dropItem = (itemId: string) => {
    const state = itemsRef.current[itemId];
    if (!state) return;
    const container = findTargetContainer(currentStage, state.x, state.y);
    if (container) {
      tryPlace(itemId, container);
      return;
    }
    setItems({ ...itemsRef.current, [itemId]: { ...state, x: clamp(state.x, 120, 1800), y: clamp(state.y, 200, 940) } });
  };

  const toggleSelect = (itemId: string) => {
    const item = itemById.get(itemId);
    const next = selectedRef.current === itemId ? null : itemId;
    setSelectedItemId(next);
    announce(next && item ? `${item.name}을 골랐어요. 넣을 서랍을 고르세요.` : '고르기를 그만두었어요.');
  };

  // Latest handlers for the window listeners below (they are added once per drag).
  const handlersRef = useRef({ dropItem, toggleSelect });
  handlersRef.current = { dropItem, toggleSelect };

  const handleItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    if (dragRef.current || blocked) return; // one finger at a time
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const getCoords = getCoordsRef.current;
    const state = itemsRef.current[itemId];
    const item = itemById.get(itemId);
    if (!getCoords || !state || !item) return;
    lastInteractionRef.current = Date.now();
    const p = getCoords(e.clientX, e.clientY);
    dragRef.current = { itemId, pointerId: e.pointerId, offsetX: p.x - state.x, offsetY: p.y - state.y, startX: p.x, startY: p.y, moved: false };
    try {
      // Keep getting this pointer's events even outside the item (and outside the game frame).
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* not supported: the window listeners still work */
    }
    setDraggingItemId(itemId);
    setZOrder((prev) => [...prev.filter((id) => id !== itemId), itemId]);
    triggerHintFeedback(item);
  };

  useEffect(() => {
    if (!draggingItemId) return undefined;
    const follow = (e: PointerEvent) => {
      const d = dragRef.current;
      const getCoords = getCoordsRef.current;
      if (!d || e.pointerId !== d.pointerId || !getCoords) return false;
      lastInteractionRef.current = Date.now();
      const p = getCoords(e.clientX, e.clientY);
      if (!d.moved && Math.hypot(p.x - d.startX, p.y - d.startY) < TAP_SLOP) return true;
      d.moved = true;
      const cur = itemsRef.current[d.itemId];
      if (cur) {
        setItems({
          ...itemsRef.current,
          [d.itemId]: { ...cur, x: p.x - d.offsetX, y: p.y - d.offsetY, slot_id: null, slot_index: null, is_snapped: false },
        });
      }
      return true;
    };
    const move = (e: PointerEvent) => {
      follow(e);
    };
    const finishDrag = (d: Drag, released: boolean) => {
      dragRef.current = null;
      setDraggingItemId(null);
      // Paused or ended while the item was held: it just stays where it was let go.
      if (blockedRef.current) return;
      if (d.moved) handlersRef.current.dropItem(d.itemId);
      else if (released) handlersRef.current.toggleSelect(d.itemId);
    };
    const end = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      if (e.type === 'pointerup') follow(e); // the last position counts, even without a final move event
      finishDrag(d, e.type === 'pointerup');
    };
    // The window lost focus mid-drag (e.g. the button was let go outside the game frame).
    const lost = () => {
      if (dragRef.current) finishDrag(dragRef.current, false);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', lost);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('blur', lost);
    };
  }, [draggingItemId, setItems]);

  const handleItemKeyDown = (e: React.KeyboardEvent, itemId: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    if (e.repeat || blocked) return;
    lastInteractionRef.current = Date.now();
    const item = itemById.get(itemId);
    if (item && selectedRef.current !== itemId) triggerHintFeedback(item);
    toggleSelect(itemId);
  };

  const placeSelectedInto = (container: ContainerSlotData, fromKeyboard: boolean) => {
    if (blocked) return;
    const itemId = selectedRef.current;
    if (!itemId) {
      if (fromKeyboard) announce('먼저 넣을 물건을 고르세요.');
      return;
    }
    lastInteractionRef.current = Date.now();
    tryPlace(itemId, container);
  };

  // Esc chases the cat away (or drops the picked item) for keyboard players; any key counts as activity.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      lastInteractionRef.current = Date.now();
      if (e.key !== 'Escape') return;
      if (catStateRef.current === 'WARNING' || catStateRef.current === 'SWIPE_IN') {
        sound.playCatScared();
        handleCatDefended();
      } else if (selectedRef.current) {
        setSelectedItemId(null);
        announce('고르기를 그만두었어요.');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCatDefended, announce]);

  // ---------------------------------------------------------------- result
  const sendResult = useCallback(async () => {
    if (!reports || teacherEndedRef.current || sendingRef.current !== 'idle') return;
    sendingRef.current = 'sending';
    setEndState('sending');
    const pausedNow = pausedAtRef.current !== null ? Date.now() - pausedAtRef.current : 0;
    const r = computeResult(
      clearedRef.current,
      runStageIdsRef.current,
      Date.now() - startedAtRef.current - pausedMsRef.current - pausedNow,
    );
    const outcome = await finish(r.score, r.maxScore, r.correct, r.total, r.durationMs, {
      onSent: () => {
        sendingRef.current = 'sent';
        setEndState('sent');
      },
      exitDelayMs: EXIT_DELAY_MS,
    });
    if (outcome === 'failed') {
      sendingRef.current = 'idle';
      setEndState(teacherEndedRef.current ? 'ended' : 'failed');
    } else if (outcome === 'unavailable') {
      sendingRef.current = 'idle';
      setEndState(null);
    }
  }, [reports]);

  const handleConfirmEnd = () => {
    setIsConfirmEndOpen(false);
    if (reports) {
      void sendResult();
    } else {
      setEndState('left');
      leave('quit');
    }
  };

  // ---------------------------------------------------------------- navigation
  const handleNextStage = () => {
    setEvaluation(null);
    const idx = stages.findIndex((s) => s.stage_id === currentStage.stage_id);
    if (idx >= 0 && idx < stages.length - 1) setCurrentStageId(stages[idx + 1].stage_id);
    else setIsStageSelectOpen(true);
  };

  const handleLoadCustomStage = (customStage: StageData) => {
    setCustomStages((prev) => [customStage, ...prev]);
    setCurrentStageId(customStage.stage_id);
    setViewMode('GAME');
  };

  const toggleMute = () => setIsMuted(sound.toggleMute());

  // ---------------------------------------------------------------- screens
  const liveRegion = (
    <div aria-live="polite" className="sr-only">
      {announcement}
    </div>
  );

  if (shell.status === 'booting') {
    return <div className="w-full h-screen flex items-center justify-center text-stone-200 text-xl font-bold">불러오는 중...</div>;
  }

  if (shell.status === 'failed') {
    // Inside a shell that did not answer: never the teacher screens, and say so.
    return (
      <>
        <div className="w-full h-screen bg-[#2D241E]" />
        <EndNotice state="offline" onRetry={startConnect} />
      </>
    );
  }

  if (!inShell && viewMode === 'DASHBOARD') {
    return (
      <>
        <TeacherDashboard
          stages={stages}
          onSelectStageAndPlay={(index) => {
            const stage = stages[index];
            if (stage) {
              setCurrentStageId(stage.stage_id);
              setViewMode('GAME');
            }
          }}
          onOpenTeacherBuilder={() => setIsTeacherCMSOpen(true)}
          isMuted={isMuted}
          onToggleMute={toggleMute}
        />
        <TeacherCMS isOpen={isTeacherCMSOpen} onClose={() => setIsTeacherCMSOpen(false)} onLoadCustomStage={handleLoadCustomStage} />
      </>
    );
  }

  const badge = inShell && mode !== 'play' ? (mode === 'preview' ? '미리보기 · 결과를 보내지 않아요' : '연습 · 결과를 보내지 않아요') : undefined;
  const notice: EndState | null = endState ?? (paused ? 'paused' : null);
  const confirmStats = computeResult(stageProgress, runStageIds, 0);

  return (
    <>
      <CanvasViewport>
        {(_scale, getCoords) => {
          getCoordsRef.current = getCoords;

          return (
            <div className="w-full h-full flex flex-col relative select-none">
              <TopHUD
                currentStage={currentStage}
                starsEarned={stageProgress[currentStage.stage_id] || 0}
                isMuted={isMuted}
                badge={badge}
                onOpenHint={() => setIsHintOpen(true)}
                onResetItems={() => resetStage(currentStage)}
                onToggleMute={toggleMute}
                onOpenStageSelect={() => setIsStageSelectOpen(true)}
                onOpenTeacherBuilder={inShell ? undefined : () => setIsTeacherCMSOpen(true)}
                onBackToDashboard={inShell ? undefined : () => setViewMode('DASHBOARD')}
                onFinishGame={inShell ? () => setIsConfirmEndOpen(true) : undefined}
                finishDisabled={endState !== null && endState !== 'failed'}
              />

              {/* Workbench (upper part) */}
              <div className="h-[460px] w-full relative px-12 border-b-2 border-[#D8CEBA]/70 bg-gradient-to-b from-[#FFFDF8] to-[#F3EDE2]">
                <div className="absolute inset-6 rounded-3xl border-2 border-dashed border-[#D8CEBA] pointer-events-none flex items-end justify-center pb-3">
                  <span className="text-xl font-black text-stone-600">작업대: 물건을 끌어서 알맞은 서랍에 넣어 보세요</span>
                </div>
              </div>

              {/* Drawer shelf (lower part) */}
              <div className="flex-1 w-full bg-[#E5DBC5] relative" />

              {/* Items first in the DOM (keyboard order: pick an item, then a drawer); drawn above the drawers. */}
              <div className="absolute inset-0 pointer-events-none z-20" role="group" aria-label="정리할 물건">
                {zOrder.map((itemId) => {
                  const s = itemsState[itemId];
                  const item = itemById.get(itemId);
                  if (!s || !item) return null;
                  const isDragging = draggingItemId === itemId;
                  const isSelected = selectedItemId === itemId;
                  const floating = item.hint_motion === 'gas_float' && !s.is_snapped && !isDragging;
                  const where = s.is_snapped && s.slot_id ? containerById.get(s.slot_id)?.label : null;

                  return (
                    <div
                      key={itemId}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSelected}
                      aria-label={where ? `${item.name}, ${where}에 있음` : item.name}
                      onPointerDown={(e) => handleItemPointerDown(e, itemId)}
                      onKeyDown={(e) => handleItemKeyDown(e, itemId)}
                      className={`absolute pointer-events-auto rounded-3xl outline-none focus-visible:ring-[6px] focus-visible:ring-sky-600 ${
                        isDragging ? 'cursor-grabbing drop-shadow-2xl' : 'cursor-grab drop-shadow-md'
                      } ${isSelected ? 'ring-[6px] ring-sky-500 bg-sky-100/50' : ''}`}
                      style={{
                        left: `${s.x}px`,
                        top: `${s.y}px`,
                        transform: `translate(-50%, -50%) rotate(${s.rotation}deg) scale(${isDragging || isSelected ? 1.1 : 1})`,
                        touchAction: 'none',
                        zIndex: isDragging ? 50 : undefined,
                      }}
                    >
                      {/* The float animation sits on an inner box so it never replaces the centring transform. */}
                      <div className={`flex flex-col items-center justify-center p-1 ${floating ? 'animate-float' : ''}`}>
                        <ItemGraphic item={item} />
                        <span
                          aria-hidden="true"
                          className="mt-2 max-w-[180px] text-center text-lg leading-tight font-black text-stone-900 bg-white/95 px-3 py-1 rounded-2xl border border-stone-200 shadow-sm pointer-events-none break-keep"
                        >
                          {item.name}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Drawers */}
              <div className="absolute inset-0 pointer-events-none z-10" role="group" aria-label="서랍">
                {currentStage.containers.map((container) => {
                  const isShaking = shakingSlotId === container.slot_id;
                  const filled = Object.values(itemsState).filter((s) => s.slot_id === container.slot_id).length;
                  const narrow = container.width < 260;
                  const used = new Set(
                    Object.values(itemsState)
                      .filter((s) => s.slot_id === container.slot_id)
                      .map((s) => s.slot_index),
                  );

                  return (
                    <div
                      key={container.slot_id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${container.label}${container.sub_label ? `, ${container.sub_label}` : ''}, ${container.capacity}칸 중 ${filled}칸 참`}
                      onClick={() => placeSelectedInto(container, false)}
                      onKeyDown={(e) => {
                        if (e.key !== 'Enter' && e.key !== ' ') return;
                        e.preventDefault();
                        if (!e.repeat) placeSelectedInto(container, true);
                      }}
                      className={`absolute pointer-events-auto rounded-3xl border-4 flex flex-col items-center justify-between p-4 shadow-2xl overflow-hidden outline-none focus-visible:ring-[6px] focus-visible:ring-sky-600 ${
                        isShaking ? 'animate-shake border-red-600 bg-red-50' : 'border-[#8B5A2B] bg-gradient-to-b from-[#EED9C4] to-[#DFCEB7]'
                      } ${selectedItemId ? 'cursor-pointer ring-4 ring-sky-300' : ''}`}
                      style={{
                        left: `${container.pos[0] - container.width / 2}px`,
                        top: `${container.pos[1] - container.height / 2}px`,
                        width: `${container.width}px`,
                        height: `${container.height}px`,
                      }}
                    >
                      <div
                        className={`w-full flex border-b-2 border-[#8B5A2B]/20 pb-2 ${
                          narrow ? 'flex-col items-center gap-1' : 'items-center justify-between gap-2'
                        }`}
                      >
                        <span className={`font-black text-stone-900 tracking-tight leading-tight ${narrow ? 'text-xl text-center' : 'text-2xl'}`}>
                          {container.label}
                        </span>
                        <span className="text-lg font-black text-stone-800 bg-white/80 px-3 py-0.5 rounded-full border border-stone-300 shrink-0" aria-hidden="true">
                          {filled} / {container.capacity}
                        </span>
                      </div>

                      <div className="flex-1 w-full flex items-center justify-center gap-6" aria-hidden="true">
                        {Array.from({ length: container.capacity }).map((_, i) => (
                          <div
                            key={i}
                            className={`w-20 h-20 rounded-2xl border-2 border-dashed flex items-center justify-center ${
                              used.has(i) ? 'border-transparent bg-amber-400/10' : 'border-stone-500/60 bg-stone-200/40'
                            }`}
                          >
                            {!used.has(i) && <span className="text-3xl text-stone-500 font-bold select-none">＋</span>}
                          </div>
                        ))}
                      </div>

                      {container.sub_label && (
                        <span className="text-base font-bold text-stone-700 leading-tight mt-1 text-center line-clamp-2 max-w-full" aria-hidden="true">
                          {container.sub_label}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {catEnabled && (
                <CatPawGimmick catState={catState} onPawStrike={handleCatPawStrike} onCatDefended={handleCatDefended} onAnimationEnd={handleCatGone} />
              )}
            </div>
          );
        }}
      </CanvasViewport>

      <HintModal isOpen={isHintOpen} stage={currentStage} onClose={() => setIsHintOpen(false)} />

      <StageSelectModal
        isOpen={isStageSelectOpen}
        stages={stages}
        currentStageId={currentStage.stage_id}
        stageProgress={stageProgress}
        onSelectStage={(id) => setCurrentStageId(id)}
        onClose={() => setIsStageSelectOpen(false)}
      />

      {!inShell && (
        <TeacherCMS isOpen={isTeacherCMSOpen} onClose={() => setIsTeacherCMSOpen(false)} onLoadCustomStage={handleLoadCustomStage} />
      )}

      <ConfirmEndModal
        isOpen={isConfirmEndOpen}
        sendsResult={reports}
        clearedCount={confirmStats.correct}
        totalStages={confirmStats.total}
        stars={confirmStats.score}
        onCancel={() => setIsConfirmEndOpen(false)}
        onConfirm={handleConfirmEnd}
      />

      {evaluation && (
        <ConceptCardModal
          evaluation={evaluation}
          stage={currentStage}
          canSend={reports}
          onNextStage={handleNextStage}
          onReplayStage={() => resetStage(currentStage)}
          onSendResult={() => {
            setEvaluation(null);
            void sendResult();
          }}
        />
      )}

      {liveRegion}
      <EndNotice state={notice} onRetry={() => void sendResult()} />
    </>
  );
};
