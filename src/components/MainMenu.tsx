import React from 'react';
import {
  Ambulance,
  Coins,
  Globe,
  Map,
  Play,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
} from 'lucide-react';
import { SavedProgress } from '../game/types';
import { MISSIONS } from '../game/data';

interface MainMenuProps {
  progress: SavedProgress;
  onPlay: () => void;
  onOpenMissions: () => void;
  onOpenGarage: () => void;
  onOpenDrivers: () => void;
  onOpenWebsite: () => void;
  onOpenSettings: () => void;
  onOpenAndroid: () => void;
  onOpenPrivacy: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  progress,
  onPlay,
  onOpenMissions,
  onOpenGarage,
  onOpenDrivers,
  onOpenWebsite,
  onOpenSettings,
  onOpenAndroid,
  onOpenPrivacy,
}) => {
  const nextMission =
    MISSIONS.find((m) => m.id === progress.unlockedMission) || MISSIONS[0];

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-5 sm:p-8">
      {/* Top gradient scrim for legibility over live 3D dusk showcase */}
      <div className="fixed inset-x-0 top-0 h-44 bg-gradient-to-b from-slate-950/80 via-slate-950/35 to-transparent pointer-events-none -z-10" />
      <div className="fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent pointer-events-none -z-10" />

      {/* Top row: Brand mark & coin total */}
      <div className="flex items-start justify-between gap-4 pointer-events-auto">
        <div>
          <p className="text-xs font-medium tracking-wider text-red-400">
            Sikta, Bhawanipur · Bihar, India
          </p>
          <h1
            className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-none mt-1"
            style={{ textWrap: 'balance' }}
          >
            Emergency Ambulance Simulator 3D
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-2">
            20 missions · 10 ambulances · 11 drivers · By Saharoj Alam (Electrician)
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-950/85 border border-slate-700/80 rounded-lg px-3.5 py-2 shrink-0 shadow-lg">
          <Coins className="w-4 h-4 text-amber-400 shrink-0" />
          <span className="font-mono-hud text-sm sm:text-base font-bold text-white">
            {progress.coins.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Bottom centered action dock (keeps central 3D ambulance unobstructed) */}
      <div className="flex flex-col items-center gap-3 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            onClick={onPlay}
            className="flex items-center gap-2.5 bg-red-600 hover:bg-red-500 active:bg-red-700 text-white font-display font-bold text-base sm:text-lg px-7 py-3.5 rounded-xl shadow-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Mission {nextMission.id}</span>
          </button>

          <button
            onClick={onOpenMissions}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Map className="w-4 h-4 text-amber-400" />
            <span>Missions</span>
          </button>

          <button
            onClick={onOpenGarage}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Ambulance className="w-4 h-4 text-sky-400" />
            <span>Garage</span>
          </button>

          <button
            onClick={onOpenDrivers}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4 text-amber-300" />
            <span>Drivers</span>
          </button>

          <button
            onClick={onOpenWebsite}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4 text-indigo-400" />
            <span>Website</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-300" />
            <span>Settings</span>
          </button>

          <button
            onClick={onOpenAndroid}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Android APK</span>
          </button>

          <button
            onClick={onOpenPrivacy}
            className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-medium text-sm px-4 py-3.5 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Privacy</span>
          </button>
        </div>

        <p className="text-[11px] sm:text-xs text-slate-300/90 text-center">
          Next dispatch: Mission {nextMission.id} — {nextMission.title} ({nextMission.district})
          · Controls: Wheel / Joystick or WASD / Arrows, E action, H siren
        </p>
      </div>
    </div>
  );
};
