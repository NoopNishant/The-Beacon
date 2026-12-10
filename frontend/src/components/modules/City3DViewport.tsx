import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface CityTopicSlot {
  uniqueKey: string;
  name: string;
  docTitle: string;
  mastered: boolean;
}

interface City3DViewportProps {
  totalBuildings: number;
  floorsPerBuilding: number;
  topics: CityTopicSlot[];
  selectedTopicKey: string | null;
  onSelectTopic: (uniqueKey: string | null) => void;
  isNight: boolean;
  heightClass?: string;
}

const CITY_PALETTES = [
  { kind: 'tall_apartment' as const, symmetric: false, extraFloors: 4, wall: '#DC6F5B', cornice: '#6D9B74', roof: '#EAE0CC', awning: '#5F9368' },
  { kind: 'cafe' as const, symmetric: false, extraFloors: 0, wall: '#EED190', cornice: '#FAF2DF', roof: '#E28A78', awning: '#D47B68' },
  { kind: 'theater' as const, symmetric: false, extraFloors: 1, wall: '#6C739C', cornice: '#D9A05B', roof: '#4D5275', awning: '#C45C4E' },
  { kind: 'bank' as const, symmetric: true, extraFloors: 1, wall: '#E5B869', cornice: '#6C8E8D', roof: '#E8DEC7', awning: '#547877' },
  { kind: 'government' as const, symmetric: true, extraFloors: 1, wall: '#EFE7D4', cornice: '#8EB387', roof: '#DDD3BE', awning: '#C47347' },
  { kind: 'hospital' as const, symmetric: true, extraFloors: 2, wall: '#F7F3EA', cornice: '#79B8C4', roof: '#E3ECEF', awning: '#D65B4F' },
  { kind: 'market' as const, symmetric: false, extraFloors: 0, wall: '#B5CCA4', cornice: '#DC7C68', roof: '#EFE5D1', awning: '#D46E59' },
  { kind: 'gas_station' as const, symmetric: false, extraFloors: 0, wall: '#E8A496', cornice: '#F3D88E', roof: '#DCEAF0', awning: '#C47347' },
  { kind: 'tall_apartment_2' as const, symmetric: false, extraFloors: 5, wall: '#9CB8AE', cornice: '#E89B8B', roof: '#EAE0CC', awning: '#4D8E8C' },
  { kind: 'shop' as const, symmetric: false, extraFloors: 0, wall: '#E6DEC9', cornice: '#7BA9A8', roof: '#D4CCB8', awning: '#D9A05B' },
  { kind: 'sports_hall' as const, symmetric: true, extraFloors: 1, wall: '#D48C78', cornice: '#F3D88E', roof: '#6EA8A1', awning: '#5F9368' },
  { kind: 'tall_apartment_3' as const, symmetric: false, extraFloors: 3, wall: '#D9A87E', cornice: '#5F9368', roof: '#FAF2DF', awning: '#C47347' },
  { kind: 'mall' as const, symmetric: false, extraFloors: 0, wall: '#5F929C', cornice: '#E89B8B', roof: '#DCEAF0', awning: '#F3D88E' },
  { kind: 'l_tower' as const, symmetric: false, extraFloors: 3, wall: '#C78576', cornice: '#F3D88E', roof: '#EAE0CC', awning: '#79B8C4' },
  { kind: 'stepped_loft' as const, symmetric: false, extraFloors: 4, wall: '#89A89C', cornice: '#D9A05B', roof: '#FAF2DF', awning: '#DC6F5B' },
];

type LotRole = 'park' | 'stadium' | 'fountain_plaza' | 'building';

function hashNum(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function buildShuffledLotDeck(totalLots: number): { role: LotRole; paletteIdx: number }[] {
  const deck: { role: LotRole; paletteIdx: number }[] = [];
  for (let i = 0; i < totalLots; i++) {
    const r = hashNum(i * 41 + 17);
    if (r < 0.08) deck.push({ role: 'park', paletteIdx: 0 });
    else if (r < 0.14) deck.push({ role: 'fountain_plaza', paletteIdx: 0 });
    else if (r < 0.19) deck.push({ role: 'stadium', paletteIdx: 0 });
    else {
      const pIdx = Math.floor(hashNum(i * 59 + 29) * CITY_PALETTES.length);
      deck.push({ role: 'building', paletteIdx: pIdx });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(hashNum(i * 73 + 11) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  for (let i = 1; i < deck.length; i++) {
    if (
      deck[i].role === 'building' &&
      deck[i - 1].role === 'building' &&
      deck[i].paletteIdx === deck[i - 1].paletteIdx
    ) {
      deck[i].paletteIdx = (deck[i].paletteIdx + 3) % CITY_PALETTES.length;
    }
  }
  return deck;
}

/** Crisp 2-tone comic cel-shading gradient */
function createComicGradient(): THREE.DataTexture {
  const colors = new Uint8Array([
    155, 155, 155, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Hand-drawn comic brick & hatch doodle texture for building walls */
function createSketchHatchTexture(inkColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = inkColor;
  ctx.globalAlpha = 0.14;
  ctx.lineWidth = 1.5;

  // Sketchy brick / doodle lines
  for (let y = 16; y < 128; y += 24) {
    ctx.beginPath();
    ctx.moveTo(4, y);
    ctx.lineTo(52, y + 1);
    ctx.moveTo(70, y - 1);
    ctx.lineTo(120, y);
    ctx.stroke();
  }
  // Diagonal comic crosshatch strokes in corners
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(6 + i * 7, 108);
    ctx.lineTo(14 + i * 7, 122);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Hand-drawn comic window texture with cozy people silhouettes inside */
function createWindowSilhouetteTexture(variant: number, bgHex: string, inkHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 64, 80);

  // Dark silhouette of person(s) inside the lit window
  ctx.fillStyle = inkHex;
  if (variant === 0) {
    // Person reading at desk
    ctx.beginPath();
    ctx.arc(26, 36, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(14, 46, 24, 24);
    ctx.fillRect(36, 56, 16, 14); // desk/book
  } else if (variant === 1) {
    // Two people chatting
    ctx.beginPath();
    ctx.arc(21, 34, 8, 0, Math.PI * 2);
    ctx.arc(43, 37, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(12, 43, 18, 28);
    ctx.fillRect(34, 46, 18, 25);
  } else if (variant === 2) {
    // Person waving / looking out + cat on sill
    ctx.beginPath();
    ctx.arc(24, 34, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(14, 44, 20, 27);
    // Tiny cat silhouette
    ctx.beginPath();
    ctx.arc(49, 60, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(45, 64, 9, 10);
  } else {
    // Person standing + hanging lamp
    ctx.fillRect(31, 4, 2, 14);
    ctx.beginPath();
    ctx.arc(32, 20, 6, 0, Math.PI, true);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(34, 40, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(24, 49, 20, 24);
  }

  // Comic window pane crossbars
  ctx.strokeStyle = '#241E1B';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 60, 76);
  ctx.beginPath();
  ctx.moveTo(32, 2);
  ctx.lineTo(32, 78);
  ctx.moveTo(2, 40);
  ctx.lineTo(62, 40);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Hand-drawn comic speech bubble or doodle sprite */
function createDoodleSprite(symbol: string, bg: string, ink: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  // Speech bubble shape
  ctx.fillStyle = bg;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(14, 14, 68, 52, 16);
  ctx.fill();
  ctx.stroke();

  // Bubble tail
  ctx.beginPath();
  ctx.moveTo(36, 65);
  ctx.lineTo(28, 82);
  ctx.lineTo(50, 65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 48, 41);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(0.85, 0.85, 1);
  return sp;
}

/** Hand-drawn comic cloud doodle */
function createDoodleCloud(isNight: boolean): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isNight ? '#2B263B' : '#FAF6EE';
  ctx.strokeStyle = isNight ? '#120E0C' : '#241E1B';
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.arc(52, 54, 22, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(78, 38, 26, Math.PI, Math.PI * 1.9);
  ctx.arc(108, 52, 22, Math.PI * 1.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.9 });
  const sp = new THREE.Sprite(mat);
  sp.scale.set(5.2, 3.1, 1);
  return sp;
}

export const City3DViewport: React.FC<City3DViewportProps> = ({
  totalBuildings,
  floorsPerBuilding,
  topics,
  selectedTopicKey,
  onSelectTopic,
  isNight,
  heightClass = 'h-[560px]',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 560;

    const skyHex = isNight ? '#171324' : '#DCEAF0';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(skyHex);
    // Zero fog — crystal clear comic illustration across all draw distances

    const minLots = 132;
    const totalLots = Math.max(minLots, totalBuildings + 16);
    const cols = 12;
    const rows = Math.ceil(totalLots / cols);
    const blockSpacingX = 6.6;
    const blockSpacingZ = 6.6;
    const centerX = ((cols - 1) * blockSpacingX) / 2;
    const centerZ = ((rows - 1) * blockSpacingZ) / 2;
    const midY = (floorsPerBuilding * 1.4) / 2;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 420);
    camera.position.set(centerX + 24, 21 + floorsPerBuilding * 1.1, centerZ + 30);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(centerX, midY, centerZ);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.screenSpacePanning = false; // Pan smoothly along the city ground plane
    controls.panSpeed = 1.15;
    controls.minDistance = 8;
    controls.maxDistance = 115;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.update();

    const cityMinX = -4;
    const cityMaxX = cols * blockSpacingX + 2;
    const cityMinZ = -6;
    const cityMaxZ = rows * blockSpacingZ + 8;

    const gradient = createComicGradient();
    const hatchTex = createSketchHatchTexture(isNight ? '#0E0B09' : '#241E1B');
    const outlineColor = isNight ? 0x100c0a : 0x241e1b;
    const lineMat = new THREE.LineBasicMaterial({ color: outlineColor });

    // Cache geometries & toon materials for crisp comic outlines at 60fps
    const matCache = new Map<string, THREE.MeshToonMaterial>();
    const geoCache = new Map<string, THREE.BoxGeometry>();
    const edgeCache = new Map<string, THREE.EdgesGeometry>();

    const getToonMat = (hex: string, withHatch = false) => {
      const key = `${hex}_${withHatch ? 'h' : 'p'}`;
      let m = matCache.get(key);
      if (!m) {
        m = new THREE.MeshToonMaterial({
          color: hex,
          gradientMap: gradient,
          map: withHatch ? hatchTex : null,
        });
        matCache.set(key, m);
      }
      return m;
    };

    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      hex: string,
      withOutline = true,
      withHatch = false
    ): THREE.Mesh => {
      const gKey = `${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}`;
      let geo = geoCache.get(gKey);
      if (!geo) {
        geo = new THREE.BoxGeometry(w, h, d);
        geoCache.set(gKey, geo);
      }
      const mesh = new THREE.Mesh(geo, getToonMat(hex, withHatch));
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (withOutline) {
        let edges = edgeCache.get(gKey);
        if (!edges) {
          edges = new THREE.EdgesGeometry(geo);
          edgeCache.set(gKey, edges);
        }
        mesh.add(new THREE.LineSegments(edges, lineMat));
      }
      parent.add(mesh);
      return mesh;
    };

    // Lighting
    scene.add(
      new THREE.HemisphereLight(
        isNight ? 0x6270a4 : 0xfff8ea,
        isNight ? 0x241d19 : 0xc7bba6,
        isNight ? 0.8 : 1.0
      )
    );
    const dirLight = new THREE.DirectionalLight(
      isNight ? 0xaab8ff : 0xfff3d8,
      isNight ? 0.9 : 1.35
    );
    dirLight.position.set(centerX + 36, 54, centerZ + 28);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    scene.add(dirLight);

    if (isNight) {
      const warmGlow = new THREE.PointLight(0xffbe5c, 2.8, 90);
      warmGlow.position.set(centerX, 14, centerZ);
      scene.add(warmGlow);

      // Moon & Twinkling Night Stars
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 14, 10),
        new THREE.MeshBasicMaterial({ color: '#FCE8A6' })
      );
      moon.position.set(centerX - 24, 34, -22);
      scene.add(moon);

      const starGeo = new THREE.SphereGeometry(0.18, 6, 6);
      const starMat = new THREE.MeshBasicMaterial({ color: '#FFF4CC' });
      for (let st = 0; st < 65; st++) {
        const star = new THREE.Mesh(starGeo, starMat);
        star.position.set(
          -15 + hashNum(st * 11 + 3) * (cols * blockSpacingX + 24),
          22 + hashNum(st * 17 + 5) * 20,
          -25 + hashNum(st * 23 + 7) * (rows * blockSpacingZ + 24)
        );
        scene.add(star);
      }
    }

    // Connected Road Base (sits cleanly at y = -0.22..0.0; moonlit slate in night mode so roads stay visible)
    const roadW = cols * blockSpacingX + 12;
    const roadD = rows * blockSpacingZ + 14;
    addBox(scene, roadW, 0.24, roadD, centerX, -0.12, centerZ, isNight ? '#44404A' : '#B9B2A5', false);

    // Subtle avenue lane dashes so roads read clearly in both day & night
    const laneGeo = new THREE.PlaneGeometry(1.1, 0.14);
    const laneMat = new THREE.MeshBasicMaterial({
      color: isNight ? '#757080' : '#EAE3D5',
      side: THREE.DoubleSide,
    });
    for (let r = 0; r < rows - 1; r++) {
      const lz = r * blockSpacingZ + blockSpacingZ / 2;
      for (let lx = 0; lx < cols * blockSpacingX; lx += 3.2) {
        const dash = new THREE.Mesh(laneGeo, laneMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(lx, 0.015, lz);
        scene.add(dash);
      }
    }

    // Yellow diagonal intersection boxes
    const yellowBoxGeo = new THREE.PlaneGeometry(2.1, 2.1);
    const yellowBoxMat = new THREE.MeshBasicMaterial({
      color: isNight ? 0xb5954b : 0xf2cf66,
      side: THREE.DoubleSide,
    });
    for (let c = 0; c < cols - 1; c += 2) {
      for (let r = 0; r < rows - 1; r += 2) {
        const ix = c * blockSpacingX + blockSpacingX / 2;
        const iz = r * blockSpacingZ + blockSpacingZ / 2;
        const yb = new THREE.Mesh(yellowBoxGeo, yellowBoxMat);
        yb.rotation.x = -Math.PI / 2;
        yb.position.set(ix, 0.02, iz);
        scene.add(yb);
      }
    }

    // Water Body 1: Curved Winding Front River (no z-fighting, raised cleanly above bed)
    const riverZ = centerZ + roadD / 2 + 3.2;
    const waterMat = new THREE.MeshToonMaterial({
      color: isNight ? '#2B6478' : '#58B6CC',
      gradientMap: gradient,
    });
    const riverCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 0.06, riverZ + 0.8),
      new THREE.Vector3(centerX - 18, 0.06, riverZ - 0.9),
      new THREE.Vector3(centerX, 0.06, riverZ + 0.7),
      new THREE.Vector3(centerX + 18, 0.06, riverZ - 0.8),
      new THREE.Vector3(roadW + 6, 0.06, riverZ + 0.6),
    ]);
    const riverTube = new THREE.Mesh(
      new THREE.TubeGeometry(riverCurve, 32, 2.8, 6, false),
      waterMat
    );
    riverTube.scale.set(1, 0.08, 1);
    riverTube.position.y = 0.08;
    scene.add(riverTube);

    // Riverbank promenade
    addBox(scene, roadW + 16, 0.3, 0.8, centerX, 0.08, riverZ - 3.3, isNight ? '#3A312A' : '#E6DEC9', false);
    [centerX - 18, centerX - 2, centerX + 16].forEach((bx) => {
      addBox(scene, 2.6, 0.24, 6.8, bx, 0.42, riverZ, '#C47347');
      addBox(scene, 0.14, 0.4, 6.8, bx - 1.2, 0.68, riverZ, '#7A4F3A', false);
      addBox(scene, 0.14, 0.4, 6.8, bx + 1.2, 0.68, riverZ, '#7A4F3A', false);
    });

    // Water Body 2: Cross-City Canal (raised cleanly above road at y=0.05 with stone curbs)
    const canalZ = 4.5 * blockSpacingZ;
    addBox(scene, roadW + 10, 0.14, 2.5, centerX, 0.05, canalZ, isNight ? '#3A312A' : '#E6DEC9', false);
    const canalWater = new THREE.Mesh(
      new THREE.BoxGeometry(roadW + 10, 0.1, 1.9),
      waterMat
    );
    canalWater.position.set(centerX, 0.11, canalZ);
    scene.add(canalWater);
    [centerX - 14, centerX + 10].forEach((bx) => {
      addBox(scene, 2.2, 0.2, 2.9, bx, 0.28, canalZ, '#C47347', false);
    });

    // Streetlights along avenues, intersections, & riverfront promenade
    const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 1.85, 6);
    const armGeo = new THREE.BoxGeometry(0.45, 0.06, 0.06);
    const bulbGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const bulbMat = new THREE.MeshBasicMaterial({
      color: isNight ? '#FFE27A' : '#FAF2DF',
    });
    const coneGeo = new THREE.ConeGeometry(1.15, 1.9, 10, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#FFD466',
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const addStreetLight = (sx: number, sz: number, dirX = 1, withPointLight = false) => {
      const lg = new THREE.Group();
      lg.position.set(sx, 0, sz);
      const pole = new THREE.Mesh(poleGeo, getToonMat('#3E3732'));
      pole.position.y = 0.92;
      const arm = new THREE.Mesh(armGeo, getToonMat('#3E3732'));
      arm.position.set(0.18 * dirX, 1.82, 0);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(0.38 * dirX, 1.76, 0);
      lg.add(pole, arm, bulb);

      if (isNight) {
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(0.38 * dirX, 0.85, 0);
        lg.add(cone);
        if (withPointLight) {
          const pl = new THREE.PointLight(0xffcf6e, 1.6, 9);
          pl.position.set(0.38 * dirX, 1.6, 0);
          lg.add(pl);
        }
      }
      scene.add(lg);
    };

    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r += 2) {
        const lx = c * blockSpacingX + 2.35;
        const lz = r * blockSpacingZ + 2.35;
        const isHeroLamp = Math.abs(c - 5.5) <= 2.5 && Math.abs(r - 5) <= 2.5;
        addStreetLight(lx, lz, 1, isHeroLamp && (c + r) % 2 === 0);
      }
    }
    for (let rx = -2; rx <= cols * blockSpacingX - 2; rx += 6.6) {
      addStreetLight(rx, riverZ - 3.1, 1, false);
    }

    // Pastel Boats on the River
    const boats: { group: THREE.Group; speed: number }[] = [];
    [-16, 4, 20].forEach((startX, i) => {
      const boat = new THREE.Group();
      addBox(boat, 1.5, 0.28, 0.72, 0, 0.08, 0, i === 0 ? '#F3D88E' : i === 1 ? '#DCEAF0' : '#B5CCA4');
      addBox(boat, 0.65, 0.32, 0.54, 0, 0.34, 0, '#E89B8B');
      boat.position.set(centerX + startX, 0.02, riverZ + (i % 2 === 0 ? -1.0 : 1.1));
      scene.add(boat);
      boats.push({ group: boat, speed: i % 2 === 0 ? 1.25 : -0.95 });
    });

    // Elevated Metro Viaduct & 2 Animated Trains
    const viaductZ = -blockSpacingZ * 0.75;
    const viaductY = 4.9;
    addBox(scene, roadW + 8, 0.45, 1.35, centerX, viaductY, viaductZ, '#6EA8A1');
    for (let px = centerX - roadW / 2; px <= centerX + roadW / 2; px += 8.2) {
      addBox(scene, 0.55, viaductY, 0.55, px, viaductY / 2, viaductZ, '#578983');
    }
    const trains: THREE.Group[] = [];
    [0, 1].forEach((tIdx) => {
      const tg = new THREE.Group();
      [-1.7, 0, 1.7].forEach((offset, idx) => {
        addBox(tg, 1.5, 0.74, 0.78, offset, viaductY + 0.62, viaductZ, idx === 0 ? '#E89B8B' : '#DCEAF0');
      });
      tg.position.x = tIdx * 38;
      scene.add(tg);
      trains.push(tg);
    });

    // Drifting Comic Doodle Clouds overhead
    const clouds: { sprite: THREE.Sprite; baseX: number; speed: number }[] = [];
    for (let cl = 0; cl < 7; cl++) {
      const sp = createDoodleCloud(isNight);
      const cx = (cl * 14) % roadW - 4;
      const cz = (cl * 11) % roadD - 4;
      sp.position.set(cx, 15 + (cl % 3) * 2.2, cz);
      scene.add(sp);
      clouds.push({ sprite: sp, baseX: cx, speed: 0.25 + (cl % 3) * 0.1 });
    }

    // Shared smooth curved tree assets (fewer polygons, smoother curves)
    const treeTrunkGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.72, 6);
    const treeCrownGeo = new THREE.SphereGeometry(0.56, 10, 8);
    const winMatUnlit = new THREE.MeshStandardMaterial({
      color: isNight ? '#383C4A' : '#CFE0E8',
      roughness: 0.5,
    });
    const silhouetteTextures = [0, 1, 2, 3].map((v) =>
      createWindowSilhouetteTexture(v, '#FFE48F', isNight ? '#2C221A' : '#4A392B')
    );
    const winMatsLitWithSilhouettes = silhouetteTextures.map(
      (tex) =>
        new THREE.MeshStandardMaterial({
          map: tex,
          emissiveMap: tex,
          emissive: new THREE.Color('#FFD15C'),
          emissiveIntensity: isNight ? 1.05 : 0.65,
          roughness: 0.4,
        })
    );

    const addTree = (parent: THREE.Object3D, x: number, z: number, scale = 1) => {
      const tg = new THREE.Group();
      tg.position.set(x, 0, z);
      tg.scale.setScalar(scale);
      const trunk = new THREE.Mesh(treeTrunkGeo, getToonMat('#7A4F3A'));
      trunk.position.y = 0.36;
      const crown = new THREE.Mesh(treeCrownGeo, getToonMat('#9BC688'));
      crown.position.y = 1.0;
      crown.castShadow = true;
      tg.add(trunk, crown);
      parent.add(tg);
    };

    const windowMeshes: THREE.Mesh[] = [];
    const masteredMeshes: THREE.Mesh[] = [];
    const fountainMeshes: THREE.Mesh[] = [];
    const walkers: { group: THREE.Group; baseX: number; baseZ: number; phase: number; axis: 'x' | 'z'; range: number; baseY: number }[] = [];
    const players: { group: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
    const joggers: { group: THREE.Group; cx: number; cz: number; radius: number; phase: number }[] = [];
    const doodleSprites: { sprite: THREE.Sprite; baseY: number; phase: number }[] = [];

    const floorH = 1.4;
    let buildingCounter = 0;
    let topicCursor = 0;

    const lotDeck = buildShuffledLotDeck(totalLots);

    for (let lotIdx = 0; lotIdx < totalLots; lotIdx++) {
      const row = Math.floor(lotIdx / cols);
      const col = lotIdx % cols;
      const jx = (hashNum(lotIdx * 3 + 1) - 0.5) * 1.1;
      const jz = (hashNum(lotIdx * 5 + 2) - 0.5) * 1.1;
      const lx = col * blockSpacingX + jx;
      const lz = row * blockSpacingZ + jz;

      const isHero = Math.abs(col - 5.5) <= 2.5 && Math.abs(row - 5) <= 2.5;
      const bW = 2.4 + hashNum(lotIdx * 7 + 3) * 1.5;
      const bD = 2.3 + hashNum(lotIdx * 11 + 4) * 1.4;
      const lotInfo = lotDeck[lotIdx];

      // FOUNTAIN PLAZA LOTS (Multi-tiered stone fountain, benches, trees, street musicians)
      if (lotInfo.role === 'fountain_plaza') {
        const fGroup = new THREE.Group();
        fGroup.position.set(lx, 0, lz);
        scene.add(fGroup);

        addBox(fGroup, bW + 1.3, 0.22, bD + 1.3, 0, 0.11, 0, isNight ? '#3A312A' : '#EFE7D4');
        // 2-tier fountain
        const b1 = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.25, 0.28, 12),
          getToonMat('#DDD3BE')
        );
        b1.position.set(0, 0.34, 0);
        fGroup.add(b1);

        const water1 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 0.12, 12),
          new THREE.MeshBasicMaterial({ color: '#79B8C4' })
        );
        water1.position.set(0, 0.48, 0);
        fGroup.add(water1);
        fountainMeshes.push(water1);

        const col2 = new THREE.Mesh(
          new THREE.CylinderGeometry(0.2, 0.28, 0.7, 8),
          getToonMat('#FAF6EE')
        );
        col2.position.set(0, 0.8, 0);
        fGroup.add(col2);

        const topWater = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 0.14, 10),
          new THREE.MeshBasicMaterial({ color: '#A5D8E2' })
        );
        topWater.position.set(0, 1.15, 0);
        fGroup.add(topWater);
        fountainMeshes.push(topWater);

        addBox(fGroup, 0.8, 0.2, 0.28, -1.2, 0.32, 1.1, '#C47347');
        addBox(fGroup, 0.8, 0.2, 0.28, 1.2, 0.32, -1.1, '#C47347');
        addTree(fGroup, -1.3, -1.2, 0.95);
        addTree(fGroup, 1.3, 1.2, 0.9);
        continue;
      }

      // PARK LOTS
      if (lotInfo.role === 'park') {
        const pGroup = new THREE.Group();
        pGroup.position.set(lx, 0, lz);
        scene.add(pGroup);

        addBox(pGroup, bW + 1.3, 0.2, bD + 1.3, 0, 0.1, 0, isNight ? '#3A312A' : '#EDE4D1');
        addBox(pGroup, bW + 0.7, 0.08, bD + 0.7, 0, 0.22, 0, isNight ? '#4F6B46' : '#A9CF92');

        const waterMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.7, 0.7, 0.14, 10),
          new THREE.MeshBasicMaterial({ color: '#79B8C4' })
        );
        waterMesh.position.set(-0.2, 0.34, 0.1);
        pGroup.add(waterMesh);
        fountainMeshes.push(waterMesh);

        addBox(pGroup, 0.85, 0.2, 0.3, -1.0, 0.34, 1.05, '#C47347');
        addBox(pGroup, 0.5, 0.5, 0.5, 0.95, 0.48, 0.85, '#F3D88E');
        const slide = addBox(pGroup, 0.32, 0.09, 0.8, 0.95, 0.38, 1.32, '#E89B8B');
        slide.rotation.x = 0.55;

        addTree(pGroup, -1.25, -1.1, 1.05);
        addTree(pGroup, 1.25, -1.0, 0.85);
        addTree(pGroup, 1.0, 1.1, 0.95);

        const jg = new THREE.Group();
        addBox(jg, 0.18, 0.36, 0.16, 0, 0.22, 0, '#E89B8B');
        jg.position.set(lx + 1.2, 0.24, lz);
        scene.add(jg);
        joggers.push({ group: jg, cx: lx, cz: lz, radius: 1.25, phase: lotIdx * 0.6 });
        continue;
      }

      // STADIUM LOTS (Symmetric architectural form)
      if (lotInfo.role === 'stadium') {
        const sGroup = new THREE.Group();
        sGroup.position.set(lx, 0, lz);
        scene.add(sGroup);

        addBox(sGroup, bW + 1.3, 0.2, bD + 1.3, 0, 0.1, 0, isNight ? '#3A312A' : '#EDE4D1');
        addBox(sGroup, bW + 0.5, 0.1, bD + 0.3, 0, 0.25, 0, '#69A86B');
        addBox(sGroup, bW + 0.7, 0.78, 0.52, 0, 0.6, -bD / 2 - 0.15, '#E6DEC9');
        addBox(sGroup, 0.52, 0.68, bD + 0.3, -bW / 2 - 0.15, 0.54, 0, '#E6DEC9');
        addBox(sGroup, 0.52, 0.68, bD + 0.3, bW / 2 + 0.15, 0.54, 0, '#E6DEC9');

        [
          [-bW / 2 - 0.2, -bD / 2 - 0.2],
          [bW / 2 + 0.2, -bD / 2 - 0.2],
        ].forEach(([fx, fz]) => {
          addBox(sGroup, 0.14, 2.4, 0.14, fx, 1.4, fz, '#4A433D');
          addBox(sGroup, 0.62, 0.26, 0.16, fx, 2.6, fz, isNight ? '#FFE48F' : '#FAF6EE');
        });

        [-0.6, 0, 0.6].forEach((px, idx) => {
          const pl = new THREE.Group();
          addBox(pl, 0.2, 0.38, 0.18, 0, 0.22, 0, idx === 0 ? '#F3D88E' : idx === 1 ? '#E89B8B' : '#79B8C4');
          pl.position.set(lx + px, 0.3, lz);
          scene.add(pl);
          players.push({ group: pl, baseX: lx + px, baseZ: lz, phase: idx * 2.1 });
        });

        const sp = createDoodleSprite('⚽', '#FAF6EE', '#241E1B');
        sp.position.set(lx, 2.3, lz);
        scene.add(sp);
        doodleSprites.push({ sprite: sp, baseY: 2.3, phase: lotIdx });
        continue;
      }

      // BUILDING LOTS (shuffled types, varied rotations, L-shapes, malls, stepped towers)
      const bIdx = buildingCounter++;
      const spec = CITY_PALETTES[lotInfo.paletteIdx];
      const heightJitter = Math.floor(hashNum(bIdx * 17 + 5) * 3);
      const bFloors = floorsPerBuilding + spec.extraFloors + heightJitter;
      const bGroup = new THREE.Group();
      bGroup.position.set(lx, 0, lz);
      // Rotate non-hero buildings in 90° increments so streets look organic
      if (!isHero) {
        const rotSteps = Math.floor(hashNum(lotIdx * 29 + 3) * 4);
        bGroup.rotation.y = (rotSteps * Math.PI) / 2;
      }
      scene.add(bGroup);

      addBox(bGroup, bW + 1.1, 0.2, bD + 1.1, 0, 0.1, 0, isNight ? '#3A312A' : '#EDE4D1');
      const totalH = bFloors * floorH;

      if (spec.kind === 'mall') {
        // Wide Shopping Mall with glass skylight atrium & neon sign
        const mallW = Math.min(4.4, bW + 0.8);
        const mallD = Math.min(4.2, bD + 0.7);
        const mallH = Math.max(2.2, floorH * 1.8);
        addBox(bGroup, mallW, mallH, mallD, 0, 0.2 + mallH / 2, 0, spec.wall, true, true);
        addBox(bGroup, mallW + 0.25, 0.22, mallD + 0.25, 0, 0.2 + mallH + 0.11, 0, spec.cornice);
        addBox(bGroup, mallW * 0.6, 0.35, mallD * 0.55, 0, 0.2 + mallH + 0.35, 0, '#9AD0DB'); // skylight
        addBox(bGroup, 2.2, 0.45, 0.2, 0, 1.55, mallD / 2 + 0.14, '#E89B8B'); // mall sign
      } else if (spec.kind === 'l_tower') {
        // L-shaped asymmetric apartment/office block
        addBox(bGroup, bW, totalH, bD * 0.55, 0, 0.2 + totalH / 2, -bD * 0.2, spec.wall, true, true);
        addBox(bGroup, bW * 0.52, totalH * 0.68, bD * 0.55, -bW * 0.24, 0.2 + (totalH * 0.68) / 2, bD * 0.22, spec.cornice, true, true);
      } else if (spec.kind === 'stepped_loft') {
        // Stepped ziggurat-style modern loft tower
        const lowH = totalH * 0.55;
        const highH = totalH * 0.45;
        addBox(bGroup, bW, lowH, bD, 0, 0.2 + lowH / 2, 0, spec.wall, true, true);
        addBox(bGroup, bW * 0.68, highH, bD * 0.68, 0.15, 0.2 + lowH + highH / 2, -0.1, spec.roof, true, true);
      } else if (spec.kind === 'cafe') {
        // Curved cylindrical corner rotunda tower + awning
        const rotunda = new THREE.Mesh(
          new THREE.CylinderGeometry(bW * 0.46, bW * 0.48, totalH, 14),
          getToonMat(spec.wall, true)
        );
        rotunda.position.set(0, 0.2 + totalH / 2, 0);
        rotunda.castShadow = true;
        bGroup.add(rotunda);
        const capRoof = new THREE.Mesh(
          new THREE.ConeGeometry(bW * 0.52, 0.75, 14),
          getToonMat(spec.roof)
        );
        capRoof.position.set(0, 0.2 + totalH + 0.37, 0);
        bGroup.add(capRoof);
      } else if (spec.kind === 'market') {
        addBox(bGroup, bW, totalH, bD * 0.52, 0, 0.2 + totalH / 2, -0.55, spec.wall, true, true);
        addBox(bGroup, bW + 0.2, 0.2, bD * 0.56, 0, 0.2 + totalH + 0.1, -0.55, spec.cornice);
        ['#E89B8B', '#F3D88E', '#79B8C4'].forEach((cStr, sIdx) => {
          addBox(bGroup, 0.78, 0.16, 0.64, -0.9 + sIdx * 0.9, 1.02, 0.95, cStr);
        });
        const sh = new THREE.Group();
        addBox(sh, 0.18, 0.34, 0.16, 0, 0.26, 0, '#D4C3D9');
        sh.position.set(lx, 0.12, lz + 1.45);
        scene.add(sh);
        walkers.push({ group: sh, baseX: lx, baseZ: lz + 1.45, phase: bIdx, axis: 'x', range: 1.0, baseY: 0.12 });
      } else if (spec.kind === 'gas_station') {
        addBox(bGroup, bW * 0.88, totalH, bD * 0.42, 0, 0.2 + totalH / 2, -0.7, spec.wall, true, true);
        addBox(bGroup, bW + 0.15, 0.22, bD * 0.5, 0, 1.6, 0.72, '#E89B8B');
        addBox(bGroup, 0.3, 0.6, 0.26, -0.45, 0.5, 0.72, '#F3D88E');
        addBox(bGroup, 0.3, 0.6, 0.26, 0.45, 0.5, 0.72, '#F3D88E');
      } else {
        addBox(bGroup, bW, totalH, bD, 0, 0.2 + totalH / 2, 0, spec.wall, true, true);
        addBox(bGroup, bW + 0.24, 0.22, bD + 0.24, 0, 0.2 + totalH + 0.11, 0, spec.cornice);
        addBox(bGroup, bW + 0.06, 0.08, bD + 0.06, 0, 0.2 + totalH + 0.24, 0, spec.roof);
        const awningOffset = spec.symmetric ? 0 : (hashNum(bIdx * 23) - 0.5) * 0.6;
        addBox(bGroup, 1.35, 0.15, 0.5, awningOffset, 0.92, bD / 2 + 0.22, spec.awning);
      }

      const roofY = 0.2 + totalH + 0.28;
      if (spec.kind === 'cafe') {
        addBox(bGroup, 0.08, 0.75, 0.08, 0.9, 0.58, bD / 2 + 0.35, '#6B6056');
        const umb = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.24, 8), getToonMat('#E89B8B'));
        umb.position.set(0.9, 1.0, bD / 2 + 0.35);
        bGroup.add(umb);
        addBox(bGroup, 0.18, 0.3, 0.16, 0.62, 0.32, bD / 2 + 0.35, '#79B8C4');
        if (isHero) {
          const sp = createDoodleSprite('☕', '#F3D88E', '#241E1B');
          sp.position.set(lx + 0.9, 1.85, lz + bD / 2 + 0.35);
          scene.add(sp);
          doodleSprites.push({ sprite: sp, baseY: 1.85, phase: bIdx });
        }
      } else if (spec.kind === 'hospital') {
        addBox(bGroup, 0.7, 0.2, 0.1, 0, 1.35, bD / 2 + 0.08, '#D65B4F');
        addBox(bGroup, 0.2, 0.7, 0.1, 0, 1.35, bD / 2 + 0.08, '#D65B4F');
        addBox(bGroup, 1.3, 0.06, 1.3, 0, roofY + 0.03, 0, '#79B8C4');
        addBox(bGroup, 0.95, 0.44, 0.52, 0.95, 0.42, bD / 2 + 0.32, '#FAF6EE');
      } else if (spec.kind === 'government') {
        [-0.9, -0.3, 0.3, 0.9].forEach((cx) => {
          addBox(bGroup, 0.16, totalH * 0.7, 0.16, cx, 0.2 + totalH * 0.35, bD / 2 + 0.14, '#FAF6EE');
        });
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(0.62, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
          getToonMat('#8EB387')
        );
        dome.position.set(0, roofY, 0);
        bGroup.add(dome);
      } else if (spec.kind === 'theater') {
        addBox(bGroup, 1.9, 0.4, 0.18, 0, 1.25, bD / 2 + 0.12, '#2D3145');
        addBox(bGroup, 1.7, 0.8, 0.12, 0, roofY + 0.42, 0.3, '#79B8C4');
        if (isHero) {
          const sp = createDoodleSprite('★', '#E89B8B', '#241E1B');
          sp.position.set(lx, roofY + 1.5, lz);
          scene.add(sp);
          doodleSprites.push({ sprite: sp, baseY: roofY + 1.5, phase: bIdx });
        }
      } else if (spec.kind === 'bank') {
        addBox(bGroup, 0.95, 0.8, 0.95, 0, roofY + 0.4, 0, '#E6DEC9');
        addBox(bGroup, 0.48, 0.48, 0.1, 0, roofY + 0.44, 0.5, '#FAF6EE');
      } else if (spec.kind.startsWith('tall_apartment')) {
        addBox(bGroup, 0.1, 0.5, 0.1, -0.6, roofY + 0.25, -0.5, '#6B6056');
        addBox(bGroup, 0.1, 0.5, 0.1, -0.15, roofY + 0.25, -0.5, '#6B6056');
        addBox(bGroup, 0.8, 0.62, 0.8, -0.38, roofY + 0.78, -0.5, '#C6B9A4');
      }

      // Helper to spawn a window mesh — lit ONLY when mapped to an actual topic (exact count match!)
      const spawnWindow = (
        wx: number,
        wy: number,
        wz: number,
        rotY: number,
        ww: number,
        wh: number,
        seedIdx: number,
        allowTopic = true
      ) => {
        const topic = allowTopic ? topics[topicCursor++] : undefined;
        const isLit = Boolean(topic);
        const isMastered = Boolean(topic?.mastered);
        const silIdx = Math.floor(hashNum(seedIdx * 29) * silhouetteTextures.length);
        let mat: THREE.Material = isLit ? winMatsLitWithSilhouettes[silIdx] : winMatUnlit;
        if (isMastered) {
          mat = new THREE.MeshStandardMaterial({
            map: silhouetteTextures[silIdx],
            emissiveMap: silhouetteTextures[silIdx],
            color: '#FFCA4B',
            emissive: new THREE.Color('#FFAA2B'),
            emissiveIntensity: 1.2,
          });
        }
        const gKey = `win_${ww.toFixed(2)}_${wh.toFixed(2)}`;
        let wGeo = geoCache.get(gKey);
        if (!wGeo) {
          wGeo = new THREE.BoxGeometry(ww, wh, 0.08);
          geoCache.set(gKey, wGeo);
        }
        const wm = new THREE.Mesh(wGeo, mat);
        wm.position.set(wx, wy, wz);
        wm.rotation.y = rotY;
        if (isHero || topic) {
          let wEdges = edgeCache.get(gKey);
          if (!wEdges) {
            wEdges = new THREE.EdgesGeometry(wGeo);
            edgeCache.set(gKey, wEdges);
          }
          wm.add(new THREE.LineSegments(wEdges, lineMat));
        }
        if (topic) {
          wm.userData = { topicKey: topic.uniqueKey };
          windowMeshes.push(wm);
          if (isMastered) masteredMeshes.push(wm);
        }
        bGroup.add(wm);
      };

      // Add random windows for special-shape buildings (mall, l_tower, stepped_loft, market, gas_station, cafe)
      if (spec.kind === 'mall') {
        const mallW = Math.min(4.4, bW + 0.8);
        const mallD = Math.min(4.2, bD + 0.7);
        for (let f = 0; f < 2; f++) {
          const wy = 0.2 + f * 1.15 + 0.75;
          [-mallW * 0.3, mallW * 0.25].forEach((u, i) => {
            if (hashNum(bIdx * 11 + f + i) > 0.2) spawnWindow(u, wy, mallD / 2 + 0.04, 0, 0.95, 0.65, bIdx * 40 + f * 7 + i);
            if (hashNum(bIdx * 17 + f + i) > 0.25) spawnWindow(u, wy, -mallD / 2 - 0.04, Math.PI, 0.85, 0.65, bIdx * 43 + f * 7 + i);
          });
          [-mallD * 0.25, mallD * 0.25].forEach((u, i) => {
            if (hashNum(bIdx * 19 + f + i) > 0.25) spawnWindow(mallW / 2 + 0.04, wy, u, Math.PI / 2, 0.85, 0.65, bIdx * 47 + f * 7 + i);
            if (hashNum(bIdx * 23 + f + i) > 0.25) spawnWindow(-mallW / 2 - 0.04, wy, u, -Math.PI / 2, 0.85, 0.65, bIdx * 53 + f * 7 + i);
          });
        }
      } else if (spec.kind === 'l_tower') {
        for (let f = 0; f < bFloors; f++) {
          const wy = 0.2 + f * floorH + floorH * 0.54;
          const mainZ = -bD * 0.2;
          if (hashNum(bIdx * 13 + f) > 0.2) spawnWindow(-bW * 0.22, wy, mainZ + (bD * 0.55) / 2 + 0.04, 0, 0.75, 0.72, bIdx * 31 + f);
          if (hashNum(bIdx * 19 + f) > 0.25) spawnWindow(bW * 0.22, wy, mainZ - (bD * 0.55) / 2 - 0.04, Math.PI, 0.65, 0.7, bIdx * 37 + f);
          if (hashNum(bIdx * 23 + f) > 0.2) spawnWindow(bW / 2 + 0.04, wy, mainZ, Math.PI / 2, 0.7, 0.72, bIdx * 41 + f);
          if (f < Math.floor(bFloors * 0.68)) {
            const wingX = -bW * 0.24;
            const wingZ = bD * 0.22;
            if (hashNum(bIdx * 29 + f) > 0.2) spawnWindow(wingX, wy, wingZ + (bD * 0.55) / 2 + 0.04, 0, 0.62, 0.68, bIdx * 51 + f);
          }
        }
      } else if (spec.kind === 'stepped_loft') {
        const lowFloors = Math.max(1, Math.floor(bFloors * 0.55));
        for (let f = 0; f < bFloors; f++) {
          const wy = 0.2 + f * floorH + floorH * 0.54;
          const curW = f < lowFloors ? bW : bW * 0.68;
          const curD = f < lowFloors ? bD : bD * 0.68;
          const ox = f < lowFloors ? 0 : 0.15;
          const oz = f < lowFloors ? 0 : -0.1;
          if (hashNum(bIdx * 11 + f) > 0.2) spawnWindow(ox - curW * 0.2, wy, oz + curD / 2 + 0.04, 0, 0.64, 0.68, bIdx * 61 + f);
          if (hashNum(bIdx * 17 + f) > 0.3) spawnWindow(ox + curW * 0.22, wy, oz - curD / 2 - 0.04, Math.PI, 0.54, 0.64, bIdx * 67 + f);
          if (hashNum(bIdx * 21 + f) > 0.25) spawnWindow(ox + curW / 2 + 0.04, wy, oz, Math.PI / 2, 0.62, 0.68, bIdx * 71 + f);
        }
      } else if (spec.kind === 'market' || spec.kind === 'gas_station') {
        const wy = 0.2 + totalH * 0.58;
        const backZ = spec.kind === 'market' ? -0.55 : -0.7;
        const depth = spec.kind === 'market' ? bD * 0.52 : bD * 0.42;
        const widthCur = spec.kind === 'market' ? bW : bW * 0.88;
        if (hashNum(bIdx * 7) > 0.15) spawnWindow(-widthCur * 0.22, wy, backZ + depth / 2 + 0.04, 0, 0.65, 0.58, bIdx * 79);
        if (hashNum(bIdx * 13) > 0.2) spawnWindow(widthCur * 0.22, wy, backZ + depth / 2 + 0.04, 0, 0.55, 0.58, bIdx * 83);
        if (hashNum(bIdx * 19) > 0.25) spawnWindow(widthCur / 2 + 0.04, wy, backZ, Math.PI / 2, 0.52, 0.55, bIdx * 89);
      } else if (spec.kind === 'cafe') {
        const rad = bW * 0.47;
        for (let f = 0; f < bFloors; f++) {
          const wy = 0.2 + f * floorH + floorH * 0.54;
          for (let a = 0; a < 4; a++) {
            const ang = a * (Math.PI / 2) + (hashNum(bIdx * 17 + f + a) - 0.5) * 0.45;
            if (hashNum(bIdx * 23 + f + a) > 0.25) {
              spawnWindow(Math.sin(ang) * rad, wy, Math.cos(ang) * rad, ang, 0.56, 0.66, bIdx * 97 + f * 5 + a);
            }
          }
        }
      }

      // DYNAMIC WINDOWS ON ALL 4 SIDES (+Z front, -Z back, +X right, -X left)
      // Symmetric ONLY on formal buildings; dynamic asymmetric per-floor on others
      if (
        spec.kind !== 'market' &&
        spec.kind !== 'gas_station' &&
        spec.kind !== 'mall' &&
        spec.kind !== 'l_tower' &&
        spec.kind !== 'stepped_loft' &&
        spec.kind !== 'cafe'
      ) {
        for (let f = 0; f < bFloors; f++) {
          const wy = 0.2 + f * floorH + floorH * 0.54;
          const winSpecs: { x: number; y: number; z: number; rotY: number; w: number; h: number }[] = [];

          if (spec.symmetric) {
            winSpecs.push(
              { x: -bW * 0.24, y: wy, z: bD / 2 + 0.04, rotY: 0, w: 0.62, h: 0.74 },
              { x: bW * 0.24, y: wy, z: bD / 2 + 0.04, rotY: 0, w: 0.62, h: 0.74 },
              { x: -bW * 0.24, y: wy, z: -bD / 2 - 0.04, rotY: Math.PI, w: 0.62, h: 0.74 },
              { x: bW * 0.24, y: wy, z: -bD / 2 - 0.04, rotY: Math.PI, w: 0.62, h: 0.74 },
              { x: bW / 2 + 0.04, y: wy, z: bD * 0.24, rotY: Math.PI / 2, w: 0.62, h: 0.74 },
              { x: bW / 2 + 0.04, y: wy, z: -bD * 0.24, rotY: Math.PI / 2, w: 0.62, h: 0.74 },
              { x: -bW / 2 - 0.04, y: wy, z: bD * 0.24, rotY: -Math.PI / 2, w: 0.62, h: 0.74 },
              { x: -bW / 2 - 0.04, y: wy, z: -bD * 0.24, rotY: -Math.PI / 2, w: 0.62, h: 0.74 }
            );
          } else {
            const sides: { rotY: number; span: number; posFn: (u: number, dy: number) => [number, number, number] }[] = [
              { rotY: 0, span: bW, posFn: (u, dy) => [u, wy + dy, bD / 2 + 0.04] },
              { rotY: Math.PI, span: bW, posFn: (u, dy) => [u, wy + dy, -bD / 2 - 0.04] },
              { rotY: Math.PI / 2, span: bD, posFn: (u, dy) => [bW / 2 + 0.04, wy + dy, u] },
              { rotY: -Math.PI / 2, span: bD, posFn: (u, dy) => [-bW / 2 - 0.04, wy + dy, u] },
            ];
            sides.forEach((sd, sIdx) => {
              const seed = bIdx * 37 + f * 11 + sIdx * 5;
              const pattern = Math.floor(hashNum(seed) * 3);
              if (pattern === 0) {
                const [x1, y1, z1] = sd.posFn(-sd.span * 0.18, 0);
                const [x2, y2, z2] = sd.posFn(sd.span * 0.28, 0.05);
                winSpecs.push(
                  { x: x1, y: y1, z: z1, rotY: sd.rotY, w: 0.92, h: 0.76 },
                  { x: x2, y: y2, z: z2, rotY: sd.rotY, w: 0.42, h: 0.56 }
                );
              } else if (pattern === 1) {
                const [x1, y1, z1] = sd.posFn(-sd.span * 0.28, -0.02);
                const [x2, y2, z2] = sd.posFn(0.02, 0.05);
                const [x3, y3, z3] = sd.posFn(sd.span * 0.3, -0.04);
                winSpecs.push(
                  { x: x1, y: y1, z: z1, rotY: sd.rotY, w: 0.46, h: 0.68 },
                  { x: x2, y: y2, z: z2, rotY: sd.rotY, w: 0.52, h: 0.8 },
                  { x: x3, y: y3, z: z3, rotY: sd.rotY, w: 0.42, h: 0.6 }
                );
              } else {
                const [x1, y1, z1] = sd.posFn(-sd.span * 0.24, 0.04);
                const [x2, y2, z2] = sd.posFn(sd.span * 0.18, 0);
                winSpecs.push(
                  { x: x1, y: y1, z: z1, rotY: sd.rotY, w: 0.54, h: 0.64 },
                  { x: x2, y: y2, z: z2, rotY: sd.rotY, w: 0.8, h: 0.76 }
                );
              }
            });
          }

          winSpecs.forEach((ws, wIdx) => {
            // Prioritize front/right hero windows first, then overflow to any building if topics > hero capacity
            const isFrontOrRight = ws.rotY === 0 || Math.abs(ws.rotY - Math.PI / 2) < 0.1;
            const topic = (isHero && isFrontOrRight) ? topics[topicCursor++] : undefined;
            const isLit = Boolean(topic);
            const isMastered = Boolean(topic?.mastered);

            const silIdx = (bIdx + f + wIdx) % silhouetteTextures.length;
            let mat: THREE.Material = isLit ? winMatsLitWithSilhouettes[silIdx] : winMatUnlit;
            if (isMastered) {
              mat = new THREE.MeshStandardMaterial({
                map: silhouetteTextures[silIdx],
                emissiveMap: silhouetteTextures[silIdx],
                color: '#FFCA4B',
                emissive: new THREE.Color('#FFAA2B'),
                emissiveIntensity: 1.2,
              });
            }

            const gKey = `win_${ws.w.toFixed(2)}_${ws.h.toFixed(2)}`;
            let wGeo = geoCache.get(gKey);
            if (!wGeo) {
              wGeo = new THREE.BoxGeometry(ws.w, ws.h, 0.08);
              geoCache.set(gKey, wGeo);
            }

            const wm = new THREE.Mesh(wGeo, mat);
            wm.position.set(ws.x, ws.y, ws.z);
            wm.rotation.y = ws.rotY;
            if (isHero || topic) {
              let wEdges = edgeCache.get(gKey);
              if (!wEdges) {
                wEdges = new THREE.EdgesGeometry(wGeo);
                edgeCache.set(gKey, wEdges);
              }
              wm.add(new THREE.LineSegments(wEdges, lineMat));
            }
            if (topic) {
              wm.userData = { topicKey: topic.uniqueKey };
              windowMeshes.push(wm);
              if (isMastered) masteredMeshes.push(wm);
            }
            bGroup.add(wm);
          });
        }
      }

      if (hashNum(bIdx * 19) > 0.45) {
        addTree(bGroup, -bW / 2 - 0.3, bD / 2 + 0.3, 0.8 + hashNum(bIdx) * 0.35);
      }
    }

    // Animated Cars, Vans & Buses
    const cars: { group: THREE.Group; axis: 'x' | 'z'; speed: number; min: number; max: number }[] = [];
    const carColors = ['#F3D88E', '#E89B8B', '#79B8C4', '#FAF6EE', '#B5CCA4', '#D4C3D9'];
    for (let i = 0; i < 16; i++) {
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      const car = new THREE.Group();
      const colHex = carColors[i % carColors.length];
      const isBus = i % 5 === 0;
      const len = isBus ? 1.65 : 1.1;
      if (axis === 'x') {
        addBox(car, len, isBus ? 0.56 : 0.34, 0.6, 0, 0.26, 0, colHex);
        addBox(car, len * 0.55, 0.24, 0.5, 0, isBus ? 0.62 : 0.5, 0, '#DCEAF0', false);
        if (isNight) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.44), new THREE.MeshBasicMaterial({ color: '#FFF0A8' }));
          hl.position.set((i % 3 === 0 ? -1 : 1) * (len / 2 + 0.02), 0.25, 0);
          car.add(hl);
        }
        car.position.set((i * 8) % 60, 0, ((i % 5) * 2 + 0.5) * blockSpacingZ);
      } else {
        addBox(car, 0.6, isBus ? 0.56 : 0.34, len, 0, 0.26, 0, colHex);
        addBox(car, 0.5, 0.24, len * 0.55, 0, isBus ? 0.62 : 0.5, 0, '#DCEAF0', false);
        if (isNight) {
          const hl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: '#FFF0A8' }));
          hl.position.set(0, 0.25, (i % 3 === 0 ? -1 : 1) * (len / 2 + 0.02));
          car.add(hl);
        }
        car.position.set(((i % 5) * 2 + 0.5) * blockSpacingX, 0, (i * 7) % 55);
      }
      scene.add(car);
      cars.push({
        group: car,
        axis,
        speed: (i % 3 === 0 ? -1 : 1) * (0.038 + (i % 4) * 0.012),
        min: -4,
        max: axis === 'x' ? cols * blockSpacingX : rows * blockSpacingZ,
      });
    }

    // 32+ Active Citizens + Comic Speech Bubbles
    const walkerColors = ['#E89B8B', '#F3D88E', '#79B8C4', '#B5CCA4', '#D4C3D9'];
    for (let w = 0; w < 32; w++) {
      const wg = new THREE.Group();
      addBox(wg, 0.18, 0.34, 0.16, 0, 0.28, 0, walkerColors[w % walkerColors.length]);
      const bx = ((w * 3) % cols) * blockSpacingX - 0.8;
      const bz = (Math.floor((w * 3) / cols) % rows) * blockSpacingZ + 1.85;
      wg.position.set(bx, 0.12, bz);
      scene.add(wg);
      walkers.push({ group: wg, baseX: bx, baseZ: bz, phase: w * 0.65, axis: w % 2 === 0 ? 'x' : 'z', range: 1.5, baseY: 0.12 });
    }

    // Bridge walkers
    [centerX - 18, centerX - 2, centerX + 16].forEach((bx, idx) => {
      const bw = new THREE.Group();
      addBox(bw, 0.18, 0.34, 0.16, 0, 0.28, 0, '#F3D88E');
      bw.position.set(bx, 0.52, riverZ);
      scene.add(bw);
      walkers.push({ group: bw, baseX: bx, baseZ: riverZ, phase: idx * 1.4, axis: 'z', range: 2.0, baseY: 0.52 });
    });

    // Street Musicians with ♪ Comic Bubbles
    [
      [centerX - 6, centerZ + 2.2],
      [centerX + 8, centerZ - 4.2],
    ].forEach(([mx, mz], idx) => {
      const mus = new THREE.Group();
      addBox(mus, 0.2, 0.38, 0.18, 0, 0.3, 0, '#DC6F5B');
      addBox(mus, 0.14, 0.22, 0.08, 0.14, 0.34, 0.1, '#F3D88E', false); // guitar
      mus.position.set(mx, 0.12, mz);
      scene.add(mus);

      const noteSp = createDoodleSprite('♪', '#FAF6EE', '#241E1B');
      noteSp.position.set(mx, 1.35, mz);
      scene.add(noteSp);
      doodleSprites.push({ sprite: noteSp, baseY: 1.35, phase: idx * 1.7 });
    });

    // Dog Walkers (Citizen + Tiny Puppy!)
    [
      [centerX - 10, centerZ + 8.5],
      [centerX + 4, centerZ + 12.2],
    ].forEach(([dx, dz], idx) => {
      const dw = new THREE.Group();
      addBox(dw, 0.18, 0.36, 0.16, 0, 0.28, 0, '#79B8C4');
      addBox(dw, 0.22, 0.14, 0.12, 0.35, 0.14, 0.1, '#E5B869', false); // puppy
      dw.position.set(dx, 0.12, dz);
      scene.add(dw);
      walkers.push({ group: dw, baseX: dx, baseZ: dz, phase: idx * 2.2, axis: 'x', range: 1.8, baseY: 0.12 });
    });

    // Cyclists riding along the avenues
    for (let cy = 0; cy < 4; cy++) {
      const cg = new THREE.Group();
      addBox(cg, 0.55, 0.16, 0.12, 0, 0.18, 0, '#DC6F5B', false); // bike frame
      addBox(cg, 0.18, 0.32, 0.16, 0, 0.42, 0, '#B5CCA4'); // rider
      const cz = ((cy * 2 + 1) % rows) * blockSpacingZ + 0.5;
      cg.position.set(cy * 12, 0, cz);
      scene.add(cg);
      cars.push({ group: cg, axis: 'x', speed: 0.065 + cy * 0.01, min: -4, max: cols * blockSpacingX });
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(windowMeshes, false);
      if (hits.length > 0) {
        const key = hits[0].object.userData?.topicKey as string | undefined;
        if (key) onSelectTopic(key === selectedTopicKey ? null : key);
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let animId = 0;
    const clock = new THREE.Clock();
    const spanX = cols * blockSpacingX + 12;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      cars.forEach((c) => {
        if (c.axis === 'x') {
          c.group.position.x += c.speed;
          if (c.speed > 0 && c.group.position.x > c.max) c.group.position.x = c.min;
          if (c.speed < 0 && c.group.position.x < c.min) c.group.position.x = c.max;
        } else {
          c.group.position.z += c.speed;
          if (c.speed > 0 && c.group.position.z > c.max) c.group.position.z = c.min;
          if (c.speed < 0 && c.group.position.z < c.min) c.group.position.z = c.max;
        }
      });

      trains.forEach((tg, i) => {
        tg.position.x = -6 + ((t * 3.4 + i * 40) % spanX);
      });

      boats.forEach((b, i) => {
        b.group.position.x = -6 + ((t * Math.abs(b.speed) + i * 26) % spanX);
      });

      clouds.forEach((cl) => {
        cl.sprite.position.x = -8 + ((cl.baseX + t * cl.speed) % (spanX + 10));
      });

      doodleSprites.forEach((ds) => {
        ds.sprite.position.y = ds.baseY + Math.sin(t * 2.5 + ds.phase) * 0.14;
      });

      walkers.forEach((wk) => {
        const offset = Math.sin(t * 0.95 + wk.phase) * wk.range;
        if (wk.axis === 'x') wk.group.position.x = wk.baseX + offset;
        else wk.group.position.z = wk.baseZ + offset;
        wk.group.position.y = wk.baseY + Math.abs(Math.sin(t * 5 + wk.phase)) * 0.045;
      });

      joggers.forEach((jg) => {
        const ang = t * 1.4 + jg.phase;
        jg.group.position.x = jg.cx + Math.cos(ang) * jg.radius;
        jg.group.position.z = jg.cz + Math.sin(ang) * jg.radius;
        jg.group.position.y = 0.24 + Math.abs(Math.sin(t * 7 + jg.phase)) * 0.07;
      });

      players.forEach((pl) => {
        pl.group.position.x = pl.baseX + Math.sin(t * 2.3 + pl.phase) * 0.6;
        pl.group.position.z = pl.baseZ + Math.cos(t * 1.9 + pl.phase) * 0.45;
        pl.group.position.y = 0.3 + Math.abs(Math.sin(t * 6 + pl.phase)) * 0.08;
      });

      fountainMeshes.forEach((fm) => {
        fm.position.y = 0.34 + Math.sin(t * 3.5) * 0.02;
      });

      masteredMeshes.forEach((m, i) => {
        const mat = m.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.9 + Math.sin(t * 3 + i) * 0.35;
      });

      // Clamp camera target within city borders so user can pan freely up to the edge
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, cityMinX, cityMaxX);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, cityMinZ, cityMaxZ);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 12);

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, [totalBuildings, floorsPerBuilding, topics, selectedTopicKey, onSelectTopic, isNight]);

  return (
    <div className="relative">
      <div
        ref={mountRef}
        className={`${heightClass} w-full cursor-grab overflow-hidden rounded-xl border border-border-subtle active:cursor-grabbing`}
      />
      <div className="pointer-events-none absolute bottom-2 left-2 rounded-lg border border-border-subtle bg-surface-elevated/90 px-2 py-0.5 font-mono text-[9px] text-ink-muted backdrop-blur-xs">
        Drag to orbit · Right-drag to pan across city · Scroll to zoom
      </div>
    </div>
  );
};
