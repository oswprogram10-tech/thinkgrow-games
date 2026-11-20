/** @type {import('../types/game').UpgradeCard[]} */
export const UPGRADE_CARDS_POOL = [
  {
    id: 'card_roads_plenty',
    title: '도로 더 받기',
    subtitle: '도로 +15',
    icon: '🛣️',
    description: '길을 더 놓을 수 있어요.',
    learningTip: '새 건물이 생기면 길이 더 필요해요.',
    reward: {
      road_tiles: 15,
    },
  },
  {
    id: 'card_roundabout_pack',
    title: '회전교차로',
    subtitle: '회전교차로 +1, 도로 +8',
    icon: '🔄',
    description: '차가 멈추지 않고 돌아서 가요.',
    learningTip: '차가 많이 모이는 교차로에 놓아 보세요.',
    reward: {
      roundabouts: 1,
      road_tiles: 8,
    },
  },
  {
    id: 'card_smart_traffic_light',
    title: '신호등',
    subtitle: '신호등 +2, 도로 +5',
    icon: '🚥',
    description: '신호등이 차를 번갈아 보내요.',
    learningTip: '차가 서로 만나는 교차로에 놓아 보세요.',
    reward: {
      traffic_lights: 2,
      road_tiles: 5,
    },
  },
  {
    id: 'card_bridge_engineer',
    title: '다리 놓기',
    subtitle: '다리 +2, 도로 +6',
    icon: '🌉',
    description: '강을 바로 건널 수 있어요.',
    learningTip: '강을 돌아가지 않으면 길이 짧아져요.',
    reward: {
      bridges: 2,
      road_tiles: 6,
    },
  },
  {
    id: 'card_mountain_tunnel',
    title: '산 터널',
    subtitle: '터널 +2, 도로 +6',
    icon: '🚇',
    description: '산을 뚫고 지름길을 내요.',
    learningTip: '산을 돌아가지 않으면 길이 짧아져요.',
    reward: {
      tunnels: 2,
      road_tiles: 6,
    },
  },
  {
    id: 'card_bus_rapid_transit',
    title: '버스 전용차로',
    subtitle: '버스 전용차로 +10, 도로 +8',
    icon: '🚌',
    description: '버스만 다니는 길이고 버스가 더 빨리 가요.',
    learningTip: '버스는 한 번에 4명까지 태워요.',
    reward: {
      bus_lanes: 10,
      road_tiles: 8,
    },
  },
];

/**
 * Whether a card is useful on a stage: bridge cards need river tiles, tunnel cards need mountain tiles,
 * bus lane cards need a bus (an eco_bus producer). Road, roundabout and traffic light cards always fit.
 * @param {import('../types/game').UpgradeCard} card
 * @param {import('../types/game').StageData} stage
 */
export function isCardRelevant(card, stage) {
  if (card.reward.bridges) return stage.river_tiles.length > 0;
  if (card.reward.tunnels) return stage.mountain_tiles.length > 0;
  if (card.reward.bus_lanes) return stage.spawn_rules.some((r) => r.type === 'producer' && r.category === 'eco_bus');
  return true;
}

/**
 * Pick `count` different cards that fit the stage (all cards when no stage is given),
 * using an unbiased Fisher-Yates shuffle driven by `rng`.
 * @param {number} [count] @param {() => number} [rng] @param {import('../types/game').StageData} [stage]
 */
export function getRandomUpgrades(count = 3, rng = Math.random, stage) {
  const pool = stage ? UPGRADE_CARDS_POOL.filter((card) => isCardRelevant(card, stage)) : [...UPGRADE_CARDS_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
