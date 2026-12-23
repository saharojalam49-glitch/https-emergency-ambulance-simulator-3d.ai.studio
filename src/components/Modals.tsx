import React, { useState } from 'react';
import {
  Ambulance,
  ArrowRight,
  Check,
  Coins,
  Copy,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import { AMBULANCES, DRIVERS, MISSIONS } from '../game/data';
import {
  GameSettings,
  GraphicsQuality,
  MissionDef,
  MissionResult,
  SavedProgress,
  SteeringControlMode,
} from '../game/types';

/* ------------------- Shared Modal Wrapper ------------------- */
const ModalShell: React.FC<{
  title: string;
  subtitle?: string;
  onClose?: () => void;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, maxWidth = 'max-w-3xl', children }) => (
  <div className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-4 sm:p-6">
    <div
      className={`w-full ${maxWidth} max-h-[88vh] flex flex-col bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden`}
    >
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-800 shrink-0">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
            {title}
          </h2>
          {subtitle && <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="p-5 overflow-y-auto modal-scroll flex-1">{children}</div>
    </div>
  </div>
);

/* ------------------- 20 Missions Select Modal ------------------- */
export const MissionsModal: React.FC<{
  progress: SavedProgress;
  onSelectMission: (mission: MissionDef) => void;
  onClose: () => void;
}> = ({ progress, onSelectMission, onClose }) => (
  <ModalShell
    title="Rescue Missions"
    subtitle={`Sikta – Bhawanipur, Bihar · Unlocked ${progress.unlockedMission} of ${MISSIONS.length}`}
    onClose={onClose}
    maxWidth="max-w-4xl"
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {MISSIONS.map((m) => {
        const unlocked = m.id <= progress.unlockedMission;
        const record = progress.completedMissions[m.id];
        return (
          <button
            key={m.id}
            disabled={!unlocked}
            onClick={() => unlocked && onSelectMission(m)}
            className={`text-left p-3.5 rounded-xl border transition-colors ${
              unlocked
                ? 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700 cursor-pointer'
                : 'bg-slate-900/60 border-slate-800 opacity-60 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-hud text-xs font-bold text-amber-400">
                Mission {m.id}
              </span>
              {unlocked ? (
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-3.5 h-3.5 ${
                        record && record.stars >= s
                          ? 'text-amber-400 fill-amber-400'
                          : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500" />
              )}
            </div>

            <div className="font-semibold text-sm text-white mt-1.5 leading-snug">
              {m.title}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {m.district} · {m.timeOfDay}
            </div>
            <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-slate-700/60">
              <span className="text-slate-300 font-mono-hud">{m.timeLimit}s</span>
              <span className="flex items-center gap-1 text-amber-400 font-mono-hud font-semibold">
                <Coins className="w-3.5 h-3.5" />
                {m.rewardCoins}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  </ModalShell>
);

/* ------------------- Ambulance Garage Modal ------------------- */
export const GarageModal: React.FC<{
  progress: SavedProgress;
  onSelect: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
  onClose: () => void;
}> = ({ progress, onSelect, onBuy, onClose }) => {
  const [filter, setFilter] = useState<'all' | 'owned' | 'buy'>('all');

  const StatBar: React.FC<{ label: string; pct: number; color: string; valueText: string }> = ({
    label,
    pct,
    color,
    valueText,
  }) => (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 text-slate-400 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-slate-900 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <span className="w-12 text-right font-mono-hud text-[11px] text-slate-300 shrink-0">
        {valueText}
      </span>
    </div>
  );

  const visibleAmbulances = AMBULANCES.filter((amb) => {
    const owned = progress.ownedAmbulances.includes(amb.id);
    if (filter === 'owned') return owned;
    if (filter === 'buy') return !owned;
    return true;
  });

  const ownedCount = progress.ownedAmbulances.length;
  const buyCount = AMBULANCES.length - ownedCount;

  return (
    <ModalShell
      title="Ambulance Garage"
      subtitle={`Owned ${ownedCount} of ${AMBULANCES.length} · Available Coins: ${progress.coins.toLocaleString()}`}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      {/* Filter tabs for browsing & buying ambulances */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl w-fit mb-4">
        {(
          [
            { id: 'all', label: `All (${AMBULANCES.length})` },
            { id: 'owned', label: `Owned (${ownedCount})` },
            { id: 'buy', label: `Buy New (${buyCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-sky-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleAmbulances.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          All ambulances are already unlocked and ready in your fleet!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleAmbulances.map((amb) => {
            const owned = progress.ownedAmbulances.includes(amb.id);
            const active = progress.selectedAmbulanceId === amb.id;
            const canAfford = progress.coins >= amb.cost;
            const shortfall = Math.max(0, amb.cost - progress.coins);

            const hexBody = `#${amb.bodyColor.toString(16).padStart(6, '0')}`;
            const hexStripe = `#${amb.stripeColor.toString(16).padStart(6, '0')}`;
            const hexAccent = `#${amb.accentColor.toString(16).padStart(6, '0')}`;

            return (
              <div
                key={amb.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                  active
                    ? 'bg-slate-800/90 border-sky-400'
                    : 'bg-slate-800/50 border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-white">
                        {amb.name}
                      </h3>
                      <p className="text-xs text-slate-400">
                        {amb.subtitle} · Code {amb.codeLabel}
                      </p>
                    </div>
                    <div
                      className="w-14 h-10 rounded-lg border border-slate-600 flex items-center justify-center shrink-0 relative overflow-hidden"
                      style={{ backgroundColor: hexBody }}
                    >
                      <div
                        className="absolute inset-x-0 bottom-2 h-2"
                        style={{ backgroundColor: hexStripe }}
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 h-2"
                        style={{ backgroundColor: hexAccent }}
                      />
                      <Ambulance className="w-5 h-5 text-slate-900 relative z-10 -mt-2" />
                    </div>
                  </div>

                  <div className="space-y-2 mt-4">
                    <StatBar
                      label="Speed"
                      pct={(amb.maxSpeed / 36) * 100}
                      color="bg-amber-400"
                      valueText={`${Math.round(amb.maxSpeed * 3.6)}`}
                    />
                    <StatBar
                      label="Accel"
                      pct={(amb.acceleration / 17) * 100}
                      color="bg-emerald-400"
                      valueText={`${Math.round((amb.acceleration / 17) * 100)}%`}
                    />
                    <StatBar
                      label="Handling"
                      pct={(amb.handling / 1.38) * 100}
                      color="bg-sky-400"
                      valueText={`${Math.round((amb.handling / 1.38) * 100)}%`}
                    />
                    <StatBar
                      label="Safety"
                      pct={amb.stability * 100}
                      color="bg-rose-400"
                      valueText={`${Math.round(amb.stability * 100)}%`}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-700/70">
                  {owned ? (
                    <button
                      onClick={() => onSelect(amb.id)}
                      className={`w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-700 hover:bg-slate-600 text-white'
                      }`}
                    >
                      {active && <Check className="w-4 h-4" />}
                      <span>{active ? 'Equipped' : 'Equip Ambulance'}</span>
                    </button>
                  ) : (
                    <button
                      disabled={!canAfford}
                      onClick={() => canAfford && onBuy(amb.id, amb.cost)}
                      className={`w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                        canAfford
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>
                        {canAfford
                          ? `Buy Ambulance · ${amb.cost.toLocaleString()}`
                          : `Need ${shortfall.toLocaleString()} more coins (${amb.cost.toLocaleString()})`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* ------------------- 11 Drivers Shop Modal ------------------- */
export const DriversModal: React.FC<{
  progress: SavedProgress;
  onSelect: (id: string) => void;
  onBuy: (id: string, cost: number) => void;
  onClose: () => void;
}> = ({ progress, onSelect, onBuy, onClose }) => {
  const [filter, setFilter] = useState<'all' | 'owned' | 'buy'>('all');

  const ownedCount = progress.ownedDrivers.length;
  const buyCount = DRIVERS.length - ownedCount;
  const visibleDrivers = DRIVERS.filter((d) => {
    const owned = progress.ownedDrivers.includes(d.id);
    if (filter === 'owned') return owned;
    if (filter === 'buy') return !owned;
    return true;
  });

  return (
    <ModalShell
      title="Rescue Drivers"
      subtitle={`Unlocked ${ownedCount} of ${DRIVERS.length} · Available Coins: ${progress.coins.toLocaleString()}`}
      onClose={onClose}
      maxWidth="max-w-4xl"
    >
      <div className="flex items-center gap-1.5 p-1 bg-slate-950 border border-slate-800 rounded-xl w-fit mb-4">
        {(
          [
            { id: 'all', label: `All (${DRIVERS.length})` },
            { id: 'owned', label: `Owned (${ownedCount})` },
            { id: 'buy', label: `Hire New (${buyCount})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              filter === tab.id
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visibleDrivers.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-400">
          All 11 drivers are unlocked on your rescue team!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleDrivers.map((d) => {
            const idx = DRIVERS.findIndex((x) => x.id === d.id) + 1;
            const owned = progress.ownedDrivers.includes(d.id);
            const active = progress.selectedDriverId === d.id;
            const canAfford = progress.coins >= d.cost;
            const shortfall = Math.max(0, d.cost - progress.coins);

            return (
              <div
                key={d.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-slate-800/90 border-amber-400'
                    : 'bg-slate-800/50 border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-base text-white shrink-0"
                      style={{ backgroundColor: d.avatarColor }}
                    >
                      {idx}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold text-white truncate">
                        {d.name}
                      </h3>
                      <p className="text-xs text-slate-400 truncate">{d.role}</p>
                    </div>
                  </div>

                  <div className="text-[11px] font-medium text-sky-300 mt-2.5">
                    {d.badgeText}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 mt-2.5 text-[11px] font-mono-hud text-slate-200 bg-slate-950/60 rounded-lg p-2.5 border border-slate-800">
                    <div>Speed: <span className="text-emerald-400">+{d.speedBonusPct}%</span></div>
                    <div>Grip: <span className="text-sky-400">+{d.handlingBonusPct}%</span></div>
                    <div>Time: <span className="text-amber-400">+{d.timeBonusSec}s</span></div>
                    <div>Coins: <span className="text-amber-300">+{d.coinBonusPct}%</span></div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-700/60">
                  {owned ? (
                    <button
                      onClick={() => onSelect(d.id)}
                      className={`w-full py-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-700 hover:bg-slate-600 text-white'
                      }`}
                    >
                      {active ? <Check className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                      <span>{active ? 'Selected Driver' : 'Select Driver'}</span>
                    </button>
                  ) : (
                    <button
                      disabled={!canAfford}
                      onClick={() => canAfford && onBuy(d.id, d.cost)}
                      className={`w-full py-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 ${
                        canAfford
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                          : 'bg-slate-900 text-slate-400 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <Coins className="w-3.5 h-3.5" />
                      <span>
                        {canAfford
                          ? `Buy · ${d.cost.toLocaleString()}`
                          : `Need ${shortfall.toLocaleString()} more (${d.cost.toLocaleString()})`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};

/* ------------------- Pause Modal ------------------- */
export const PauseModal: React.FC<{
  mission: MissionDef;
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMenu: () => void;
}> = ({ mission, onResume, onRestart, onSettings, onMenu }) => (
  <ModalShell
    title="Game Paused"
    subtitle={`Mission ${mission.id}: ${mission.title}`}
    maxWidth="max-w-sm"
  >
    <div className="flex flex-col gap-2.5">
      <button
        onClick={onResume}
        className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
      >
        <Play className="w-4 h-4 fill-current" />
        <span>Resume Rescue</span>
      </button>
      <button
        onClick={onRestart}
        className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
      >
        <RotateCcw className="w-4 h-4" />
        <span>Restart Mission</span>
      </button>
      <button
        onClick={onSettings}
        className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-medium text-sm cursor-pointer"
      >
        Settings
      </button>
      <button
        onClick={onMenu}
        className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium text-sm cursor-pointer"
      >
        Main Menu
      </button>
    </div>
  </ModalShell>
);

/* ------------------- Settings Modal ------------------- */
export const SettingsModal: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onOpenPrivacy: () => void;
  onClose: () => void;
}> = ({ settings, onChange, onResetProgress, onOpenPrivacy, onClose }) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <ModalShell
      title="Settings"
      subtitle="Optimize graphics for low-end Android phones and customize controls"
      onClose={onClose}
      maxWidth="max-w-lg"
    >
      <div className="space-y-5">
        {/* Graphics Quality */}
        <div>
          <label className="text-sm font-semibold text-white block mb-2">
            Graphics Quality
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
              <button
                key={q}
                onClick={() => onChange({ ...settings, graphicsQuality: q })}
                className={`py-2.5 rounded-lg border text-sm font-medium capitalize cursor-pointer ${
                  settings.graphicsQuality === q
                    ? 'bg-red-600 border-red-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {q}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Low disables shadows and caps resolution to 1x for smooth FPS on budget Android devices.
          </p>
        </div>

        {/* Steering Control Mode */}
        <div>
          <label className="text-sm font-semibold text-white block mb-2">
            Steering Control Style
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'arrows', label: 'Left / Right' },
              { id: 'slider', label: 'Drag Slider' },
              { id: 'wheel', label: 'Wheel' },
            ] as Array<{ id: SteeringControlMode; label: string }>).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onChange({ ...settings, steeringMode: opt.id })}
                className={`py-2.5 px-2 rounded-lg border text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap ${
                  settings.steeringMode === opt.id
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-400 mt-1.5">
            Aap game khelte time bhi left side button se steering style turant badal sakte hain.
          </p>
        </div>

        {/* Audio toggles & volume */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Sound Effects (Siren & Engine)</span>
            <button
              onClick={() => onChange({ ...settings, sfxEnabled: !settings.sfxEnabled })}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.sfxEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.sfxEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-white">Background Music</span>
            <button
              onClick={() => onChange({ ...settings, musicEnabled: !settings.musicEnabled })}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                settings.musicEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
              }`}
            >
              {settings.musicEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
              <span>Master Volume</span>
              <span className="font-mono-hud">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) =>
                onChange({ ...settings, volume: parseFloat(e.target.value) })
              }
              className="w-full sim-range"
            />
          </div>
        </div>

        {/* Privacy Policy Shortcut */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={onOpenPrivacy}
            className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Privacy Policy & Data Safety</span>
          </button>
        </div>

        {/* Reset Save */}
        <div className="pt-3 border-t border-slate-800">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-red-950 border border-slate-700 hover:border-red-700 text-red-300 text-sm font-medium cursor-pointer"
            >
              Reset Saved Progress & Coins
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="flex-1 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2.5 rounded-lg bg-slate-800 text-slate-200 text-sm cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
};

/* ------------------- Mission Result Modal ------------------- */
export const ResultModal: React.FC<{
  result: MissionResult;
  onNextMission: () => void;
  onReplay: () => void;
  onMenu: () => void;
}> = ({ result, onNextMission, onReplay, onMenu }) => {
  const hasNext = result.success && result.missionId < MISSIONS.length;

  return (
    <ModalShell
      title={result.success ? 'Patient Delivered Safely' : 'Mission Failed'}
      subtitle={
        result.success
          ? `Mission ${result.missionId} complete · Emergency doctors took over care`
          : result.failReason === 'time'
          ? 'Emergency response timer expired before hospital arrival'
          : 'Patient stability dropped critically during transit'
      }
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {result.success && (
          <>
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`w-9 h-9 ${
                    result.stars >= s
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-700'
                  }`}
                />
              ))}
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Base Rescue Reward</span>
                <span className="font-mono-hud text-white">+{result.baseCoins}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Time Bonus ({Math.round(result.timeRemaining)}s left)</span>
                <span className="font-mono-hud text-emerald-400">+{result.timeBonus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Patient Stability ({result.patientStability}%)</span>
                <span className="font-mono-hud text-sky-400">+{result.safetyBonus}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-800 font-bold text-base">
                <span className="text-white">Total Earned</span>
                <span className="font-mono-hud text-amber-400 flex items-center gap-1">
                  <Coins className="w-4 h-4" />
                  +{result.totalCoins}
                </span>
              </div>
            </div>

            {result.newlyUnlockedMission && (
              <div className="bg-emerald-950/60 border border-emerald-700/70 rounded-lg px-3.5 py-2 text-center text-xs font-medium text-emerald-200">
                Mission {result.newlyUnlockedMission} unlocked!
              </div>
            )}
          </>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          {hasNext && (
            <button
              onClick={onNextMission}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-base flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Next Mission ({result.missionId + 1})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onReplay}
            className="w-full py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-medium text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Replay Mission</span>
          </button>
          <button
            onClick={onMenu}
            className="w-full py-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium text-sm cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* ------------------- Android Export Instructions Modal ------------------- */
const CodeSnippet: React.FC<{ label: string; code: string }> = ({ label, code }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-medium text-slate-200">{label}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1 text-sky-400 hover:text-sky-300 cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono-hud text-emerald-300 overflow-x-auto whitespace-pre">
        {code}
      </pre>
    </div>
  );
};

export const AndroidExportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell
    title="Android APK / Play Store Export"
    subtitle="Package this WebGL game as a native landscape Android app using Capacitor"
    onClose={onClose}
    maxWidth="max-w-2xl"
  >
    <div className="space-y-4 text-sm text-slate-300">
      <p>
        This game uses touch-ready pointer controls, Web Audio synthesis, and low-end
        graphics scaling so it runs smoothly inside an Android WebView packaged with
        <strong className="text-white"> Capacitor</strong> and Android Studio.
      </p>

      <CodeSnippet
        label="1. Install Capacitor & build web bundle"
        code={`npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Emergency Ambulance Simulator 3D" "com.cityrescue.ambulance3d" --web-dir dist
npm run build
npx cap add android
npx cap sync android`}
      />

      <CodeSnippet
        label="2. Force landscape & hardware acceleration (AndroidManifest.xml)"
        code={`<activity
  android:name=".MainActivity"
  android:screenOrientation="sensorLandscape"
  android:hardwareAccelerated="true"
  android:configChanges="orientation|keyboardHidden|screenSize" />`}
      />

      <CodeSnippet
        label="3. Open in Android Studio & build signed APK / AAB"
        code={`npx cap open android
# Or build debug APK directly via Gradle:
cd android && ./gradlew assembleDebug
# Release bundle for Google Play:
cd android && ./gradlew bundleRelease`}
      />

      <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-3.5 text-xs space-y-1.5">
        <p className="font-semibold text-white">Low-end Android optimization tips</p>
        <p>• Set Graphics Quality to Low inside Settings (disables shadow map passes and caps DPR at 1x).</p>
        <p>• Enable Gradle R8 minification (<code className="text-sky-300">minifyEnabled true</code>) in <code className="text-sky-300">android/app/build.gradle</code>.</p>
        <p>• Test on Android 9+ devices with System WebView updated from Google Play.</p>
      </div>
    </div>
  </ModalShell>
);

/* ------------------- Privacy Policy Modal ------------------- */
export const PrivacyModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <ModalShell
    title="Privacy Policy"
    subtitle="Emergency Ambulance Simulator 3D · Last updated December 2026"
    onClose={onClose}
    maxWidth="max-w-2xl"
  >
    <div className="space-y-4 text-sm text-slate-300 leading-relaxed">
      <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-1.5">
        <p className="font-semibold text-white">Quick Summary</p>
        <p className="text-xs text-slate-300">
          Emergency Ambulance Simulator 3D does not collect, sell, or share personal information.
          Your game progress stays strictly on your own device.
        </p>
      </div>

      <div>
        <h3 className="font-semibold text-white mb-1">1. Information We Collect</h3>
        <p>
          We do not ask for your name, email address, phone number, account login, photos, or
          payment details. No analytics trackers or advertising SDKs are included in this build.
        </p>
      </div>

      <div>
        <h3 className="font-semibold text-white mb-1">2. Local Device Storage</h3>
        <p>
          Your coins, unlocked missions, star ratings, owned ambulances, equipped vehicle,
          graphics quality, steering style, and audio preferences are stored locally in your
          browser or device storage (<code className="text-sky-300">localStorage</code>). You can
          erase all saved data at any time using <strong className="text-white">Reset Saved Progress & Coins</strong> inside Settings.
        </p>
      </div>

      <div>
        <h3 className="font-semibold text-white mb-1">3. Permissions</h3>
        <p>
          The game does not request access to GPS location, camera, microphone, contacts, or
          external files. All 3D graphics and ambulance sound effects are generated locally on
          your device.
        </p>
      </div>

      <div>
        <h3 className="font-semibold text-white mb-1">4. Children&apos;s Privacy</h3>
        <p>
          This simulation game is safe for general audiences and does not knowingly collect
          personal data from children under 13.
        </p>
      </div>

      <div>
        <h3 className="font-semibold text-white mb-1">5. Third-Party Distribution & Contact</h3>
        <p>
          If you install this game through Google Play or another app store, that store may
          handle standard installation diagnostics under its own privacy policy. Before publishing
          your APK/AAB to Google Play, update the contact email and public policy URL in your
          Play Console Data Safety form.
        </p>
      </div>

      <div className="pt-2 border-t border-slate-800 flex justify-end">
        <button
          onClick={onClose}
          className="px-5 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold cursor-pointer"
        >
          I Understand
        </button>
      </div>
    </div>
  </ModalShell>
);
