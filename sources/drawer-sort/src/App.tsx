// src/App.tsx
// One responsive layout for every screen: a top bar, the workbench (items as cards), the drawers (a grid
// that wraps to the screen width) and a tool bar at the bottom. Items move by dragging, or by picking an
// item (tap, click, Enter) and then a drawer.
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { STAGES_DATA } from './data/stages';
import { StageData, PlacedItemState, CatActionState, EvaluationResult, ContainerSlotData, ItemData } from './types/game';
import { TopHUD, ToolBar } from './components/hud/TopHUD';
import { ItemTile } from './components/items/ItemTile';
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
import { initialItems, placeInContainer, unplace, isStageCleared, starsFor } from './board';
import { parseConfig } from './config';

const ALL_STAGE_IDS = STAGES_DATA.map((stage) => stage.stage_id);
// How long "result sent" stays on screen before the game leaves.
const EXIT_DELAY_MS = 1500;
const DEFAULT_CAT_SECONDS = 18;
const WRONG_IN_A_ROW_BEFORE_CAT = 3;
// A press that moves less than this (CSS px) is a tap: it picks the item instead of dragging it.
const TAP_SLOP = 8;
// Narrowest drawer column by the drawers' size (rem): the grid wraps when the screen is narrower.
const DRAWER_MIN_REM: Record<number, number> = { 1: 7, 2: 10.5, 3: 12 };

type Shell = ShellInfo | { status: 'booting' };

interface Drag {
  itemId: string;
  pointerId: number;
  startX: number;
  startY: number;
  offsetX: number;
  offsetY: number;
  width: number;
  compact: boolean;
  moved: boolean;
}

const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

function shuffled<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A shuffle that is never the same order as before (for two or more items). */
function scrambled(ids: string[]): string[] {
  if (ids.length < 2) return ids.slice();
  for (let k = 0; k < 10; k += 1) {
    const s = shuffled(ids);
    if (s.some((id, i) => id !== ids[i])) return s;
  }
  return ids.slice().reverse();
}

/** The drop zone under a point: a drawer's slot_id, 'tray', or null. */
function dropTargetAt(x: number, y: number): string | null {
  const el = document.elementFromPoint(x, y) as HTMLElement | null;
  return el?.closest<HTMLElement>('[data-drop]')?.dataset.drop ?? null;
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
  const [trayOrder, setTrayOrder] = useState<string[]>([]);
  const trayOrderRef = useRef(trayOrder);
  trayOrderRef.current = trayOrder;
  const [tilts, setTilts] = useState<Record<string, number>>({});
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [ghost, setGhost] = useState<{ itemId: string; x: number; y: number; width: number; compact: boolean } | null>(null);
  // After an item moves by a button press, keyboard focus follows it (its tile is a new element).
  const focusItemRef = useRef<string | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dropHover, setDropHover] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const selectedRef = useRef<string | null>(null);
  selectedRef.current = selectedItemId;
  const [shakingSlotId, setShakingSlotId] = useState<string | null>(null);
  const wrongDropsRef = useRef(0); // this attempt: decides ★1 or ★2
  const wrongInARowRef = useRef(0); // calls the cat
  const mainRef = useRef<HTMLElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const drawersRef = useRef<HTMLElement>(null);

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
      // The data lists items in answer order; the workbench must not.
      setTrayOrder(scrambled(stage.items.map((i) => i.item_id)));
      setTilts(Object.fromEntries(stage.items.map((i) => [i.item_id, (i.init_rotation ?? rand(-12, 12)) * 0.4])));
      dragRef.current = null;
      setDraggingItemId(null);
      setGhost(null);
      setDropHover(null);
      setSelectedItemId(null);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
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

  useEffect(
    () => () => {
      clearCatTimer();
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    },
    [],
  );

  // The paw mixes up the workbench: loose items change places and tilt. Nothing leaves a drawer.
  const handleCatPawStrike = () => {
    const state = itemsRef.current;
    const loose = trayOrderRef.current.filter((id) => !state[id]?.is_snapped && dragRef.current?.itemId !== id);
    if (loose.length > 1) {
      const mixed = scrambled(loose);
      setTrayOrder((prev) => {
        let k = 0;
        return prev.map((id) => (loose.includes(id) ? mixed[k++] : id));
      });
      setTilts((prev) => ({ ...prev, ...Object.fromEntries(loose.map((id) => [id, rand(-8, 8)])) }));
      sound.playReject();
      announce('고양이가 작업대를 흐트러뜨렸어요.');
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
    if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    shakeTimerRef.current = setTimeout(() => setShakingSlotId(null), 350);
    if (result.outcome === 'wrong') {
      wrongDropsRef.current += 1;
      wrongInARowRef.current += 1;
      announce(`${item.name}은 ${container.label}에 들어가지 않아요. 다시 생각해 보세요.`);
    } else {
      announce(`${container.label}은 자리가 다 찼어요.`);
    }
    if (itemsRef.current[itemId]?.is_snapped) setItems(unplace(itemsRef.current, itemId)); // back to the workbench
    if (wrongInARowRef.current >= WRONG_IN_A_ROW_BEFORE_CAT && catStateRef.current === 'IDLE' && !catBlockedRef.current) {
      wrongInARowRef.current = 0; // one cat per three wrong drops in a row, not one per drop after that
      startCat(800);
    }
  };

  const returnToTray = (itemId: string, keepFocus = false) => {
    const item = itemById.get(itemId);
    setSelectedItemId(null);
    if (!item || !itemsRef.current[itemId]?.is_snapped) return;
    setItems(unplace(itemsRef.current, itemId));
    if (keepFocus) focusItemRef.current = itemId;
    announce(`${item.name}을 작업대로 돌려놓았어요.`);
  };

  /** A drag ended over `target` (a drawer's slot_id, 'tray', or nothing: then the item stays where it was). */
  const dropOn = (itemId: string, target: string | null) => {
    if (!target) return;
    if (target === 'tray') {
      returnToTray(itemId);
      return;
    }
    const container = containerById.get(target);
    if (container) tryPlace(itemId, container);
  };

  const toggleSelect = (itemId: string) => {
    const item = itemById.get(itemId);
    const next = selectedRef.current === itemId ? null : itemId;
    setSelectedItemId(next);
    announce(next && item ? `${item.name}을 골랐어요. 넣을 서랍을 고르세요.` : '고르기를 그만두었어요.');
  };

  /** A tap on an item: pick it, or with another item picked and this one in a drawer, put the picked one there. */
  const tapItem = (itemId: string) => {
    const picked = selectedRef.current;
    const here = itemsRef.current[itemId];
    if (picked && picked !== itemId && here?.is_snapped && here.slot_id) {
      const container = containerById.get(here.slot_id);
      if (container) {
        tryPlace(picked, container);
        return;
      }
    }
    toggleSelect(itemId);
  };

  // Latest handlers for the window listeners below (they are added once per drag).
  const handlersRef = useRef({ dropOn, tapItem });
  handlersRef.current = { dropOn, tapItem };

  useEffect(() => {
    const id = focusItemRef.current;
    if (!id) return;
    focusItemRef.current = null;
    document.querySelector<HTMLElement>(`[role=button][data-item="${CSS.escape(id)}"]`)?.focus();
  });

  const handleItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    if (dragRef.current || blocked) return; // one finger at a time
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const item = itemById.get(itemId);
    if (!item) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    lastInteractionRef.current = Date.now();
    dragRef.current = {
      itemId,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
      compact: !!itemsRef.current[itemId]?.is_snapped,
      moved: false,
    };
    try {
      // Keep getting this pointer's events even outside the item (and outside the game frame).
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {
      /* not supported: the window listeners still work */
    }
    setDraggingItemId(itemId);
    triggerHintFeedback(item);
  };

  useEffect(() => {
    if (!draggingItemId) return undefined;
    let hover: string | null = null;
    let frame = 0;
    const pointer = { x: 0, y: 0 };

    // Near the top or bottom edge of a scrolling area, scroll it so far drawers can be reached.
    const autoScroll = () => {
      frame = 0;
      if (!dragRef.current?.moved) return;
      for (const el of [drawersRef.current, trayRef.current, mainRef.current]) {
        if (!el || el.scrollHeight <= el.clientHeight + 1) continue;
        const overflowY = getComputedStyle(el).overflowY;
        if (overflowY !== 'auto' && overflowY !== 'scroll') continue;
        const r = el.getBoundingClientRect();
        if (pointer.x < r.left || pointer.x > r.right) continue;
        const edge = Math.min(64, r.height / 4);
        const dy = pointer.y < r.top + edge ? -14 : pointer.y > r.bottom - edge ? 14 : 0;
        if (!dy) continue;
        const before = el.scrollTop;
        el.scrollTop += dy;
        if (el.scrollTop === before) return; // at the end: stop until the pointer moves again
        const target = dropTargetAt(pointer.x, pointer.y);
        if (target !== hover) {
          hover = target;
          setDropHover(target);
        }
        frame = requestAnimationFrame(autoScroll);
        return;
      }
    };

    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      lastInteractionRef.current = Date.now();
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < TAP_SLOP) return;
      d.moved = true;
      setGhost({ itemId: d.itemId, x: e.clientX - d.offsetX, y: e.clientY - d.offsetY, width: d.width, compact: d.compact });
      const target = dropTargetAt(e.clientX, e.clientY);
      if (target !== hover) {
        hover = target;
        setDropHover(target);
      }
      if (!frame) frame = requestAnimationFrame(autoScroll);
    };
    const finish = (d: Drag, released: boolean, x: number, y: number) => {
      dragRef.current = null;
      setDraggingItemId(null);
      setGhost(null);
      setDropHover(null);
      // Paused or ended while the item was held: nothing happens.
      if (blockedRef.current) return;
      if (!d.moved) {
        if (released) handlersRef.current.tapItem(d.itemId);
        return;
      }
      if (released) handlersRef.current.dropOn(d.itemId, dropTargetAt(x, y));
    };
    const end = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      finish(d, e.type === 'pointerup', e.clientX, e.clientY);
    };
    // The window lost focus mid-drag (e.g. the button was let go outside the game frame): cancel.
    const lost = () => {
      if (dragRef.current) finish(dragRef.current, false, 0, 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('blur', lost);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('blur', lost);
    };
  }, [draggingItemId]);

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
    return <div className="w-full h-dvh flex items-center justify-center text-stone-200 text-xl font-bold">불러오는 중...</div>;
  }

  if (shell.status === 'failed') {
    // Inside a shell that did not answer: never the teacher screens, and say so.
    return (
      <>
        <div className="w-full h-dvh bg-[#2D241E]" />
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
  const loose = trayOrder.filter((id) => itemsState[id] && !itemsState[id].is_snapped && itemById.has(id));
  const selectedPlaced = selectedItemId && itemsState[selectedItemId]?.is_snapped ? selectedItemId : null;
  const maxCapacity = Math.min(3, Math.max(1, ...currentStage.containers.map((c) => c.capacity)));
  const ghostItem = ghost ? itemById.get(ghost.itemId) : undefined;

  const tile = (id: string, compact: boolean, placedIn: string | null) => {
    const item = itemById.get(id)!;
    return (
      <ItemTile
        key={id}
        item={item}
        placedIn={placedIn}
        compact={compact}
        selected={selectedItemId === id}
        lifted={draggingItemId === id && !!ghost}
        tilt={compact ? 0 : tilts[id] ?? 0}
        float={!compact && item.hint_motion === 'gas_float'}
        onPointerDown={(e) => handleItemPointerDown(e, id)}
        onKeyDown={(e) => handleItemKeyDown(e, id)}
      />
    );
  };

  return (
    <>
      <div className="h-dvh flex flex-col bg-[#F7F4EB] text-stone-900 select-none">
        <TopHUD
          currentStage={currentStage}
          starsEarned={stageProgress[currentStage.stage_id] || 0}
          onOpenStageSelect={() => setIsStageSelectOpen(true)}
          onBackToDashboard={inShell ? undefined : () => setViewMode('DASHBOARD')}
          onFinishGame={inShell ? () => setIsConfirmEndOpen(true) : undefined}
          finishDisabled={endState !== null && endState !== 'failed'}
        />

        <main ref={mainRef} className="flex-1 min-h-0 overflow-y-auto land:overflow-hidden">
          <div className="mx-auto w-full max-w-[110rem] p-3 sm:p-5 flex flex-col gap-3 sm:gap-5 land:flex-row land:h-full">
            {/* Workbench: the outer box holds the cat (it must not scroll away), the inner box scrolls */}
            <section
              data-drop="tray"
              aria-labelledby="tray-title"
              onClick={() => {
                if (blocked) return;
                if (selectedPlaced) returnToTray(selectedPlaced);
                else if (selectedItemId) setSelectedItemId(null);
              }}
              style={{ '--tray-w': currentStage.items.length >= 8 ? '58%' : '50%' } as React.CSSProperties}
              className={`relative overflow-hidden rounded-3xl border-2 border-dashed bg-gradient-to-b from-[#FFFDF8] to-[#F3EDE2] land:w-[var(--tray-w)] land:shrink-0 ${
                dropHover === 'tray' ? 'border-sky-500 ring-4 ring-sky-300' : 'border-[#D8CEBA]'
              }`}
            >
              <div ref={trayRef} className="p-3 sm:p-5 land:h-full land:overflow-y-auto">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h2 id="tray-title" className="text-lg sm:text-xl font-black text-stone-800 mr-auto">
                    작업대
                  </h2>
                  {badge && <span className="px-3 py-1 rounded-full text-sm sm:text-base font-black bg-sky-100 text-sky-900 border-2 border-sky-300">{badge}</span>}
                  {selectedPlaced && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        returnToTray(selectedPlaced, true);
                      }}
                      className="min-h-[44px] min-w-[44px] px-4 py-1.5 rounded-2xl bg-white border-2 border-sky-500 text-sky-900 font-bold text-base outline-none focus-visible:ring-4 focus-visible:ring-sky-600"
                    >
                      작업대로 돌려놓기
                    </button>
                  )}
                </div>
                <p className="text-base sm:text-lg text-stone-800 leading-snug mb-1">{currentStage.guide_question}</p>
                <p className="text-sm sm:text-base text-stone-600 mb-3">물건을 서랍으로 끌어 넣거나, 물건을 누른 다음 서랍을 누르세요.</p>

                <div role="group" aria-label="정리할 물건" className="flex flex-wrap justify-center items-end gap-x-2 gap-y-3 sm:gap-x-3 min-h-[6rem]">
                  {loose.map((id) => tile(id, false, null))}
                  {loose.length === 0 && <p className="self-center text-base text-stone-600">작업대가 비었어요.</p>}
                </div>
              </div>

              {catEnabled && (
                <CatPawGimmick catState={catState} onPawStrike={handleCatPawStrike} onCatDefended={handleCatDefended} onAnimationEnd={handleCatGone} />
              )}
            </section>

            {/* Drawers: a grid that wraps to the screen width */}
            <section
              ref={drawersRef}
              aria-label="서랍"
              className="grid gap-3 sm:gap-4 content-start land:flex-1 land:overflow-y-auto"
              style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${DRAWER_MIN_REM[maxCapacity]}rem), 1fr))` }}
            >
              {currentStage.containers.map((container) => {
                const inside = Object.values(itemsState)
                  .filter((s) => s.slot_id === container.slot_id)
                  .sort((a, b) => (a.slot_index ?? 0) - (b.slot_index ?? 0));
                const bySlot = new Map(inside.map((s) => [s.slot_index, s.item_id]));
                const shaking = shakingSlotId === container.slot_id;
                const hovered = dropHover === container.slot_id;
                return (
                  <div
                    key={container.slot_id}
                    data-drop={container.slot_id}
                    onClick={(e) => placeSelectedInto(container, e.detail === 0)}
                    className={`rounded-3xl border-4 p-2.5 sm:p-4 flex flex-col gap-2 shadow-lg ${selectedItemId ? 'cursor-pointer' : ''} ${
                      shaking
                        ? 'animate-shake border-red-600 bg-red-50'
                        : hovered
                          ? 'border-sky-500 ring-4 ring-sky-300 bg-gradient-to-b from-[#F3E6D6] to-[#E6D7C2]'
                          : 'border-[#8B5A2B] bg-gradient-to-b from-[#EED9C4] to-[#DFCEB7]'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label={`${container.label}${container.sub_label ? `, ${container.sub_label}` : ''}, ${container.capacity}칸 중 ${inside.length}칸 참`}
                      className="w-full flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-left rounded-xl border-b-2 border-[#8B5A2B]/20 pb-2 outline-none focus-visible:ring-4 focus-visible:ring-sky-600"
                    >
                      <span className="font-black text-lg sm:text-xl leading-tight text-stone-900">{container.label}</span>
                      <span aria-hidden="true" className="text-base font-black text-stone-800 bg-white/80 px-2.5 py-0.5 rounded-full border border-stone-300">
                        {inside.length} / {container.capacity}
                      </span>
                    </button>

                    <div className="flex flex-wrap items-end justify-center gap-2 min-h-[5rem]">
                      {Array.from({ length: container.capacity }).map((_, i) => {
                        const id = bySlot.get(i);
                        if (id && itemById.has(id)) return tile(id, true, container.label);
                        return (
                          <div
                            key={`empty-${i}`}
                            aria-hidden="true"
                            className="w-14 h-14 sm:w-16 sm:h-16 self-center rounded-2xl border-2 border-dashed border-stone-500/60 bg-stone-200/40 flex items-center justify-center"
                          >
                            <span className="text-2xl text-stone-500 font-bold">＋</span>
                          </div>
                        );
                      })}
                    </div>

                    {container.sub_label && (
                      <p aria-hidden="true" className="text-sm sm:text-base font-bold text-stone-700 text-center leading-snug">
                        {container.sub_label}
                      </p>
                    )}
                  </div>
                );
              })}
            </section>
          </div>
        </main>

        <ToolBar
          isMuted={isMuted}
          onOpenHint={() => setIsHintOpen(true)}
          onResetItems={() => resetStage(currentStage)}
          onToggleMute={toggleMute}
          onOpenTeacherBuilder={inShell ? undefined : () => setIsTeacherCMSOpen(true)}
        />
      </div>

      {ghost &&
        ghostItem &&
        createPortal(
          <div className="fixed z-[80] pointer-events-none scale-110" style={{ left: ghost.x, top: ghost.y, width: ghost.width }}>
            <ItemTile item={ghostItem} ghost compact={ghost.compact} />
          </div>,
          document.body,
        )}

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
