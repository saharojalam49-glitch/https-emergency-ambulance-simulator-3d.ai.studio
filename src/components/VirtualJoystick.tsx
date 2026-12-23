import React, { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onMove: (x: number, y: number) => void;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({ onMove }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const maxRadius = 42;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const scale = dist > maxRadius ? maxRadius / dist : 1;
    const kx = dx * scale;
    const ky = dy * scale;
    setKnob({ x: kx, y: ky });
    onMove(kx / maxRadius, -ky / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromPointer(e.clientX, e.clientY);
  };

  const release = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Walk Joystick"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={release}
      onPointerCancel={release}
      className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-slate-900/75 border-2 border-slate-500/70 touch-none flex items-center justify-center shadow-xl"
    >
      {/* Direction cross ticks */}
      <div className="absolute top-2.5 w-2 h-2 border-t-2 border-l-2 border-slate-300/70 rotate-45" />
      <div className="absolute bottom-2.5 w-2 h-2 border-b-2 border-r-2 border-slate-300/70 rotate-45" />
      <div className="absolute left-2.5 w-2 h-2 border-b-2 border-l-2 border-slate-300/70 rotate-45" />
      <div className="absolute right-2.5 w-2 h-2 border-t-2 border-r-2 border-slate-300/70 rotate-45" />

      <div
        className="w-14 h-14 rounded-full bg-amber-500 border-2 border-amber-200 shadow-lg"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
          transition: pointerIdRef.current === null ? 'transform 140ms ease-out' : 'none',
        }}
      />
    </div>
  );
};
