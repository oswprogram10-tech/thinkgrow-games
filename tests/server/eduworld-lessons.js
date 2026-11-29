// Test lessons for eduworld-3d enterable buildings, shared by the node and the browser tests: the pilot map
// (three buildings with version 1 shared rooms) and a flat town whose buildings get version 2 rooms made
// for each of them (docs/plans/eduworld-3d-enterable-buildings-2026-11-22.md, step 1).
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { ROOT } from './helpers.js';

const require = createRequire(import.meta.url);
const GAME = join(ROOT, 'server-games', 'tg-eduworld-3d');
globalThis.window ??= globalThis;
const L = require(join(GAME, 'public', 'src', 'lessons.js'));
const S = require(join(GAME, 'public', 'src', 'spaces.js'));
const M = require(join(GAME, 'public', 'src', 'map.js'));
const catalog = require(join(GAME, 'data', 'asset-catalog.json'));
const reviewed = (lesson) => ({ ...lesson, curriculum: { ...lesson.curriculum, reviewed: true, standardCode: 'X' } });

/** The pilot map (the editor's "출입 체험 지도"), reviewed so a run can start from it. */
export const pilotLesson = () => reviewed(S.pilot(L.defaultLesson('english', 731204), L.validateDraft));

const catalogField = (row, key) => row[catalog.fields.indexOf(key)];
/** A flat town with one catalog building of each given use, each joined to the roads the way the editor does it. */
export function generatedLesson(types = ['library', 'shop', 'cafe', 'learning', 'clinic', 'culture', 'home', 'office', 'workshop', 'transport'], { large = false } = {}) {
  const base = L.defaultLesson('english', 731204);
  let lesson = L.validateDraft({ ...base, map: { ...M.defaults(), shape: 'rectangle', relief: 'flat', elevation: 0, terrain: 'standard' }, assets: [], features: [] });
  const spots = [];
  for (let z = -66; z <= 66; z += 12) for (let x = -66; x <= 66; x += 12) if (Math.hypot(x, z) >= 14) spots.push({ x, z });
  spots.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z) || a.z - b.z || a.x - b.x); // (nearest the start first, as the pilot map)
  for (const type of types) {
    // (large: a building whose floor is split into rooms, step 7 of the interior expansion)
    const fits = (r) => (large ? catalogField(r, 'collisionWidth') >= 9 && catalogField(r, 'collisionWidth') < 13 && catalogField(r, 'collisionDepth') >= 7.5 && catalogField(r, 'collisionDepth') < 11 : catalogField(r, 'collisionWidth') > 5 && catalogField(r, 'collisionWidth') < 7.5 && catalogField(r, 'collisionDepth') < 7);
    const row = catalog.assets.find((r) => catalogField(r, 'category') === 'building' && catalogField(r, 'interiorType') === type && fits(r));
    if (!row) continue;
    for (const { x, z } of spots) {
      const asset = { id: 'b-' + type, assetId: catalogField(row, 'id'), type: 'building', x, z, rotation: 0, scale: 1 };
      try {
        const next = L.validateDraft({ ...lesson, assets: [...lesson.assets, asset] });
        next.interiorsVersion = S.versionFor(next);
        const report = S.connectAll(next, L.worldFor(next), { instanceIds: [asset.id] });
        if (!report.connected.length) continue;
        lesson = L.validateDraft({ ...next, interiorsVersion: report.version, interiors: report.interiors });
        break;
      } catch { /* the next spot */ }
    }
  }
  return reviewed(lesson);
}

/** The lesson with a place moved into a joined building's room, at the first spot of its floor a student can walk to. */
export function withPlaceInside(lesson, placeId, buildingId) {
  const room = S.resolve(lesson, buildingId).profile;
  let spot = null;
  for (let z = -room.depth / 2 + 1; z < room.depth / 2 - 2 && !spot; z += 0.5) for (let x = -room.width / 2 + 1; x < room.width / 2 - 1 && !spot; x += 0.5) if (S.roomReach(room, { x, z })) spot = { x, z };
  return reviewed(L.validateDraft({ ...lesson, landmarks: lesson.landmarks.map((p) => (p.id === placeId ? { ...p, ...spot, space: 'interior:' + buildingId } : p)) }));
}
