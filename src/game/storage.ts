import { SavedProgress } from './types';

const STORAGE_KEY = 'eas3d_save_v1';

export const DEFAULT_PROGRESS: SavedProgress = {
  coins: 250,
  unlockedMission: 1,
  completedMissions: {},
  ownedAmbulances: ['jan-108'],
  selectedAmbulanceId: 'jan-108',
  ownedDrivers: ['saharoj-alam'],
  selectedDriverId: 'saharoj-alam',
  settings: {
    graphicsQuality: 'medium',
    steeringMode: 'arrows',
    musicEnabled: true,
    sfxEnabled: true,
    volume: 0.75,
  },
};

export function loadProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_PROGRESS.coins,
      unlockedMission:
        typeof parsed.unlockedMission === 'number'
          ? Math.max(1, Math.min(20, parsed.unlockedMission))
          : 1,
      completedMissions: parsed.completedMissions ?? {},
      ownedAmbulances:
        Array.isArray(parsed.ownedAmbulances) && parsed.ownedAmbulances.length > 0
          ? Array.from(new Set(['jan-108', ...parsed.ownedAmbulances]))
          : ['jan-108'],
      selectedAmbulanceId: parsed.selectedAmbulanceId || 'jan-108',
      ownedDrivers:
        Array.isArray(parsed.ownedDrivers) && parsed.ownedDrivers.length > 0
          ? Array.from(new Set(['saharoj-alam', ...parsed.ownedDrivers]))
          : ['saharoj-alam'],
      selectedDriverId: parsed.selectedDriverId || 'saharoj-alam',
      settings: {
        ...DEFAULT_PROGRESS.settings,
        ...(parsed.settings ?? {}),
        steeringMode:
          parsed.settings?.steeringMode === 'wheel' ||
          parsed.settings?.steeringMode === 'arrows' ||
          parsed.settings?.steeringMode === 'slider'
            ? parsed.settings.steeringMode
            : DEFAULT_PROGRESS.settings.steeringMode,
      },
    };
  } catch {
    return structuredClone(DEFAULT_PROGRESS);
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage quota errors
  }
}

export function resetProgress(): SavedProgress {
  const fresh = structuredClone(DEFAULT_PROGRESS);
  saveProgress(fresh);
  return fresh;
}
