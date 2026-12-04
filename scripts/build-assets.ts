import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';

const ROOT = process.cwd();
const MODELS_DIR = path.join(ROOT, 'public', 'models');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const PRODUCTS_IMG_DIR = path.join(IMAGES_DIR, 'products');

fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(PRODUCTS_IMG_DIR, { recursive: true });

interface MeshSpec {
  name: string;
  geometry: THREE.BufferGeometry;
  color: [number, number, number, number];
  metallic: number;
  roughness: number;
}

/**
 * Create a smooth lofted shoe upper/collar shell along Z (heel=-1.05 to toe=+1.15)
 */
function createLoftedUpperGeometry(options: {
  collarHeight: number;
  toeWidth: number;
  heelWidth: number;
  archPinch: number;
  vampHeight: number;
}): THREE.BufferGeometry {
  const { collarHeight, toeWidth, heelWidth, archPinch, vampHeight } = options;
  const zSteps = 32;
  const uSteps = 28;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let zi = 0; zi <= zSteps; zi++) {
    const t = zi / zSteps; // 0 = heel, 1 = toe
    const z = -1.05 + t * 2.22;

    // Width profile along shoe length (asymmetrical medial/lateral subtle curve)
    let halfW: number;
    if (t < 0.25) {
      halfW = THREE.MathUtils.lerp(heelWidth * 0.72, heelWidth, Math.sin((t / 0.25) * (Math.PI / 2)));
    } else if (t < 0.5) {
      const k = (t - 0.25) / 0.25;
      halfW = THREE.MathUtils.lerp(heelWidth, heelWidth * archPinch, Math.sin(k * Math.PI));
    } else if (t < 0.78) {
      const k = (t - 0.5) / 0.28;
      halfW = THREE.MathUtils.lerp(heelWidth * 0.96, toeWidth, Math.sin(k * (Math.PI / 2)));
    } else {
      const k = (t - 0.78) / 0.22;
      halfW = toeWidth * Math.cos(k * (Math.PI / 2) * 0.94);
    }

    // Center X offset for natural anatomical last curve
    const xCenter = Math.sin(t * Math.PI) * 0.035 - (t > 0.65 ? (t - 0.65) * 0.09 : 0);

    // Top profile height along shoe length
    let topH: number;
    if (t < 0.14) {
      // Heel tab curve
      topH = THREE.MathUtils.lerp(collarHeight * 1.12, collarHeight, t / 0.14);
    } else if (t < 0.38) {
      // Ankle collar dip
      const k = (t - 0.14) / 0.24;
      topH = THREE.MathUtils.lerp(collarHeight, collarHeight * 0.72, Math.sin(k * Math.PI * 0.5));
    } else if (t < 0.62) {
      // Eyestay / lacing ridge
      const k = (t - 0.38) / 0.24;
      topH = THREE.MathUtils.lerp(collarHeight * 0.72, vampHeight, k);
    } else if (t < 0.85) {
      // Toebox slope
      const k = (t - 0.62) / 0.23;
      topH = THREE.MathUtils.lerp(vampHeight, 0.22, Math.pow(k, 0.85));
    } else {
      const k = (t - 0.85) / 0.15;
      topH = THREE.MathUtils.lerp(0.22, 0.07, k);
    }

    // Bottom sole interface rocker curve
    const baseRocker = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 1.8) * 0.11 : t < 0.12 ? Math.pow((0.12 - t) / 0.12, 1.8) * 0.04 : 0;
    const baseY = 0.05 + baseRocker;

    for (let ui = 0; ui <= uSteps; ui++) {
      const u = ui / uSteps; // 0 = bottom-right, 0.5 = top-center, 1 = bottom-left
      const angle = u * Math.PI; // 0 .. PI over arch
      const sideFactor = Math.cos(angle);
      const heightFactor = Math.sin(angle);

      // Pinch top opening in ankle/lacing zone to look sculpted
      const pinchTop = t > 0.12 && t < 0.68 ? 1 - 0.24 * Math.pow(heightFactor, 2) : 1 - 0.1 * Math.pow(heightFactor, 2);
      const x = xCenter + sideFactor * halfW * pinchTop;
      const y = baseY + Math.pow(heightFactor, 0.78) * (topH - baseY);

      positions.push(x, y, z);
    }
  }

  const rowLen = uSteps + 1;
  for (let zi = 0; zi < zSteps; zi++) {
    for (let ui = 0; ui < uSteps; ui++) {
      const a = zi * rowLen + ui;
      const b = a + 1;
      const c = (zi + 1) * rowLen + ui;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create sculpted sneaker midsole + outsole footprint using ExtrudeGeometry rotated horizontally
 */
function createSoleShapeGeometry(thickness: number, yOffset: number, scaleXZ: number, heelFlare: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -1.1);
  shape.bezierCurveTo(0.36 * scaleXZ, -1.1, 0.44 * heelFlare, -0.78, 0.39 * scaleXZ, -0.35);
  shape.bezierCurveTo(0.34 * scaleXZ, -0.05, 0.41 * scaleXZ, 0.35, 0.43 * scaleXZ, 0.68);
  shape.bezierCurveTo(0.42 * scaleXZ, 0.98, 0.24 * scaleXZ, 1.18, 0.02, 1.18);
  shape.bezierCurveTo(-0.22 * scaleXZ, 1.18, -0.4 * scaleXZ, 0.98, -0.42 * scaleXZ, 0.65);
  shape.bezierCurveTo(-0.4 * scaleXZ, 0.32, -0.31 * scaleXZ, -0.05, -0.37 * scaleXZ, -0.38);
  shape.bezierCurveTo(-0.42 * heelFlare, -0.78, -0.34 * scaleXZ, -1.1, 0, -1.1);

  const extrude = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 2,
    bevelSize: 0.035,
    bevelThickness: 0.03,
    curveSegments: 24,
  });

  // Rotate so shape's X stays X, shape's Y becomes Z, extrude depth becomes +Y
  extrude.rotateX(-Math.PI / 2);
  // Apply subtle toe-spring rocker to vertices
  const pos = extrude.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    const y = pos.getY(i);
    let rocker = 0;
    if (z > 0.55) {
      rocker = Math.pow((z - 0.55) / 0.65, 1.8) * 0.11;
    } else if (z < -0.78) {
      rocker = Math.pow((-0.78 - z) / 0.35, 1.6) * 0.035;
    }
    pos.setY(i, y + yOffset + rocker);
  }
  pos.needsUpdate = true;
  extrude.computeVertexNormals();
  return extrude;
}

/**
 * Create a curved 3-stripe bar hugging the side of the upper
 */
function createStripeBar(side: 1 | -1, index: number, collarHeight: number): THREE.BufferGeometry {
  const zBase = -0.24 + index * 0.16;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.38, 0.14, zBase - 0.06),
    new THREE.Vector3(side * 0.395, 0.32, zBase + 0.02),
    new THREE.Vector3(side * 0.33, Math.min(0.54, collarHeight * 0.72), zBase + 0.11),
  ]);
  const geo = new THREE.TubeGeometry(curve, 12, 0.028, 8, false);
  geo.scale(0.55, 1, 1.35);
  return geo;
}

/**
 * Build a complete sneaker mesh list for a given silhouette style
 */
function buildSneakerParts(variant: 'hero' | 'runner' | 'hightop' | 'court'): MeshSpec[] {
  const isDark = variant === 'runner' || variant === 'hightop';
  const collarHeight = variant === 'hightop' ? 0.96 : variant === 'court' ? 0.68 : 0.66;
  const soleThick = variant === 'runner' ? 0.22 : variant === 'court' ? 0.15 : 0.19;

  const upperColor: [number, number, number, number] =
    variant === 'hero'
      ? [0.94, 0.94, 0.93, 1]
      : variant === 'runner'
      ? [0.11, 0.11, 0.11, 1]
      : variant === 'hightop'
      ? [0.15, 0.15, 0.15, 1]
      : [0.96, 0.96, 0.96, 1];

  const stripeColor: [number, number, number, number] =
    isDark ? [0.94, 0.94, 0.94, 1] : [0.09, 0.09, 0.09, 1];

  const midsoleColor: [number, number, number, number] =
    variant === 'runner' ? [0.88, 0.88, 0.88, 1] : [0.96, 0.96, 0.95, 1];

  const parts: MeshSpec[] = [];

  // 1. Outsole rubber tread
  parts.push({
    name: 'Outsole',
    geometry: createSoleShapeGeometry(0.055, -0.22, 1.03, variant === 'runner' ? 1.12 : 1.04),
    color: [0.08, 0.08, 0.08, 1],
    metallic: 0.05,
    roughness: 0.88,
  });

  // 2. Sculpted Midsole
  parts.push({
    name: 'Midsole',
    geometry: createSoleShapeGeometry(soleThick, -0.16, 1.0, variant === 'runner' ? 1.1 : 1.02),
    color: midsoleColor,
    metallic: 0.04,
    roughness: 0.45,
  });

  // 3. Main Upper Shell
  const upperGeo = createLoftedUpperGeometry({
    collarHeight,
    toeWidth: variant === 'court' ? 0.39 : 0.37,
    heelWidth: 0.35,
    archPinch: 0.82,
    vampHeight: variant === 'hightop' ? 0.66 : 0.56,
  });
  upperGeo.translate(0, -0.05 + (soleThick - 0.17), 0);
  parts.push({
    name: 'UpperMesh',
    geometry: upperGeo,
    color: upperColor,
    metallic: 0.02,
    roughness: variant === 'court' ? 0.52 : 0.78,
  });

  // 4. Molded Heel Counter
  const heelGeo = new THREE.CylinderGeometry(0.32, 0.355, 0.28, 24, 1, false, Math.PI * 0.62, Math.PI * 0.76);
  heelGeo.translate(0, 0.16, -0.68);
  parts.push({
    name: 'HeelCounter',
    geometry: heelGeo,
    color: isDark ? [0.22, 0.22, 0.22, 1] : [0.85, 0.85, 0.84, 1],
    metallic: 0.15,
    roughness: 0.38,
  });

  // 5. Heel Pull Tab
  const pullCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, collarHeight - 0.1, -0.98),
    new THREE.Vector3(0, collarHeight + 0.07, -1.07),
    new THREE.Vector3(0, collarHeight + 0.12, -1.02),
    new THREE.Vector3(0, collarHeight - 0.04, -0.93),
  ]);
  parts.push({
    name: 'HeelPullTab',
    geometry: new THREE.TubeGeometry(pullCurve, 14, 0.022, 8, false),
    color: stripeColor,
    metallic: 0.08,
    roughness: 0.62,
  });

  // 6. Sculpted Tongue
  const tongueGeo = new THREE.BoxGeometry(0.28, 0.42, 0.055, 4, 8, 2);
  tongueGeo.rotateX(-0.56);
  tongueGeo.translate(0, collarHeight * 0.74, 0.06);
  parts.push({
    name: 'Tongue',
    geometry: tongueGeo,
    color: upperColor,
    metallic: 0.02,
    roughness: 0.72,
  });

  // 7. Signature Three Stripes (Lateral + Medial)
  for (const side of [1, -1] as const) {
    for (let i = 0; i < 3; i++) {
      parts.push({
        name: `Stripe_${side > 0 ? 'R' : 'L'}_${i + 1}`,
        geometry: createStripeBar(side, i, collarHeight),
        color: stripeColor,
        metallic: 0.18,
        roughness: 0.34,
      });
    }
  }

  // 8. Criss-Cross Laces
  for (let i = 0; i < 5; i++) {
    const z = 0.02 + i * 0.115;
    const y = 0.56 - i * 0.045;
    const w = 0.13 + i * 0.012;
    const laceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-w, y - 0.02, z),
      new THREE.Vector3(0, y + 0.028, z + 0.03),
      new THREE.Vector3(w, y - 0.02, z),
    ]);
    parts.push({
      name: `Lace_${i + 1}`,
      geometry: new THREE.TubeGeometry(laceCurve, 10, 0.015, 6, false),
      color: isDark ? [0.9, 0.9, 0.9, 1] : [0.16, 0.16, 0.16, 1],
      metallic: 0.02,
      roughness: 0.75,
    });
  }

  // 9. Dark Interior Footbed Cavity
  const cavityGeo = new THREE.CylinderGeometry(0.2, 0.18, 0.14, 18);
  cavityGeo.scale(0.82, 1, 1.7);
  cavityGeo.translate(0, collarHeight * 0.45, -0.45);
  parts.push({
    name: 'InteriorCavity',
    geometry: cavityGeo,
    color: [0.05, 0.05, 0.05, 1],
    metallic: 0.0,
    roughness: 0.95,
  });

  return parts;
}

/**
 * Serialize MeshSpec[] into a valid binary glTF 2.0 (.glb) file
 */
function exportMeshesToGLB(parts: MeshSpec[], outPath: string): void {
  const buffers: Buffer[] = [];
  const bufferViews: any[] = [];
  const accessors: any[] = [];
  const materials: any[] = [];
  const meshes: any[] = [];
  const nodes: any[] = [];

  let byteOffset = 0;

  const appendBuffer = (buf: Buffer, target: number) => {
    const pad = (4 - (buf.length % 4)) % 4;
    const padded = pad > 0 ? Buffer.concat([buf, Buffer.alloc(pad)]) : buf;
    const bvIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset,
      byteLength: buf.length,
      target,
    });
    buffers.push(padded);
    byteOffset += padded.length;
    return bvIndex;
  };

  parts.forEach((part, idx) => {
    const geo = part.geometry.index ? part.geometry : part.geometry;
    const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
    const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
    const idxAttr = geo.getIndex();

    const posArray = new Float32Array(posAttr.array.length);
    posArray.set(posAttr.array as Float32Array);

    const normArray = new Float32Array(normAttr.array.length);
    normArray.set(normAttr.array as Float32Array);

    // Compute min/max for POSITION accessor (required by glTF 2.0 spec)
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < posArray.length; i += 3) {
      const x = posArray[i], y = posArray[i + 1], z = posArray[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }

    const posBuf = Buffer.from(posArray.buffer, posArray.byteOffset, posArray.byteLength);
    const posView = appendBuffer(posBuf, 34962); // ARRAY_BUFFER
    const posAcc = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126, // FLOAT
      count: posAttr.count,
      type: 'VEC3',
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
    });

    const normBuf = Buffer.from(normArray.buffer, normArray.byteOffset, normArray.byteLength);
    const normView = appendBuffer(normBuf, 34962);
    const normAcc = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: normAttr.count,
      type: 'VEC3',
    });

    let idxAcc: number | undefined;
    if (idxAttr) {
      const idxArray = new Uint32Array(idxAttr.count);
      for (let i = 0; i < idxAttr.count; i++) idxArray[i] = idxAttr.getX(i);
      const idxBuf = Buffer.from(idxArray.buffer, idxArray.byteOffset, idxArray.byteLength);
      const idxView = appendBuffer(idxBuf, 34963); // ELEMENT_ARRAY_BUFFER
      idxAcc = accessors.length;
      accessors.push({
        bufferView: idxView,
        componentType: 5125, // UNSIGNED_INT
        count: idxAttr.count,
        type: 'SCALAR',
      });
    }

    materials.push({
      name: `${part.name}_Mat`,
      pbrMetallicRoughness: {
        baseColorFactor: part.color,
        metallicFactor: part.metallic,
        roughnessFactor: part.roughness,
      },
      doubleSided: true,
    });

    meshes.push({
      name: part.name,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
          },
          ...(idxAcc !== undefined ? { indices: idxAcc } : {}),
          material: idx,
        },
      ],
    });

    nodes.push({
      name: part.name,
      mesh: idx,
    });
  });

  const gltfJson = {
    asset: { version: '2.0', generator: 'StrideStudio-GLB-Builder' },
    scene: 0,
    scenes: [{ name: 'SneakerScene', nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: byteOffset }],
  };

  const jsonStr = JSON.stringify(gltfJson);
  const jsonBufRaw = Buffer.from(jsonStr, 'utf8');
  const jsonPad = (4 - (jsonBufRaw.length % 4)) % 4;
  const jsonBuf = jsonPad > 0 ? Buffer.concat([jsonBufRaw, Buffer.alloc(jsonPad, 0x20)]) : jsonBufRaw;
  const binBuf = Buffer.concat(buffers);

  const totalLength = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0); // 'glTF'
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLength, 8);

  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(jsonBuf.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4e4f534a, 4); // 'JSON'

  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuf.length, 0);
  binChunkHeader.writeUInt32LE(0x004e4942, 4); // 'BIN\0'

  const glb = Buffer.concat([header, jsonChunkHeader, jsonBuf, binChunkHeader, binBuf]);
  fs.writeFileSync(outPath, glb);
}

// Generate 4 GLB models
exportMeshesToGLB(buildSneakerParts('hero'), path.join(MODELS_DIR, 'hero-sneaker.glb'));
exportMeshesToGLB(buildSneakerParts('runner'), path.join(MODELS_DIR, 'runner-sneaker.glb'));
exportMeshesToGLB(buildSneakerParts('hightop'), path.join(MODELS_DIR, 'hightop-sneaker.glb'));
exportMeshesToGLB(buildSneakerParts('court'), path.join(MODELS_DIR, 'court-sneaker.glb'));

console.log('Generated 4 GLB 3D sneaker models in public/models/');

// Generate hero-shoe.webp from the user's attached PNG with crisp studio framing
const userRefPng = path.join(ROOT, 'public', 'assets', 'aistudio', 'image_55cfd6c3.png');
const heroWebp = path.join(IMAGES_DIR, 'hero-shoe.webp');
if (fs.existsSync(userRefPng)) {
  // Create a moody black-framed monochrome studio presentation of the user's sneaker for hero fallback
  execFileSync('ffmpeg', [
    '-y',
    '-i', userRefPng,
    '-vf', 'scale=1000:1000,format=rgba,vignette=PI/3.2,eq=contrast=1.12:saturation=0',
    '-c:v', 'libwebp',
    '-q:v', '90',
    heroWebp,
  ], { stdio: 'ignore' });
}

// Generate 52 distinct monochrome product sneaker WebP images
// Pure software RGBA renderer (no external dependencies) piped to ffmpeg libwebp
const W = 640;
const H = 480;

function drawStudioSneakerRGBA(index: number): Buffer {
  const buf = Buffer.alloc(W * H * 4);
  const style = index % 6; // 6 distinct silhouettes
  const darkUpper = index % 2 === 1;
  const bgVal = index === 1 ? 244 : index % 3 === 0 ? 240 : 246;
  const upperCol = darkUpper ? (index % 4 === 1 ? 22 : 42) : (index % 4 === 0 ? 250 : 232);
  const accentCol = darkUpper ? 245 : 18;
  const midsoleCol = index % 5 === 0 ? 32 : 248;
  const outsoleCol = index % 5 === 0 ? 225 : 20;
  const mirrorFlip = index % 4 === 2;
  const angleTilt = ((index % 5) - 2) * 0.035;

  // Fill studio gradient backdrop
  for (let y = 0; y < H; y++) {
    const v = y / H;
    const grad = Math.round(bgVal - v * 14);
    for (let x = 0; x < W; x++) {
      const dx = (x - W * 0.5) / (W * 0.6);
      const dy = (y - H * 0.48) / (H * 0.6);
      const vig = Math.max(0.86, 1 - (dx * dx + dy * dy) * 0.14);
      const c = Math.max(0, Math.min(255, Math.round(grad * vig)));
      const p = (y * W + x) * 4;
      buf[p] = c;
      buf[p + 1] = c;
      buf[p + 2] = c;
      buf[p + 3] = 255;
    }
  }

  const setPixelBlend = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    const px = mirrorFlip ? W - 1 - x : x;
    if (px < 0 || px >= W || y < 0 || y >= H || a <= 0) return;
    const idx = (y * W + px) * 4;
    const inv = 1 - a;
    buf[idx] = Math.round(buf[idx] * inv + r * a);
    buf[idx + 1] = Math.round(buf[idx + 1] * inv + g * a);
    buf[idx + 2] = Math.round(buf[idx + 2] * inv + b * a);
  };

  // Contact shadow ellipse beneath sole
  for (let y = 310; y < 385; y++) {
    for (let x = 95; x < 545; x++) {
      const nx = (x - 320) / 215;
      const ny = (y - 348) / 28;
      const d = nx * nx + ny * ny;
      if (d < 1) {
        const alpha = Math.pow(1 - d, 2.2) * 0.34;
        setPixelBlend(x, y, 0, 0, 0, alpha);
      }
    }
  }

  // Helper to evaluate sneaker profile at normalized x in [0, 1]
  const xStart = 115;
  const xEnd = 525;
  const collarBoost = style === 3 ? 52 : style === 2 ? 22 : 0; // High-top vs mid vs low
  const soleThick = style === 0 ? 44 : style === 4 ? 52 : 34;

  for (let x = xStart; x <= xEnd; x++) {
    const t = (x - xStart) / (xEnd - xStart); // 0 = heel, 1 = toe
    const tiltY = (t - 0.5) * angleTilt * 160;

    // Bottom sole Y (with heel bevel + toe spring)
    const toeSpring = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2) * 24 : 0;
    const heelBevel = t < 0.08 ? Math.pow((0.08 - t) / 0.08, 1.7) * 14 : 0;
    const yOutsole = 342 - toeSpring - heelBevel + tiltY;
    const yMidsoleTop = yOutsole - soleThick * (0.95 - 0.32 * Math.pow(t, 1.3));

    // Upper top profile Y
    let upperHeight: number;
    if (t < 0.08) {
      // Heel tab
      upperHeight = 135 + collarBoost - (t / 0.08) * 12;
    } else if (t < 0.32) {
      // Ankle collar dip
      const k = (t - 0.08) / 0.24;
      upperHeight = 123 + collarBoost - Math.sin(k * Math.PI) * (36 + collarBoost * 0.25);
    } else if (t < 0.56) {
      // Tongue / lacing ridge
      const k = (t - 0.32) / 0.24;
      upperHeight = 123 + collarBoost * 0.55 - k * (34 + collarBoost * 0.4);
    } else if (t < 0.86) {
      // Vamp to toebox slope
      const k = (t - 0.56) / 0.3;
      upperHeight = 89 - Math.pow(k, 0.85) * 52;
    } else {
      // Rounded toe tip
      const k = (t - 0.86) / 0.14;
      upperHeight = 37 * Math.sqrt(Math.max(0, 1 - k * k));
    }
    const yUpperTop = yMidsoleTop - upperHeight;

    // Draw Upper with studio directional lighting & knit/leather shading
    for (let y = Math.floor(yUpperTop); y <= Math.ceil(yMidsoleTop); y++) {
      const v = (y - yUpperTop) / Math.max(1, yMidsoleTop - yUpperTop);
      const shade = 1.0 - v * 0.14 + Math.sin(t * Math.PI) * 0.06;
      const tex = ((x + y) % 4 === 0 && style % 2 === 0) ? -4 : 0;
      let col = Math.max(8, Math.min(252, Math.round(upperCol * shade + tex)));

      // Molded heel counter panel
      if (t < 0.24 && v > 0.35) {
        col = darkUpper ? Math.min(255, col + 26) : Math.max(0, col - 24);
      }

      // Signature 3 angled stripes across midfoot (t in 0.28 .. 0.58)
      const stripeCoord = (t - 0.34) * 18 + (1 - v) * 3.8;
      for (let s = 0; s < 3; s++) {
        const dist = Math.abs(stripeCoord - s * 1.45);
        if (dist < 0.42 && v > 0.22 && v < 0.94) {
          col = accentCol;
        }
      }

      setPixelBlend(x, y, col, col, col, 1);
    }

    // Draw Laces along vamp ridge
    if (t >= 0.38 && t <= 0.68) {
      for (let l = 0; l < 4; l++) {
        const lx = 0.42 + l * 0.068;
        if (Math.abs(t - lx) < 0.015) {
          for (let dy = -6; dy <= 5; dy++) {
            setPixelBlend(x, Math.round(yUpperTop + dy), accentCol, accentCol, accentCol, 0.95);
          }
        }
      }
    }

    // Draw Midsole with sculpted sidewall ribs
    for (let y = Math.floor(yMidsoleTop); y <= Math.ceil(yOutsole - 7); y++) {
      const v = (y - yMidsoleTop) / Math.max(1, yOutsole - 7 - yMidsoleTop);
      const rib = (style === 0 || style === 4) && x % 9 < 2 && v > 0.2 && v < 0.85 ? -18 : 0;
      const mCol = Math.max(12, Math.min(252, Math.round(midsoleCol * (1 - v * 0.09) + rib)));
      setPixelBlend(x, y, mCol, mCol, mCol, 1);
    }

    // Draw Outsole
    for (let y = Math.floor(yOutsole - 7); y <= Math.ceil(yOutsole); y++) {
      setPixelBlend(x, y, outsoleCol, outsoleCol, outsoleCol, 1);
    }
  }

  // Heel pull loop
  for (let i = 0; i < 16; i++) {
    setPixelBlend(xStart - 4 + Math.floor(i * 0.3), Math.round(165 - collarBoost + i * 0.8), accentCol, accentCol, accentCol, 1);
    setPixelBlend(xStart - 3 + Math.floor(i * 0.3), Math.round(165 - collarBoost + i * 0.8), accentCol, accentCol, accentCol, 1);
  }

  return buf;
}

for (let i = 1; i <= 52; i++) {
  const num = String(i).padStart(2, '0');
  const outWebp = path.join(PRODUCTS_IMG_DIR, `shoe-${num}.webp`);
  if (i === 1 && fs.existsSync(userRefPng)) {
    execFileSync('ffmpeg', [
      '-y',
      '-i', userRefPng,
      '-vf', 'scale=640:480:force_original_aspect_ratio=decrease,pad=640:480:(ow-iw)/2:(oh-ih)/2:color=#F2F2F2,eq=saturation=0',
      '-c:v', 'libwebp',
      '-q:v', '88',
      outWebp,
    ], { stdio: 'ignore' });
    continue;
  }
  const rgba = drawStudioSneakerRGBA(i);
  execFileSync('ffmpeg', [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-i', 'pipe:0',
    '-c:v', 'libwebp',
    '-q:v', '85',
    outWebp,
  ], { input: rgba, stdio: ['pipe', 'ignore', 'ignore'] });
}

console.log('Generated hero-shoe.webp and 52 unique sneaker images in public/images/products/');
