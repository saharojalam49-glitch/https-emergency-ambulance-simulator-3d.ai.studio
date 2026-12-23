import * as THREE from 'three';
import {
  CITY_HALF_SIZE,
  HOSPITAL_BAY_POS,
  HOSPITAL_POS,
  ROAD_COORDS,
  ROAD_WIDTH,
  SIDEWALK_WIDTH,
} from './data';
import {
  buildAutoRickshaw,
  buildDoctor,
  buildPedestrian,
  buildStreetLight,
  buildTrafficCar,
  buildTree,
  DoctorRig,
} from './models';
import { createSignTexture, ProceduralTextures } from './textures';

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TrafficActor {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  laneCoord: number; // fixed coordinate perpendicular to travel
  pos: number; // coordinate along axis
  baseSpeed: number;
  speed: number;
  halfLen: number;
}

export interface PedestrianActor {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: 1 | -1;
  fixedCoord: number;
  pos: number;
  speed: number;
  minPos: number;
  maxPos: number;
  walkPhase: number;
}

export interface CityWorld {
  group: THREE.Group;
  colliders: BoxCollider[];
  traffic: TrafficActor[];
  pedestrians: PedestrianActor[];
  doctors: DoctorRig[];
  lampMat: THREE.MeshStandardMaterial;
  hospitalCrossMat: THREE.MeshStandardMaterial;
  update: (
    dt: number,
    ambX: number,
    ambZ: number,
    sirenOn: boolean,
    isDelivering: boolean,
    elapsed: number
  ) => void;
  setPopulation: (trafficCount: number, pedCount: number) => void;
  dispose: () => void;
}

export function buildIndianCity(textures: ProceduralTextures): CityWorld {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const traffic: TrafficActor[] = [];
  const pedestrians: PedestrianActor[] = [];
  const doctors: DoctorRig[] = [];

  // Shared lamp emissive material (brightens automatically at dusk/night)
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  const hospitalCrossMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  // 1. Extended ground base (prevents horizon void)
  const baseGround = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: 0x6b7268, roughness: 0.96, metalness: 0.0 })
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.05;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // 2. Road grid (5x5 Indian avenues)
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltRoad,
    roughness: 0.88,
    metalness: 0.04,
  });
  const intMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltIntersection,
    roughness: 0.88,
    metalness: 0.04,
  });
  const swMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalkTile,
    roughness: 0.92,
    metalness: 0.02,
  });

  const span = CITY_HALF_SIZE - ROAD_WIDTH / 2;
  const segLen = 70 - ROAD_WIDTH; // 56m between intersections

  // Intersections
  ROAD_COORDS.forEach((rx) => {
    ROAD_COORDS.forEach((rz) => {
      const tile = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_WIDTH), intMat);
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(rx, 0.01, rz);
      tile.receiveShadow = true;
      group.add(tile);
    });
  });

  // Straight road segments between intersections
  const segGeoZ = new THREE.PlaneGeometry(ROAD_WIDTH, segLen);
  const segGeoX = new THREE.PlaneGeometry(ROAD_WIDTH, segLen);
  ROAD_COORDS.forEach((rc) => {
    for (let i = 0; i < ROAD_COORDS.length - 1; i++) {
      const mid = (ROAD_COORDS[i] + ROAD_COORDS[i + 1]) / 2;

      // Vertical (along Z)
      const sz = new THREE.Mesh(segGeoZ, roadMat);
      sz.rotation.x = -Math.PI / 2;
      sz.position.set(rc, 0.01, mid);
      sz.receiveShadow = true;
      group.add(sz);

      // Horizontal (along X)
      const sx = new THREE.Mesh(segGeoX, roadMat);
      sx.rotation.x = -Math.PI / 2;
      sx.rotation.z = Math.PI / 2;
      sx.position.set(mid, 0.01, rc);
      sx.receiveShadow = true;
      group.add(sx);
    }

    // Outer approach stubs for natural horizon feel
    [-1, 1].forEach((dir) => {
      const stubPos = dir * (140 + ROAD_WIDTH / 2 + 24);
      const vz = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 48), roadMat);
      vz.rotation.x = -Math.PI / 2;
      vz.position.set(rc, 0.01, stubPos);
      group.add(vz);

      const hx = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 48), roadMat);
      hx.rotation.x = -Math.PI / 2;
      hx.rotation.z = Math.PI / 2;
      hx.position.set(stubPos, 0.01, rc);
      group.add(hx);
    });
  });

  // Deterministic pseudo-random helper
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // 3. City blocks between road coordinates
  const blockCenters = [-105, -35, 35, 105];
  const blockFullSize = 70 - ROAD_WIDTH; // 56m

  const addBuilding = (
    x: number,
    z: number,
    w: number,
    d: number,
    h: number,
    facadeIdx: number,
    addShopSign: boolean
  ) => {
    const mat = new THREE.MeshStandardMaterial({
      map: textures.buildingFacades[facadeIdx % textures.buildingFacades.length],
      roughness: 0.84,
      metalness: 0.05,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x7a7e84,
      roughness: 0.92,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [
      mat,
      mat,
      roofMat,
      roofMat,
      mat,
      mat,
    ]);
    mesh.position.set(x, h / 2 + 0.16, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Parapet wall + rooftop water tank (authentic Indian skyline detail)
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.65, d + 0.3), roofMat);
    parapet.position.set(x, h + 0.45, z);
    group.add(parapet);

    if (rand() > 0.35) {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.9, 1.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })
      );
      tank.position.set(x + (rand() - 0.5) * (w * 0.4), h + 1.4, z + (rand() - 0.5) * (d * 0.4));
      group.add(tank);
    }

    if (addShopSign) {
      const signTex = textures.shopSigns[Math.floor(rand() * textures.shopSigns.length)];
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(w * 0.72, 7.2), 1.6),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      sign.position.set(x, 3.6, z + d / 2 + 0.08);
      group.add(sign);
    }

    colliders.push({
      minX: x - w / 2 - 0.4,
      maxX: x + w / 2 + 0.4,
      minZ: z - d / 2 - 0.4,
      maxZ: z + d / 2 + 0.4,
    });
  };

  blockCenters.forEach((bx) => {
    blockCenters.forEach((bz) => {
      // Reserve north-central area for the Hospital complex & Emergency drop-off plaza
      const isHospitalZone = Math.abs(bx) < 40 && bz === -105;

      // Sidewalk platform
      const sw = new THREE.Mesh(
        new THREE.BoxGeometry(blockFullSize, 0.16, blockFullSize),
        swMat
      );
      sw.position.set(bx, 0.08, bz);
      sw.receiveShadow = true;
      group.add(sw);

      // Street lights at corners
      [
        [-blockFullSize / 2 + 1.2, -blockFullSize / 2 + 1.2],
        [blockFullSize / 2 - 1.2, blockFullSize / 2 - 1.2],
      ].forEach(([lx, lz]) => {
        const sl = buildStreetLight(lampMat);
        sl.position.set(bx + lx, 0.16, bz + lz);
        sl.rotation.y = lx < 0 ? Math.PI : 0;
        group.add(sl);
      });

      if (isHospitalZone) {
        return; // Hospital sits across x=0 between [-35, -105] and [35, -105]
      }

      // Lotus park plaza block at (35, 35) for scenic visual variety
      if (bx === 35 && bz === 35) {
        const grass = new THREE.Mesh(
          new THREE.BoxGeometry(blockFullSize - 6, 0.1, blockFullSize - 6),
          new THREE.MeshStandardMaterial({ color: 0x4d8b46, roughness: 0.94 })
        );
        grass.position.set(bx, 0.2, bz);
        grass.receiveShadow = true;
        group.add(grass);

        const fountain = new THREE.Mesh(
          new THREE.CylinderGeometry(5.5, 6.2, 0.75, 16),
          new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 })
        );
        fountain.position.set(bx, 0.55, bz);
        group.add(fountain);
        const water = new THREE.Mesh(
          new THREE.CylinderGeometry(4.8, 4.8, 0.2, 16),
          new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.18, metalness: 0.2 })
        );
        water.position.set(bx, 0.86, bz);
        group.add(water);
        colliders.push({ minX: bx - 6.2, maxX: bx + 6.2, minZ: bz - 6.2, maxZ: bz + 6.2 });

        [
          [-16, -16],
          [16, -16],
          [-16, 16],
          [16, 16],
          [0, -18],
          [0, 18],
        ].forEach(([tx, tz]) => {
          const t = buildTree();
          t.position.set(bx + tx, 0.2, bz + tz);
          group.add(t);
        });
        return;
      }

      // Place 3–4 colorful Indian buildings per block
      const pad = SIDEWALK_WIDTH + 2.5;
      const inner = blockFullSize - pad * 2;
      const subW = inner / 2 - 2.2;
      const subD = inner / 2 - 2.2;

      const slots = [
        [-subW / 2 - 1.2, -subD / 2 - 1.2],
        [subW / 2 + 1.2, -subD / 2 - 1.2],
        [-subW / 2 - 1.2, subD / 2 + 1.2],
        [subW / 2 + 1.2, subD / 2 + 1.2],
      ];

      slots.forEach(([ox, oz], idx) => {
        if (rand() < 0.16 && idx === 3) {
          const t = buildTree();
          t.position.set(bx + ox, 0.16, bz + oz);
          group.add(t);
          return;
        }
        const h = 9 + Math.floor(rand() * 14);
        addBuilding(
          bx + ox,
          bz + oz,
          subW * (0.88 + rand() * 0.12),
          subD * (0.88 + rand() * 0.12),
          h,
          Math.floor(rand() * textures.buildingFacades.length),
          oz > 0
        );
      });

      // Roadside shade tree
      const tree = buildTree();
      tree.position.set(bx + blockFullSize / 2 - 3.0, 0.16, bz - blockFullSize / 2 + 3.0);
      group.add(tree);
    });
  });

  // 4. City General Hospital Complex (focal landmark with wide ER drop-off bay at z=-78)
  const hospitalGroup = new THREE.Group();
  const hospMainMat = new THREE.MeshStandardMaterial({
    map: textures.hospitalFacade,
    roughness: 0.45,
    metalness: 0.15,
  });
  const hospTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
  });
  const hospAccentMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.4,
  });

  // Wide paved ER courtyard plaza
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(58, 0.16, 48),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
  );
  plaza.position.set(HOSPITAL_POS[0], 0.08, -101);
  plaza.receiveShadow = true;
  hospitalGroup.add(plaza);

  // Main multi-story building
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(42, 22, 18), hospMainMat);
  mainWing.position.set(HOSPITAL_POS[0], 11.16, -110);
  mainWing.castShadow = true;
  mainWing.receiveShadow = true;
  hospitalGroup.add(mainWing);

  // Top parapet + helipad roof accent
  const hospTop = new THREE.Mesh(new THREE.BoxGeometry(43, 1.2, 19), hospTrimMat);
  hospTop.position.set(HOSPITAL_POS[0], 22.6, -110);
  hospitalGroup.add(hospTop);

  // Big Red Cross Beacon on top front
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(2.0, 6.2, 0.8), hospitalCrossMat);
  crossV.position.set(HOSPITAL_POS[0], 19.2, -100.6);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.0, 0.8), hospitalCrossMat);
  crossH.position.set(HOSPITAL_POS[0], 19.2, -100.6);
  hospitalGroup.add(crossV, crossH);

  // Emergency sign banner
  const hospBannerTex = createSignTexture(
    'SIKTA · BHAWANIPUR HOSPITAL',
    '#0f172a',
    '#ffffff',
    1024,
    160,
    true
  );
  const hospBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 3.6),
    new THREE.MeshBasicMaterial({ map: hospBannerTex })
  );
  hospBanner.position.set(HOSPITAL_POS[0], 9.8, -100.9);
  hospitalGroup.add(hospBanner);

  // Drive-under ER Drop-off Canopy at z=-84..-98 (high clearance for ambulances)
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(20, 0.7, 14), hospTrimMat);
  canopyRoof.position.set(HOSPITAL_POS[0], 5.6, -93.5);
  canopyRoof.castShadow = true;
  hospitalGroup.add(canopyRoof);
  const canopyStripe = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.45, 14.2), hospAccentMat);
  canopyStripe.position.set(HOSPITAL_POS[0], 5.85, -93.5);
  hospitalGroup.add(canopyStripe);

  const erSignTex = createSignTexture('EMERGENCY BAY', '#dc2626', '#ffffff', 512, 96);
  const erSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.6, 1.5),
    new THREE.MeshBasicMaterial({ map: erSignTex })
  );
  erSign.position.set(HOSPITAL_POS[0], 5.75, -86.4);
  hospitalGroup.add(erSign);

  // Canopy pillars outside driving path
  [-8.8, 8.8].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5.6, 10), hospTrimMat);
    pillar.position.set(HOSPITAL_POS[0] + px, 2.8, -88.2);
    hospitalGroup.add(pillar);
  });

  // Painted ER Bay Box on the asphalt right at HOSPITAL_BAY_POS
  const bayOutline = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 10),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  bayOutline.rotation.x = -Math.PI / 2;
  bayOutline.position.set(HOSPITAL_BAY_POS[0], 0.04, HOSPITAL_BAY_POS[1]);
  hospitalGroup.add(bayOutline);

  // Decorative trees flanking hospital plaza
  [-22, 22].forEach((tx) => {
    const t = buildTree();
    t.position.set(tx, 0.16, -86);
    hospitalGroup.add(t);
  });

  // Main hospital building collider (leave ER bay & canopy clear!)
  colliders.push({
    minX: HOSPITAL_POS[0] - 21.5,
    maxX: HOSPITAL_POS[0] + 21.5,
    minZ: -119.5,
    maxZ: -100.5,
  });

  // Two doctors standing by ER entrance welcoming ambulance
  const doc1 = buildDoctor(textures);
  doc1.group.position.set(-4.6, 0.16, -86.5);
  doc1.group.rotation.y = 0.2;
  const doc2 = buildDoctor(textures);
  doc2.group.position.set(4.6, 0.16, -86.5);
  doc2.group.rotation.y = -0.2;
  doctors.push(doc1, doc2);
  hospitalGroup.add(doc1.group, doc2.group);

  group.add(hospitalGroup);

  // 5. Perimeter skyline ring so the city stretches naturally into horizon fog
  const outerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const dist = 218 + (i % 3) * 18;
    const h = 14 + (i % 5) * 8;
    const w = 16 + (i % 4) * 6;
    const d = 16 + ((i + 1) % 3) * 6;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), outerMat);
    b.position.set(Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist);
    b.rotation.y = angle;
    group.add(b);
  }

  // 6. Traffic pool (Indian left-hand driving lanes)
  const carColors = [0xe2e8f0, 0xfacc15, 0x0ea5e9, 0xf97316, 0xdc2626, 0x64748b, 0x10b981];
  const maxTraffic = 26;
  for (let i = 0; i < maxTraffic; i++) {
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const dir: 1 | -1 = i % 4 < 2 ? 1 : -1;
    const roadCoord = ROAD_COORDS[(i * 3) % ROAD_COORDS.length];
    // Left-hand traffic lane offset (Indian driving rules)
    const laneOffset = axis === 'x' ? (dir === 1 ? -3.4 : 3.4) : dir === 1 ? 3.4 : -3.4;
    const isRick = i % 3 === 0;
    const isBus = !isRick && i % 7 === 0;
    const mesh = isRick
      ? buildAutoRickshaw(textures)
      : buildTrafficCar(carColors[i % carColors.length], isBus, textures);

    const pos = -span + rand() * (span * 2);
    const halfLen = isBus ? 4.2 : isRick ? 1.5 : 2.3;
    const baseSpeed = isBus ? 7.0 : isRick ? 6.2 : 8.5 + rand() * 3.8;

    const actor: TrafficActor = {
      mesh,
      axis,
      dir,
      laneCoord: roadCoord + laneOffset,
      pos,
      baseSpeed,
      speed: baseSpeed,
      halfLen,
    };

    if (axis === 'x') {
      mesh.position.set(pos, 0, actor.laneCoord);
      mesh.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      mesh.position.set(actor.laneCoord, 0, pos);
      mesh.rotation.y = dir === 1 ? 0 : Math.PI;
    }

    traffic.push(actor);
    group.add(mesh);
  }

  // 7. Pedestrian pool walking on sidewalks
  const pedColors = [0xf43f5e, 0x0ea5e9, 0xf59e0b, 0x10b981, 0xa855f7, 0xf8fafc, 0x14b8a6];
  const maxPeds = 26;
  for (let i = 0; i < maxPeds; i++) {
    const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
    const dir: 1 | -1 = i % 4 < 2 ? 1 : -1;
    const roadCoord = ROAD_COORDS[(i * 2 + 1) % ROAD_COORDS.length];
    const side = i % 3 === 0 ? -1 : 1;
    const fixedCoord = roadCoord + side * (ROAD_WIDTH / 2 + 1.8);
    const segIdx = i % 4;
    const minPos = ROAD_COORDS[segIdx] + ROAD_WIDTH / 2 + 2;
    const maxPos = ROAD_COORDS[segIdx + 1] - ROAD_WIDTH / 2 - 2;
    const pos = minPos + rand() * (maxPos - minPos);
    const mesh = buildPedestrian(pedColors[i % pedColors.length]);
    if (axis === 'x') {
      mesh.position.set(pos, 0.16, fixedCoord);
      mesh.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      mesh.position.set(fixedCoord, 0.16, pos);
      mesh.rotation.y = dir === 1 ? 0 : Math.PI;
    }
    pedestrians.push({
      mesh,
      axis,
      dir,
      fixedCoord,
      pos,
      speed: 1.2 + rand() * 0.9,
      minPos,
      maxPos,
      walkPhase: rand() * Math.PI * 2,
    });
    group.add(mesh);
  }

  const setPopulation = (trafficCount: number, pedCount: number) => {
    traffic.forEach((t, i) => {
      t.mesh.visible = i < trafficCount;
    });
    pedestrians.forEach((p, i) => {
      p.mesh.visible = i < pedCount;
    });
  };

  const update = (
    dt: number,
    ambX: number,
    ambZ: number,
    sirenOn: boolean,
    isDelivering: boolean,
    elapsed: number
  ) => {
    // Pulse hospital rooftop cross softly
    hospitalCrossMat.emissiveIntensity = 1.0 + Math.sin(elapsed * 4.5) * 0.55;

    // Update doctors beckoning/waving at ER bay
    doctors.forEach((d, idx) => {
      const waveFreq = isDelivering ? 9.0 : 3.2;
      d.rightArm.rotation.z = isDelivering
        ? -2.1 + Math.sin(elapsed * waveFreq + idx) * 0.45
        : -0.35 + Math.sin(elapsed * waveFreq + idx) * 0.18;
      if (isDelivering) {
        d.group.position.z = THREE.MathUtils.lerp(d.group.position.z, -81.5, dt * 1.4);
      } else {
        d.group.position.z = THREE.MathUtils.lerp(d.group.position.z, -86.5, dt * 2.0);
      }
    });

    // Update traffic actors
    for (let i = 0; i < traffic.length; i++) {
      const t = traffic[i];
      if (!t.mesh.visible) continue;

      const x = t.axis === 'x' ? t.pos : t.laneCoord;
      const z = t.axis === 'z' ? t.pos : t.laneCoord;
      const distAmb = Math.hypot(x - ambX, z - ambZ);

      // Polite Indian ambulance yielding when siren is active nearby
      let targetSpeed = t.baseSpeed;
      if (distAmb < 10) {
        targetSpeed = 0;
      } else if (sirenOn && distAmb < 26) {
        targetSpeed = t.baseSpeed * 0.25;
      }

      t.speed = THREE.MathUtils.lerp(t.speed, targetSpeed, dt * 4);
      t.pos += t.dir * t.speed * dt;
      if (t.pos > 158) t.pos = -158;
      if (t.pos < -158) t.pos = 158;

      if (t.axis === 'x') {
        t.mesh.position.set(t.pos, 0, t.laneCoord);
      } else {
        t.mesh.position.set(t.laneCoord, 0, t.pos);
      }
    }

    // Update pedestrians
    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i];
      if (!p.mesh.visible) continue;
      p.pos += p.dir * p.speed * dt;
      if (p.pos > p.maxPos) {
        p.pos = p.maxPos;
        p.dir = -1;
      } else if (p.pos < p.minPos) {
        p.pos = p.minPos;
        p.dir = 1;
      }
      p.walkPhase += dt * 7.5;
      const bob = Math.abs(Math.sin(p.walkPhase)) * 0.06;
      if (p.axis === 'x') {
        p.mesh.position.set(p.pos, 0.16 + bob, p.fixedCoord);
        p.mesh.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.mesh.position.set(p.fixedCoord, 0.16 + bob, p.pos);
        p.mesh.rotation.y = p.dir === 1 ? 0 : Math.PI;
      }
    }
  };

  const dispose = () => {
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
        else m.material?.dispose();
      }
    });
  };

  return {
    group,
    colliders,
    traffic,
    pedestrians,
    doctors,
    lampMat,
    hospitalCrossMat,
    update,
    setPopulation,
    dispose,
  };
}
