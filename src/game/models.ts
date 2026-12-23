import * as THREE from 'three';
import { AmbulanceSpec } from './types';
import { createSignTexture, ProceduralTextures } from './textures';

export interface AmbulanceRig {
  group: THREE.Group;
  leftDoorPivot: THREE.Group;
  rightDoorPivot: THREE.Group;
  wheels: THREE.Object3D[];
  frontWheelPivots: THREE.Object3D[];
  redBeaconMat: THREE.MeshStandardMaterial;
  blueBeaconMat: THREE.MeshStandardMaterial;
  redBeaconLight: THREE.PointLight;
  blueBeaconLight: THREE.PointLight;
  headlightMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  interiorPatient: THREE.Group;
  dispose: () => void;
}

export interface CharacterRig {
  group: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  body: THREE.Group;
  carriedStretcher: THREE.Group;
}

export interface StretcherRig {
  group: THREE.Group;
  patientGroup: THREE.Group;
}

export interface DoctorRig {
  group: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
}

function addContactShadow(
  parent: THREE.Group,
  tex: THREE.CanvasTexture,
  w: number,
  d: number,
  opacity = 0.45
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  parent.add(mesh);
  return mesh;
}

export function buildAmbulance(
  spec: AmbulanceSpec,
  textures: ProceduralTextures,
  withPointLights = true
): AmbulanceRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const L = spec.length;
  const W = spec.width;
  const H = spec.height;
  const wheelRadius = 0.42;
  const chassisBottom = 0.44;
  const boxLen = L * 0.66;
  const cabLen = L * 0.34;
  const boxZ = -L / 2 + boxLen / 2;
  const cabZ = L / 2 - cabLen / 2;

  const paintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: spec.bodyColor,
      metalness: 0.18,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );
  const stripeMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.stripeColor,
      metalness: 0.12,
      roughness: 0.35,
    })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({
      color: spec.accentColor,
      metalness: 0.2,
      roughness: 0.32,
    })
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.55,
      roughness: 0.45,
    })
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.9,
      roughness: 0.16,
    })
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f2538,
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
    })
  );
  const interiorWallMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.1,
    })
  );
  const rubberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x17191d,
      roughness: 0.92,
      metalness: 0.04,
    })
  );
  const redBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  const blueBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.1,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef3c7,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    })
  );
  const brakeLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
      roughness: 0.25,
    })
  );

  // Soft ground contact shadow
  addContactShadow(group, textures.contactShadow, W + 1.4, L + 1.4, 0.52);

  // Lower chassis frame
  const chassis = new THREE.Mesh(
    track(new THREE.BoxGeometry(W - 0.1, 0.28, L - 0.15)),
    darkMetalMat
  );
  chassis.position.set(0, chassisBottom + 0.06, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Hollow rear patient cabin so rear doors open to reveal a real interior!
  const wallThick = 0.12;
  const boxHeight = H - chassisBottom;
  const boxMidY = chassisBottom + boxHeight / 2;

  // Floor
  const boxFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(W, 0.14, boxLen)),
    floorMat
  );
  boxFloor.position.set(0, chassisBottom + 0.12, boxZ);
  boxFloor.receiveShadow = true;
  group.add(boxFloor);

  // Roof
  const boxRoof = new THREE.Mesh(
    track(new THREE.BoxGeometry(W + 0.04, 0.16, boxLen + 0.04)),
    paintMat
  );
  boxRoof.position.set(0, H - 0.08, boxZ);
  boxRoof.castShadow = true;
  group.add(boxRoof);

  // Side walls
  [-1, 1].forEach((side) => {
    const sw = new THREE.Mesh(
      track(new THREE.BoxGeometry(wallThick, boxHeight - 0.18, boxLen)),
      paintMat
    );
    sw.position.set(side * (W / 2 - wallThick / 2), boxMidY, boxZ);
    sw.castShadow = true;
    sw.receiveShadow = true;
    group.add(sw);

    // Side emergency stripes
    const stripe1 = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.03, 0.26, boxLen - 0.12)),
      stripeMat
    );
    stripe1.position.set(side * (W / 2 + 0.015), chassisBottom + 0.65, boxZ);
    group.add(stripe1);

    const stripe2 = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.03, 0.12, boxLen - 0.12)),
      accentMat
    );
    stripe2.position.set(side * (W / 2 + 0.015), chassisBottom + 0.42, boxZ);
    group.add(stripe2);

    // Side tinted rear window
    const win = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.035, 0.56, boxLen * 0.42)),
      glassMat
    );
    win.position.set(side * (W / 2 + 0.012), H - 0.68, boxZ - 0.15);
    group.add(win);

    // Red Cross Emblem on side
    const cx = side * (W / 2 + 0.025);
    const cz = boxZ + boxLen * 0.26;
    const cy = H - 0.68;
    const cv = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.56, 0.18)), stripeMat);
    cv.position.set(cx, cy, cz);
    const ch = new THREE.Mesh(track(new THREE.BoxGeometry(0.02, 0.18, 0.56)), stripeMat);
    ch.position.set(cx, cy, cz);
    group.add(cv, ch);
  });

  // Bulkhead separating cab and patient bay
  const bulkhead = new THREE.Mesh(
    track(new THREE.BoxGeometry(W - wallThick * 2, boxHeight - 0.16, 0.12)),
    interiorWallMat
  );
  bulkhead.position.set(0, boxMidY, boxZ + boxLen / 2 - 0.06);
  group.add(bulkhead);

  // Interior medical bench & cabinet
  const medBench = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.45, 0.48, boxLen - 0.7)),
    interiorWallMat
  );
  medBench.position.set(-W / 2 + 0.36, chassisBottom + 0.42, boxZ);
  group.add(medBench);
  const rail = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 0.55, boxLen - 0.85)),
    stripeMat
  );
  rail.position.set(W / 2 - 0.24, chassisBottom + 0.52, boxZ);
  group.add(rail);

  // Interior loaded patient stretcher (visible once loaded inside!)
  const interiorPatient = createStretcherOnGurney(true).group;
  interiorPatient.scale.set(0.88, 0.88, 0.88);
  interiorPatient.position.set(0.06, chassisBottom + 0.2, boxZ - 0.15);
  interiorPatient.visible = false;
  group.add(interiorPatient);

  // Rear door hinges (animated double doors)
  const rearZ = -L / 2;
  const doorW = (W - wallThick * 2) / 2 - 0.02;
  const doorH = boxHeight - 0.26;

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-W / 2 + wallThick, chassisBottom + 0.18, rearZ);
  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(W / 2 - wallThick, chassisBottom + 0.18, rearZ);

  const buildRearDoor = (sign: number, pivot: THREE.Group) => {
    const panel = new THREE.Mesh(
      track(new THREE.BoxGeometry(doorW, doorH, 0.09)),
      paintMat
    );
    panel.position.set(sign * (doorW / 2), doorH / 2, 0);
    panel.castShadow = true;
    pivot.add(panel);

    const doorWin = new THREE.Mesh(
      track(new THREE.BoxGeometry(doorW * 0.65, doorH * 0.34, 0.11)),
      glassMat
    );
    doorWin.position.set(sign * (doorW / 2), doorH * 0.7, 0);
    pivot.add(doorWin);

    const doorStripe = new THREE.Mesh(
      track(new THREE.BoxGeometry(doorW - 0.06, 0.24, 0.11)),
      stripeMat
    );
    doorStripe.position.set(sign * (doorW / 2), doorH * 0.32, 0);
    pivot.add(doorStripe);

    const handle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.2, 0.06)),
      chromeMat
    );
    handle.position.set(sign * (doorW - 0.16), doorH * 0.44, -0.06);
    pivot.add(handle);
  };
  buildRearDoor(1, leftDoorPivot);
  buildRearDoor(-1, rightDoorPivot);
  group.add(leftDoorPivot, rightDoorPivot);

  // Rear bumper & taillight cluster
  const rearBumper = new THREE.Mesh(
    track(new THREE.BoxGeometry(W + 0.08, 0.24, 0.22)),
    darkMetalMat
  );
  rearBumper.position.set(0, chassisBottom + 0.08, rearZ - 0.06);
  group.add(rearBumper);
  [-1, 1].forEach((s) => {
    const bl = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.32, 0.2, 0.06)),
      brakeLightMat
    );
    bl.position.set(s * (W / 2 - 0.22), chassisBottom + 0.34, rearZ - 0.05);
    group.add(bl);
  });

  // Front cab (nose + windshield + cabin)
  const cabBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(W - 0.06, boxHeight * 0.62, cabLen)),
    paintMat
  );
  cabBody.position.set(0, chassisBottom + boxHeight * 0.31, cabZ);
  cabBody.castShadow = true;
  group.add(cabBody);

  // Sloped upper cab roof
  const upperCab = new THREE.Mesh(
    track(new THREE.BoxGeometry(W - 0.1, boxHeight * 0.38, cabLen * 0.68)),
    paintMat
  );
  upperCab.position.set(0, chassisBottom + boxHeight * 0.78, cabZ - cabLen * 0.16);
  upperCab.castShadow = true;
  group.add(upperCab);

  // Sloped windshield
  const windshield = new THREE.Mesh(
    track(new THREE.BoxGeometry(W - 0.24, 0.76, 0.08)),
    glassMat
  );
  windshield.position.set(0, chassisBottom + boxHeight * 0.73, cabZ + cabLen * 0.18);
  windshield.rotation.x = -0.34;
  group.add(windshield);

  // Side cab windows
  [-1, 1].forEach((s) => {
    const cw = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.62, cabLen * 0.56)),
      glassMat
    );
    cw.position.set(s * (W / 2 - 0.04), chassisBottom + boxHeight * 0.72, cabZ - cabLen * 0.1);
    group.add(cw);

    // Side mirrors
    const mirror = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.28, 0.12)),
      darkMetalMat
    );
    mirror.position.set(s * (W / 2 + 0.1), chassisBottom + boxHeight * 0.66, cabZ + cabLen * 0.12);
    group.add(mirror);
  });

  // Hood sign ("AMBULANCE" badge)
  const hoodSignTex = track(createSignTexture('AMBULANCE', '#ffffff', '#dc2626', 256, 64));
  const hoodSign = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.35, 0.34)),
    track(new THREE.MeshBasicMaterial({ map: hoodSignTex }))
  );
  hoodSign.rotation.x = -Math.PI / 2 + 0.12;
  hoodSign.position.set(0, chassisBottom + boxHeight * 0.63 + 0.02, cabZ + cabLen * 0.26);
  group.add(hoodSign);

  // Header sign above rear roof & front box overhang
  const frontOverhangTex = track(
    createSignTexture(`${spec.codeLabel} · AMBULANCE`, '#dc2626', '#ffffff', 512, 96)
  );
  const frontBanner = new THREE.Mesh(
    track(new THREE.PlaneGeometry(W - 0.24, 0.38)),
    track(new THREE.MeshBasicMaterial({ map: frontOverhangTex }))
  );
  frontBanner.position.set(0, H - 0.26, boxZ + boxLen / 2 + 0.015);
  group.add(frontBanner);

  // Front chrome grille & bumper
  const frontZ = L / 2;
  const grille = new THREE.Mesh(
    track(new THREE.BoxGeometry(W * 0.56, 0.42, 0.08)),
    darkMetalMat
  );
  grille.position.set(0, chassisBottom + 0.42, frontZ + 0.01);
  group.add(grille);

  for (let i = -1; i <= 1; i++) {
    const slat = new THREE.Mesh(
      track(new THREE.BoxGeometry(W * 0.5, 0.05, 0.09)),
      chromeMat
    );
    slat.position.set(0, chassisBottom + 0.42 + i * 0.11, frontZ + 0.02);
    group.add(slat);
  }

  const frontBumper = new THREE.Mesh(
    track(new THREE.BoxGeometry(W + 0.08, 0.28, 0.22)),
    spec.style === 'interceptor' ? accentMat : darkMetalMat
  );
  frontBumper.position.set(0, chassisBottom + 0.1, frontZ + 0.04);
  group.add(frontBumper);

  // Headlights
  [-1, 1].forEach((s) => {
    const hl = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.38, 0.22, 0.08)),
      headlightMat
    );
    hl.position.set(s * (W / 2 - 0.28), chassisBottom + 0.46, frontZ + 0.02);
    group.add(hl);
  });

  // Emergency roof lightbar
  const barBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(W * 0.72, 0.08, 0.42)),
    darkMetalMat
  );
  barBase.position.set(0, H + 0.04, boxZ + boxLen / 2 - 0.55);
  group.add(barBase);

  const redPod = new THREE.Mesh(
    track(new THREE.BoxGeometry(W * 0.26, 0.18, 0.32)),
    redBeaconMat
  );
  redPod.position.set(-W * 0.2, H + 0.14, boxZ + boxLen / 2 - 0.55);
  group.add(redPod);

  const bluePod = new THREE.Mesh(
    track(new THREE.BoxGeometry(W * 0.26, 0.18, 0.32)),
    blueBeaconMat
  );
  bluePod.position.set(W * 0.2, H + 0.14, boxZ + boxLen / 2 - 0.55);
  group.add(bluePod);

  const centerPod = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.16, 0.26)),
    chromeMat
  );
  centerPod.position.set(0, H + 0.13, boxZ + boxLen / 2 - 0.55);
  group.add(centerPod);

  // Flashing rear mini beacons
  const rearRed = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.14, 0.12)),
    redBeaconMat
  );
  rearRed.position.set(-W * 0.34, H + 0.08, rearZ + 0.18);
  const rearBlue = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 0.14, 0.12)),
    blueBeaconMat
  );
  rearBlue.position.set(W * 0.34, H + 0.08, rearZ + 0.18);
  group.add(rearRed, rearBlue);

  const redBeaconLight = new THREE.PointLight(0xff2222, 0, 18, 1.8);
  redBeaconLight.position.set(-0.6, H + 0.5, boxZ + boxLen / 2 - 0.5);
  const blueBeaconLight = new THREE.PointLight(0x2563eb, 0, 18, 1.8);
  blueBeaconLight.position.set(0.6, H + 0.5, boxZ + boxLen / 2 - 0.5);
  if (withPointLights) {
    group.add(redBeaconLight, blueBeaconLight);
  }

  // Wheels (4 rolling wheels with steering pivots on front axle)
  const wheels: THREE.Object3D[] = [];
  const frontWheelPivots: THREE.Object3D[] = [];
  const wheelGeo = track(new THREE.CylinderGeometry(wheelRadius, wheelRadius, 0.32, 16));
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(wheelRadius * 0.56, wheelRadius * 0.56, 0.34, 12));
  rimGeo.rotateZ(Math.PI / 2);

  const axleZFront = L / 2 - 1.02;
  const axleZRear = -L / 2 + 1.16;

  [
    { x: -W / 2 + 0.06, z: axleZFront, front: true },
    { x: W / 2 - 0.06, z: axleZFront, front: true },
    { x: -W / 2 + 0.06, z: axleZRear, front: false },
    { x: W / 2 - 0.06, z: axleZRear, front: false },
  ].forEach((pos) => {
    const pivot = new THREE.Group();
    pivot.position.set(pos.x, wheelRadius, pos.z);
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, rubberMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    wheel.add(tire, rim);
    pivot.add(wheel);
    group.add(pivot);
    wheels.push(wheel);
    if (pos.front) frontWheelPivots.push(pivot);
  });

  return {
    group,
    leftDoorPivot,
    rightDoorPivot,
    wheels,
    frontWheelPivots,
    redBeaconMat,
    blueBeaconMat,
    redBeaconLight,
    blueBeaconLight,
    headlightMat,
    brakeLightMat,
    interiorPatient,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function createStretcherOnGurney(withPatient: boolean): StretcherRig {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.85,
    roughness: 0.25,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
  });
  const mattressMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.72,
  });
  const pillowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.85,
  });

  // Top bed frame
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 1.95), frameMat);
  deck.position.y = 0.68;
  group.add(deck);

  // Mattress
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 1.88), mattressMat);
  mattress.position.y = 0.76;
  group.add(mattress);

  // Pillow
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.28), pillowMat);
  pillow.position.set(0, 0.84, 0.72);
  group.add(pillow);

  // Side safety rails
  [-1, 1].forEach((s) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 1.3), frameMat);
    rail.position.set(s * 0.36, 0.86, 0);
    group.add(rail);
  });

  // Folding legs + caster wheels
  const legPositions = [
    [-0.28, -0.72],
    [0.28, -0.72],
    [-0.28, 0.72],
    [0.28, 0.72],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05), frameMat);
    leg.position.set(lx, 0.36, lz);
    group.add(leg);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(lx, 0.08, lz);
    group.add(wheel);
  });

  // Supine patient figure
  const patientGroup = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68b62, roughness: 0.7 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const bandageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), skinMat);
  pHead.position.set(0, 0.95, 0.68);
  const pBandage = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.24), bandageMat);
  pBandage.position.set(0, 1.02, 0.68);
  const pTorso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.62), shirtMat);
  pTorso.position.set(0, 0.91, 0.2);
  const pLegs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.76), pantMat);
  pLegs.position.set(0, 0.9, -0.48);
  const pBlanket = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.08, 0.88),
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.88 })
  );
  pBlanket.position.set(0, 0.98, -0.25);

  patientGroup.add(pHead, pBandage, pTorso, pLegs, pBlanket);
  patientGroup.visible = withPatient;
  group.add(patientGroup);

  return { group, patientGroup };
}

export function buildParamedic(textures: ProceduralTextures): CharacterRig {
  const group = new THREE.Group();
  addContactShadow(group, textures.contactShadow, 1.2, 1.2, 0.42);

  const body = new THREE.Group();
  group.add(body);

  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x0f4c81, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.62 });
  const reflectiveMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.25,
    metalness: 0.6,
    roughness: 0.25,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc2865e, roughness: 0.7 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
  const medkitMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.28), uniformMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  body.add(torso);

  // High-vis vest strips
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.3), vestMat);
  vest.position.y = 1.17;
  body.add(vest);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.06, 0.31), reflectiveMat);
  strip.position.y = 1.07;
  body.add(strip);

  // Backpack medkit
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.14), medkitMat);
  pack.position.set(0, 1.18, -0.21);
  body.add(pack);

  // Head + EMS Cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  body.add(head);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 12), uniformMat);
  cap.position.y = 1.77;
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.16), uniformMat);
  brim.position.set(0, 1.73, 0.16);
  body.add(cap, brim);

  // Arms
  const makeArm = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.32, 1.4, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.52, 0.15), uniformMat);
    upper.position.y = -0.24;
    upper.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), skinMat);
    hand.position.y = -0.52;
    pivot.add(upper, hand);
    body.add(pivot);
    return pivot;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs
  const makeLeg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.13, 0.88, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 0.19), uniformMat);
    leg.position.y = -0.34;
    leg.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.28), bootMat);
    boot.position.set(0, -0.78, 0.04);
    pivot.add(leg, boot);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Carried stretcher attached right in front of paramedic
  const carriedStretcher = createStretcherOnGurney(true).group;
  carriedStretcher.position.set(0, 0.05, 1.32);
  carriedStretcher.visible = false;
  group.add(carriedStretcher);

  return { group, leftArm, rightArm, leftLeg, rightLeg, body, carriedStretcher };
}

export function buildInjuredPatient(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, textures.contactShadow, 1.8, 1.2, 0.45);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc2865e, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const bandageMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.68), shirtMat);
  torso.position.set(0, 0.16, 0.05);
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
  head.position.set(0, 0.2, 0.56);
  head.castShadow = true;
  const bandage = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.24), bandageMat);
  bandage.position.set(0, 0.28, 0.56);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.78), pantMat);
  legs.position.set(0.06, 0.14, -0.62);
  legs.rotation.y = 0.22;
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.52), skinMat);
  armL.position.set(-0.32, 0.12, 0.14);
  armL.rotation.y = 0.45;
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.48), skinMat);
  armR.position.set(0.32, 0.14, 0.2);
  armR.rotation.y = -0.35;

  g.add(torso, head, bandage, legs, armL, armR);
  return g;
}

export function buildDoctor(textures: ProceduralTextures): DoctorRig {
  const group = new THREE.Group();
  addContactShadow(group, textures.contactShadow, 1.1, 1.1, 0.35);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const scrubMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.72 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97c54, roughness: 0.7 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.26), coatMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.28), scrubMat);
  inner.position.y = 1.2;
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.84, 0.2), scrubMat);
  legs.position.y = 0.44;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
  head.position.y = 1.66;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), hairMat);
  hair.position.set(0, 1.78, -0.02);

  const makeArm = (s: number) => {
    const p = new THREE.Group();
    p.position.set(s * 0.3, 1.4, 0);
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.14), coatMat);
    a.position.y = -0.24;
    p.add(a);
    group.add(p);
    return p;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  group.add(torso, inner, legs, head, hair);
  return { group, rightArm, leftArm };
}

export function buildAutoRickshaw(textures: ProceduralTextures): THREE.Group {
  const g = new THREE.Group();
  addContactShadow(g, textures.contactShadow, 2.0, 3.2, 0.42);
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45, metalness: 0.15 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.15 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.3 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 2.45), greenMat);
  base.position.set(0, 0.56, -0.1);
  base.castShadow = true;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.52, 0.72), yellowMat);
  hood.position.set(0, 0.62, 0.95);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 2.3), canopyMat);
  roof.position.set(0, 1.66, -0.15);
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.86, 0.12), yellowMat);
  backPanel.position.set(0, 1.24, -1.25);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.08), glassMat);
  windshield.position.set(0, 1.24, 0.82);

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wf = new THREE.Mesh(wheelGeo, tireMat);
  wf.position.set(0, 0.28, 1.05);
  const wbl = new THREE.Mesh(wheelGeo, tireMat);
  wbl.position.set(-0.62, 0.28, -0.82);
  const wbr = new THREE.Mesh(wheelGeo, tireMat);
  wbr.position.set(0.62, 0.28, -0.82);

  const hl = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  hl.position.set(0, 0.68, 1.32);

  g.add(base, hood, roof, backPanel, windshield, wf, wbl, wbr, hl);
  return g;
}

export function buildTrafficCar(
  color: number,
  isBus: boolean,
  textures: ProceduralTextures
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.34,
    metalness: 0.25,
    clearcoat: 0.6,
  });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.92 });
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  if (isBus) {
    addContactShadow(g, textures.contactShadow, 3.2, 8.8, 0.45);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.3, 7.8), bodyMat);
    body.position.y = 1.6;
    body.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.49, 0.35, 7.82),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    stripe.position.y = 1.15;
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.72, 6.8), glassMat);
    winBand.position.y = 2.05;
    const wGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 12);
    wGeo.rotateZ(Math.PI / 2);
    [
      [-1.12, 2.4],
      [1.12, 2.4],
      [-1.12, -2.4],
      [1.12, -2.4],
    ].forEach(([x, z]) => {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(x, 0.46, z);
      g.add(w);
    });
    g.add(body, stripe, winBand);
    return g;
  }

  addContactShadow(g, textures.contactShadow, 2.4, 4.8, 0.42);
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.68, 4.1), bodyMat);
  lower.position.y = 0.68;
  lower.castShadow = true;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.58, 2.1), bodyMat);
  cabin.position.set(0, 1.28, -0.15);
  cabin.castShadow = true;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.46, 1.85), glassMat);
  glass.position.set(0, 1.26, -0.15);

  const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 12);
  wGeo.rotateZ(Math.PI / 2);
  [
    [-0.86, 1.25],
    [0.86, 1.25],
    [-0.86, -1.25],
    [0.86, -1.25],
  ].forEach(([x, z]) => {
    const w = new THREE.Mesh(wGeo, tireMat);
    w.position.set(x, 0.32, z);
    g.add(w);
  });
  [-0.6, 0.6].forEach((x) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), hlMat);
    h.position.set(x, 0.72, 2.06);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.06), tlMat);
    t.position.set(x, 0.72, -2.06);
    g.add(h, t);
  });

  g.add(lower, cabin, glass);
  return g;
}

export function buildScooter(color = 0x0284c7): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 1.45), bodyMat);
  deck.position.y = 0.34;
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.68, 0.32), bodyMat);
  front.position.set(0, 0.68, 0.56);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.08), tireMat);
  handle.position.set(0, 1.02, 0.54);
  const wGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10);
  wGeo.rotateZ(Math.PI / 2);
  const w1 = new THREE.Mesh(wGeo, tireMat);
  w1.position.set(0, 0.22, 0.56);
  const w2 = new THREE.Mesh(wGeo, tireMat);
  w2.position.set(0, 0.22, -0.52);
  g.add(deck, front, handle, w1, w2);
  return g;
}

export function buildPedestrian(color: number): THREE.Group {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97c54, roughness: 0.72 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.54, 0.22), shirtMat);
  torso.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), skinMat);
  head.position.y = 1.54;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.15), pantMat);
  legL.position.set(-0.09, 0.4, 0);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.15), pantMat);
  legR.position.set(0.09, 0.4, 0);
  g.add(torso, head, legL, legR);
  return g;
}

export function buildStreetLight(lampMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.4 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 6.2, 8), poleMat);
  pole.position.y = 3.1;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.8), poleMat);
  arm.position.set(0, 6.1, 0.85);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.58), lampMat);
  lamp.position.set(0, 6.0, 1.65);
  g.add(pole, arm, lamp);
  return g;
}

export function buildTree(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2f6e3a, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3e8746, roughness: 0.85 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 3.2, 8), trunkMat);
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), leafMat1);
  c1.position.set(0, 4.1, 0);
  c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), leafMat2);
  c2.position.set(0.9, 4.9, 0.6);
  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), leafMat2);
  c3.position.set(-0.9, 4.6, -0.5);
  g.add(trunk, c1, c2, c3);
  return g;
}
