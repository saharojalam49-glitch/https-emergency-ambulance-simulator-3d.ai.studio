import * as THREE from 'three';

export interface ProceduralTextures {
  asphaltRoad: THREE.CanvasTexture;
  asphaltIntersection: THREE.CanvasTexture;
  sidewalkTile: THREE.CanvasTexture;
  buildingFacades: THREE.CanvasTexture[];
  hospitalFacade: THREE.CanvasTexture;
  shopSigns: THREE.CanvasTexture[];
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextures {
  const all: THREE.CanvasTexture[] = [];

  // 1. Indian asphalt road segment texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#333840';
  rctx.fillRect(0, 0, 512, 512);
  // Aggregate wear specks
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 42 + Math.floor(Math.random() * 30);
    rctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    rctx.fillRect(x, y, 2, 2);
  }
  // Subtle tire tracks
  rctx.fillStyle = 'rgba(20, 22, 26, 0.25)';
  rctx.fillRect(90, 0, 44, 512);
  rctx.fillRect(190, 0, 44, 512);
  rctx.fillRect(280, 0, 44, 512);
  rctx.fillRect(380, 0, 44, 512);
  // Yellow edge stripes (Indian road markings)
  rctx.fillStyle = '#eab308';
  rctx.fillRect(16, 0, 12, 512);
  rctx.fillRect(484, 0, 12, 512);
  // Dashed white center divider
  rctx.fillStyle = '#f1f5f9';
  for (let y = 16; y < 512; y += 96) {
    rctx.fillRect(250, y, 12, 54);
  }
  const asphaltRoad = finalizeTexture(roadCanvas, maxAniso, 1, 1);
  all.push(asphaltRoad);

  // 2. Intersection asphalt with subtle zebra markings on edges
  const intCanvas = document.createElement('canvas');
  intCanvas.width = 512;
  intCanvas.height = 512;
  const ictx = intCanvas.getContext('2d')!;
  ictx.fillStyle = '#31363e';
  ictx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 40 + Math.floor(Math.random() * 26);
    ictx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ictx.fillRect(x, y, 2, 2);
  }
  ictx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  for (let k = 64; k < 450; k += 52) {
    ictx.fillRect(k, 16, 26, 56);
    ictx.fillRect(k, 440, 26, 56);
    ictx.fillRect(16, k, 56, 26);
    ictx.fillRect(440, k, 56, 26);
  }
  // Subtle yellow box lines
  ictx.strokeStyle = 'rgba(234, 179, 8, 0.35)';
  ictx.lineWidth = 6;
  ictx.strokeRect(110, 110, 292, 292);
  const asphaltIntersection = finalizeTexture(intCanvas, maxAniso, 1, 1);
  all.push(asphaltIntersection);

  // 3. Interlocking concrete paver sidewalk
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const sctx = swCanvas.getContext('2d')!;
  sctx.fillStyle = '#9aa1a8';
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const alt = ((x / 32) + (y / 32)) % 2 === 0;
      sctx.fillStyle = alt ? '#b3a593' : '#9aa0a6';
      sctx.fillRect(x + 2, y + 2, 28, 28);
    }
  }
  const sidewalkTile = finalizeTexture(swCanvas, maxAniso, 4, 4);
  all.push(sidewalkTile);

  // 4. Warm Indian residential & commercial building facades
  const palettes = [
    { wall: '#d9a47c', trim: '#b8764c', window: '#2b3e52', lit: '#f7c873' },
    { wall: '#e4d5b7', trim: '#c7b086', window: '#2c3d4f', lit: '#ffd285' },
    { wall: '#c77f63', trim: '#9e5c44', window: '#273445', lit: '#fbbf64' },
    { wall: '#9eb8b2', trim: '#6f8e86', window: '#293948', lit: '#fde092' },
    { wall: '#9db1c7', trim: '#6d84a1', window: '#243447', lit: '#ffd98f' },
    { wall: '#d8b46d', trim: '#b58d3e', window: '#2e3a48', lit: '#ffe1a1' },
  ];

  const buildingFacades = palettes.map((pal) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, 0, 256, 512);

    // Subtle weathered plaster grain
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,25,0.06)';
      ctx.fillRect(Math.random() * 256, Math.random() * 512, 3, 3);
    }

    // Horizontal floor slab bands + windows
    const floors = 5;
    const fh = 84;
    for (let f = 0; f < floors; f++) {
      const y = 18 + f * fh;
      ctx.fillStyle = pal.trim;
      ctx.fillRect(0, y + fh - 14, 256, 10);

      for (let col = 0; col < 3; col++) {
        const wx = 20 + col * 80;
        // Window recess
        ctx.fillStyle = pal.trim;
        ctx.fillRect(wx - 4, y + 6, 54, 46);
        const isLit = Math.random() > 0.65;
        ctx.fillStyle = isLit ? pal.lit : pal.window;
        ctx.fillRect(wx, y + 10, 46, 38);
        // Grill bars (typical Indian windows)
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(wx + 22, y + 10, 2, 38);
        ctx.fillRect(wx, y + 28, 46, 2);
      }
    }

    // Ground floor rolling shutters
    ctx.fillStyle = '#475569';
    ctx.fillRect(16, 444, 96, 68);
    ctx.fillRect(142, 444, 96, 68);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    for (let sy = 450; sy < 512; sy += 8) {
      ctx.fillRect(16, sy, 96, 2);
      ctx.fillRect(142, sy, 96, 2);
    }

    const t = finalizeTexture(c, maxAniso, 1, 1);
    all.push(t);
    return t;
  });

  // 5. Hospital Facade
  const hCanvas = document.createElement('canvas');
  hCanvas.width = 512;
  hCanvas.height = 256;
  const hctx = hCanvas.getContext('2d')!;
  hctx.fillStyle = '#edf2f7';
  hctx.fillRect(0, 0, 512, 256);
  // Subtle teal medical band
  hctx.fillStyle = '#0284c7';
  hctx.fillRect(0, 178, 512, 24);
  hctx.fillStyle = '#dc2626';
  hctx.fillRect(0, 202, 512, 10);
  // Modern tinted glass bands
  for (let row = 0; row < 3; row++) {
    const ry = 22 + row * 50;
    for (let col = 0; col < 8; col++) {
      const rx = 24 + col * 58;
      hctx.fillStyle = (row + col) % 4 === 0 ? '#bae6fd' : '#38bdf8';
      hctx.fillRect(rx, ry, 42, 32);
      hctx.fillStyle = 'rgba(255,255,255,0.28)';
      hctx.fillRect(rx + 4, ry + 4, 14, 24);
    }
  }
  const hospitalFacade = finalizeTexture(hCanvas, maxAniso, 1, 1);
  all.push(hospitalFacade);

  // 6. Local Bihar shop signboards (Sikta – Bhawanipur)
  const signDefs = [
    { bg: '#b91c1c', fg: '#fef08a', text: 'SIKTA MEDICAL' },
    { bg: '#15803d', fg: '#ffffff', text: 'BHAWANIPUR MART' },
    { bg: '#0369a1', fg: '#ffffff', text: 'BIHAR AUTO WORKS' },
    { bg: '#d97706', fg: '#0f172a', text: 'CHAI & SNACKS' },
    { bg: '#7c2d12', fg: '#fde68a', text: 'SIKTA SWEETS' },
  ];
  const shopSigns = signDefs.map((def) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = def.bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = def.fg;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = def.fg;
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.text, 128, 34);
    const t = finalizeTexture(c, maxAniso, 1, 1);
    all.push(t);
    return t;
  });

  // 7. Soft contact shadow radial texture
  const csCanvas = document.createElement('canvas');
  csCanvas.width = 128;
  csCanvas.height = 128;
  const cctx = csCanvas.getContext('2d')!;
  const grad = cctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(csCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;
  contactShadow.needsUpdate = true;
  all.push(contactShadow);

  return {
    asphaltRoad,
    asphaltIntersection,
    sidewalkTile,
    buildingFacades,
    hospitalFacade,
    shopSigns,
    contactShadow,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

export function createSignTexture(
  text: string,
  bgColor: string,
  textColor: string,
  width = 512,
  height = 128,
  withCross = false
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, width - 6, height - 6);

  if (withCross) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(28, height / 2 - 28, 56, 56);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(48, height / 2 - 20, 16, 40);
    ctx.fillRect(36, height / 2 - 8, 40, 16);
  }

  ctx.fillStyle = textColor;
  ctx.font = `bold ${Math.round(height * 0.42)}px sans-serif`;
  ctx.textAlign = withCross ? 'left' : 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, withCross ? 104 : width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
