import React, { useEffect, useRef, useState } from 'react';

interface SteeringWheelProps {
  onSteer: (value: number) => void;
}

const MAX_ANGLE = 135;

function normalizeDelta(deg: number): number {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export const SteeringWheel: React.FC<SteeringWheelProps> = ({ onSteer }) => {
  const wheelRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastAngleRef = useRef<number | null>(null);
  const lastXRef = useRef<number>(0);
  const currentAngleRef = useRef(0);
  const onSteerRef = useRef(onSteer);
  onSteerRef.current = onSteer;

  const [angleDeg, setAngleDeg] = useState(0);
  const [dragging, setDragging] = useState(false);

  // Guarantee steering resets cleanly if component unmounts (e.g., exiting vehicle / pausing)
  useEffect(() => {
    return () => {
      onSteerRef.current(0);
    };
  }, []);

  const applyAngle = (deg: number) => {
    const clamped = Math.max(-MAX_ANGLE, Math.min(MAX_ANGLE, deg));
    currentAngleRef.current = clamped;
    setAngleDeg(clamped);
    // Tiny center deadzone so driving straight feels rock-solid
    const raw = clamped / MAX_ANGLE;
    const output = Math.abs(raw) < 0.05 ? 0 : raw;
    onSteerRef.current(output);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    const el = wheelRef.current;
    if (!el) return;

    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }

    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    lastXRef.current = e.clientX;
    lastAngleRef.current = dist >= 16 ? Math.atan2(dy, dx) * (180 / Math.PI) : null;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    const el = wheelRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist >= 16) {
      const nextPolar = Math.atan2(dy, dx) * (180 / Math.PI);
      if (lastAngleRef.current !== null) {
        const delta = normalizeDelta(nextPolar - lastAngleRef.current);
        // Clamp per-step jump to eliminate any wild flip
        const safeDelta = Math.max(-35, Math.min(35, delta));
        applyAngle(currentAngleRef.current + safeDelta);
      }
      lastAngleRef.current = nextPolar;
    } else {
      // Near the center hub, fall back smoothly to horizontal swipe steering
      const deltaX = e.clientX - lastXRef.current;
      lastAngleRef.current = null;
      applyAngle(currentAngleRef.current + deltaX * 1.65);
    }
    lastXRef.current = e.clientX;
  };

  const releaseWheel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    lastAngleRef.current = null;
    setDragging(false);
    currentAngleRef.current = 0;
    setAngleDeg(0);
    onSteerRef.current(0);
  };

  const turnPct = Math.round((angleDeg / MAX_ANGLE) * 100);
  const activeColor = Math.abs(turnPct) > 8 ? '#38bdf8' : '#475569';

  return (
    <div
      ref={wheelRef}
      role="slider"
      aria-label="Steering Wheel"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={turnPct}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={releaseWheel}
      onPointerCancel={releaseWheel}
      onLostPointerCapture={releaseWheel}
      className="relative w-36 h-36 sm:w-40 sm:h-40 touch-none cursor-grab active:cursor-grabbing flex items-center justify-center rounded-full"
    >
      {/* Subtle outer arc ring */}
      <div
        className="absolute inset-0 rounded-full border-2 pointer-events-none transition-colors duration-100"
        style={{
          borderColor: dragging ? activeColor : 'rgba(148, 163, 184, 0.25)',
          backgroundColor: 'rgba(15, 23, 42, 0.35)',
        }}
      />

      <div
        className="w-[88%] h-[88%] rounded-full pointer-events-none"
        style={{
          transform: `rotate(${angleDeg}deg)`,
          transition: dragging ? 'none' : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-xl">
          {/* Outer grip rim */}
          <circle
            cx="60"
            cy="60"
            r="49"
            fill="rgba(15,23,42,0.45)"
            stroke="#1e293b"
            strokeWidth="13"
          />
          <circle
            cx="60"
            cy="60"
            r="49"
            fill="none"
            stroke={dragging ? '#38bdf8' : '#64748b'}
            strokeWidth="1.8"
            opacity="0.85"
          />
          {/* Top center alignment stripe */}
          <rect x="54.5" y="3.5" width="11" height="13" rx="2" fill="#ef4444" />
          {/* Side grip nubs */}
          <rect x="4" y="49" width="10" height="22" rx="3" fill="#334155" />
          <rect x="106" y="49" width="10" height="22" rx="3" fill="#334155" />
          {/* Spokes */}
          <rect x="14" y="55" width="32" height="10" rx="3" fill="#334155" />
          <rect x="74" y="55" width="32" height="10" rx="3" fill="#334155" />
          <rect x="54" y="70" width="12" height="35" rx="3" fill="#334155" />
          {/* Center hub */}
          <circle cx="60" cy="60" r="19" fill="#0f172a" stroke="#475569" strokeWidth="2.5" />
          {/* Medical cross mark */}
          <rect x="57" y="51" width="6" height="18" rx="1" fill="#ef4444" />
          <rect x="51" y="57" width="18" height="6" rx="1" fill="#ef4444" />
        </svg>
      </div>
    </div>
  );
};
