export type Point = [number, number];

export interface CharacterState {
  id: 'nemoni' | 'semoni';
  name: string;
  color: {
    fill: string;
    stroke: string;
    inner: string;
    shadow: string;
    eye: string;
  };
  position: { x: number; y: number };
  rotation: number; // degrees 0-360
  polygon: Point[]; // local polygon coordinates (relative to center)
  initialPolygon: Point[];
  initialArea: number;
  currentArea: number;
  history: Point[][]; // for undo
  expression: 'idle' | 'happy' | 'snip' | 'surprised' | 'focused';
}

export interface FlyingPiece {
  id: string;
  polygon: Point[]; // world coordinates
  color: string;
  stroke: string;
  position: { x: number; y: number };
  velocity: { x: number; y: number };
  rotation: number;
  angularVelocity: number;
  opacity: number;
  life: number; // 0 to 1
}

export type BooleanOperation = 'difference_A_sub_B' | 'difference_B_sub_A' | 'intersection' | 'union';

export interface StageDefinition {
  id: string;
  worldId: number;
  worldName: string;
  title: string;
  grade: string; // e.g. "초등 3~4학년"
  curriculumTopic: string; // e.g. "평면도형의 이동, 삼각형과 사각형"
  concept: string; // e.g. "정사각형을 대각선으로 자르면 직각이등변삼각형이 됩니다."
  summaryCard: {
    title: string;
    description: string;
    mathFact: string;
  };
  type: 'silhouette' | 'fraction_scale';
  instruction: string;
  hint: string;
  nemoniStart: { x: number; y: number; rotation: number; shape?: 'square' | 'roundSquare' | 'circle' };
  semoniStart: { x: number; y: number; rotation: number; shape?: 'circle' | 'square' };
  targetSilhouette?: {
    polygon: Point[]; // world coordinates
    position: { x: number; y: number };
    rotation: number;
    label?: string;
  };
  fractionGoal?: {
    targetNumerator: number;
    targetDenominator: number;
    targetPercentage: number;
    tolerance: number; // e.g. 0.04 (4%)
    scalePosition: { x: number; y: number; width: number; height: number };
  };
  /** Fraction picture: the whole square drawn as a dashed outline split into rows x cols equal parts. */
  fractionWhole?: { x: number; y: number; size: number; rows: number; cols: number };
  symmetryGoal?: {
    type: 'line' | 'point';
    axisX?: number;
    axisY?: number;
    center?: { x: number; y: number };
  };
}

/** What the HUD shows about the current stage. Sent by the board whenever a shape moves or changes. */
export interface AreaData {
  nemoniRatio: number;
  semoniRatio: number;
  isSuccess: boolean;
  kind: 'silhouette' | 'fraction';
  /** Silhouette: share of the target covered (best of the two characters). */
  fill: number;
  /** Silhouette: area outside the target, as a share of the target. */
  overflow: number;
  /** Why the stage is not cleared yet. */
  reason: 'ok' | 'fill' | 'overflow' | 'shape' | 'ratio' | 'off-scale';
  /** Fraction: nemoni stands on the scale. */
  onScale: boolean;
}

export const EMPTY_AREA_DATA: AreaData = {
  nemoniRatio: 1,
  semoniRatio: 1,
  isSuccess: false,
  kind: 'silhouette',
  fill: 0,
  overflow: 0,
  reason: 'fill',
  onScale: false,
};
