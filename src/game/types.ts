export type AppScreen =
  | 'menu'
  | 'missions'
  | 'garage'
  | 'drivers'
  | 'website'
  | 'settings'
  | 'android'
  | 'privacy'
  | 'playing'
  | 'paused'
  | 'complete'
  | 'failed';

export type MissionPhase =
  | 'drive_to_accident'
  | 'walk_to_patient'
  | 'picking_up'
  | 'carry_to_ambulance'
  | 'loading_patient'
  | 'drive_to_hospital'
  | 'delivering';

export type CameraMode = 'chase' | 'high' | 'hood';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type SteeringControlMode = 'wheel' | 'arrows' | 'slider';

export type TimeOfDay = 'morning' | 'afternoon' | 'dusk' | 'night';

export type AccidentKind = 'scooter' | 'rickshaw' | 'car' | 'bicycle' | 'collapse';

export interface AmbulanceSpec {
  id: string;
  name: string;
  subtitle: string;
  cost: number;
  maxSpeed: number; // m/s
  acceleration: number; // m/s^2
  braking: number; // m/s^2
  handling: number; // steering speed factor
  stability: number; // crash damage mitigation (0-1)
  bodyColor: number;
  stripeColor: number;
  accentColor: number;
  length: number;
  width: number;
  height: number;
  style: 'van' | 'traveler' | 'sprinter' | 'interceptor';
  codeLabel: string;
}

export interface DriverSpec {
  id: string;
  name: string;
  role: string;
  cost: number;
  speedBonusPct: number; // e.g. 5 => +5% max speed
  handlingBonusPct: number; // e.g. 6 => +6% steering grip
  timeBonusSec: number; // extra seconds per mission
  coinBonusPct: number; // extra coins earned per mission
  avatarColor: string;
  badgeText: string;
}

export interface MissionDef {
  id: number;
  title: string;
  district: string;
  scenario: string;
  accidentKind: AccidentKind;
  accidentPos: [number, number]; // [x, z] on road/sidewalk edge
  accidentYaw: number;
  startPos: [number, number];
  startYaw: number;
  timeLimit: number; // seconds
  rewardCoins: number;
  trafficCount: number;
  pedestrianCount: number;
  timeOfDay: TimeOfDay;
}

export interface GameSettings {
  graphicsQuality: GraphicsQuality;
  steeringMode: SteeringControlMode;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  volume: number; // 0..1
}

export interface SavedProgress {
  coins: number;
  unlockedMission: number; // 1..20
  completedMissions: Record<number, { stars: number; bestTime: number }>;
  ownedAmbulances: string[];
  selectedAmbulanceId: string;
  ownedDrivers: string[];
  selectedDriverId: string;
  settings: GameSettings;
}

export interface MinimapTrafficDot {
  x: number;
  z: number;
}

export interface HudSnapshot {
  phase: MissionPhase;
  speedKmh: number;
  sirenOn: boolean;
  rearDoorOpen: boolean;
  rearDoorAngle: number;
  timeRemaining: number;
  patientStability: number; // 0..100
  distanceToTarget: number; // meters
  targetLabel: string;
  objectiveText: string;
  promptAction:
    | 'none'
    | 'exit_ambulance'
    | 'pickup_patient'
    | 'open_door'
    | 'load_patient'
    | 'enter_ambulance'
    | 'deliver_patient';
  actionProgress: number; // 0..1 during animations
  isInAmbulance: boolean;
  cameraMode: CameraMode;
  canExitSafely: boolean;
  collisionFlash: number; // 0..1
  wrongWayWarning: boolean;
  // Minimap state
  ambX: number;
  ambZ: number;
  ambYaw: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  targetX: number;
  targetZ: number;
  hospitalX: number;
  hospitalZ: number;
  routePoints: Array<[number, number]>;
  trafficDots: MinimapTrafficDot[];
  isDeliveringScene: boolean;
  deliveryMessage: string;
}

export interface MissionResult {
  missionId: number;
  success: boolean;
  failReason?: 'time' | 'stability';
  timeTaken: number;
  timeRemaining: number;
  patientStability: number;
  baseCoins: number;
  timeBonus: number;
  safetyBonus: number;
  totalCoins: number;
  stars: number;
  newlyUnlockedMission?: number;
}

export interface ControlState {
  steer: number; // -1 (left) to +1 (right)
  throttle: number; // 0..1
  brake: number; // 0..1
  horn: boolean;
  walkX: number; // -1..1
  walkY: number; // -1..1 (forward positive)
  sprint: boolean;
}
