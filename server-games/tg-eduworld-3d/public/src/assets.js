(function(root, factory) {
  'use strict';
  // Server: the whole catalog and the pack's file list ship in the game package (data/).
  // Browser: no catalog at load time; the game server serves the small file list as src/asset-files.js
  // (window.EduAssetFiles). Teachers fetch catalog parts from the asset pack on demand, students get the
  // rows of the lesson they play from the game server.
  const node = typeof module === 'object' && module.exports;
  const catalog = node ? require('../../data/asset-catalog.json') : null;
  const files = node ? require('../../data/asset-pack.json') : root.EduAssetFiles;
  const api = factory(root,catalog,files);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EduAssets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function(root,bundledCatalog,packFiles) {
  'use strict';

  const REGISTRY = new Map();
  const HASH = /^[a-f0-9]{64}$/;
  const PACK = packFiles && typeof packFiles === 'object' ? packFiles : {id: 'eduworld-library', version: null, files: {}};
  const FILES = PACK.files && typeof PACK.files === 'object' ? PACK.files : {};
  // The one place that turns a model into an asset pack address: a content hash.
  // Library models carry their hash in the catalog row; built-in models (not in the catalog) are
  // looked up by their path in the pack's file list ('buildings/x.glb', 'interiors/y.glb').
  function fileHash(file) {
    const key = String(file || '').replace(/^assets\//, '');
    const entry = Object.prototype.hasOwnProperty.call(FILES, key) ? FILES[key] : null;
    return entry && HASH.test(entry.hash) ? entry.hash : null;
  }
  function builtinGlb(file) {
    const hash = fileHash(file);
    if (!hash) throw Error('ASSET_FILE_UNKNOWN:' + file);
    return { hash, unitSystem: 'EduWorld game units', metersPerGameUnit: null };
  }

  function freezeDeep(value) {
    if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
    for (const child of Object.values(value)) freezeDeep(child);
    return Object.freeze(value);
  }

  function register(spec) {
    if (!spec || typeof spec.id !== 'string' || !/^[a-z][a-z0-9:_-]{1,63}$/.test(spec.id)) throw Error('ASSET_SPEC_INVALID');
    const copy = JSON.parse(JSON.stringify(spec));
    const dimensions = copy.dimensions, collision = copy.collision;
    if (!Number.isInteger(copy.version) || copy.version < 1 || !['building', 'nature', 'prop', 'terrain'].includes(copy.category) ||
        !dimensions || !['width', 'depth', 'height'].every(key => Number.isFinite(dimensions[key]) && dimensions[key] > 0) ||
        copy.rotationAxis !== 'y' || !collision || collision.type !== 'box' ||
        !['width', 'depth', 'height'].every(key => Number.isFinite(collision[key]) && collision[key] > 0) ||
        !copy.anchor || !['x', 'y', 'z'].every(key => Number.isFinite(copy.anchor[key])) ||
        (copy.entrance !== null && (!copy.entrance || !Number.isFinite(copy.entrance.x) || !Number.isFinite(copy.entrance.z))) ||
        !copy.materials || typeof copy.materials.source !== 'string' || !Array.isArray(copy.materials.textures) ||
        !copy.package || typeof copy.package.path !== 'string' || !copy.license || typeof copy.license.author !== 'string' || typeof copy.license.license !== 'string') {
      throw Error('ASSET_SPEC_INVALID');
    }
    // package.path is only a label (where the model came from) and is never fetched. A model is
    // fetched by glb.hash (an asset pack content hash), so a spec can never name an address.
    const label = copy.package.path;
    if (label.startsWith('/') || label.includes('\\') || label.split('/').some(part => part === '.' || part === '..') || /^[a-z][a-z0-9+.-]*:/i.test(label)) throw Error('ASSET_PATH_INVALID');
    if (copy.glb && (typeof copy.glb.hash !== 'string' || !HASH.test(copy.glb.hash) || 'url' in copy.glb)) throw Error('ASSET_HASH_INVALID');
    if(copy.walkSurface){
      const w=copy.walkSurface,rect=r=>r&&['minX','maxX','minZ','maxZ'].every(k=>Number.isFinite(r[k])&&Math.abs(r[k])<500)&&r.minX<r.maxX&&r.minZ<r.maxZ;
      if(w.version!==1||typeof w.name!=='string'||!rect(w.deck)||!rect(w.stairs)||!rect(w.approach)||
        !Number.isFinite(w.deck.height)||w.deck.height<=0||w.deck.height>30||w.deck.height!==w.stairs.height||
        !Number.isInteger(w.stairs.steps)||w.stairs.steps<1||w.stairs.steps>100||!Array.isArray(w.obstacles)||w.obstacles.length>128||
        w.obstacles.some(o=>!['x','z','minY','maxY'].every(k=>Number.isFinite(o[k]))||o.minY>=o.maxY||!(Number.isFinite(o.radius)&&o.radius>0||Number.isFinite(o.width)&&o.width>0&&Number.isFinite(o.depth)&&o.depth>0)))throw Error('ASSET_WALK_SURFACE_INVALID');
    }
    REGISTRY.set(copy.id, freezeDeep(copy));
  }

  // Built-in legacy placeholder assets (backward compatibility preserved)
  register({
    id: 'builtin:tree',
    name: '기본 나무',
    version: 1,
    category: 'nature',
    legacyType: 'tree',
    dimensions: { width: 1.3, depth: 1.3, height: 2.8 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 0.6, depth: 0.6, height: 2.8 },
    entrance: null,
    materials: { source: 'builtin-procedural', license: 'Public Domain', textures: [] },
    package: { path: 'src/assets.js', format: 'blockout' },
    license: { author: 'EduWorld Project', license: 'CC0-1.0', notes: '절차적 기본 임시 수목' },
    preview: { color: '#497b50', icon: 'tree' }
  });

  register({
    id: 'builtin:building',
    name: '기본 건물',
    version: 1,
    category: 'building',
    legacyType: 'building',
    dimensions: { width: 4.5, depth: 4.5, height: 4.0 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 4.5, depth: 4.5, height: 4.0 },
    entrance: { x: 0, z: 2.25 },
    materials: { source: 'builtin-procedural', license: 'Public Domain', textures: [] },
    package: { path: 'src/assets.js', format: 'blockout' },
    license: { author: 'EduWorld Project', license: 'CC0-1.0', notes: '절차적 기본 임시 건물' },
    preview: { color: '#6f8c9b', icon: 'building' }
  });

  register({
    id: 'builtin:sign',
    name: '기본 표지',
    version: 1,
    category: 'prop',
    legacyType: 'sign',
    dimensions: { width: 1.6, depth: 0.25, height: 2.4 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 1.6, depth: 0.25, height: 2.4 },
    entrance: null,
    materials: { source: 'builtin-procedural', license: 'Public Domain', textures: [] },
    package: { path: 'src/assets.js', format: 'blockout' },
    license: { author: 'EduWorld Project', license: 'CC0-1.0', notes: '절차적 기본 임시 표지판' },
    preview: { color: '#c0a05c', icon: 'sign' }
  });

  // Stage 2: Verified blockout models with full dimension, collision, and entrance metadata
  register({
    id: 'blockout:community_center',
    name: '마을 회관 (블록아웃)',
    version: 1,
    category: 'building',
    legacyType: 'building',
    dimensions: { width: 6.0, depth: 6.0, height: 5.2 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 5.6, depth: 5.6, height: 5.0 },
    entrance: { x: 0, z: 2.9 },
    materials: {
      source: 'eduworld-blockout-library',
      license: 'CC-BY-4.0',
      textures: []
    },
    package: { path: 'src/assets.js', format: 'blockout' },
    license: {
      author: 'EduWorld 3D Modeling Team',
      license: 'CC-BY-4.0',
      notes: '공공시설 1단계 블록아웃 모델 (본관, 박공지붕 상단, 캐노피 현관, 출입구 기둥)'
    },
    preview: { color: '#8d9e96', roofColor: '#b86b53', icon: 'civic' }
  });

  register({
    id: 'blockout:clock_tower',
    name: '마을 시계탑 (블록아웃)',
    version: 1,
    category: 'prop',
    legacyType: 'building',
    dimensions: { width: 2.4, depth: 2.4, height: 7.2 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 2.2, depth: 2.2, height: 7.0 },
    entrance: { x: 0, z: 1.2 },
    materials: {
      source: 'eduworld-blockout-library',
      license: 'CC-BY-4.0',
      textures: []
    },
    package: { path: 'src/assets.js', format: 'blockout' },
    license: {
      author: 'EduWorld 3D Modeling Team',
      license: 'CC-BY-4.0',
      notes: '광장 랜드마크 1단계 블록아웃 모델 (받침대, 첨탑 몸체, 시계실, 첨탑 지붕)'
    },
    preview: { color: '#a08e7a', roofColor: '#537482', icon: 'tower' }
  });

  // Packaged low-poly building GLBs. Their coordinates stay in EduWorld game units.
  const buildingModels = [
    { id: 'glb:bakery', name: '동네 베이커리 상점', file: 'ew3d-bld-com-bakery-001-v1.glb', width: 4.8, depth: 4.7, height: 5.0, color: '#b58256' },
    { id: 'glb:cottage', name: '정원 단독주택', file: 'ew3d-bld-res-cottage-001-v1.glb', width: 4.9, depth: 4.7, height: 4.4, color: '#91a886' },
    { id: 'glb:library', name: '동네 도서관', file: 'ew3d-bld-civ-library-001-v1.glb', width: 5.0, depth: 4.8, height: 5.2, color: '#d2c6a7' },
    { id: 'glb:library-neighborhood', name: '동네형 벽돌 도서관', file: 'ew3d-bld-civ-library-neighborhood-001-v1.glb', width: 5.8, depth: 5.8, height: 5.0, color: '#9d4838' },
    { id: 'glb:museum', name: '동네 박물관', file: 'ew3d-bld-civ-museum-001-v1.glb', width: 5.2, depth: 4.9, height: 5.4, color: '#a99bb2' },
    { id: 'glb:conservatory', name: '유리 보타니컬 온실', file: 'ew3d-bld-edu-conservatory-001-v1.glb', width: 5.1, depth: 4.8, height: 4.85, color: '#77947a' },
    { id: 'glb:firestation', name: '마을 소방서', file: 'ew3d-bld-civ-firestation-001-v1.glb', width: 5.2, depth: 4.9, height: 5.75, color: '#c95d49' },
    { id: 'glb:station', name: '마을 기차역', file: 'ew3d-bld-trn-station-001-v1.glb', width: 5.3, depth: 4.8, height: 5.35, color: '#bb8d48' },
    { id: 'glb:windmill', name: '네덜란드식 풍차 방앗간', file: 'ew3d-bld-ind-windmill-001-v1.glb', width: 5.1, depth: 4.7, height: 5.859, color: '#8f765b' },
    { id: 'glb:observatory', name: '언덕 천문대', file: 'ew3d-bld-sci-observatory-001-v1.glb', width: 5.1, depth: 4.8, height: 5.45, color: '#899db2' },
    { id: 'glb:hospital', name: '마을 종합병원', file: 'ew3d-bld-med-hospital-001-v1.glb', width: 5.2, depth: 4.9, height: 5.35, color: '#cdd8d4' }
  ];
  for (const model of buildingModels) {
    const url = 'assets/buildings/' + model.file;
    const glb = builtinGlb('buildings/' + model.file);
    register({
      id: model.id,
      name: model.name,
      version: 1,
      category: 'building',
      legacyType: 'building',
      dimensions: { width: model.width, depth: model.depth, height: model.height },
      anchor: { x: 0, y: 0, z: 0 },
      rotationAxis: 'y',
      collision: { type: 'box', width: model.width, depth: model.depth, height: model.height },
      entrance: { x: 0, z: model.depth / 2 },
      materials: { source: 'glb-pbr-material-slots', license: 'Internal project use', textures: [] },
      package: { path: url, format: 'glb', unitSystem: 'EduWorld game units', metersPerGameUnit: null },
      license: { author: 'EduWorld 3D Modeling Team', license: 'Internal project use', notes: 'Original low-poly model; no third-party mesh or image texture.' },
      preview: { color: model.color, icon: 'building' },
      glb
    });
  }

  register({
    id: 'glb:sea-arch',
    name: '해식아치',
    version: 1,
    category: 'terrain',
    legacyType: 'feature',
    dimensions: { width: 8.0, depth: 4.0, height: 7.0 },
    anchor: { x: 0, y: 0, z: 0 },
    rotationAxis: 'y',
    collision: { type: 'box', width: 8.0, depth: 4.0, height: 7.0 },
    entrance: { x: 0, z: 2.0 },
    materials: { source: 'glb-pbr-slot-and-linear-vertex-colors', license: 'Internal project use', textures: [] },
    package: { path: 'assets/terrain/ew3d-ter-coa-sea-arch-001-v1-1.glb', format: 'glb', unitSystem: 'EduWorld game units', metersPerGameUnit: null },
    license: { author: 'EduWorld 3D Modeling Team', license: 'Internal project use', notes: 'User-approved original low-poly coastal point model; no image texture.' },
    preview: { color: '#8b8277', icon: 'coast' },
    glb: builtinGlb('terrain/ew3d-ter-coa-sea-arch-001-v1-1.glb')
  });

  // People to talk with inside buildings (assets/eduworld-3d/npcs, made with Ara 3D Gen): rigged, with idle /
  // talk / wave clips (interior-view.js plays them). Only where the pack has the file (pack 2 on). Height: the
  // model's own (metres) times 1.45, so an adult stands taller than a student (about 2.3) and under the 3-unit walls.
  // Indoors only: the town draws models as still copies, where a rigged one would stand with its arms out.
  const NPC_SCALE = 1.45;
  // npc-list:begin (made by assets/eduworld-3d/npcs/tools/npc_list.mjs from roster.json; do not edit by hand)
  const npcs = [
    ["doctor","의사","의료·돌봄",1.86,"ew3d-npc-doctor-v1.glb",["의사"]],
    ["nurse","간호사","의료·돌봄",1.71,"ew3d-npc-nurse-v1.glb",["간호사"]],
    ["paramedic","구급대원","의료·돌봄",1.78,"ew3d-npc-paramedic-v2.glb",["응급구조사"]],
    ["chef","요리사","식음료·조리",2.01,"ew3d-npc-chef-v1.glb",["요리사"]],
    ["scientist","과학자","과학·디지털",1.69,"ew3d-npc-scientist-v1.glb",["실험실 연구원"]],
    ["police","경찰관","치안·교통·안전",1.97,"ew3d-npc-police-v1.glb",["순찰 경찰관"]],
    ["guard","경비원","치안·교통·안전",2.01,"ew3d-npc-guard-v1.glb",["시설 경비원"]],
    ["attendant","승무원·역무원","여행·교통",1.73,"ew3d-npc-attendant-v1.glb",["객실 승무원"]],
    ["photographer","사진가","미디어·기록",1.63,"ew3d-npc-photographer-v1.glb",["사진가"]],
    ["office-woman","회사원(여성)","공공 안내·행정",1.82,"ew3d-npc-office-woman-v1.glb",["학교 행정 직원"]],
    ["office-man","회사원(남성)","공공 안내·행정",1.91,"ew3d-npc-office-man-v2.glb",["민원 담당 공무원","직업 NPC"]],
    ["elder","어르신","주민·가족·생활 인물",1.68,"ew3d-npc-elder-v1.glb",["노년 산책 주민"]],
    ["teen","청소년","주민·가족·생활 인물",1.49,"ew3d-npc-teen-v1.glb",["청소년 동네 방문객","학생 캐릭터"]],
    ["teacher","교사","교사·교육 지도자",1.66,"ew3d-npc-teacher-v1.glb",["담임교사","교사·안내 성인"]],
    ["librarian","사서","학교 운영·지원",1.77,"ew3d-npc-librarian-v1.glb",["학교 사서"]],
    ["clerk","가게 점원","소매·생활 서비스",1.62,"ew3d-npc-clerk-v1.glb",["식료품점 점원"]],
    ["family-outing-visitor","가족 나들이 방문객","주민·가족·생활 인물",1.64,"ew3d-npc-family-outing-visitor-v1.glb",["가족 나들이 방문객"]],
    ["pet-walker","반려동물 산책 주민","주민·가족·생활 인물",1.78,"ew3d-npc-pet-walker-v1.glb",["반려동물 산책 주민"]],
    ["infant-caregiver","영유아 동반 보호자","주민·가족·생활 인물",1.65,"ew3d-npc-infant-caregiver-v1.glb",["영유아 동반 보호자"]],
    ["shopping-resident","장보기 주민","주민·가족·생활 인물",1.62,"ew3d-npc-shopping-resident-v1.glb",["장보기 주민"]],
    ["park-keeper","공원 관리원","환경·공공 관리",1.77,"ew3d-npc-park-keeper-v1.glb",["공원 관리원"]],
    ["weather-observer","기상 관측원","환경·공공 관리",1.64,"ew3d-npc-weather-observer-v1.glb",["기상 관측원"]],
    ["water-quality-technician","수질 검사원","환경·공공 관리",1.79,"ew3d-npc-water-quality-technician-v1.glb",["수질 검사원"]],
    ["wildlife-care-worker","야생동물 보호 관리원","환경·공공 관리",1.63,"ew3d-npc-wildlife-care-worker-v1.glb",["야생동물 보호 관리원"]],
    ["recycling-sorter","재활용 선별 작업자","환경·공공 관리",1.76,"ew3d-npc-recycling-sorter-v1.glb",["재활용 선별 작업자"]],
    ["street-cleaner","환경 미화원","환경·공공 관리",1.64,"ew3d-npc-street-cleaner-v1.glb",["환경 미화원"]],
    ["archive-worker","기록·아카이브 담당자","미디어·기록",1.76,"ew3d-npc-archive-worker-v1.glb",["기록·아카이브 담당자"]],
    ["stage-lighting-technician","무대 조명 기술자","미디어·기록",1.79,"ew3d-npc-stage-lighting-technician-v1.glb",["무대 조명 기술자"]],
    ["field-reporter","방송 기자","미디어·기록",1.67,"ew3d-npc-field-reporter-v1.glb",["방송 기자"]],
    ["video-camera-operator","영상 촬영 기사","미디어·기록",1.78,"ew3d-npc-video-camera-operator-v1.glb",["영상 촬영 기사"]],
    ["sound-technician","음향 기술자","미디어·기록",1.65,"ew3d-npc-sound-technician-v1.glb",["음향 기술자"]],
    ["urban-search-rescuer","도시 탐색 구조 대원","소방·구조",1.79,"ew3d-npc-urban-search-rescuer-v1.glb",["도시 탐색 구조 대원"]],
    ["incident-coordinator","방재 상황 지휘 요원","소방·구조",1.64,"ew3d-npc-incident-coordinator-v1.glb",["방재 상황 지휘 요원"]],
    ["wildland-firefighter","산불 진화 대원","소방·구조",1.79,"ew3d-npc-wildland-firefighter-v1.glb",["산불 진화 대원"]],
    ["mountain-rescuer","산악 구조 대원","소방·구조",1.79,"ew3d-npc-mountain-rescuer-v1.glb",["산악 구조 대원"]],
    ["water-lifeguard","수상 인명구조원","소방·구조",1.63,"ew3d-npc-water-lifeguard-v1.glb",["수상 인명구조원"]],
    ["structural-firefighter","진압 소방관","소방·구조",1.79,"ew3d-npc-structural-firefighter-v1.glb",["진압 소방관"]],
    ["barista","바리스타","식음료·조리",1.78,"ew3d-npc-barista-v1.glb",["바리스타"]],
    ["market-food-vendor","시장 먹거리 판매원","식음료·조리",1.62,"ew3d-npc-market-food-vendor-v1.glb",["시장 먹거리 판매원"]],
    ["restaurant-server","식당 서빙 직원","식음료·조리",1.78,"ew3d-npc-restaurant-server-v1.glb",["식당 서빙 직원"]],
    ["food-inspector","식품 검수원","식음료·조리",1.64,"ew3d-npc-food-inspector-v1.glb",["식품 검수원"]],
    ["baker","제빵사","식음료·조리",1.92,"ew3d-npc-baker-v1.glb",["제빵사"]],
    ["construction-technician","건축 현장 기술자","건설·설비",1.79,"ew3d-npc-construction-technician-v1.glb",["건축 현장 기술자"]],
    ["road-worker","도로 시공 작업자","건설·설비",1.78,"ew3d-npc-road-worker-v1.glb",["도로 시공 작업자"]],
    ["painter","도장 작업자","건설·설비",1.65,"ew3d-npc-painter-v1.glb",["도장 작업자"]],
    ["carpenter","목공 작업자","건설·설비",1.76,"ew3d-npc-carpenter-v1.glb",["목공 작업자"]],
    ["plumber","배관 설비 작업자","건설·설비",1.77,"ew3d-npc-plumber-v1.glb",["배관 설비 작업자"]],
    ["electrician","전기 설비 작업자","건설·설비",1.65,"ew3d-npc-electrician-v1.glb",["전기 설비 작업자"]],
    ["tourist-guide","관광 안내원","공공 안내·행정",1.63,"ew3d-npc-tourist-guide-v1.glb",["관광 안내원"]],
    ["museum-docent","박물관 해설사","공공 안내·행정",1.62,"ew3d-npc-museum-docent-v1.glb",["박물관 해설사"]],
    ["postal-carrier","우편 집배원","공공 안내·행정",1.78,"ew3d-npc-postal-carrier-v1.glb",["우편 집배원"]],
    ["evacuation-guide","재난 대피 안내 요원","공공 안내·행정",1.65,"ew3d-npc-evacuation-guide-v1.glb",["재난 대피 안내 요원"]],
    ["event-staff","지역 행사 운영 요원","공공 안내·행정",1.79,"ew3d-npc-event-staff-v1.glb",["지역 행사 운영 요원"]],
    ["basketball-player","농구 선수","체육·스포츠",1.74,"ew3d-npc-basketball-player-v1.glb",["농구 선수"]],
    ["hiking-guide","등산 안내인","체육·스포츠",1.77,"ew3d-npc-hiking-guide-v1.glb",["등산 안내인"]],
    ["swimmer","수영 선수","체육·스포츠",1.56,"ew3d-npc-swimmer-v1.glb",["수영 선수"]],
    ["baseball-player","야구 선수","체육·스포츠",1.79,"ew3d-npc-baseball-player-v1.glb",["야구 선수"]],
    ["runner","육상 선수","체육·스포츠",1.64,"ew3d-npc-runner-v1.glb",["육상 선수"]],
    ["football-player","축구 선수","체육·스포츠",1.77,"ew3d-npc-football-player-v1.glb",["축구 선수"]],
    ["robotics-technician","로봇 공학 기술자","과학·디지털",1.77,"ew3d-npc-robotics-technician-v1.glb",["로봇 공학 기술자"]],
    ["software-developer","소프트웨어 개발자","과학·디지털",1.65,"ew3d-npc-software-developer-v1.glb",["소프트웨어 개발자"]],
    ["ecologist","야외 생태 조사원","과학·디지털",1.64,"ew3d-npc-ecologist-v1.glb",["야외 생태 조사원"]],
    ["astronomer","천문 관측 연구원","과학·디지털",1.74,"ew3d-npc-astronomer-v1.glb",["천문 관측 연구원"]],
    ["surveyor","측량·지도 제작자","과학·디지털",1.79,"ew3d-npc-surveyor-v1.glb",["측량·지도 제작자"]],
    ["fish-vendor","수산물 판매원","어업·해양",1.63,"ew3d-npc-fish-vendor-v1.glb",["수산물 판매원"]],
    ["aquaculture-worker","양식장 관리인","어업·해양",1.77,"ew3d-npc-aquaculture-worker-v1.glb",["양식장 관리인"]],
    ["coastal-fisher","연안 어업 종사자","어업·해양",1.76,"ew3d-npc-coastal-fisher-v1.glb",["연안 어업 종사자"]],
    ["commercial-diver","잠수 작업자","어업·해양",1.76,"ew3d-npc-commercial-diver-v1.glb",["잠수 작업자"]],
    ["port-worker","항만 작업자","어업·해양",1.78,"ew3d-npc-port-worker-v1.glb",["항만 작업자"]],
    ["marine-researcher","해양 조사원","어업·해양",1.65,"ew3d-npc-marine-researcher-v1.glb",["해양 조사원"]],
    ["high-school-learner","고등학생 학습자","학생·학습자",1.56,"ew3d-npc-high-school-learner-v1.glb",["고등학생 학습자"]],
    ["adult-learner","성인 학습자","학생·학습자",1.64,"ew3d-npc-adult-learner-v1.glb",["성인 학습자"]],
    ["middle-school-learner","중학생 학습자","학생·학습자",1.38,"ew3d-npc-middle-school-learner-v1.glb",["중학생 학습자"]],
    ["upper-primary-learner","초등 고학년 학습자","학생·학습자",1.43,"ew3d-npc-upper-primary-learner-v1.glb",["초등 고학년 학습자"]],
    ["orchard-worker","과수원 작업자","농림·원예",1.77,"ew3d-npc-orchard-worker-v1.glb",["과수원 작업자"]],
    ["field-crop-farmer","논밭 농업인","농림·원예",1.63,"ew3d-npc-field-crop-farmer-v1.glb",["논밭 농업인"]],
    ["forestry-worker","산림 관리원","농림·원예",1.78,"ew3d-npc-forestry-worker-v1.glb",["산림 관리원"]],
    ["greenhouse-grower","시설 재배 관리인","농림·원예",1.64,"ew3d-npc-greenhouse-grower-v1.glb",["시설 재배 관리인"]],
    ["landscape-gardener","조경·정원 관리인","농림·원예",1.77,"ew3d-npc-landscape-gardener-v1.glb",["조경·정원 관리인"]],
    ["livestock-carer","축산 관리인","농림·원예",1.77,"ew3d-npc-livestock-carer-v1.glb",["축산 관리인"]],
    ["florist","꽃집 플로리스트","소매·생활 서비스",1.63,"ew3d-npc-florist-v1.glb",["꽃집 플로리스트"]],
    ["hairdresser","미용사","소매·생활 서비스",1.78,"ew3d-npc-hairdresser-v1.glb",["미용사"]],
    ["bookshop-clerk","서점 점원","소매·생활 서비스",1.64,"ew3d-npc-bookshop-clerk-v1.glb",["서점 점원"]],
    ["guestroom-attendant","숙박시설 객실 정리원","소매·생활 서비스",1.64,"ew3d-npc-guestroom-attendant-v1.glb",["숙박시설 객실 정리원"]],
    ["tailor","재봉사","소매·생활 서비스",1.77,"ew3d-npc-tailor-v1.glb",["재봉사"]],
    ["ceramic-artist","도예가","미술·공예",1.63,"ew3d-npc-ceramic-artist-v1.glb",["도예가"]],
    ["woodcraft-artist","목공 공예가","미술·공예",1.76,"ew3d-npc-woodcraft-artist-v1.glb",["목공 공예가"]],
    ["metal-jewellery-craftsperson","보석·금속 공예가","미술·공예",1.63,"ew3d-npc-metal-jewellery-craftsperson-v1.glb",["보석·금속 공예가"]],
    ["textile-craftsperson","섬유 공예가","미술·공예",1.64,"ew3d-npc-textile-craftsperson-v1.glb",["섬유 공예가"]],
    ["sculptor","조각가","미술·공예",1.78,"ew3d-npc-sculptor-v1.glb",["조각가"]],
    ["painter-artist","화가","미술·공예",1.66,"ew3d-npc-painter-artist-v1.glb",["화가"]],
    ["bus-driver","버스 운전기사","여행·교통",1.77,"ew3d-npc-bus-driver-v1.glb",["버스 운전기사"]],
    ["ship-captain","선박 선장","여행·교통",1.77,"ew3d-npc-ship-captain-v1.glb",["선박 선장"]],
    ["traveller","여행객","여행·교통",1.65,"ew3d-npc-traveller-v1.glb",["여행객"]],
    ["train-driver","철도 기관사","여행·교통",1.77,"ew3d-npc-train-driver-v1.glb",["철도 기관사"]],
    ["aircraft-pilot","항공기 조종사","여행·교통",1.77,"ew3d-npc-aircraft-pilot-v1.glb",["항공기 조종사"]],
    ["construction-traffic-marshal","공사 현장 교통 유도원","치안·교통·안전",1.78,"ew3d-npc-construction-traffic-marshal-v1.glb",["공사 현장 교통 유도원"]],
    ["traffic-police-officer","교통 경찰관","치안·교통·안전",1.78,"ew3d-npc-traffic-police-officer-v1.glb",["교통 경찰관"]],
    ["railway-safety-worker","철도 안전 요원","치안·교통·안전",1.79,"ew3d-npc-railway-safety-worker-v1.glb",["철도 안전 요원"]],
    ["school-safety-staff","학교 안전 지원 인력","치안·교통·안전",1.64,"ew3d-npc-school-safety-staff-v1.glb",["학교 안전 지원 인력"]],
    ["science-teacher","과학 교사","교사·교육 지도자",1.77,"ew3d-npc-science-teacher-v1.glb",["과학 교사"]],
    ["art-teacher","미술 교사","교사·교육 지도자",1.64,"ew3d-npc-art-teacher-v1.glb",["미술 교사"]],
    ["music-teacher","음악 교사","교사·교육 지도자",1.66,"ew3d-npc-music-teacher-v1.glb",["음악 교사"]],
    ["pe-teacher","체육 교사","교사·교육 지도자",1.77,"ew3d-npc-pe-teacher-v1.glb",["체육 교사"]],
    ["special-ed-teacher","특수교육 교사","교사·교육 지도자",1.64,"ew3d-npc-special-ed-teacher-v1.glb",["특수교육 교사"]],
    ["maintenance-mechanic","기계 정비사","제조·정비·물류",1.78,"ew3d-npc-maintenance-mechanic-v1.glb",["기계 정비사"]],
    ["parcel-sorter","물류 분류 작업자","제조·정비·물류",1.65,"ew3d-npc-parcel-sorter-v1.glb",["물류 분류 작업자"]],
    ["welder","용접 작업자","제조·정비·물류",1.76,"ew3d-npc-welder-v1.glb",["용접 작업자"]],
    ["car-mechanic","자동차 정비사","제조·정비·물류",1.78,"ew3d-npc-car-mechanic-v1.glb",["자동차 정비사"]],
    ["warehouse-controller","창고 관리원","제조·정비·물류",1.63,"ew3d-npc-warehouse-controller-v1.glb",["창고 관리원"]],
    ["parcel-courier","택배 배송원","제조·정비·물류",1.78,"ew3d-npc-parcel-courier-v1.glb",["택배 배송원"]],
    ["care-worker","돌봄 지원 인력","의료·돌봄",1.64,"ew3d-npc-care-worker-v1.glb",["돌봄 지원 인력"]],
    ["rehab-therapist","재활 치료사","의료·돌봄",1.64,"ew3d-npc-rehab-therapist-v1.glb",["재활 치료사"]],
    ["dental-worker","치과 진료 인력","의료·돌봄",1.78,"ew3d-npc-dental-worker-v1.glb",["치과 진료 인력"]],
    ["dancer","무용수","음악·공연",1.64,"ew3d-npc-dancer-v1.glb",["무용수"]],
    ["violin-player","바이올린 연주자","음악·공연",1.66,"ew3d-npc-violin-player-v1.glb",["바이올린 연주자"]],
    ["theatre-actor","연극 배우","음악·공연",1.76,"ew3d-npc-theatre-actor-v1.glb",["연극 배우"]],
    ["percussion-player","타악 연주자","음악·공연",1.77,"ew3d-npc-percussion-player-v1.glb",["타악 연주자"]],
    ["flute-player","플루트 연주자","음악·공연",1.65,"ew3d-npc-flute-player-v1.glb",["플루트 연주자"]],
    ["choir-singer","합창단원","음악·공연",1.63,"ew3d-npc-choir-singer-v1.glb",["합창단원"]],
    ["school-administrator","학교 관리자","학교 운영·지원",1.77,"ew3d-npc-school-administrator-v1.glb",["학교 관리자"]],
    ["school-cook","학교 급식 조리원","학교 운영·지원",1.79,"ew3d-npc-school-cook-v1.glb",["학교 급식 조리원"]],
    ["school-counsellor","학교 상담사","학교 운영·지원",1.63,"ew3d-npc-school-counsellor-v1.glb",["학교 상담사"]],
    ["school-facilities-worker","학교 시설 관리원","학교 운영·지원",1.77,"ew3d-npc-school-facilities-worker-v1.glb",["학교 시설 관리원"]]
  ];
  // npc-list:end
  // (each: id, name, field (the library's people groups), height in metres, file, the library roles it stands for:
  // the room editor lists it in their place)
  for (const [role, name, field, metres, file, roles] of npcs) {
    const path = 'characters/npcs/' + file;
    if (!fileHash(path)) continue;
    const height = Math.round(metres * NPC_SCALE * 100) / 100;
    register({
      id: 'npc:' + role,
      name,
      version: 1,
      category: 'prop',
      legacyType: 'prop',
      libraryGroup: '인물',
      subcategory: field,
      replaces: roles,
      indoorOnly: true,
      animated: true,
      dimensions: { width: 0.8, depth: 0.6, height },
      anchor: { x: 0, y: 0, z: 0 },
      rotationAxis: 'y',
      collision: { type: 'box', width: 0.7, depth: 0.5, height },
      entrance: null,
      materials: { source: 'glb-base-color-textures', license: 'CC0 1.0', textures: [] },
      package: { path: 'assets/eduworld-3d/npcs/' + file, format: 'glb', unitSystem: 'metres', metersPerGameUnit: 1 / NPC_SCALE },
      license: { author: 'Ara 3D Gen (MakeHuman assets) and CMU Graphics Lab Motion Capture Database', license: 'CC0 1.0 (body, clothes); CMU mocap terms (motion)',
        notes: 'Body, clothes, hair and skin: MakeHuman CC0. Motion: mocap.cs.cmu.edu (free to use in products, not to resell on its own; NSF EIA-0196217). Fitted for the game by assets/eduworld-3d/npcs/tools/npc_build.mjs.' },
      preview: { color: '#7d8fa6', icon: 'person' },
      searchText: [name, role, field, ...roles, '움직이는 대화 인물'].join(' '),
      modelScale: NPC_SCALE,
      glb: { ...builtinGlb(path), modelScale: NPC_SCALE }
    });
  }

  // Courtyard exterior used by the approved three-building entry pilot.
  register({
    "id": "glb:regional-hanok-004",
    "name": "도시형 한옥 · 출입 체험",
    "version": 1,
    "category": "building",
    "legacyType": "building",
    "dimensions": {
      "width": 5.3,
      "depth": 5.49,
      "height": 2.7883
    },
    "anchor": {
      "x": 0,
      "y": 0,
      "z": 0
    },
    "rotationAxis": "y",
    "collision": {
      "type": "box",
      "width": 5.3,
      "depth": 5.49,
      "height": 2.7883
    },
    "entrance": {
      "x": 0,
      "z": 2.64
    },
    "materials": {
      "source": "linear-vertex-colors-pbr",
      "textures": []
    },
    "package": {
      "path": "assets/library/buildings/regional-housing-62/01-hanok/ew3d-bld-res-hanok-004-v1.glb",
      "format": "glb",
      "unitSystem": "EduWorld game units",
      "metersPerGameUnit": null
    },
    "license": {
      "author": "EduWorld Project",
      "license": "Internal project use",
      "notes": "Original procedural mesh; no external mesh or image texture."
    },
    "preview": {
      "color": "#DBC7A3",
      "icon": "building"
    },
    "glb": builtinGlb('library/buildings/regional-housing-62/01-hanok/ew3d-bld-res-hanok-004-v1.glb')
  });

  function get(id) {
    if (!REGISTRY.has(id)) registerBundled(id);
    return REGISTRY.get(id) || null;
  }

  function has(id) {
    if (!REGISTRY.has(id)) registerBundled(id);
    return REGISTRY.has(id);
  }

  function list() {
    registerBundled();
    return Array.from(REGISTRY.values());
  }

  function catalog() {
    registerBundled();
    const categories = { building: [], nature: [], prop: [] };
    for (const item of REGISTRY.values()) {
      const cat = categories[item.category] ? item.category : 'prop';
      categories[cat].push(item);
    }
    return categories;
  }

  let libraryLoaded=Boolean(Array.isArray(bundledCatalog?.assets));
  function registerLibrary(value){
    if(!value||value.schemaVersion!==1||!Array.isArray(value.assets)||value.assets.length>10000)throw Error('ASSET_CATALOG_INVALID');
    let registered=0;
    const fields=value.fields||[],items=value.assets.map(row=>Array.isArray(row)?Object.fromEntries(fields.map((field,index)=>[field,row[index]])):row);
    for(const item of items){
      if(!item||typeof item.id!=='string'||typeof item.name!=='string'||typeof (item.package?.path||item.path)!=='string')throw Error('ASSET_CATALOG_INVALID');
      if(REGISTRY.has(item.id))continue;
      register({id:item.id,name:item.name,version:1,category:item.category,legacyType:item.legacyType,
        libraryGroup:item.libraryGroup,subcategory:item.subcategory,englishName:item.englishName,sourceAssetId:item.assetId||item.sourceAssetId,interiorType:item.interiorType,walkSurface:item.walkSurface||null,
        dimensions:item.dimensions||{width:item.width,depth:item.depth,height:item.height},anchor:item.anchor||{x:0,y:0,z:0},rotationAxis:'y',
        collision:item.collision||{type:'box',width:item.collisionWidth||item.width,depth:item.collisionDepth||item.depth,height:item.height,blocking:item.blocking!==false},
        entrance:item.entrance||(Number.isFinite(item.entranceX)&&Number.isFinite(item.entranceZ)?{x:item.entranceX,z:item.entranceZ,normalX:item.entranceNormalX??0,normalZ:item.entranceNormalZ??1,source:item.entranceSource}:null),
        materials:item.materials||{source:'glb-pbr-vertex-color',license:item.license||'internal project use',textures:[]},
        package:item.package||{path:item.path,format:'glb',unitSystem:'EduWorld game units',metersPerGameUnit:null},
        license:item.license&&typeof item.license==='object'?item.license:{author:item.author||'EduWorld Project',license:item.license||'internal project use',notes:'기존 GLB 및 동봉 메타데이터 기준'},
        preview:item.preview||{color:'#84927d',icon:item.category},
        glb:{hash:item.hash,unitSystem:'EduWorld game units',metersPerGameUnit:null,modelScale:item.modelScale||1},modelScale:item.modelScale||1,bytes:item.bytes,
        collisionRecommendation:item.collisionRecommendation,searchText:[item.name,item.englishName,item.assetId,item.sourceAssetId,item.id,item.path,item.package?.path].filter(Boolean).join(' ')});
      registered++;
    }
    libraryLoaded=true;
    return{assetCount:value.assetCount||value.assets.length,registered,families:value.families||{}};
  }
  // Server: the bundled catalog (6031 rows) is registered row by row when a row is first asked for, and
  // all at once only when the whole list is wanted. Registering everything at start took about a second
  // of every game server start (the gateway gives a start 15 s; a busy machine came close).
  let bundledAll=!libraryLoaded;
  function registerBundled(id){
    if(bundledAll)return;
    if(id===undefined){registerLibrary(bundledCatalog);bundledAll=true;return;}
    if(typeof id!=='string')return;
    const row=bundledRow(id);if(row)registerLibrary({schemaVersion:1,fields:bundledCatalog.fields,assets:[row]});
  }

  // ---- Server only: the catalog rows of the models a lesson uses (students get these, not the catalog).
  let rowIndex=null;
  function bundledRow(id){
    if(!bundledCatalog)return null;
    if(!rowIndex){rowIndex=new Map();const at=bundledCatalog.fields.indexOf('id');for(const row of bundledCatalog.assets)rowIndex.set(Array.isArray(row)?row[at]:row.id,row);}
    return rowIndex.get(id)||null;
  }
  function rowsFor(assetIds){
    const out={schemaVersion:1,fields:bundledCatalog?bundledCatalog.fields:[],assets:[]};
    if(!bundledCatalog)return out;
    for(const id of new Set(assetIds)){const row=bundledRow(id);if(row)out.assets.push(row);}
    return out;
  }

  // ---- Browser: everything comes through window.ThinkgrowGame.assets (the launch page fetches it).
  const packSource=()=>{const g=root.ThinkgrowGame;return g&&typeof g==='object'&&g.assets&&typeof g.assets.load==='function'?g.assets:null;};
  let manifestPromise=null,packManifest=null;const groupLoads=new Map();
  // Teacher editor: the pack's table of contents (pack.json, a few KB). Catalog parts come later, per kind.
  function loadLibrary(){
    if(bundledCatalog)return Promise.resolve({assetCount:bundledCatalog.assetCount||bundledCatalog.assets.length,registered:0,families:bundledCatalog.families||{}});
    if(manifestPromise)return manifestPromise;
    const source=packSource();if(!source)return Promise.reject(Error('ASSET_PACK_UNAVAILABLE'));
    manifestPromise=Promise.resolve(source.manifest()).then(pack=>{
      const parts=pack&&pack.catalog&&Array.isArray(pack.catalog.parts)?pack.catalog.parts:null;
      if(!parts||!parts.every(part=>part&&typeof part.key==='string'&&HASH.test(part.hash)&&Number.isInteger(part.count)))throw Error('ASSET_CATALOG_INVALID');
      packManifest=pack;const families={};let assetCount=0;
      for(const part of parts){families[part.key]=part.count;assetCount+=part.count;}
      return {assetCount,registered:0,families};
    }).catch(error=>{manifestPromise=null;throw error;});
    return manifestPromise;
  }
  function libraryGroups(){
    if(bundledCatalog)return Object.entries(bundledCatalog.families||{}).map(([key,count])=>({key,count,loaded:true}));
    return packManifest?packManifest.catalog.parts.map(part=>({key:part.key,count:part.count,loaded:groupLoads.get(part.key)?.done===true})):[];
  }
  // One catalog part (one kind) from the pack, registered once. Failure leaves it unloaded so it can be tried again.
  function loadGroup(key){
    if(bundledCatalog)return Promise.resolve({registered:0});
    const known=groupLoads.get(key);if(known)return known.promise;
    const part=packManifest&&packManifest.catalog.parts.find(item=>item.key===key);
    if(!part)return Promise.reject(Error('ASSET_GROUP_UNKNOWN'));
    const source=packSource();if(!source)return Promise.reject(Error('ASSET_PACK_UNAVAILABLE'));
    const entry={done:false,promise:null};
    entry.promise=Promise.resolve(source.load({pack:PACK.id,hash:part.hash,kind:'json'})).then(buffer=>{
      const value=JSON.parse(new TextDecoder().decode(buffer));
      const result=registerLibrary({schemaVersion:1,fields:value.fields,assets:value.assets});entry.done=true;return result;
    }).catch(error=>{groupLoads.delete(key);throw error;});
    groupLoads.set(key,entry);return entry.promise;
  }
  // Rows the game server sent with a lesson (rowsFor above). Same checks as any catalog part.
  function registerRows(value){if(!value||!Array.isArray(value.assets)||!value.assets.length)return {registered:0};return registerLibrary({schemaVersion:1,fields:value.fields,assets:value.assets});}
  function modelHash(source){
    if(typeof source==='string')return fileHash(source);
    const hash=source&&source.glb&&source.glb.hash;return typeof hash==='string'&&HASH.test(hash)?hash:null;
  }
  // Every model the screens draw is fetched here: spec (catalog or built-in) or a pack file path -> hash -> bytes.
  function loadModel(source,options){
    const hash=modelHash(source);
    if(!hash)return Promise.reject(Error('ASSET_HASH_UNKNOWN'));
    if(!root.EduGLBLoader||typeof root.EduGLBLoader.loadHash!=='function')return Promise.reject(Error('GLB_LOADER_MISSING'));
    return root.EduGLBLoader.loadHash(hash,{...(options||{}),pack:PACK.id});
  }

  function validate(asset) {
    if (!asset || typeof asset !== 'object') throw Error('ASSET_INVALID');
    const assetId = asset.assetId || (asset.type ? 'builtin:' + asset.type : null);
    if (!assetId || !has(assetId)) throw Error('ASSET_UNKNOWN');
    const spec = get(assetId);
    if (!Number.isFinite(asset.x) || !Number.isFinite(asset.z)) throw Error('ASSET_PLACEMENT');
    const rotation = asset.rotation ?? 0;
    const scale = asset.scale ?? 1;
    if (!Number.isFinite(rotation) || !Number.isFinite(scale) || scale < 0.4 || scale > 2.5) {
      throw Error('ASSET_TRANSFORM');
    }
    return {
      id: asset.id,
      assetId,
      type: spec.legacyType,
      x: Math.round(asset.x * 100) / 100,
      z: Math.round(asset.z * 100) / 100,
      rotation: ((rotation % 360) + 360) % 360,
      scale
    };
  }

  return Object.freeze({
    get,
    has,
    list,
    catalog,
    register,
    loadLibrary,
    libraryLoaded:()=>libraryLoaded,
    libraryGroups,
    loadGroup,
    registerRows,
    rowsFor,
    fileHash,
    modelHash,
    loadModel,
    packId:()=>PACK.id,
    packVersion:()=>PACK.version,
    validate
  });
});
