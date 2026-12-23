import React from 'react';
import {
  Ambulance,
  ArrowLeft,
  Coins,
  MapPin,
  Play,
  ShieldCheck,
  Smartphone,
  Siren,
  Users,
} from 'lucide-react';
import { AMBULANCES, DRIVERS, MISSIONS } from '../game/data';
import { SavedProgress } from '../game/types';

interface GameWebsiteProps {
  progress: SavedProgress;
  onPlay: () => void;
  onOpenDrivers: () => void;
  onOpenGarage: () => void;
  onOpenMissions: () => void;
  onOpenAndroid: () => void;
  onOpenPrivacy: () => void;
  onBackToMenu: () => void;
}

export const GameWebsite: React.FC<GameWebsiteProps> = ({
  progress,
  onPlay,
  onOpenDrivers,
  onOpenGarage,
  onOpenMissions,
  onOpenAndroid,
  onOpenPrivacy,
  onBackToMenu,
}) => {
  return (
    <div className="fixed inset-0 z-30 bg-slate-950 text-slate-100 overflow-y-auto modal-scroll select-text">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-slate-950/95 border-b border-slate-800 px-5 sm:px-10 py-4 flex items-center justify-between gap-6">
        <a
          href="#top"
          className="font-display text-lg sm:text-xl font-bold text-white whitespace-nowrap shrink-0"
        >
          Emergency Ambulance 3D
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
          <a href="#features" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Features
          </a>
          <a href="#drivers" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Drivers
          </a>
          <a href="#fleet" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            Ambulances
          </a>
          <a href="#howto" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
            How to Play
          </a>
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onBackToMenu}
            className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Menu</span>
          </button>
          <button
            onClick={onPlay}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Play Now</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="top"
        className="max-w-6xl mx-auto px-5 sm:px-10 pt-14 pb-16 sm:pt-20 sm:pb-20 border-b border-slate-800"
      >
        <p className="text-sm font-medium text-red-400 flex items-center gap-2">
          <MapPin className="w-4 h-4 shrink-0" />
          <span>Sikta, Bhawanipur · West Champaran, Bihar, India</span>
        </p>

        <h1
          className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-white mt-4 max-w-4xl leading-tight"
          style={{ textWrap: 'balance' }}
        >
          Emergency Ambulance Simulator 3D
        </h1>

        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mt-5 leading-relaxed">
          Drive realistic emergency ambulances across Sikta Bazaar, Bhawanipur Chowk,
          Railway Crossing, and local Bihar roads. Respond with flashing sirens, pick up
          injured patients on a stretcher, load them through opening rear doors, and rush
          them safely to Sikta–Bhawanipur Hospital.
        </p>

        <p className="text-sm text-amber-300 font-medium mt-4">
          Created by Saharoj Alam (Electrician) · Official Game Portal
        </p>

        <div className="flex flex-wrap items-center gap-3 mt-8">
          <button
            onClick={onPlay}
            className="flex items-center gap-2.5 bg-red-600 hover:bg-red-500 text-white font-display font-bold text-base px-7 py-3.5 rounded-xl cursor-pointer shadow-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Game Now</span>
          </button>
          <button
            onClick={onOpenDrivers}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-medium px-5 py-3.5 rounded-xl cursor-pointer"
          >
            <Users className="w-4 h-4 text-amber-400" />
            <span>Hire Drivers ({DRIVERS.length})</span>
          </button>
          <button
            onClick={onOpenGarage}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-medium px-5 py-3.5 rounded-xl cursor-pointer"
          >
            <Ambulance className="w-4 h-4 text-sky-400" />
            <span>Ambulance Garage ({AMBULANCES.length})</span>
          </button>
          <button
            onClick={onOpenAndroid}
            className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-sm font-medium px-5 py-3.5 rounded-xl cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Android APK Guide</span>
          </button>
        </div>

        {/* Clean 4-column key highlights strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-8 border-t border-slate-800">
          <div>
            <div className="font-mono-hud text-3xl font-bold text-white">{MISSIONS.length}</div>
            <div className="text-xs text-slate-400 mt-1">Sikta–Bhawanipur Rescue Missions</div>
          </div>
          <div>
            <div className="font-mono-hud text-3xl font-bold text-white">{AMBULANCES.length}</div>
            <div className="text-xs text-slate-400 mt-1">Unlockable 3D Ambulances</div>
          </div>
          <div>
            <div className="font-mono-hud text-3xl font-bold text-white">{DRIVERS.length}</div>
            <div className="text-xs text-slate-400 mt-1">Hireable Rescue Drivers</div>
          </div>
          <div>
            <div className="font-mono-hud text-3xl font-bold text-amber-400">
              {progress.coins.toLocaleString()}
            </div>
            <div className="text-xs text-slate-400 mt-1">Your Saved Coins</div>
          </div>
        </div>
      </section>

      {/* Core Features */}
      <section id="features" className="max-w-6xl mx-auto px-5 sm:px-10 py-14 border-b border-slate-800">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          Key Game Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <Siren className="w-6 h-6 text-red-400 mb-3" />
            <h3 className="font-semibold text-white text-base">Realistic Siren & Traffic</h3>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Dual-tone ambulance siren, flashing red-blue lights, auto-rickshaws, buses,
              street lights, and smart traffic that yields when your siren is ON.
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <Ambulance className="w-6 h-6 text-sky-400 mb-3" />
            <h3 className="font-semibold text-white text-base">Full Stretcher Rescue Loop</h3>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Exit the vehicle, walk to the patient, lift onto the wheeled stretcher, open the
              animated rear doors, load inside, and hand over to hospital doctors.
            </p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <Smartphone className="w-6 h-6 text-emerald-400 mb-3" />
            <h3 className="font-semibold text-white text-base">Built for Mobile & Android</h3>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Smooth touch steering wheel, arrow controls option, virtual walk joystick, and
              Low/Medium/High graphics presets for budget Android phones.
            </p>
          </div>
        </div>
      </section>

      {/* Drivers Team Showcase (All 11 Drivers) */}
      <section id="drivers" className="max-w-6xl mx-auto px-5 sm:px-10 py-14 border-b border-slate-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Meet Our 11 Rescue Drivers
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Start with Saharoj Alam (Electrician) and unlock every driver with earned coins.
            </p>
          </div>
          <button
            onClick={onOpenDrivers}
            className="text-sm font-semibold text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
          >
            Open Driver Shop →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {DRIVERS.map((d, idx) => (
            <div
              key={d.id}
              className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center gap-3.5"
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-display font-bold text-lg text-white shrink-0"
                style={{ backgroundColor: d.avatarColor }}
              >
                {idx + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-white truncate">{d.name}</div>
                <div className="text-xs text-slate-400 truncate">{d.role}</div>
                <div className="flex items-center gap-3 text-[11px] font-mono-hud mt-1.5 text-slate-300">
                  <span className="text-emerald-400">+{d.speedBonusPct}% Spd</span>
                  <span className="text-sky-400">+{d.timeBonusSec}s</span>
                  <span className="text-amber-400 flex items-center gap-0.5">
                    <Coins className="w-3 h-3" />
                    {d.cost === 0 ? 'Free' : d.cost}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ambulance Fleet */}
      <section id="fleet" className="max-w-6xl mx-auto px-5 sm:px-10 py-14 border-b border-slate-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              10 Ambulances to Unlock
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Upgrade from the classic 108 Jan Swasthya van to the flagship Titan Rescue Command.
            </p>
          </div>
          <button
            onClick={onOpenGarage}
            className="text-sm font-semibold text-sky-400 hover:text-sky-300 cursor-pointer whitespace-nowrap"
          >
            Open Garage →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-6">
          {AMBULANCES.map((a) => (
            <div key={a.id} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5">
              <div className="text-xs font-mono-hud text-slate-400">Code {a.codeLabel}</div>
              <div className="font-semibold text-sm text-white mt-1 leading-snug">{a.name}</div>
              <div className="flex items-center justify-between text-xs mt-3 pt-2 border-t border-slate-800">
                <span className="text-sky-400 font-mono-hud">{Math.round(a.maxSpeed * 3.6)} km/h</span>
                <span className="text-amber-400 font-mono-hud">
                  {a.cost === 0 ? 'Free' : a.cost.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How to Play */}
      <section id="howto" className="max-w-6xl mx-auto px-5 sm:px-10 py-14 border-b border-slate-800">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
          How to Play
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 text-sm">
          {[
            {
              step: '01',
              title: 'Follow GPS Route',
              desc: 'Use the steering wheel (or WASD/Arrows) and siren to reach the accident marker.',
            },
            {
              step: '02',
              title: 'Rescue on Foot',
              desc: 'Stop safely, tap Exit, walk to the injured patient, and tap Pick Up Patient.',
            },
            {
              step: '03',
              title: 'Open Door & Load',
              desc: 'Carry the stretcher to the rear door, open it, and load the patient inside.',
            },
            {
              step: '04',
              title: 'Deliver & Upgrade',
              desc: 'Reach Sikta–Bhawanipur Hospital ER to earn coins and buy new drivers & ambulances.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-slate-900 border border-slate-800 rounded-xl p-4">
              <div className="font-mono-hud text-xs font-bold text-red-400">{item.step}</div>
              <h3 className="font-semibold text-white mt-1.5">{item.title}</h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={onOpenMissions}
            className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sm font-medium text-white cursor-pointer"
          >
            View All 20 Missions
          </button>
          <button
            onClick={onPlay}
            className="px-6 py-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-semibold text-white cursor-pointer"
          >
            Start Playing
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-6xl mx-auto px-5 sm:px-10 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
        <div>
          <p className="text-slate-200 font-semibold">
            Emergency Ambulance Simulator 3D · Created by Saharoj Alam (Electrician)
          </p>
          <p className="mt-1">Sikta, Bhawanipur · West Champaran, Bihar, India</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={onOpenPrivacy}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-sky-400" />
            <span>Privacy Policy</span>
          </button>
          <button
            onClick={onOpenAndroid}
            className="flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
          >
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Android Export</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
