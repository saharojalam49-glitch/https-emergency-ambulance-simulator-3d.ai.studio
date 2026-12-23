import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Coins,
  DoorOpen,
  HeartPulse,
  Home,
  Pause,
  RotateCcw,
  Siren,
  SlidersHorizontal,
  Timer,
  Volume2,
} from 'lucide-react';
import { GameSettings, HudSnapshot, MissionDef, SteeringControlMode } from '../game/types';
import { GpsMinimap } from './GpsMinimap';
import { SteeringSlider } from './SteeringSlider';
import { SteeringWheel } from './SteeringWheel';
import { VirtualJoystick } from './VirtualJoystick';

const STEERING_MODE_LABELS: Record<SteeringControlMode, string> = {
  arrows: 'Left / Right',
  slider: 'Drag Slide',
  wheel: 'Wheel',
};

const ArrowSteerPad: React.FC<{ onSteer: (val: number) => void }> = ({ onSteer }) => {
  const activeDirRef = useRef<-1 | 0 | 1>(0);
  const onSteerRef = useRef(onSteer);
  onSteerRef.current = onSteer;
  const [leftDown, setLeftDown] = useState(false);
  const [rightDown, setRightDown] = useState(false);

  useEffect(() => {
    return () => {
      onSteerRef.current(0);
    };
  }, []);

  const pressLeft = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    activeDirRef.current = -1;
    setLeftDown(true);
    setRightDown(false);
    onSteerRef.current(-1);
  };

  const releaseLeft = () => {
    setLeftDown(false);
    if (activeDirRef.current === -1) {
      activeDirRef.current = 0;
      onSteerRef.current(0);
    }
  };

  const pressRight = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    activeDirRef.current = 1;
    setRightDown(true);
    setLeftDown(false);
    onSteerRef.current(1);
  };

  const releaseRight = () => {
    setRightDown(false);
    if (activeDirRef.current === 1) {
      activeDirRef.current = 0;
      onSteerRef.current(0);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        onPointerDown={pressLeft}
        onPointerUp={releaseLeft}
        onPointerCancel={releaseLeft}
        onLostPointerCapture={releaseLeft}
        className={`w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl cursor-pointer touch-none transition-transform ${
          leftDown
            ? 'bg-sky-600 border-sky-200 text-white scale-95'
            : 'bg-slate-950/90 border-slate-500 text-slate-100'
        }`}
        aria-label="Steer Left"
      >
        <ArrowLeft className="w-8 h-8" />
        <span className="text-[9px] font-bold tracking-wider mt-0.5">LEFT</span>
      </button>
      <button
        onPointerDown={pressRight}
        onPointerUp={releaseRight}
        onPointerCancel={releaseRight}
        onLostPointerCapture={releaseRight}
        className={`w-[72px] h-[72px] sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shadow-2xl cursor-pointer touch-none transition-transform ${
          rightDown
            ? 'bg-sky-600 border-sky-200 text-white scale-95'
            : 'bg-slate-950/90 border-slate-500 text-slate-100'
        }`}
        aria-label="Steer Right"
      >
        <ArrowRight className="w-8 h-8" />
        <span className="text-[9px] font-bold tracking-wider mt-0.5">RIGHT</span>
      </button>
    </div>
  );
};

interface CarPedalProps {
  variant: 'brake' | 'gas';
  onChange: (val: number) => void;
}

const CarPedal: React.FC<CarPedalProps> = ({ variant, onChange }) => {
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    return () => {
      onChangeRef.current(0);
    };
  }, []);

  const handleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setPressed(true);
    onChangeRef.current(1);
  };

  const handleUp = () => {
    setPressed(false);
    onChangeRef.current(0);
  };

  const isBrake = variant === 'brake';
  const gripRows = isBrake ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5];

  return (
    <button
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onLostPointerCapture={handleUp}
      aria-label={isBrake ? 'Brake and Reverse Pedal' : 'Accelerator Gas Pedal'}
      className={`relative touch-none cursor-pointer select-none flex flex-col items-center justify-between transition-transform duration-75 shadow-2xl ${
        isBrake
          ? 'w-[74px] h-[84px] sm:w-20 sm:h-24 rounded-t-xl rounded-b-2xl'
          : 'w-[62px] h-[112px] sm:w-[70px] sm:h-[126px] rounded-t-lg rounded-b-xl'
      } ${
        pressed
          ? isBrake
            ? 'translate-y-1.5 scale-95 bg-gradient-to-b from-slate-800 to-red-950 border-[3px] border-red-400'
            : 'translate-y-1.5 scale-95 bg-gradient-to-b from-slate-800 to-emerald-950 border-[3px] border-emerald-400'
          : 'bg-gradient-to-b from-slate-600 via-slate-800 to-slate-950 border-[3px] border-slate-400/90'
      }`}
    >
      {/* Metallic pedal mounting shaft */}
      <span
        aria-hidden="true"
        className="absolute -top-3 left-1/2 -translate-x-1/2 w-3.5 h-3 bg-gradient-to-b from-slate-400 to-slate-700 rounded-t-sm -z-10"
      />

      {/* Top colored edge strip */}
      <div
        className={`w-full py-1 px-1 rounded-t-md text-center border-b border-slate-950/60 ${
          isBrake
            ? pressed
              ? 'bg-red-600 text-white'
              : 'bg-red-900/90 text-red-100'
            : pressed
            ? 'bg-emerald-500 text-slate-950'
            : 'bg-emerald-900/90 text-emerald-100'
        }`}
      >
        <span className="font-display font-bold text-[10px] sm:text-xs tracking-wider block leading-none">
          {isBrake ? 'BRAKE' : 'GAS'}
        </span>
      </div>

      {/* Rubber grip ribs like a real car foot pedal */}
      <div className="w-full flex-1 flex flex-col items-center justify-evenly px-2 py-1.5">
        {gripRows.map((i) => (
          <div
            key={i}
            className={`w-full rounded-full border-t ${
              isBrake ? 'h-2.5 sm:h-3' : 'h-2 sm:h-2.5'
            } ${
              pressed
                ? isBrake
                  ? 'bg-slate-950 border-red-500/40'
                  : 'bg-slate-950 border-emerald-500/40'
                : 'bg-slate-950 border-slate-500/60'
            }`}
          />
        ))}
      </div>

      {/* Subtle bottom pedal label */}
      <span
        className={`text-[9px] font-bold tracking-widest pb-1.5 leading-none ${
          isBrake ? 'text-red-300/90' : 'text-emerald-300/90'
        }`}
      >
        {isBrake ? 'REV' : 'ACCEL'}
      </span>
    </button>
  );
};

interface GameHudProps {
  hud: HudSnapshot;
  mission: MissionDef;
  driverName: string;
  coins: number;
  settings: GameSettings;
  onSteer: (val: number) => void;
  onThrottle: (val: number) => void;
  onBrake: (val: number) => void;
  onHorn: (down: boolean) => void;
  onWalk: (x: number, y: number) => void;
  onToggleSiren: () => void;
  onToggleDoor: () => void;
  onCycleCamera: () => void;
  onCycleSteeringMode: () => void;
  onRecenter: () => void;
  onPrimaryAction: () => void;
  onPause: () => void;
  onExitMenu: () => void;
  onSetPaused: (paused: boolean) => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

const PROMPT_LABELS: Record<HudSnapshot['promptAction'], string> = {
  none: '',
  exit_ambulance: 'Exit Ambulance (E)',
  pickup_patient: 'Pick Up Patient (E)',
  open_door: 'Open Rear Door (E)',
  load_patient: 'Load Patient (E)',
  enter_ambulance: 'Enter & Drive (E)',
  deliver_patient: 'Deliver to Doctors (E)',
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  mission,
  driverName,
  coins,
  settings,
  onSteer,
  onThrottle,
  onBrake,
  onHorn,
  onWalk,
  onToggleSiren,
  onToggleDoor,
  onCycleCamera,
  onCycleSteeringMode,
  onRecenter,
  onPrimaryAction,
  onPause,
  onExitMenu,
  onSetPaused,
}) => {
  const [confirmExit, setConfirmExit] = useState(false);
  const timerLow = hud.timeRemaining < 25;
  const stabilityLow = hud.patientStability < 45;

  const openExitConfirm = () => {
    onSetPaused(true);
    setConfirmExit(true);
  };

  const cancelExitConfirm = () => {
    setConfirmExit(false);
    onSetPaused(false);
  };

  const confirmExitToMenu = () => {
    setConfirmExit(false);
    onExitMenu();
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Collision flash vignette */}
      {hud.collisionFlash > 0.02 && (
        <div
          className="fixed inset-0 border-[10px] border-red-500 pointer-events-none"
          style={{ opacity: hud.collisionFlash * 0.65 }}
        />
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        {/* Top-left: GPS Minimap */}
        <div className="pointer-events-auto">
          <GpsMinimap hud={hud} />
        </div>

        {/* Top-center: Compact Mission Objective + Timer + Patient Stability */}
        <div className="flex flex-col items-center gap-1.5 max-w-[48vw] sm:max-w-md">
          <div className="bg-slate-950/90 border border-slate-700/90 rounded-xl px-3 py-1.5 sm:px-4 sm:py-2 shadow-xl flex items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-1.5">
              <Timer className={`w-4 h-4 ${timerLow ? 'text-red-400' : 'text-amber-400'}`} />
              <span
                className={`font-mono-hud text-sm sm:text-base font-bold ${
                  timerLow ? 'text-red-400' : 'text-white'
                }`}
              >
                {formatTime(hud.timeRemaining)}
              </span>
            </div>

            <div className="h-4 w-px bg-slate-700" />

            <div className="flex items-center gap-1.5">
              <HeartPulse
                className={`w-4 h-4 ${stabilityLow ? 'text-red-400' : 'text-emerald-400'}`}
              />
              <div className="w-14 sm:w-20 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-200 ${
                    stabilityLow ? 'bg-red-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${hud.patientStability}%` }}
                />
              </div>
              <span className="font-mono-hud text-xs text-slate-200 hidden sm:inline">
                {hud.patientStability}%
              </span>
            </div>
          </div>

          <div className="bg-slate-950/88 border border-slate-700/80 rounded-lg px-3 py-1 text-center shadow-lg">
            <p className="text-[11px] sm:text-xs font-medium text-white leading-snug">
              <span className="text-amber-400 mr-1.5">M{mission.id} · {driverName}</span>
              {hud.objectiveText}
            </p>
          </div>
        </div>

        {/* Top-right: Speedometer, Coins, Camera, Pause */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:flex items-center gap-1.5 bg-slate-950/90 border border-slate-700/90 rounded-lg px-2.5 py-2 shadow-lg">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-mono-hud text-xs font-bold text-white">
                {coins.toLocaleString()}
              </span>
            </div>

            {hud.isInAmbulance && (
              <button
                onClick={onCycleCamera}
                title="Switch Camera (C)"
                className="w-10 h-10 bg-slate-950/90 hover:bg-slate-800 border border-slate-700/90 rounded-lg flex items-center justify-center text-white shadow-lg cursor-pointer"
              >
                <Camera className="w-4 h-4" />
              </button>
            )}

            {hud.isInAmbulance && (
              <button
                onClick={onRecenter}
                title="Straighten Vehicle"
                className="w-10 h-10 bg-slate-950/90 hover:bg-slate-800 border border-slate-700/90 rounded-lg flex items-center justify-center text-white shadow-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={openExitConfirm}
              title="Exit to Main Menu"
              className="h-10 px-2.5 bg-slate-950/90 hover:bg-red-950 border border-slate-700/90 hover:border-red-500/80 rounded-lg flex items-center justify-center gap-1.5 text-slate-100 text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap"
            >
              <Home className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <button
              onClick={onPause}
              title="Pause"
              className="w-10 h-10 bg-slate-950/90 hover:bg-slate-800 border border-slate-700/90 rounded-lg flex items-center justify-center text-white shadow-lg cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {hud.isInAmbulance && (
            <div className="bg-slate-950/90 border border-slate-700/90 rounded-xl px-3 py-1.5 shadow-xl text-right">
              <div className="font-mono-hud text-2xl sm:text-3xl font-bold text-white leading-none">
                {hud.speedKmh}
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                KM/H · {hud.cameraMode.toUpperCase()}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Animation Progress Banner (Pickup / Load / Delivery) */}
      {(hud.phase === 'picking_up' ||
        hud.phase === 'loading_patient' ||
        hud.phase === 'delivering') && (
        <div className="fixed bottom-28 sm:bottom-32 left-1/2 -translate-x-1/2 bg-slate-950/95 border border-sky-500/60 rounded-xl px-5 py-3 shadow-2xl w-64 sm:w-80 text-center">
          <p className="text-xs sm:text-sm font-semibold text-white">
            {hud.phase === 'delivering'
              ? hud.deliveryMessage
              : hud.phase === 'picking_up'
              ? 'Placing Patient on Stretcher'
              : 'Loading Stretcher into Ambulance'}
          </p>
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-sky-400 transition-all duration-100"
              style={{ width: `${Math.round(hud.actionProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Contextual Primary Action Button */}
      {hud.promptAction !== 'none' && (
        <div className="fixed bottom-32 sm:bottom-36 left-1/2 -translate-x-1/2 pointer-events-auto">
          <button
            onClick={onPrimaryAction}
            className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 border-2 border-emerald-300 text-white font-display font-bold text-base sm:text-lg px-6 py-3 rounded-xl shadow-2xl whitespace-nowrap cursor-pointer"
          >
            {PROMPT_LABELS[hud.promptAction]}
          </button>
        </div>
      )}

      {/* Bottom Controls Row */}
      {hud.phase !== 'delivering' && (
        <div className="absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 flex items-end justify-between">
          {/* Bottom-left: Quick Steering Mode Switch + Left/Right / Slider / Wheel OR Walk Joystick */}
          <div className="pointer-events-auto flex flex-col items-start gap-2">
            {hud.isInAmbulance && (
              <button
                onClick={onCycleSteeringMode}
                title="Switch Steering Style"
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold shadow-lg cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                <span>{STEERING_MODE_LABELS[settings.steeringMode]}</span>
              </button>
            )}

            {hud.isInAmbulance ? (
              settings.steeringMode === 'wheel' ? (
                <SteeringWheel onSteer={onSteer} />
              ) : settings.steeringMode === 'slider' ? (
                <SteeringSlider onSteer={onSteer} />
              ) : (
                <ArrowSteerPad onSteer={onSteer} />
              )
            ) : (
              <VirtualJoystick onMove={onWalk} />
            )}
          </div>

          {/* Bottom-right: Vehicle Action Buttons & Pedals */}
          <div className="flex flex-col items-end gap-2.5 pointer-events-auto">
            {/* Utility strip: Siren / Door / Horn */}
            <div className="flex items-center gap-2">
              <button
                onClick={onToggleDoor}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap ${
                  hud.rearDoorOpen
                    ? 'bg-sky-600 border-sky-300 text-white'
                    : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <DoorOpen className="w-4 h-4" />
                <span>{hud.rearDoorOpen ? 'Close' : 'Door'}</span>
              </button>

              {hud.isInAmbulance && (
                <>
                  <button
                    onPointerDown={(e) => {
                      e.preventDefault();
                      onHorn(true);
                    }}
                    onPointerUp={() => onHorn(false)}
                    onPointerLeave={() => onHorn(false)}
                    onPointerCancel={() => onHorn(false)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-950/90 hover:bg-slate-800 active:bg-amber-600 border border-slate-700 text-slate-200 text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Horn</span>
                  </button>

                  <button
                    onClick={onToggleSiren}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap ${
                      hud.sirenOn
                        ? 'bg-red-600 border-red-300 text-white'
                        : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    <Siren className="w-4 h-4" />
                    <span>{hud.sirenOn ? 'Siren ON' : 'Siren OFF'}</span>
                  </button>
                </>
              )}
            </div>

            {/* Car-Style Brake & Accelerator Pedals when driving */}
            {hud.isInAmbulance && (
              <div className="flex items-end gap-3.5 pt-2">
                <CarPedal variant="brake" onChange={onBrake} />
                <CarPedal variant="gas" onChange={onThrottle} />
              </div>
            )}
          </div>
        </div>
      )}
      {/* Quick Exit to Main Menu Confirmation */}
      {confirmExit && (
        <div className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4 pointer-events-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 w-full max-w-xs text-center shadow-2xl">
            <h3 className="font-display text-lg font-bold text-white">
              Main Menu par jayein?
            </h3>
            <p className="text-xs text-slate-400 mt-1.5">
              Abhi ka mission ruk jayega aur aap Main Menu par wapas chale jayenge.
            </p>
            <div className="flex items-center gap-2.5 mt-4">
              <button
                onClick={cancelExitConfirm}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-sm font-semibold cursor-pointer"
              >
                Ruko
              </button>
              <button
                onClick={confirmExitToMenu}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold cursor-pointer"
              >
                Exit Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
