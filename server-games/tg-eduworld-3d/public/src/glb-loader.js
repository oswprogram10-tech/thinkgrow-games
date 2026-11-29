(function(root) {
  'use strict';
  const T = root.THREE;
  const MAGIC = 0x46546c67;
  const JSON_CHUNK = 0x4e4f534a;
  const BIN_CHUNK = 0x004e4942;
  const TYPES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const COMPONENTS = {
    5120: { bytes: 1, read: 'getInt8', Type: Int8Array },
    5121: { bytes: 1, read: 'getUint8', Type: Uint8Array },
    5122: { bytes: 2, read: 'getInt16', Type: Int16Array },
    5123: { bytes: 2, read: 'getUint16', Type: Uint16Array },
    5125: { bytes: 4, read: 'getUint32', Type: Uint32Array },
    5126: { bytes: 4, read: 'getFloat32', Type: Float32Array }
  };

  function fail(code) { throw Error('GLB_' + code); }

  function chunks(buffer) {
    if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < 20) fail('HEADER');
    const data = new DataView(buffer);
    if (data.getUint32(0, true) !== MAGIC || data.getUint32(4, true) !== 2 || data.getUint32(8, true) !== buffer.byteLength) fail('HEADER');
    let offset = 12, json = null, binary = null;
    while (offset + 8 <= buffer.byteLength) {
      const length = data.getUint32(offset, true), type = data.getUint32(offset + 4, true);
      offset += 8;
      if (length > buffer.byteLength - offset) fail('CHUNK');
      if (type === JSON_CHUNK) json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, offset, length)).replace(/\u0000+\s*$/, '').trim());
      else if (type === BIN_CHUNK) binary = buffer.slice(offset, offset + length);
      offset += length;
    }
    if (!json || json.asset?.version !== '2.0' || !binary || !Array.isArray(json.buffers) || json.buffers.length !== 1 || json.buffers[0].uri) fail('UNSUPPORTED');
    return { json, binary };
  }

  function readAccessor(json, binary, index) {
    const accessor = json.accessors?.[index], view = accessor && json.bufferViews?.[accessor.bufferView];
    if (!accessor || !view || view.buffer !== 0 || accessor.sparse) fail('ACCESSOR');
    const component = COMPONENTS[accessor.componentType], width = TYPES[accessor.type];
    if (!component || !width || !Number.isInteger(accessor.count) || accessor.count < 0) fail('ACCESSOR');
    const packed = component.bytes * width, stride = view.byteStride || packed;
    if (stride < packed) fail('STRIDE');
    const start = (view.byteOffset || 0) + (accessor.byteOffset || 0), end = start + Math.max(0, accessor.count - 1) * stride + packed;
    if (start < 0 || end > binary.byteLength) fail('BOUNDS');
    const data = new DataView(binary), values = new Float32Array(accessor.count * width);
    const normalized = accessor.normalized === true;
    for (let i = 0; i < accessor.count; i++) for (let c = 0; c < width; c++) {
      let value = data[component.read](start + i * stride + c * component.bytes, true);
      if (normalized) {
        if (accessor.componentType === 5120) value = Math.max(value / 127, -1);
        else if (accessor.componentType === 5121) value /= 255;
        else if (accessor.componentType === 5122) value = Math.max(value / 32767, -1);
        else if (accessor.componentType === 5123) value /= 65535;
        else if (accessor.componentType === 5125) value /= 4294967295;
      }
      values[i * width + c] = value;
    }
    return { values, count: accessor.count, width, accessor };
  }

  function indexArray(json, binary, index) {
    const result = readAccessor(json, binary, index), component = COMPONENTS[result.accessor.componentType];
    return new component.Type(result.values);
  }

  // Textures: only the base colour texture is drawn (on TEXCOORD_0); normal, metal/roughness, occlusion and emissive
  // textures are left out rather than refusing the model. The image is attached after parsing (withTextures below);
  // until then, or if it cannot be decoded, the material shows its base colour factor.
  function materialFor(definition, vertexColors, wanted) {
    const pbr = definition?.pbrMetallicRoughness || {}, factor = pbr.baseColorFactor || [1, 1, 1, 1];
    const color = new T.Color().setRGB(factor[0], factor[1], factor[2]);
    const alphaMode = definition?.alphaMode || 'OPAQUE';
    const params = {
      color,
      vertexColors,
      metalness: pbr.metallicFactor ?? 1,
      roughness: pbr.roughnessFactor ?? 1,
      opacity: factor[3] ?? 1,
      transparent: alphaMode === 'BLEND',
      alphaTest: alphaMode === 'MASK' ? (definition.alphaCutoff ?? .5) : 0,
      depthWrite: alphaMode !== 'BLEND',
      side: definition?.doubleSided ? T.DoubleSide : T.FrontSide
    };
    let material;
    if (definition?.extensions?.KHR_materials_unlit) material = new T.MeshBasicMaterial(params);
    else {
      if (definition?.emissiveFactor && !definition.emissiveTexture) params.emissive = new T.Color().setRGB(...definition.emissiveFactor);
      material = new T.MeshStandardMaterial(params);
    }
    const texture = pbr.baseColorTexture;
    if (texture && Number.isInteger(texture.index) && (texture.texCoord ?? 0) === 0 && wanted) wanted.push({ material, index: texture.index });
    return material;
  }

  function geometryFor(json, binary, primitive) {
    if ((primitive.mode ?? 4) !== 4 || primitive.attributes?.POSITION === undefined) fail('PRIMITIVE');
    const geometry = new T.BufferGeometry();
    for (const [source, target] of [['POSITION', 'position'], ['NORMAL', 'normal'], ['TEXCOORD_0', 'uv']]) {
      const index = primitive.attributes[source];
      if (index === undefined) continue;
      const attribute = readAccessor(json, binary, index);
      if (source === 'POSITION' && attribute.width !== 3) fail('POSITION');
      if (source === 'NORMAL' && attribute.width !== 3) fail('NORMAL');
      if (source === 'TEXCOORD_0' && attribute.width !== 2) fail('UV');
      geometry.setAttribute(target, new T.BufferAttribute(attribute.values, attribute.width));
    }
    // a skinned model's bones and their weights (four per point)
    let skinned = false;
    if (primitive.attributes.JOINTS_0 !== undefined && primitive.attributes.WEIGHTS_0 !== undefined) {
      const joints = readAccessor(json, binary, primitive.attributes.JOINTS_0), weights = readAccessor(json, binary, primitive.attributes.WEIGHTS_0);
      if (joints.width !== 4 || weights.width !== 4 || joints.count !== weights.count) fail('SKIN');
      geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(Uint16Array.from(joints.values), 4));
      geometry.setAttribute('skinWeight', new T.BufferAttribute(weights.values, 4));
      skinned = true;
    }
    let vertexColors = false;
    if (primitive.attributes.COLOR_0 !== undefined) {
      const color = readAccessor(json, binary, primitive.attributes.COLOR_0);
      if (color.width !== 3 && color.width !== 4) fail('COLOR');
      const rgb = color.width === 3 ? color.values : Float32Array.from({ length: color.count * 3 }, (_, i) => color.values[Math.floor(i / 3) * 4 + i % 3]);
      geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
      vertexColors = true;
    }
    if (primitive.indices !== undefined) geometry.setIndex(new T.BufferAttribute(indexArray(json, binary, primitive.indices), 1));
    // (a model without normals would be drawn black by lit materials: work them out from the triangles)
    if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return { geometry, vertexColors, skinned };
  }

  // Animations: each channel moves one node's position, turn or size, sampled at its times (linear or step; a cubic
  // spline keeps its middle values, its points). A track names its node by uuid, so names that repeat do not matter.
  const PATHS = { translation: ['position', 'VectorKeyframeTrack', 3], rotation: ['quaternion', 'QuaternionKeyframeTrack', 4], scale: ['scale', 'VectorKeyframeTrack', 3] };
  function animationsFor(json, binary, objects) {
    const clips = [];
    (json.animations || []).forEach((def, n) => {
      const tracks = [];
      for (const channel of def.channels || []) {
        const sampler = def.samplers?.[channel.sampler], target = channel.target || {}, path = PATHS[target.path], node = objects.get(target.node);
        if (!sampler || !path || !node) continue; // (morph weights, or a node not in the scene)
        const times = readAccessor(json, binary, sampler.input), output = readAccessor(json, binary, sampler.output);
        if (times.width !== 1 || output.width !== path[2]) fail('ANIMATION');
        let values = output.values;
        if (sampler.interpolation === 'CUBICSPLINE') {
          if (output.count !== times.count * 3) fail('ANIMATION');
          values = new Float32Array(times.count * path[2]);
          for (let i = 0; i < times.count; i++) values.set(output.values.subarray((i * 3 + 1) * path[2], (i * 3 + 2) * path[2]), i * path[2]);
        } else if (output.count !== times.count) fail('ANIMATION');
        const track = new T[path[1]](node.uuid + '.' + path[0], times.values, values);
        if (sampler.interpolation === 'STEP') track.setInterpolation(T.InterpolateDiscrete);
        tracks.push(track);
      }
      if (tracks.length) clips.push(new T.AnimationClip(def.name || 'animation-' + n, -1, tracks));
    });
    return clips;
  }

  /** A copy of a parsed scene to place again (a skinned one gets bones of its own; geometry and materials are shared).
   * Returns the copy and a map from the original's uuids to the copy's, for the animation tracks. */
  function cloneScene(source) {
    const copy = source.clone(true), uuids = new Map(), pairs = [];
    const walk = (a, b) => { uuids.set(a.uuid, b.uuid); pairs.push([a, b]); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); };
    walk(source, copy);
    const twin = new Map(pairs);
    for (const [a, b] of pairs) if (a.isSkinnedMesh) b.bind(new T.Skeleton(a.skeleton.bones.map((bone) => twin.get(bone)), a.skeleton.boneInverses), a.bindMatrix);
    return { scene: copy, uuids };
  }
  /** An animation clip retargeted to a copy made by cloneScene. */
  function cloneClip(clip, uuids) {
    const copy = clip.clone();
    for (const track of copy.tracks) { const dot = track.name.indexOf('.'), id = uuids.get(track.name.slice(0, dot)); if (id) track.name = id + track.name.slice(dot); }
    return copy;
  }

  function parse(buffer, wanted = null) {
    if (!T) fail('THREE_MISSING');
    const { json, binary } = chunks(buffer), meshes = [];
    for (const definition of json.meshes || []) {
      const primitives = [];
      for (const primitive of definition.primitives || []) {
        const built = geometryFor(json, binary, primitive), material = materialFor(json.materials?.[primitive.material], built.vertexColors, wanted);
        if (built.skinned) material.skinning = true; // (three r128 asks the material to bend by bones)
        primitives.push({ geometry: built.geometry, material, skinned: built.skinned });
      }
      meshes.push(primitives);
    }
    const sceneIndex = json.scene ?? 0, sceneDef = json.scenes?.[sceneIndex];
    if (!sceneDef) fail('SCENE');
    const scene = new T.Group(), parts = [], objects = new Map(), skinnedMeshes = [];
    const joints = new Set((json.skins || []).flatMap((skin) => Array.isArray(skin.joints) ? skin.joints : fail('SKIN')));
    const makeNode = (index, ancestors = new Set()) => {
      const def = json.nodes?.[index];
      if (!def || ancestors.has(index) || objects.has(index)) fail('NODE');
      const node = joints.has(index) ? new T.Bone() : new T.Group();
      objects.set(index, node);
      node.name = def.name || 'node-' + index;
      if(def.extras)node.userData.gltfExtras=JSON.parse(JSON.stringify(def.extras));
      if (def.matrix) {
        node.matrix.fromArray(def.matrix);
        node.matrix.decompose(node.position, node.quaternion, node.scale);
        node.matrixAutoUpdate = false;
      } else {
        if (def.translation) node.position.fromArray(def.translation);
        if (def.rotation) node.quaternion.fromArray(def.rotation);
        if (def.scale) node.scale.fromArray(def.scale);
      }
      if (def.mesh !== undefined) for (const part of meshes[def.mesh] || []) {
        const mesh = part.skinned && def.skin !== undefined ? new T.SkinnedMesh(part.geometry, part.material) : new T.Mesh(part.geometry, part.material);
        if (mesh.isSkinnedMesh) skinnedMeshes.push({ mesh, skin: def.skin });
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        node.add(mesh);
        parts.push(mesh);
      }
      const next = new Set(ancestors); next.add(index);
      for (const child of def.children || []) node.add(makeNode(child, next));
      return node;
    };
    for (const index of sceneDef.nodes || []) scene.add(makeNode(index));
    scene.updateMatrixWorld(true);
    // skins: each skinned mesh is bound to its bones as they stand now (the rest pose), with the file's inverse bind matrices
    for (const { mesh, skin: skinIndex } of skinnedMeshes) {
      const skin = json.skins?.[skinIndex];
      if (!skin) fail('SKIN');
      const bones = skin.joints.map((index) => objects.get(index));
      if (bones.some((bone) => !bone || !bone.isBone)) fail('SKIN');
      let inverses = null;
      if (skin.inverseBindMatrices !== undefined) {
        const read = readAccessor(json, binary, skin.inverseBindMatrices);
        if (read.width !== 16 || read.count !== bones.length) fail('SKIN');
        inverses = bones.map((_, i) => new T.Matrix4().fromArray(read.values, i * 16));
      }
      // (glTF ignores the skinned mesh's own node: its points are placed by the bones alone. three draws
      // modelMatrix * inverse(matrixWorld) * bones * bindMatrix * point, so the bind matrix is the identity; a mesh under
      // a scaled armature (an exporter's 0.01) would otherwise be drawn that much smaller. Its bounding sphere does not
      // follow the bones either: it is always drawn.)
      mesh.bind(new T.Skeleton(bones, inverses || undefined), new T.Matrix4());
      mesh.frustumCulled = false;
    }
    return { scene, meshes: parts, animations: animationsFor(json, binary, objects), extras: json.asset.extras || {}, byteLength: buffer.byteLength, json, binary };
  }

  const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  const WRAP = { 33071: 'ClampToEdgeWrapping', 33648: 'MirroredRepeatWrapping', 10497: 'RepeatWrapping' };
  const MAX_TEXTURES = 8, MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  // The largest side of a decoded texture (a 512px texture is about 1.3MB of GPU memory with mipmaps; the model
  // cache keeps at most 80 models). The light mode asks for 256.
  let textureSize = 512;

  /** Decode the base colour images a parsed model asked for and put them on its materials. Never throws. */
  async function withTextures(model, wanted) {
    const { json, binary } = model;
    delete model.json; delete model.binary;
    if (!wanted.length || typeof createImageBitmap !== 'function') return model;
    const made = new Map();
    const textureFor = async (index) => {
      if (made.has(index)) return made.get(index);
      if (made.size >= MAX_TEXTURES) return null;
      const job = (async () => {
        const def = json.textures?.[index], image = def && json.images?.[def.extensions?.EXT_texture_webp?.source ?? def.source];
        const view = image && json.bufferViews?.[image.bufferView];
        if (!view || view.buffer !== 0 || !IMAGE_TYPES.includes(image.mimeType)) return null;
        const start = view.byteOffset || 0, length = view.byteLength;
        if (!Number.isInteger(length) || length <= 0 || length > MAX_IMAGE_BYTES || start + length > binary.byteLength) return null;
        const blob = new Blob([new Uint8Array(binary, start, length)], { type: image.mimeType });
        const probe = await createImageBitmap(blob);
        const scale = Math.min(1, textureSize / Math.max(probe.width, probe.height));
        let bitmap = probe;
        if (scale < 1) { bitmap = await createImageBitmap(probe, { resizeWidth: Math.max(1, Math.round(probe.width * scale)), resizeHeight: Math.max(1, Math.round(probe.height * scale)), resizeQuality: 'medium' }); probe.close(); }
        const texture = new T.Texture(bitmap);
        texture.flipY = false; // glTF images start at the top left
        if (T.SRGBColorSpace && 'colorSpace' in texture) texture.colorSpace = T.SRGBColorSpace; else if (T.sRGBEncoding !== undefined) texture.encoding = T.sRGBEncoding;
        const sampler = json.samplers?.[def.sampler] || {};
        texture.wrapS = T[WRAP[sampler.wrapS] || 'RepeatWrapping'];
        texture.wrapT = T[WRAP[sampler.wrapT] || 'RepeatWrapping'];
        texture.needsUpdate = true;
        texture.addEventListener('dispose', () => bitmap.close?.());
        return texture;
      })().catch((error) => { console.warn('EduWorld GLB texture skipped:', error && error.message); return null; });
      made.set(index, job);
      return job;
    };
    for (const { material, index } of wanted) {
      const texture = await textureFor(index);
      if (texture) { material.map = texture; material.needsUpdate = true; }
    }
    return model;
  }

  // Bytes come from the asset pack through the launch page (window.ThinkgrowGame.assets), by content
  // hash only. The page never builds a model address itself. A signal makes the wait abortable (the
  // download itself is the launch page's and is shared with other requests for the same hash).
  async function loadHash(hash, {signal, pack} = {}) {
    if (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)) fail('HASH');
    const source = root.ThinkgrowGame && root.ThinkgrowGame.assets;
    if (!source || typeof source.load !== 'function') fail('ASSETS_UNAVAILABLE');
    const aborted = () => { const error = Error('GLB_ABORTED'); error.name = 'AbortError'; return error; };
    if (signal && signal.aborted) throw aborted();
    const download = source.load({ ...(pack ? { pack } : {}), hash, kind: 'glb' });
    const buffer = signal ? await Promise.race([download, new Promise((_, reject) => signal.addEventListener('abort', () => reject(aborted()), { once: true }))]) : await download;
    const wanted = [];
    return withTextures(parse(buffer, wanted), wanted);
  }

  root.EduGLBLoader = Object.freeze({ loadHash, parse, withTextures, cloneScene, cloneClip, setTextureSize(size) { textureSize = size === 256 ? 256 : 512; } });
})(typeof globalThis !== 'undefined' ? globalThis : this);
