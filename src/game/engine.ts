import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AMBULANCES,
  CITY_HALF_SIZE,
  computeCityRoute,
  DRIVERS,
  HOSPITAL_BAY_POS,
  MISSIONS,
} from './data';
import { GameAudio } from './audio';
import {
  AmbulanceRig,
  buildAmbulance,
  buildAutoRickshaw,
  buildInjuredPatient,
  buildParamedic,
  buildScooter,
  buildTrafficCar,
  CharacterRig,
  createStretcherOnGurney,
  StretcherRig,
} from './models';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  AmbulanceSpec,
  CameraMode,
  ControlState,
  DriverSpec,
  GameSettings,
  HudSnapshot,
  MissionDef,
  MissionPhase,
  MissionResult,
  TimeOfDay,
} from './types';
import { buildIndianCity, CityWorld } from './world';

const TIME_THEMES: Record<
  TimeOfDay,
  {
    sky: number;
    fogNear: number;
    fogFar: number;
    sunColor: number;
    sunInt: number;
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    lampEmissive: number;
    exposure: number;
  }
> = {
  morning: {
    sky: 0xbfdcf5,
    fogNear: 95,
    fogFar: 290,
    sunColor: 0xfff4d6,
    sunInt: 2.1,
    hemiSky: 0xdbeafe,
    hemiGround: 0x8d7b68,
    hemiInt: 0.95,
    lampEmissive: 0.15,
    exposure: 1.12,
  },
  afternoon: {
    sky: 0xdbe6f0,
    fogNear: 100,
    fogFar: 290,
    sunColor: 0xffe4b5,
    sunInt: 2.25,
    hemiSky: 0xfef3c7,
    hemiGround: 0x8a7560,
    hemiInt: 0.9,
    lampEmissive: 0.1,
    exposure: 1.1,
  },
  dusk: {
    sky: 0x4b5578,
    fogNear: 75,
    fogFar: 250,
    sunColor: 0xfb923c,
    sunInt: 1.45,
    hemiSky: 0x6366a1,
    hemiGround: 0x3b2f2f,
    hemiInt: 0.72,
    lampEmissive: 1.4,
    exposure: 1.15,
  },
  night: {
    sky: 0x10182b,
    fogNear: 55,
    fogFar: 215,
    sunColor: 0x93c5fd,
    sunInt: 0.65,
    hemiSky: 0x1e3a5f,
    hemiGround: 0x0f172a,
    hemiInt: 0.62,
    lampEmissive: 2.8,
    exposure: 1.28,
  },
};

// Reusable zero-GC math scratch objects
const _camDesired = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionComplete: (result: MissionResult) => void;
}

export class AmbulanceGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private textures: ProceduralTextures;
  private city: CityWorld;
  public audio: GameAudio;

  private ambulanceRig!: AmbulanceRig;
  private currentSpec: AmbulanceSpec = AMBULANCES[0];
  private currentDriver: DriverSpec = DRIVERS[0];
  private paramedicRig: CharacterRig;
  private accidentGroup: THREE.Group;
  private injuredPatientMesh: THREE.Group;
  private deliveryStretcher: StretcherRig;

  private targetBeaconGroup: THREE.Group;
  private beaconRing: THREE.Mesh;
  private beaconBeam: THREE.Mesh;
  private guideArrowGroup: THREE.Group;

  // Game & simulation state
  private activeMode: 'menu' | 'playing' | 'paused' | 'ended' = 'menu';
  private mission: MissionDef = MISSIONS[0];
  private phase: MissionPhase = 'drive_to_accident';
  private settings: GameSettings;
  private cameraMode: CameraMode = 'chase';

  private ambX = 0;
  private ambZ = -64;
  private ambYaw = Math.PI / 2;
  private speed = 0; // m/s
  private steerAngle = 0; // smoothed radians
  private wheelSpin = 0;

  private isInAmbulance = true;
  private playerX = 0;
  private playerZ = -64;
  private playerYaw = 0;
  private walkAnimPhase = 0;
  private carryingPatient = false;

  private sirenOn = true;
  private rearDoorOpen = false;
  private rearDoorAngle = 0; // 0 closed .. 1.95 rad open
  private patientLoaded = false;

  private actionTimer = 0;
  private timeRemaining = 135;
  private timeElapsed = 0;
  private patientStability = 100;
  private collisionFlash = 0;
  private collisionCooldown = 0;

  private controls: ControlState = {
    steer: 0,
    throttle: 0,
    brake: 0,
    horn: false,
    walkX: 0,
    walkY: 0,
    sprint: false,
  };

  private routePoints: Array<[number, number]> = [];
  private routeTimer = 0;
  private hudTimer = 0;
  private elapsed = 0;
  private lastFrameTime = 0;
  private frameId = 0;
  private disposed = false;

  private keys = new Set<string>();

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    initialAmbulanceId: string,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.audio = new GameAudio();
    this.audio.configure(this.settings);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.settings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbfdcf5);
    this.scene.fog = new THREE.Fog(0xbfdcf5, 95, 290);

    // Zero-dependency RoomEnvironment PMREM for realistic ambulance paint & chrome
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 420);
    this.camera.position.set(10, 5.5, -56);

    // Warm/Cool outdoor 2+1 lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x8d7b68, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4d6, 2.1);
    this.keyLight.position.set(60, 110, 45);
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 260;
    const d = 68;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.04;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    // Build textures & Indian city
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.city = buildIndianCity(this.textures);
    this.scene.add(this.city.group);

    // Build selected ambulance
    const spec = AMBULANCES.find((a) => a.id === initialAmbulanceId) || AMBULANCES[0];
    this.setAmbulance(spec.id);

    // Build paramedic character
    this.paramedicRig = buildParamedic(this.textures);
    this.paramedicRig.group.visible = false;
    this.scene.add(this.paramedicRig.group);

    // Accident scene holder
    this.accidentGroup = new THREE.Group();
    this.scene.add(this.accidentGroup);
    this.injuredPatientMesh = buildInjuredPatient(this.textures);
    this.scene.add(this.injuredPatientMesh);
    this.injuredPatientMesh.visible = false;

    // Delivery stretcher for hospital handover animation
    this.deliveryStretcher = createStretcherOnGurney(true);
    this.deliveryStretcher.group.visible = false;
    this.scene.add(this.deliveryStretcher.group);

    // Objective beacon (glowing ring + soft vertical beam)
    this.targetBeaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(2.6, 3.3, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.beaconRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.beaconRing.position.y = 0.08;
    const beamGeo = new THREE.CylinderGeometry(0.6, 2.2, 22, 16, 1, true);
    this.beaconBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.beaconBeam.position.y = 11;
    this.targetBeaconGroup.add(this.beaconRing, this.beaconBeam);
    this.scene.add(this.targetBeaconGroup);

    // Roof-top floating direction arrow chevron (helps mobile drivers navigate effortlessly!)
    this.guideArrowGroup = new THREE.Group();
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.05), arrowMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 4), arrowMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.85;
    this.guideArrowGroup.add(shaft, tip);
    this.guideArrowGroup.visible = false;
    this.scene.add(this.guideArrowGroup);

    this.applyGraphicsQuality(this.settings.graphicsQuality);
    this.applyTimeTheme('morning');
    this.setupMenuShowcase();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.lastFrameTime = performance.now();
    this.scheduleNextTick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (this.activeMode === 'playing') {
      if (code === 'KeyE' || code === 'KeyF') {
        this.triggerPrimaryAction();
      } else if (code === 'KeyH') {
        this.toggleSiren();
      } else if (code === 'KeyC') {
        this.cycleCameraMode();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  public applyGraphicsQuality(quality: GameSettings['graphicsQuality']): void {
    this.settings.graphicsQuality = quality;
    const maxDpr = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, maxDpr)
    );
    const shadowsEnabled = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.keyLight.castShadow = shadowsEnabled;
    const mapSize = quality === 'high' ? 2048 : 1024;
    if (this.keyLight.shadow.mapSize.x !== mapSize) {
      this.keyLight.shadow.mapSize.set(mapSize, mapSize);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.audio.configure(next);
    this.applyGraphicsQuality(next.graphicsQuality);
  }

  public setAmbulance(ambulanceId: string): void {
    const spec = AMBULANCES.find((a) => a.id === ambulanceId) || AMBULANCES[0];
    this.currentSpec = spec;
    if (this.ambulanceRig) {
      this.scene.remove(this.ambulanceRig.group);
      this.ambulanceRig.dispose();
    }
    this.ambulanceRig = buildAmbulance(spec, this.textures, !this.isSoftwareGl);
    this.ambulanceRig.group.position.set(this.ambX, 0, this.ambZ);
    this.ambulanceRig.group.rotation.y = this.ambYaw;
    this.ambulanceRig.interiorPatient.visible = this.patientLoaded;
    this.scene.add(this.ambulanceRig.group);
  }

  private applyTimeTheme(tod: TimeOfDay): void {
    const t = TIME_THEMES[tod];
    this.scene.background = new THREE.Color(t.sky);
    this.scene.fog = new THREE.Fog(t.sky, t.fogNear, t.fogFar);
    this.keyLight.color.setHex(t.sunColor);
    this.keyLight.intensity = t.sunInt;
    this.hemiLight.color.setHex(t.hemiSky);
    this.hemiLight.groundColor.setHex(t.hemiGround);
    this.hemiLight.intensity = t.hemiInt;
    this.city.lampMat.emissiveIntensity = t.lampEmissive;
    this.renderer.toneMappingExposure = t.exposure;
    if (this.ambulanceRig) {
      this.ambulanceRig.headlightMat.emissiveIntensity =
        tod === 'night' || tod === 'dusk' ? 2.4 : 0.9;
    }
  }

  private setupMenuShowcase(): void {
    this.activeMode = 'menu';
    this.ambX = 0;
    this.ambZ = -68;
    this.ambYaw = Math.PI * 0.16;
    this.rearDoorOpen = false;
    this.rearDoorAngle = 0;
    this.sirenOn = true;
    this.patientLoaded = false;
    this.ambulanceRig.group.position.set(this.ambX, 0, this.ambZ);
    this.ambulanceRig.group.rotation.y = this.ambYaw;
    this.paramedicRig.group.visible = false;
    this.injuredPatientMesh.visible = false;
    this.deliveryStretcher.group.visible = false;
    this.targetBeaconGroup.visible = false;
    this.guideArrowGroup.visible = false;
    this.city.setPopulation(12, 14);
    this.applyTimeTheme('dusk');
  }

  public showMenu(): void {
    this.setupMenuShowcase();
    this.audio.update(0.016, 0, false, false, false, false);
  }

  public setDriver(driverId: string): void {
    this.currentDriver = DRIVERS.find((d) => d.id === driverId) || DRIVERS[0];
  }

  public startMission(mission: MissionDef): void {
    this.audio.unlock();
    this.mission = mission;
    this.activeMode = 'playing';
    this.phase = 'drive_to_accident';
    this.timeRemaining = mission.timeLimit + this.currentDriver.timeBonusSec;
    this.timeElapsed = 0;
    this.patientStability = 100;
    this.collisionFlash = 0;

    // Reset ambulance
    this.ambX = mission.startPos[0];
    this.ambZ = mission.startPos[1];
    this.ambYaw = mission.startYaw;
    this.speed = 0;
    this.steerAngle = 0;
    this.isInAmbulance = true;
    this.sirenOn = true;
    this.rearDoorOpen = false;
    this.rearDoorAngle = 0;
    this.patientLoaded = false;
    this.carryingPatient = false;
    this.actionTimer = 0;

    this.ambulanceRig.group.position.set(this.ambX, 0, this.ambZ);
    this.ambulanceRig.group.rotation.y = this.ambYaw;
    this.ambulanceRig.interiorPatient.visible = false;
    this.ambulanceRig.leftDoorPivot.rotation.y = 0;
    this.ambulanceRig.rightDoorPivot.rotation.y = 0;

    this.paramedicRig.group.visible = false;
    this.paramedicRig.carriedStretcher.visible = false;
    this.deliveryStretcher.group.visible = false;

    this.applyTimeTheme(mission.timeOfDay);
    this.city.setPopulation(mission.trafficCount, mission.pedestrianCount);

    this.buildAccidentScene(mission);

    this.routePoints = computeCityRoute(
      this.ambX,
      this.ambZ,
      mission.accidentPos[0],
      mission.accidentPos[1]
    );
    this.targetBeaconGroup.visible = true;
    this.targetBeaconGroup.position.set(mission.accidentPos[0], 0, mission.accidentPos[1]);
    this.setBeaconColor(0xef4444);

    // Snap camera behind ambulance immediately on mission start
    const behindX = this.ambX - Math.sin(this.ambYaw) * 10.5;
    const behindZ = this.ambZ - Math.cos(this.ambYaw) * 10.5;
    this.camera.position.set(behindX, 5.2, behindZ);
    this.camera.lookAt(this.ambX, 1.5, this.ambZ);

    this.emitHud();
  }

  private buildAccidentScene(mission: MissionDef): void {
    while (this.accidentGroup.children.length > 0) {
      const child = this.accidentGroup.children.pop()!;
      this.accidentGroup.remove(child);
    }

    const [ax, az] = mission.accidentPos;
    this.accidentGroup.position.set(ax, 0, az);
    this.accidentGroup.rotation.y = mission.accidentYaw;

    // Damaged vehicle prop based on scenario
    if (mission.accidentKind === 'scooter' || mission.accidentKind === 'bicycle') {
      const sc = buildScooter(mission.accidentKind === 'scooter' ? 0x0ea5e9 : 0xf97316);
      sc.rotation.z = Math.PI / 2 - 0.15;
      sc.position.set(-1.3, 0.28, -0.8);
      this.accidentGroup.add(sc);
    } else if (mission.accidentKind === 'rickshaw') {
      const rick = buildAutoRickshaw(this.textures);
      rick.rotation.z = 0.52;
      rick.position.set(-1.8, 0.35, -1.2);
      this.accidentGroup.add(rick);
    } else if (mission.accidentKind === 'car') {
      const car = buildTrafficCar(0x94a3b8, false, this.textures);
      car.position.set(-2.2, 0, -2.0);
      car.rotation.y = 0.65;
      this.accidentGroup.add(car);
    }

    // Orange hazard traffic cones around accident
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const coneOffsets = [
      [-3.2, 2.2],
      [3.2, 2.2],
      [-3.2, -2.6],
      [3.2, -2.6],
    ];
    coneOffsets.forEach(([cx, cz]) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.55), baseMat);
      base.position.set(cx, 0.05, cz);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 10), coneMat);
      cone.position.set(cx, 0.42, cz);
      this.accidentGroup.add(base, cone);
    });

    // Injured patient positioned clearly in open space inside the hazard zone
    this.injuredPatientMesh.visible = true;
    this.injuredPatientMesh.position.set(ax + 0.4, 0.04, az + 0.4);
    this.injuredPatientMesh.rotation.y = mission.accidentYaw + 0.5;
  }

  private setBeaconColor(hex: number): void {
    (this.beaconRing.material as THREE.MeshBasicMaterial).color.setHex(hex);
    (this.beaconBeam.material as THREE.MeshBasicMaterial).color.setHex(hex);
  }

  public setPaused(paused: boolean): void {
    if (this.activeMode === 'playing' && paused) {
      this.activeMode = 'paused';
      this.audio.update(0.016, 0, false, false, false, false);
    } else if (this.activeMode === 'paused' && !paused) {
      this.activeMode = 'playing';
      this.lastFrameTime = performance.now();
    }
  }

  public setControls(partial: Partial<ControlState>): void {
    Object.assign(this.controls, partial);
  }

  public toggleSiren(): void {
    this.audio.unlock();
    this.sirenOn = !this.sirenOn;
    this.emitHud();
  }

  public cycleCameraMode(): void {
    const order: CameraMode[] = ['chase', 'high', 'hood'];
    const idx = order.indexOf(this.cameraMode);
    this.cameraMode = order[(idx + 1) % order.length];
    this.emitHud();
  }

  public recenterAmbulance(): void {
    if (!this.isInAmbulance) return;
    // Gently push ambulance back onto nearest road centerline if stuck near sidewalk
    this.speed = 0;
    this.ambYaw = Math.round(this.ambYaw / (Math.PI / 2)) * (Math.PI / 2);
    this.ambX = THREE.MathUtils.clamp(this.ambX, -CITY_HALF_SIZE + 25, CITY_HALF_SIZE - 25);
    this.ambZ = THREE.MathUtils.clamp(this.ambZ, -CITY_HALF_SIZE + 25, CITY_HALF_SIZE - 25);
    this.ambulanceRig.group.position.set(this.ambX, 0, this.ambZ);
    this.ambulanceRig.group.rotation.y = this.ambYaw;
  }

  public getRearDoorWorldPos(): { x: number; z: number } {
    const dist = this.currentSpec.length / 2 + 1.15;
    return {
      x: this.ambX - Math.sin(this.ambYaw) * dist,
      z: this.ambZ - Math.cos(this.ambYaw) * dist,
    };
  }

  public toggleRearDoor(): void {
    this.audio.unlock();
    this.rearDoorOpen = !this.rearDoorOpen;
    this.audio.playDoorLatch(this.rearDoorOpen);
    this.emitHud();
  }

  public triggerPrimaryAction(): void {
    if (this.activeMode !== 'playing') return;
    this.audio.unlock();

    const prompt = this.computePromptAction();
    if (prompt === 'exit_ambulance') {
      // Spawn paramedic beside driver-side door
      this.speed = 0;
      this.isInAmbulance = false;
      this.playerX = this.ambX + Math.cos(this.ambYaw) * 2.1;
      this.playerZ = this.ambZ - Math.sin(this.ambYaw) * 2.1;
      this.playerYaw = Math.atan2(
        this.injuredPatientMesh.position.x - this.playerX,
        this.injuredPatientMesh.position.z - this.playerZ
      );
      this.paramedicRig.group.visible = true;
      this.paramedicRig.group.position.set(this.playerX, 0, this.playerZ);
      this.paramedicRig.group.rotation.y = this.playerYaw;
      this.phase = 'walk_to_patient';
      this.targetBeaconGroup.position.set(
        this.injuredPatientMesh.position.x,
        0,
        this.injuredPatientMesh.position.z
      );
      this.setBeaconColor(0xf59e0b);
      this.audio.playDoorLatch(true);
      this.emitHud();
    } else if (prompt === 'pickup_patient') {
      this.phase = 'picking_up';
      this.actionTimer = 0;
      this.audio.playChime('pickup');
      this.emitHud();
    } else if (prompt === 'open_door') {
      this.rearDoorOpen = true;
      this.audio.playDoorLatch(true);
      this.emitHud();
    } else if (prompt === 'load_patient') {
      this.phase = 'loading_patient';
      this.actionTimer = 0;
      this.audio.playChime('load');
      this.emitHud();
    } else if (prompt === 'enter_ambulance') {
      this.isInAmbulance = true;
      this.rearDoorOpen = false;
      this.audio.playDoorLatch(false);
      this.paramedicRig.group.visible = false;
      this.targetBeaconGroup.position.set(HOSPITAL_BAY_POS[0], 0, HOSPITAL_BAY_POS[1]);
      this.setBeaconColor(0x10b981);
      this.emitHud();
    } else if (prompt === 'deliver_patient') {
      this.startDeliverySequence();
    }
  }

  private startDeliverySequence(): void {
    this.phase = 'delivering';
    this.actionTimer = 0;
    this.speed = 0;
    this.rearDoorOpen = true;
    this.audio.playDoorLatch(true);
    this.audio.playChime('load');

    const rear = this.getRearDoorWorldPos();
    this.deliveryStretcher.group.visible = true;
    this.deliveryStretcher.group.position.set(rear.x, 0, rear.z);
    this.deliveryStretcher.group.rotation.y = Math.atan2(
      HOSPITAL_BAY_POS[0] - rear.x,
      -84 - rear.z
    );
    this.ambulanceRig.interiorPatient.visible = false;
    this.emitHud();
  }

  private computePromptAction(): HudSnapshot['promptAction'] {
    if (this.phase === 'drive_to_accident') {
      const d = Math.hypot(
        this.ambX - this.mission.accidentPos[0],
        this.ambZ - this.mission.accidentPos[1]
      );
      if (d < 14 && Math.abs(this.speed) < 6.5) return 'exit_ambulance';
    } else if (this.phase === 'walk_to_patient') {
      const d = Math.hypot(
        this.playerX - this.injuredPatientMesh.position.x,
        this.playerZ - this.injuredPatientMesh.position.z
      );
      if (d < 4.0) return 'pickup_patient';
    } else if (this.phase === 'carry_to_ambulance') {
      const rear = this.getRearDoorWorldPos();
      const d = Math.hypot(this.playerX - rear.x, this.playerZ - rear.z);
      if (d < 4.4) return this.rearDoorOpen ? 'load_patient' : 'open_door';
    } else if (this.phase === 'drive_to_hospital') {
      if (!this.isInAmbulance) {
        const d = Math.hypot(this.playerX - this.ambX, this.playerZ - this.ambZ);
        if (d < 6.5) return 'enter_ambulance';
      } else {
        const dHosp = Math.hypot(
          this.ambX - HOSPITAL_BAY_POS[0],
          this.ambZ - HOSPITAL_BAY_POS[1]
        );
        if (dHosp < 14 && Math.abs(this.speed) < 7.5) return 'deliver_patient';
      }
    }
    return 'none';
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;
    this.elapsed += dt;

    // Smooth ambulance rear doors
    const targetDoor = this.rearDoorOpen ? 1.85 : 0;
    this.rearDoorAngle = THREE.MathUtils.damp(this.rearDoorAngle, targetDoor, 7.0, dt);
    this.ambulanceRig.leftDoorPivot.rotation.y = -this.rearDoorAngle;
    this.ambulanceRig.rightDoorPivot.rotation.y = this.rearDoorAngle;

    // Flashing red & blue emergency lightbar
    const flashOn = this.sirenOn || this.activeMode === 'menu';
    const flashPhase = Math.floor(this.elapsed * 9.5) % 2 === 0;
    if (flashOn) {
      this.ambulanceRig.redBeaconMat.emissiveIntensity = flashPhase ? 3.2 : 0.25;
      this.ambulanceRig.blueBeaconMat.emissiveIntensity = flashPhase ? 0.25 : 3.2;
      this.ambulanceRig.redBeaconLight.intensity = flashPhase ? 4.8 : 0.2;
      this.ambulanceRig.blueBeaconLight.intensity = flashPhase ? 0.2 : 4.8;
    } else {
      this.ambulanceRig.redBeaconMat.emissiveIntensity = 0.2;
      this.ambulanceRig.blueBeaconMat.emissiveIntensity = 0.2;
      this.ambulanceRig.redBeaconLight.intensity = 0;
      this.ambulanceRig.blueBeaconLight.intensity = 0;
    }

    if (this.activeMode === 'menu') {
      this.city.update(dt, this.ambX, this.ambZ, false, false, this.elapsed);
      const orbitA = this.elapsed * 0.22;
      const dist = 12.2;
      this.camera.position.set(
        this.ambX + Math.sin(orbitA) * dist,
        4.4 + Math.sin(this.elapsed * 0.45) * 0.5,
        this.ambZ + Math.cos(orbitA) * dist
      );
      this.camera.lookAt(this.ambX, 1.8, this.ambZ - 2);
      this.keyLight.target.position.set(this.ambX, 0, this.ambZ);
    } else if (this.activeMode === 'playing') {
      this.stepSimulation(dt);
    }

    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  }

  private stepSimulation(dt: number): void {
    // Combine keyboard + touch inputs
    const kbThrottle =
      this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0;
    const kbBrake =
      this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.keys.has('Space') ? 1 : 0;
    const kbSteer =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const throttle = Math.max(this.controls.throttle, kbThrottle);
    const brake = Math.max(this.controls.brake, kbBrake);
    const steerInput =
      Math.abs(this.controls.steer) > 0.02 ? this.controls.steer : kbSteer;
    const walkX =
      Math.abs(this.controls.walkX) > 0.05 ? this.controls.walkX : kbSteer;
    const walkY =
      Math.abs(this.controls.walkY) > 0.05 ? this.controls.walkY : kbThrottle - kbBrake;
    const hornOn = this.controls.horn || this.keys.has('KeyB');

    this.collisionCooldown = Math.max(0, this.collisionCooldown - dt);
    this.collisionFlash = Math.max(0, this.collisionFlash - dt * 2.2);

    // Timer counts down during active rescue (not during ending cinematic)
    if (this.phase !== 'delivering') {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      this.timeElapsed += dt;
      if (this.timeRemaining <= 0) {
        this.finishMission(false, 'time');
        return;
      }
    }

    // Update audio engine
    this.audio.update(dt, this.speed, this.isInAmbulance, true, this.sirenOn, hornOn);

    // Phase-specific simulation
    if (this.phase === 'picking_up') {
      this.actionTimer += dt;
      // Animate paramedic bending down to lift patient
      const p = Math.min(1, this.actionTimer / 1.55);
      this.paramedicRig.body.rotation.x = Math.sin(p * Math.PI) * 0.65;
      this.paramedicRig.leftArm.rotation.x = -0.8 - Math.sin(p * Math.PI) * 0.7;
      this.paramedicRig.rightArm.rotation.x = -0.8 - Math.sin(p * Math.PI) * 0.7;
      if (p >= 1) {
        this.paramedicRig.body.rotation.x = 0;
        this.injuredPatientMesh.visible = false;
        this.carryingPatient = true;
        this.paramedicRig.carriedStretcher.visible = true;
        this.phase = 'carry_to_ambulance';
        const rear = this.getRearDoorWorldPos();
        this.targetBeaconGroup.position.set(rear.x, 0, rear.z);
        this.setBeaconColor(0x38bdf8);
      }
    } else if (this.phase === 'loading_patient') {
      this.actionTimer += dt;
      const p = Math.min(1, this.actionTimer / 1.4);
      // Slide stretcher smoothly into ambulance interior bay
      this.paramedicRig.carriedStretcher.position.z = THREE.MathUtils.lerp(1.32, 2.5, p);
      this.paramedicRig.carriedStretcher.position.y = THREE.MathUtils.lerp(0.05, 0.35, p);
      if (p >= 1) {
        this.carryingPatient = false;
        this.patientLoaded = true;
        this.paramedicRig.carriedStretcher.visible = false;
        this.paramedicRig.carriedStretcher.position.set(0, 0.05, 1.32);
        this.ambulanceRig.interiorPatient.visible = true;
        this.rearDoorOpen = false;
        this.audio.playDoorLatch(false);
        this.phase = 'drive_to_hospital';
        this.targetBeaconGroup.position.set(HOSPITAL_BAY_POS[0], 0, HOSPITAL_BAY_POS[1]);
        this.setBeaconColor(0x10b981);
      }
    } else if (this.phase === 'delivering') {
      this.actionTimer += dt;
      const p = Math.min(1, this.actionTimer / 2.6);
      const rear = this.getRearDoorWorldPos();
      const targetZ = -84.5;
      this.deliveryStretcher.group.position.set(
        THREE.MathUtils.lerp(rear.x, HOSPITAL_BAY_POS[0], p),
        0,
        THREE.MathUtils.lerp(rear.z, targetZ, p)
      );
      if (p >= 1) {
        this.finishMission(true);
        return;
      }
    } else if (this.isInAmbulance) {
      this.updateAmbulancePhysics(dt, throttle, brake, steerInput);
    } else {
      this.updateParamedicWalk(dt, walkX, walkY);
    }

    // Update city traffic & pedestrians
    this.city.update(
      dt,
      this.ambX,
      this.ambZ,
      this.sirenOn && this.isInAmbulance,
      this.phase === 'delivering',
      this.elapsed
    );

    // Keep shadow frustum centered near player/ambulance
    const focusX = this.isInAmbulance ? this.ambX : this.playerX;
    const focusZ = this.isInAmbulance ? this.ambZ : this.playerZ;
    this.keyLight.position.set(focusX + 55, 105, focusZ + 45);
    this.keyLight.target.position.set(focusX, 0, focusZ);

    // Animate beacon ring
    const pulse = 1 + Math.sin(this.elapsed * 5.2) * 0.14;
    this.beaconRing.scale.set(pulse, pulse, 1);

    // Update rooftop floating navigation chevron during driving phases
    if (
      this.isInAmbulance &&
      (this.phase === 'drive_to_accident' || this.phase === 'drive_to_hospital')
    ) {
      this.guideArrowGroup.visible = true;
      const [tx, tz] =
        this.phase === 'drive_to_accident' ? this.mission.accidentPos : HOSPITAL_BAY_POS;
      this.guideArrowGroup.position.set(
        this.ambX,
        this.currentSpec.height + 1.45 + Math.sin(this.elapsed * 4) * 0.18,
        this.ambZ
      );
      this.guideArrowGroup.rotation.y = Math.atan2(tx - this.ambX, tz - this.ambZ);
    } else {
      this.guideArrowGroup.visible = false;
    }

    // Keep beacon synced to rear door when carrying patient
    if (this.phase === 'carry_to_ambulance') {
      const rear = this.getRearDoorWorldPos();
      this.targetBeaconGroup.position.set(rear.x, 0, rear.z);
    }

    // Smooth camera follow
    this.updateCamera(dt);

    // Periodic GPS route update & HUD emit
    this.routeTimer += dt;
    if (this.routeTimer >= 0.45) {
      this.routeTimer = 0;
      const [tx, tz] = this.getTargetCoords();
      this.routePoints = computeCityRoute(focusX, focusZ, tx, tz);
    }

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updateAmbulancePhysics(
    dt: number,
    throttle: number,
    brake: number,
    steerInput: number
  ): void {
    const spec = this.currentSpec;
    // Crisp steering wheel response with reliable low-speed maneuvering
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, -steerInput * 0.56, 12.0, dt);
    this.ambulanceRig.frontWheelPivots.forEach((p) => {
      p.rotation.y = this.steerAngle;
    });

    // Brake light glow
    this.ambulanceRig.brakeLightMat.emissiveIntensity = brake > 0.1 ? 2.4 : 0.35;

    // Longitudinal acceleration, braking, reverse, natural drag
    if (throttle > 0.01) {
      this.speed += throttle * spec.acceleration * dt;
    } else if (brake > 0.01) {
      if (this.speed > 0.6) {
        this.speed -= brake * spec.braking * dt;
      } else {
        this.speed -= brake * spec.acceleration * 0.6 * dt;
      }
    } else {
      // Gentle engine coasting friction
      this.speed *= Math.exp(-1.9 * dt);
      if (Math.abs(this.speed) < 0.08) this.speed = 0;
    }

    const speedMult = 1 + this.currentDriver.speedBonusPct / 100;
    const handlingMult = 1 + this.currentDriver.handlingBonusPct / 100;
    this.speed = THREE.MathUtils.clamp(this.speed, -9, spec.maxSpeed * speedMult);

    // Responsive bicycle steering model (smooth ramp from very low speed up to highway speed)
    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 4.2, 0, 1);
    const turnDir = this.speed >= -0.05 ? 1 : -1;
    const yawRate = this.steerAngle * 2.85 * spec.handling * handlingMult * speedFactor * turnDir;
    this.ambYaw += yawRate * dt;

    const nextX = this.ambX + Math.sin(this.ambYaw) * this.speed * dt;
    const nextZ = this.ambZ + Math.cos(this.ambYaw) * this.speed * dt;

    // World bounds check
    const clampedX = THREE.MathUtils.clamp(nextX, -CITY_HALF_SIZE + 12, CITY_HALF_SIZE - 12);
    const clampedZ = THREE.MathUtils.clamp(nextZ, -CITY_HALF_SIZE + 12, CITY_HALF_SIZE - 12);

    // Building AABB collision resolution
    const ambRadius = this.currentSpec.width * 0.62;
    let collided = false;
    let resX = clampedX;
    let resZ = clampedZ;

    for (let i = 0; i < this.city.colliders.length; i++) {
      const c = this.city.colliders[i];
      const closestX = THREE.MathUtils.clamp(resX, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(resZ, c.minZ, c.maxZ);
      const dx = resX - closestX;
      const dz = resZ - closestZ;
      const dSq = dx * dx + dz * dz;
      if (dSq < ambRadius * ambRadius) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = ambRadius - d;
        resX += (dx / d) * push;
        resZ += (dz / d) * push;
        collided = true;
      }
    }

    // Traffic collision check
    for (let i = 0; i < this.city.traffic.length; i++) {
      const t = this.city.traffic[i];
      if (!t.mesh.visible) continue;
      const tx = t.axis === 'x' ? t.pos : t.laneCoord;
      const tz = t.axis === 'z' ? t.pos : t.laneCoord;
      const minDist = ambRadius + t.halfLen * 0.72;
      const dx = resX - tx;
      const dz = resZ - tz;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        resX += (dx / dist) * push * 0.75;
        resZ += (dz / dist) * push * 0.75;
        t.speed = 0;
        collided = true;
      }
    }

    if (collided && Math.abs(this.speed) > 3.5) {
      if (this.collisionCooldown <= 0) {
        const severity = Math.min(1, Math.abs(this.speed) / 22);
        this.audio.playCollision(severity);
        this.collisionFlash = Math.min(1, 0.45 + severity * 0.55);
        this.collisionCooldown = 0.48;
        // Apply gentle patient stability loss only if patient is loaded
        if (this.patientLoaded) {
          const rawLoss = severity * 14 * (1.25 - this.currentSpec.stability);
          this.patientStability = Math.max(0, this.patientStability - rawLoss);
          if (this.patientStability <= 0) {
            this.finishMission(false, 'stability');
            return;
          }
        }
      }
      this.speed *= -0.25;
    }

    this.ambX = resX;
    this.ambZ = resZ;
    this.wheelSpin += (this.speed / 0.42) * dt;
    this.ambulanceRig.wheels.forEach((w) => {
      w.rotation.x = this.wheelSpin;
    });

    this.ambulanceRig.group.position.set(this.ambX, 0, this.ambZ);
    this.ambulanceRig.group.rotation.y = this.ambYaw;

    // Subtle suspension pitch/roll feel
    this.ambulanceRig.group.rotation.z = THREE.MathUtils.damp(
      this.ambulanceRig.group.rotation.z,
      -this.steerAngle * Math.min(1, Math.abs(this.speed) / 14) * 0.075,
      9,
      dt
    );
  }

  private updateParamedicWalk(dt: number, walkX: number, walkY: number): void {
    const mag = Math.hypot(walkX, walkY);
    const moveSpeed = this.carryingPatient ? 3.8 : 5.2;

    if (mag > 0.08) {
      const nx = walkX / Math.max(1, mag);
      const ny = walkY / Math.max(1, mag);

      // Move relative to current camera horizontal direction
      this.camera.getWorldDirection(_forward);
      _forward.y = 0;
      _forward.normalize();
      _right.set(-_forward.z, 0, _forward.x);

      const dx = (_forward.x * ny + _right.x * nx) * moveSpeed * dt;
      const dz = (_forward.z * ny + _right.z * nx) * moveSpeed * dt;

      let nextX = this.playerX + dx;
      let nextZ = this.playerZ + dz;

      // Keep clear of buildings
      for (let i = 0; i < this.city.colliders.length; i++) {
        const c = this.city.colliders[i];
        if (nextX > c.minX - 0.5 && nextX < c.maxX + 0.5 && nextZ > c.minZ - 0.5 && nextZ < c.maxZ + 0.5) {
          nextX = this.playerX;
          nextZ = this.playerZ;
          break;
        }
      }

      this.playerX = nextX;
      this.playerZ = nextZ;
      const targetYaw = Math.atan2(dx, dz);
      // Shortest angle lerp
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 10);

      this.walkAnimPhase += dt * (this.carryingPatient ? 7.5 : 10.5);
      const swing = Math.sin(this.walkAnimPhase) * 0.55;
      this.paramedicRig.leftLeg.rotation.x = swing;
      this.paramedicRig.rightLeg.rotation.x = -swing;

      if (this.carryingPatient) {
        // Both arms extended forward gripping the stretcher rails
        this.paramedicRig.leftArm.rotation.x = -1.25;
        this.paramedicRig.rightArm.rotation.x = -1.25;
        this.paramedicRig.carriedStretcher.position.y =
          0.05 + Math.abs(Math.sin(this.walkAnimPhase)) * 0.04;
      } else {
        this.paramedicRig.leftArm.rotation.x = -swing * 0.7;
        this.paramedicRig.rightArm.rotation.x = swing * 0.7;
      }
      this.paramedicRig.body.position.y = Math.abs(Math.sin(this.walkAnimPhase)) * 0.05;
    } else {
      // Idle pose
      this.paramedicRig.leftLeg.rotation.x = THREE.MathUtils.damp(
        this.paramedicRig.leftLeg.rotation.x,
        0,
        10,
        dt
      );
      this.paramedicRig.rightLeg.rotation.x = THREE.MathUtils.damp(
        this.paramedicRig.rightLeg.rotation.x,
        0,
        10,
        dt
      );
      const armRest = this.carryingPatient ? -1.25 : 0;
      this.paramedicRig.leftArm.rotation.x = THREE.MathUtils.damp(
        this.paramedicRig.leftArm.rotation.x,
        armRest,
        10,
        dt
      );
      this.paramedicRig.rightArm.rotation.x = THREE.MathUtils.damp(
        this.paramedicRig.rightArm.rotation.x,
        armRest,
        10,
        dt
      );
      this.paramedicRig.body.position.y = THREE.MathUtils.damp(
        this.paramedicRig.body.position.y,
        0,
        10,
        dt
      );
    }

    this.paramedicRig.group.position.set(this.playerX, 0, this.playerZ);
    this.paramedicRig.group.rotation.y = this.playerYaw;
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'delivering') {
      _camDesired.set(HOSPITAL_BAY_POS[0] + 13, 6.2, HOSPITAL_BAY_POS[1] + 9.5);
      _camLookTarget.set(HOSPITAL_BAY_POS[0], 1.8, -86);
    } else if (this.isInAmbulance) {
      const sinY = Math.sin(this.ambYaw);
      const cosY = Math.cos(this.ambYaw);
      if (this.cameraMode === 'chase') {
        const dist = 10.2 + Math.min(2.4, Math.abs(this.speed) * 0.08);
        _camDesired.set(this.ambX - sinY * dist, 4.9, this.ambZ - cosY * dist);
        _camLookTarget.set(this.ambX + sinY * 4.5, 1.65, this.ambZ + cosY * 4.5);
      } else if (this.cameraMode === 'high') {
        _camDesired.set(this.ambX - sinY * 14, 15.5, this.ambZ - cosY * 14);
        _camLookTarget.set(this.ambX + sinY * 5, 0.5, this.ambZ + cosY * 5);
      } else {
        // Hood/windshield driving perspective
        _camDesired.set(
          this.ambX + sinY * (this.currentSpec.length * 0.36),
          this.currentSpec.height - 0.55,
          this.ambZ + cosY * (this.currentSpec.length * 0.36)
        );
        _camLookTarget.set(this.ambX + sinY * 22, 1.2, this.ambZ + cosY * 22);
      }

      // Dynamic FOV kick with speed
      const targetFov = 62 + Math.min(10, Math.abs(this.speed) * 0.34);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      // Smooth third-person follow camera behind paramedic
      const target = this.carryingPatient ? this.paramedicRig.group : this.paramedicRig.group;
      const dist = 6.2;
      _camDesired.set(
        target.position.x - Math.sin(this.playerYaw) * dist,
        3.9,
        target.position.z - Math.cos(this.playerYaw) * dist
      );
      _camLookTarget.set(
        target.position.x + Math.sin(this.playerYaw) * 2.2,
        1.45,
        target.position.z + Math.cos(this.playerYaw) * 2.2
      );
    }

    const dampK = this.cameraMode === 'hood' && this.isInAmbulance ? 18 : 6.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camDesired.x, dampK, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camDesired.y, dampK, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camDesired.z, dampK, dt);
    this.camera.lookAt(_camLookTarget);
  }

  private getTargetCoords(): [number, number] {
    if (this.phase === 'drive_to_accident') return this.mission.accidentPos;
    if (this.phase === 'walk_to_patient' || this.phase === 'picking_up') {
      return [this.injuredPatientMesh.position.x, this.injuredPatientMesh.position.z];
    }
    if (this.phase === 'carry_to_ambulance' || this.phase === 'loading_patient') {
      const r = this.getRearDoorWorldPos();
      return [r.x, r.z];
    }
    if (this.phase === 'drive_to_hospital' && !this.isInAmbulance) {
      return [this.ambX, this.ambZ];
    }
    return HOSPITAL_BAY_POS;
  }

  private finishMission(success: boolean, failReason?: 'time' | 'stability'): void {
    this.activeMode = 'ended';
    this.audio.update(0.016, 0, false, false, false, false);
    this.audio.playChime(success ? 'success' : 'fail');

    const coinMult = 1 + this.currentDriver.coinBonusPct / 100;
    const baseCoins = success ? this.mission.rewardCoins : 0;
    const timeBonus = success ? Math.round(this.timeRemaining * 1.4) : 0;
    const safetyBonus = success ? Math.round(this.patientStability * 0.9) : 0;
    const totalCoins = success ? Math.round((baseCoins + timeBonus + safetyBonus) * coinMult) : 0;

    let stars = 0;
    if (success) {
      stars = this.patientStability >= 85 && this.timeRemaining >= 25 ? 3 : this.patientStability >= 60 ? 2 : 1;
    }

    this.callbacks.onMissionComplete({
      missionId: this.mission.id,
      success,
      failReason,
      timeTaken: this.timeElapsed,
      timeRemaining: this.timeRemaining,
      patientStability: Math.round(this.patientStability),
      baseCoins,
      timeBonus,
      safetyBonus,
      totalCoins,
      stars,
    });
  }

  private emitHud(): void {
    const [tx, tz] = this.getTargetCoords();
    const refX = this.isInAmbulance ? this.ambX : this.playerX;
    const refZ = this.isInAmbulance ? this.ambZ : this.playerZ;
    const dist = Math.hypot(tx - refX, tz - refZ);

    let targetLabel = 'Accident Scene';
    let objectiveText = 'Follow GPS route to accident location';
    if (this.phase === 'drive_to_accident') {
      if (dist < 14) {
        objectiveText = 'Stop the ambulance and tap Exit';
      } else {
        objectiveText = `Drive to ${this.mission.district}`;
      }
    } else if (this.phase === 'walk_to_patient') {
      targetLabel = 'Injured Patient';
      objectiveText = 'Walk to patient and tap Pick Up';
    } else if (this.phase === 'picking_up') {
      targetLabel = 'Picking Up';
      objectiveText = 'Stabilizing patient onto stretcher...';
    } else if (this.phase === 'carry_to_ambulance') {
      targetLabel = 'Ambulance Rear';
      objectiveText = this.rearDoorOpen
        ? 'Tap Load Patient to slide stretcher inside'
        : 'Carry stretcher to rear door & Open Door';
    } else if (this.phase === 'loading_patient') {
      targetLabel = 'Loading';
      objectiveText = 'Placing stretcher inside ambulance...';
    } else if (this.phase === 'drive_to_hospital') {
      if (!this.isInAmbulance) {
        targetLabel = 'Ambulance';
        objectiveText = 'Return to ambulance and tap Drive';
      } else {
        targetLabel = 'Sikta Hospital ER';
        objectiveText =
          dist < 14
            ? 'Stop in the Emergency Bay & tap Deliver'
            : 'Rush patient to Sikta–Bhawanipur Hospital ER';
      }
    } else if (this.phase === 'delivering') {
      targetLabel = 'ER Handover';
      objectiveText = 'Doctors receiving patient at Emergency Bay';
    }

    const actionProgress =
      this.phase === 'picking_up'
        ? Math.min(1, this.actionTimer / 1.55)
        : this.phase === 'loading_patient'
        ? Math.min(1, this.actionTimer / 1.4)
        : this.phase === 'delivering'
        ? Math.min(1, this.actionTimer / 2.6)
        : 0;

    const trafficDots = this.city.traffic
      .filter((t) => t.mesh.visible)
      .map((t) => ({
        x: t.axis === 'x' ? t.pos : t.laneCoord,
        z: t.axis === 'z' ? t.pos : t.laneCoord,
      }));

    this.callbacks.onHudUpdate({
      phase: this.phase,
      speedKmh: Math.round(Math.abs(this.speed) * 3.6),
      sirenOn: this.sirenOn,
      rearDoorOpen: this.rearDoorOpen,
      rearDoorAngle: this.rearDoorAngle,
      timeRemaining: this.timeRemaining,
      patientStability: Math.round(this.patientStability),
      distanceToTarget: Math.round(dist),
      targetLabel,
      objectiveText,
      promptAction: this.computePromptAction(),
      actionProgress,
      isInAmbulance: this.isInAmbulance,
      cameraMode: this.cameraMode,
      canExitSafely: Math.abs(this.speed) < 6.5,
      collisionFlash: this.collisionFlash,
      wrongWayWarning: false,
      ambX: this.ambX,
      ambZ: this.ambZ,
      ambYaw: this.ambYaw,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      targetX: tx,
      targetZ: tz,
      hospitalX: HOSPITAL_BAY_POS[0],
      hospitalZ: HOSPITAL_BAY_POS[1],
      routePoints: this.routePoints,
      trafficDots,
      isDeliveringScene: this.phase === 'delivering',
      deliveryMessage: 'Doctors taking patient into Emergency Room...',
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.audio.dispose();
    this.ambulanceRig?.dispose();
    this.city.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
