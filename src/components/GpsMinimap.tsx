import React, { useEffect, useRef } from 'react';
import { CITY_HALF_SIZE, ROAD_COORDS, ROAD_WIDTH } from '../game/data';
import { HudSnapshot } from '../game/types';

interface GpsMinimapProps {
  hud: HudSnapshot;
}

export const GpsMinimap: React.FC<GpsMinimapProps> = ({ hud }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const cx = size / 2;
    const cy = size / 2;
    const mapRadius = CITY_HALF_SIZE;
    const scale = (size - 16) / (mapRadius * 2);

    const toX = (wx: number) => cx + wx * scale;
    const toY = (wz: number) => cy + wz * scale;

    ctx.clearRect(0, 0, size, size);

    // Base dark map background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    // Subtle city blocks grid
    ctx.fillStyle = '#1e293b';
    const blocks = [-105, -35, 35, 105];
    const bw = 54 * scale;
    blocks.forEach((bx) => {
      blocks.forEach((bz) => {
        ctx.fillRect(toX(bx) - bw / 2, toY(bz) - bw / 2, bw, bw);
      });
    });

    // Roads
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(3, ROAD_WIDTH * scale);
    ROAD_COORDS.forEach((rc) => {
      ctx.beginPath();
      ctx.moveTo(toX(rc), toY(-165));
      ctx.lineTo(toX(rc), toY(165));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(toX(-165), toY(rc));
      ctx.lineTo(toX(165), toY(rc));
      ctx.stroke();
    });

    // Active GPS route polyline
    if (hud.routePoints.length > 1) {
      ctx.strokeStyle =
        hud.phase === 'drive_to_hospital' ? '#10b981' : '#f59e0b';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      hud.routePoints.forEach(([rx, rz], idx) => {
        if (idx === 0) ctx.moveTo(toX(rx), toY(rz));
        else ctx.lineTo(toX(rx), toY(rz));
      });
      ctx.stroke();
    }

    // Traffic dots
    ctx.fillStyle = 'rgba(226, 232, 240, 0.55)';
    hud.trafficDots.forEach((t) => {
      ctx.beginPath();
      ctx.arc(toX(t.x), toY(t.z), 1.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Hospital Red Cross marker
    const hx = toX(hud.hospitalX);
    const hy = toY(hud.hospitalZ);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx - 5, hy - 5, 10, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(hx - 1.5, hy - 3.8, 3, 7.6);
    ctx.fillRect(hx - 3.8, hy - 1.5, 7.6, 3);

    // Objective target beacon ring
    const tx = toX(hud.targetX);
    const ty = toY(hud.targetZ);
    ctx.strokeStyle = hud.phase === 'drive_to_hospital' ? '#10b981' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tx, ty, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = hud.phase === 'drive_to_hospital' ? '#10b981' : '#ef4444';
    ctx.beginPath();
    ctx.arc(tx, ty, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Ambulance / Player directional arrow
    const px = hud.isInAmbulance ? hud.ambX : hud.playerX;
    const pz = hud.isInAmbulance ? hud.ambZ : hud.playerZ;
    const pyaw = hud.isInAmbulance ? hud.ambYaw : hud.playerYaw;

    ctx.save();
    ctx.translate(toX(px), toY(pz));
    ctx.rotate(-pyaw + Math.PI);
    ctx.fillStyle = hud.isInAmbulance ? '#38bdf8' : '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [hud]);

  return (
    <div className="bg-slate-950/90 border border-slate-700/90 rounded-xl p-1.5 shadow-xl w-[124px] sm:w-[160px]">
      <canvas
        ref={canvasRef}
        width={148}
        height={148}
        className="w-full h-auto rounded-lg block"
      />
      <div className="flex items-center justify-between px-1 pt-1 text-[11px] font-medium text-slate-300">
        <span className="truncate max-w-[78px] sm:max-w-[100px]">{hud.targetLabel}</span>
        <span className="font-mono-hud text-amber-400 shrink-0">{hud.distanceToTarget}m</span>
      </div>
    </div>
  );
};
