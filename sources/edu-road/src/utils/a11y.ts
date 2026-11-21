// Helpers for screen-reader text, pair numbers and text contrast.
import type { Building, TileType, ToolType, StageData } from '../types/game';

type Resources = StageData['initial_resources'];

// Korean particles chosen by the final consonant of the word.
function hasFinalConsonant(word: string): boolean {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}
export const objectParticle = (word: string) => (hasFinalConsonant(word) ? '을' : '를');
export const subjectParticle = (word: string) => (hasFinalConsonant(word) ? '이' : '가');

const COLOR_NAMES: Record<string, string> = {
  '#10B981': '초록',
  '#EF4444': '빨강',
  '#F59E0B': '노랑',
  '#3B82F6': '파랑',
  '#8B5CF6': '보라',
  '#06B6D4': '하늘색',
};

export interface PairInfo {
  num: number;
  colorName: string;
}

/**
 * Pair numbers in order of first appearance of category + colour. A hub shares the number of the
 * consumers of its category (it hands the goods on to them).
 */
export function pairNumbers(buildings: Building[]): Map<string, PairInfo> {
  const keys = new Map<string, number>();
  const out = new Map<string, PairInfo>();
  const keyOf = (b: Building) => `${b.category}|${b.color}`;
  for (const b of buildings) {
    if (b.type === 'hub') continue;
    const k = keyOf(b);
    if (!keys.has(k)) keys.set(k, keys.size + 1);
    out.set(b.id, { num: keys.get(k)!, colorName: COLOR_NAMES[b.color.toUpperCase()] ?? '' });
  }
  for (const b of buildings) {
    if (b.type !== 'hub') continue;
    const consumer = buildings.find((o) => o.type === 'consumer' && o.category === b.category);
    const info = consumer ? out.get(consumer.id) : undefined;
    if (info) out.set(b.id, info);
    else {
      const k = keyOf(b);
      if (!keys.has(k)) keys.set(k, keys.size + 1);
      out.set(b.id, { num: keys.get(k)!, colorName: COLOR_NAMES[b.color.toUpperCase()] ?? '' });
    }
  }
  return out;
}

// WCAG relative luminance and contrast ratio for #RRGGBB colours.
function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
/** White or near-black, whichever reads better on the given background. */
export function bestTextColor(bg: string): string {
  return contrastRatio('#FFFFFF', bg) >= contrastRatio('#0F172A', bg) ? '#FFFFFF' : '#0F172A';
}

/** The board summary: active buildings with their pair number and demand. */
export function boardSummary(buildings: Building[]): string {
  const pairs = pairNumbers(buildings);
  const parts = buildings
    .filter((b) => b.isActive)
    .map((b) => {
      const p = pairs.get(b.id);
      const pair = p ? `${p.colorName ? `${p.colorName} ` : ''}${p.num}번 짝` : '';
      const role = b.type === 'producer' ? '출발' : b.type === 'hub' ? '중간 공장' : '도착';
      const demand = b.type === 'producer' ? '' : `, 수요 ${b.demandCount}`;
      return `${b.name}(${role}, ${pair}${demand})`;
    });
  return parts.length > 0 ? parts.join('. ') + '.' : '아직 건물이 없어요.';
}

const TILE_NAMES: Record<TileType, string> = {
  empty: '빈 땅',
  water: '강',
  mountain: '산',
  road: '도로',
  bridge: '다리',
  tunnel: '터널',
  roundabout: '회전교차로',
  bus_lane: '버스차로',
};
export const tileName = (t: TileType) => TILE_NAMES[t];

const RESOURCE_OF: Partial<Record<TileType, keyof Resources>> = {
  road: 'road_tiles',
  bridge: 'bridges',
  tunnel: 'tunnels',
  roundabout: 'roundabouts',
  bus_lane: 'bus_lanes',
};

/** Describe the cursor tile for the live region. */
export function describeCell(x: number, y: number, tile: TileType | undefined, building: Building | undefined, hasLight: boolean): string {
  const what = building ? building.name : `${TILE_NAMES[tile ?? 'empty']}${hasLight ? ', 신호등 있음' : ''}`;
  return `왼쪽에서 ${x + 1}번째, 위에서 ${y + 1}번째 칸: ${what}`;
}

export interface ModifyInfo {
  changed: boolean;
  before?: TileType;
  hadLight?: boolean;
  after?: TileType;
  hasLight?: boolean;
  resources: Resources;
}

/** Short Korean result of one keyboard placement or erase. */
export function describePlacement(tool: ToolType, erase: boolean, onBuilding: boolean, m: ModifyInfo): string {
  const left = (n: string, v: number) => `남은 ${n} ${v}개`;
  if (onBuilding) return '여기에는 놓을 수 없어요';
  if (m.changed) {
    if (erase || tool === 'eraser') {
      const t = m.before ?? 'empty';
      const name = t === 'empty' || t === 'water' || t === 'mountain' ? '신호등' : tileName(t);
      const res = RESOURCE_OF[t];
      return `${name}${objectParticle(name)} 지웠어요${res ? `. ${left(name, m.resources[res])}` : ''}`;
    }
    if (m.after && m.after !== m.before) {
      const name = tileName(m.after);
      const res = RESOURCE_OF[m.after];
      return `${name}${objectParticle(name)} 놓았어요${res ? `. ${left(name, m.resources[res])}` : ''}`;
    }
    return `신호등을 놓았어요. ${left('신호등', m.resources.traffic_lights)}`;
  }
  if (erase || tool === 'eraser') return '지울 것이 없어요';
  // Nothing placed: say when the reason is a missing resource.
  const t = m.before;
  const lack = (name: string) => `${name}${subjectParticle(name)} 부족해요`;
  if ((tool === 'road' || tool === 'bridge' || tool === 'tunnel') && t) {
    if (t === 'empty' && tool === 'road' && m.resources.road_tiles <= 0) return lack('도로');
    if (t === 'water' && m.resources.bridges <= 0 && (tool === 'road' || tool === 'bridge')) return lack('다리');
    if (t === 'mountain' && m.resources.tunnels <= 0 && (tool === 'road' || tool === 'tunnel')) return lack('터널');
  }
  if (tool === 'roundabout' && (t === 'empty' || t === 'road') && m.resources.roundabouts <= 0) return lack('회전교차로');
  if (tool === 'bus_lane' && (t === 'empty' || t === 'road') && m.resources.bus_lanes <= 0) return lack('버스차로');
  if (tool === 'traffic_light' && (t === 'road' || t === 'bus_lane') && !m.hadLight && m.resources.traffic_lights <= 0) return lack('신호등');
  return '여기에는 놓을 수 없어요';
}
