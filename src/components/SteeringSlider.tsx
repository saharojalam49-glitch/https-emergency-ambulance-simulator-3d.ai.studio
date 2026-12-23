import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SteeringSliderProps {
  onSteer: (value: number) => void;
}

export const SteeringSlider: React.FC<SteeringSliderProps> = ({ onSteer }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onSteerRef = useRef(onSteer);
  onSteerRef.current = onSteer;

  const [value, setValue] = useState(0); // -1..1
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    return () => {
      onSteerRef.current(0);
    };
  }, []);

  const updateFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const usableHalf = Math.max(1, (rect.width - 52) / 2);
    const center = rect.left + rect.width / 2;
    const raw = Math.max(-1, Math.min(1, (clientX - center) / usableHalf));
    const output = Math.abs(raw) < 0.06 ? 0 : raw;
    setValue(raw);
    onSteerRef.current(output);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientX(e.clientX);
  };

  const handleRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setDragging(false);
    setValue(0);
    onSteerRef.current(0);
  };

  const thumbLeftPct = 14 + ((value + 1) / 2) * 72;

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label="Steering Slider"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      onLostPointerCapture={handleRelease}
      className="relative w-48 sm:w-56 h-16 rounded-2xl bg-slate-950/90 border-2 border-slate-600/90 shadow-2xl touch-none cursor-ew-resize flex items-center justify-between px-3 select-none overflow-hidden"
    >
      {/* Active side fill */}
      <div
        className="absolute inset-y-1 pointer-events-none rounded-xl transition-opacity duration-75"
        style={{
          left: value < 0 ? `${50 + value * 45}%` : '50%',
          right: value > 0 ? `${50 - value * 45}%` : '50%',
          backgroundColor: 'rgba(56, 189, 248, 0.25)',
          opacity: Math.abs(value) > 0.06 ? 1 : 0,
        }}
      />

      {/* Left direction guide */}
      <ChevronLeft
        className={`w-6 h-6 relative z-10 pointer-events-none transition-colors ${
          value < -0.15 ? 'text-sky-400' : 'text-slate-500'
        }`}
      />

      {/* Track center notch line */}
      <div className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-0.5 bg-slate-700/90 pointer-events-none" />
      <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-slate-800/90 pointer-events-none" />

      {/* Draggable knob */}
      <div
        className={`absolute top-1/2 z-20 w-12 h-12 rounded-xl border-2 flex items-center justify-center gap-1 shadow-xl pointer-events-none ${
          dragging
            ? 'bg-sky-600 border-sky-200'
            : 'bg-slate-800 border-slate-400'
        }`}
        style={{
          left: `${thumbLeftPct}%`,
          transform: 'translate(-50%, -50%)',
          transition: dragging ? 'none' : 'left 150ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <span className="w-0.5 h-5 rounded-full bg-white/70" />
        <span className="w-0.5 h-6 rounded-full bg-white" />
        <span className="w-0.5 h-5 rounded-full bg-white/70" />
      </div>

      {/* Right direction guide */}
      <ChevronRight
        className={`w-6 h-6 relative z-10 pointer-events-none transition-colors ${
          value > 0.15 ? 'text-sky-400' : 'text-slate-500'
        }`}
      />
    </div>
  );
};
