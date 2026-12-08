import { useEffect, useRef } from 'react';
import type { CalmSongEngine } from '../audio/calmSongEngine';

interface CalmWaveformProps {
  engine: CalmSongEngine;
  isPlaying: boolean;
}

export function CalmWaveform({ engine, isPlaying }: CalmWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const bins = new Uint8Array(new ArrayBuffer(128));
    let phase = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const hasAudio = isPlaying && engine.getFrequencyData(bins);
      let energy = 0;
      if (hasAudio) {
        let sum = 0;
        for (let i = 1; i < 40; i++) sum += bins[i];
        energy = sum / (39 * 255);
      }

      phase += isPlaying ? 0.025 + energy * 0.035 : 0.008;

      const midY = height / 2;
      const barCount = 56;
      const stepX = width / barCount;

      // Subtle serene ribbon wave
      ctx.beginPath();
      for (let x = 0; x <= width; x += 3) {
        const norm = x / width;
        const envelope = Math.sin(norm * Math.PI);
        const amp = isPlaying ? 4 + energy * (height * 0.34) : 2.5;
        const y =
          midY +
          Math.sin(norm * Math.PI * 3.5 + phase) * amp * envelope +
          Math.cos(norm * Math.PI * 6 - phase * 0.7) * (amp * 0.35) * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isPlaying
        ? 'rgba(30, 58, 76, 0.45)'
        : 'rgba(120, 113, 108, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Delicate vertical acoustic bars
      for (let i = 0; i < barCount; i++) {
        const norm = i / (barCount - 1);
        const envelope = Math.sin(norm * Math.PI);
        const binIdx = Math.min(bins.length - 1, Math.floor(2 + norm * 38));
        const val = hasAudio ? bins[binIdx] / 255 : 0;
        const gentleWave = Math.abs(Math.sin(norm * Math.PI * 2.5 + phase * 0.8));
        const barH = isPlaying
          ? Math.max(3, (val * 0.75 + gentleWave * 0.25) * (height * 0.65) * (0.35 + 0.65 * envelope))
          : 3 + gentleWave * 4 * envelope;

        const x = i * stepX + stepX / 2;
        ctx.fillStyle = isPlaying
          ? `rgba(30, 58, 76, ${0.22 + envelope * 0.45})`
          : 'rgba(120, 113, 108, 0.22)';
        ctx.beginPath();
        ctx.roundRect(x - 1.25, midY - barH / 2, 2.5, barH, 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [engine, isPlaying]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="w-full h-14 block"
    />
  );
}
