import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameWebsite } from './components/GameWebsite';
import { MainMenu } from './components/MainMenu';
import {
  AndroidExportModal,
  DriversModal,
  GarageModal,
  MissionsModal,
  PauseModal,
  PrivacyModal,
  ResultModal,
  SettingsModal,
} from './components/Modals';
import { DRIVERS, MISSIONS } from './game/data';
import { AmbulanceGameEngine } from './game/engine';
import { loadProgress, resetProgress, saveProgress } from './game/storage';
import {
  AppScreen,
  GameSettings,
  HudSnapshot,
  MissionDef,
  MissionResult,
  SavedProgress,
  SteeringControlMode,
} from './game/types';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<AmbulanceGameEngine | null>(null);
  const returnScreenRef = useRef<AppScreen>('menu');
  const privacyReturnRef = useRef<AppScreen>('menu');
  const subReturnRef = useRef<AppScreen>('menu');

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const [screen, setScreen] = useState<AppScreen>('menu');
  const [activeMission, setActiveMission] = useState<MissionDef>(MISSIONS[0]);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [lastResult, setLastResult] = useState<MissionResult | null>(null);

  const commitProgress = useCallback((next: SavedProgress) => {
    setProgress(next);
    progressRef.current = next;
    saveProgress(next);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new AmbulanceGameEngine(
      container,
      progressRef.current.settings,
      progressRef.current.selectedAmbulanceId,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onMissionComplete: (result) => {
          let finalResult = { ...result };
          if (result.success) {
            const curr = progressRef.current;
            const prevRec = curr.completedMissions[result.missionId];
            const bestStars = Math.max(prevRec?.stars ?? 0, result.stars);
            const bestTime = prevRec
              ? Math.min(prevRec.bestTime, result.timeTaken)
              : result.timeTaken;
            const nextUnlock = Math.min(
              MISSIONS.length,
              Math.max(curr.unlockedMission, result.missionId + 1)
            );
            if (nextUnlock > curr.unlockedMission) {
              finalResult.newlyUnlockedMission = nextUnlock;
            }
            const nextProgress: SavedProgress = {
              ...curr,
              coins: curr.coins + result.totalCoins,
              unlockedMission: nextUnlock,
              completedMissions: {
                ...curr.completedMissions,
                [result.missionId]: { stars: bestStars, bestTime },
              },
            };
            commitProgress(nextProgress);
          }
          setLastResult(finalResult);
          setScreen(result.success ? 'complete' : 'failed');
        },
      }
    );

    engine.setDriver(progressRef.current.selectedDriverId);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [commitProgress]);

  const startMission = useCallback((mission: MissionDef) => {
    setActiveMission(mission);
    setLastResult(null);
    setScreen('playing');
    engineRef.current?.startMission(mission);
  }, []);

  const handlePlayQuick = useCallback(() => {
    const m =
      MISSIONS.find((x) => x.id === progressRef.current.unlockedMission) ||
      MISSIONS[0];
    startMission(m);
  }, [startMission]);

  const handlePause = useCallback(() => {
    engineRef.current?.setPaused(true);
    setScreen('paused');
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.setPaused(false);
    setScreen('playing');
  }, []);

  const handleReturnMenu = useCallback(() => {
    engineRef.current?.showMenu();
    setScreen('menu');
  }, []);

  const handleSettingsChange = useCallback(
    (nextSettings: GameSettings) => {
      commitProgress({ ...progressRef.current, settings: nextSettings });
      engineRef.current?.updateSettings(nextSettings);
    },
    [commitProgress]
  );

  const handleCycleSteeringMode = useCallback(() => {
    const order: SteeringControlMode[] = ['arrows', 'slider', 'wheel'];
    const curr = progressRef.current.settings;
    const nextIdx = (order.indexOf(curr.steeringMode) + 1) % order.length;
    engineRef.current?.setControls({ steer: 0 });
    handleSettingsChange({ ...curr, steeringMode: order[nextIdx] });
  }, [handleSettingsChange]);

  const handleResetProgress = useCallback(() => {
    const fresh = resetProgress();
    setProgress(fresh);
    progressRef.current = fresh;
    engineRef.current?.setAmbulance(fresh.selectedAmbulanceId);
    engineRef.current?.setDriver(fresh.selectedDriverId);
    engineRef.current?.updateSettings(fresh.settings);
  }, []);

  const handleSelectAmbulance = useCallback(
    (id: string) => {
      commitProgress({ ...progressRef.current, selectedAmbulanceId: id });
      engineRef.current?.setAmbulance(id);
    },
    [commitProgress]
  );

  const handleBuyAmbulance = useCallback(
    (id: string, cost: number) => {
      const curr = progressRef.current;
      if (curr.coins < cost || curr.ownedAmbulances.includes(id)) return;
      commitProgress({
        ...curr,
        coins: curr.coins - cost,
        ownedAmbulances: [...curr.ownedAmbulances, id],
        selectedAmbulanceId: id,
      });
      engineRef.current?.setAmbulance(id);
    },
    [commitProgress]
  );

  const handleSelectDriver = useCallback(
    (id: string) => {
      commitProgress({ ...progressRef.current, selectedDriverId: id });
      engineRef.current?.setDriver(id);
    },
    [commitProgress]
  );

  const handleBuyDriver = useCallback(
    (id: string, cost: number) => {
      const curr = progressRef.current;
      if (curr.coins < cost || curr.ownedDrivers.includes(id)) return;
      commitProgress({
        ...curr,
        coins: curr.coins - cost,
        ownedDrivers: [...curr.ownedDrivers, id],
        selectedDriverId: id,
      });
      engineRef.current?.setDriver(id);
    },
    [commitProgress]
  );

  const openSubFrom = useCallback((target: AppScreen, from: AppScreen) => {
    subReturnRef.current = from;
    setScreen(target);
  }, []);

  const closeSubModal = useCallback(() => {
    setScreen(subReturnRef.current);
  }, []);

  const openSettingsFrom = useCallback((from: AppScreen) => {
    returnScreenRef.current = from;
    setScreen('settings');
  }, []);

  const closeSettings = useCallback(() => {
    const back = returnScreenRef.current;
    if (back === 'paused') {
      setScreen('paused');
    } else {
      setScreen('menu');
    }
  }, []);

  const openPrivacyFrom = useCallback((from: AppScreen) => {
    privacyReturnRef.current = from;
    setScreen('privacy');
  }, []);

  const closePrivacy = useCallback(() => {
    setScreen(privacyReturnRef.current);
  }, []);

  const activeDriver =
    DRIVERS.find((d) => d.id === progress.selectedDriverId) || DRIVERS[0];

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Dedicated isolated WebGL canvas container (never re-created on React HUD state updates) */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full" />

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          progress={progress}
          onPlay={handlePlayQuick}
          onOpenMissions={() => openSubFrom('missions', 'menu')}
          onOpenGarage={() => openSubFrom('garage', 'menu')}
          onOpenDrivers={() => openSubFrom('drivers', 'menu')}
          onOpenWebsite={() => setScreen('website')}
          onOpenSettings={() => openSettingsFrom('menu')}
          onOpenAndroid={() => openSubFrom('android', 'menu')}
          onOpenPrivacy={() => openPrivacyFrom('menu')}
        />
      )}

      {/* Official Game Website View */}
      {screen === 'website' && (
        <GameWebsite
          progress={progress}
          onPlay={handlePlayQuick}
          onOpenDrivers={() => openSubFrom('drivers', 'website')}
          onOpenGarage={() => openSubFrom('garage', 'website')}
          onOpenMissions={() => openSubFrom('missions', 'website')}
          onOpenAndroid={() => openSubFrom('android', 'website')}
          onOpenPrivacy={() => openPrivacyFrom('website')}
          onBackToMenu={() => setScreen('menu')}
        />
      )}

      {/* Active Gameplay HUD */}
      {screen === 'playing' && hud && (
        <GameHud
          hud={hud}
          mission={activeMission}
          driverName={activeDriver.name}
          coins={progress.coins}
          settings={progress.settings}
          onSteer={(val) => engineRef.current?.setControls({ steer: val })}
          onThrottle={(val) => engineRef.current?.setControls({ throttle: val })}
          onBrake={(val) => engineRef.current?.setControls({ brake: val })}
          onHorn={(down) => engineRef.current?.setControls({ horn: down })}
          onWalk={(x, y) => engineRef.current?.setControls({ walkX: x, walkY: y })}
          onToggleSiren={() => engineRef.current?.toggleSiren()}
          onToggleDoor={() => engineRef.current?.toggleRearDoor()}
          onCycleCamera={() => engineRef.current?.cycleCameraMode()}
          onCycleSteeringMode={handleCycleSteeringMode}
          onRecenter={() => engineRef.current?.recenterAmbulance()}
          onPrimaryAction={() => engineRef.current?.triggerPrimaryAction()}
          onPause={handlePause}
          onExitMenu={handleReturnMenu}
          onSetPaused={(paused) => engineRef.current?.setPaused(paused)}
        />
      )}

      {/* Modals */}
      {screen === 'missions' && (
        <MissionsModal
          progress={progress}
          onSelectMission={startMission}
          onClose={closeSubModal}
        />
      )}

      {screen === 'garage' && (
        <GarageModal
          progress={progress}
          onSelect={handleSelectAmbulance}
          onBuy={handleBuyAmbulance}
          onClose={closeSubModal}
        />
      )}

      {screen === 'drivers' && (
        <DriversModal
          progress={progress}
          onSelect={handleSelectDriver}
          onBuy={handleBuyDriver}
          onClose={closeSubModal}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          mission={activeMission}
          onResume={handleResume}
          onRestart={() => startMission(activeMission)}
          onSettings={() => openSettingsFrom('paused')}
          onMenu={handleReturnMenu}
        />
      )}

      {screen === 'settings' && (
        <SettingsModal
          settings={progress.settings}
          onChange={handleSettingsChange}
          onResetProgress={handleResetProgress}
          onOpenPrivacy={() => openPrivacyFrom('settings')}
          onClose={closeSettings}
        />
      )}

      {screen === 'android' && (
        <AndroidExportModal onClose={closeSubModal} />
      )}

      {screen === 'privacy' && (
        <PrivacyModal onClose={closePrivacy} />
      )}

      {(screen === 'complete' || screen === 'failed') && lastResult && (
        <ResultModal
          result={lastResult}
          onNextMission={() => {
            const next = MISSIONS.find((m) => m.id === lastResult.missionId + 1);
            if (next) startMission(next);
          }}
          onReplay={() => startMission(activeMission)}
          onMenu={handleReturnMenu}
        />
      )}
    </div>
  );
}
