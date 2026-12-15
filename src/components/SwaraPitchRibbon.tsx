import React, { useEffect, useRef } from 'react';
import type { PitchReading } from '../audio/pitchDetector';
import { SWARAS } from '../music/sargam';

interface SwaraPitchRibbonProps {
  reading: PitchReading | null;
  saMidi: number;
  scaleSemitones: number[];
  targetMidi?: number | null;
}

interface RibbonSample {
  t: number;
  midiFloat: number | null;
}

export const SwaraPitchRibbon: React.FC<SwaraPitchRibbonProps> = ({
  reading,
  saMidi,
  scaleSemitones,
  targetMidi,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const samplesRef = useRef<RibbonSample[]>([]);
  const latestReadingRef = useRef<PitchReading | null>(reading);

  useEffect(() => {
    latestReadingRef.current = reading;
  }, [reading]);

  useEffect(() => {
    let rafId = 0;
    const WINDOW_MS = 6500;
    const minMidi = saMidi - 2;
    const maxMidi = saMidi + 14;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      const w = rect.width;
      const h = rect.height;
      ctx.save();
      ctx.scale(dpr, dpr);

      const now = performance.now();
      const cur = latestReadingRef.current;
      const isFresh = cur && now - cur.timestamp < 240;
      samplesRef.current.push({
        t: now,
        midiFloat: isFresh ? cur.midiFloat : null,
      });
      while (samplesRef.current.length > 0 && now - samplesRef.current[0].t > WINDOW_MS + 400) {
        samplesRef.current.shift();
      }

      // Clear background
      ctx.fillStyle = '#0B101D';
      ctx.fillRect(0, 0, w, h);

      const leftPad = 48;
      const plotW = w - leftPad - 12;
      const midiToY = (m: number) => {
        const norm = (m - minMidi) / (maxMidi - minMidi);
        return h - 14 - norm * (h - 28);
      };

      // Draw Swara lanes
      for (let m = Math.ceil(minMidi); m <= Math.floor(maxMidi); m++) {
        const semi = (((m - saMidi) % 12) + 12) % 12;
        const sw = SWARAS[semi];
        const inScale = scaleSemitones.includes(semi);
        const y = midiToY(m);
        const isTarget = targetMidi != null && Math.round(targetMidi) === m;

        if (isTarget) {
          ctx.fillStyle = 'rgba(99, 102, 241, 0.18)';
          ctx.fillRect(leftPad, y - 9, plotW, 18);
        }

        ctx.strokeStyle = isTarget
          ? 'rgba(129, 140, 248, 0.7)'
          : semi === 0
          ? 'rgba(245, 158, 11, 0.35)'
          : inScale
          ? 'rgba(148, 163, 184, 0.14)'
          : 'rgba(148, 163, 184, 0.04)';
        ctx.lineWidth = semi === 0 || isTarget ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(leftPad, y);
        ctx.lineTo(w - 12, y);
        ctx.stroke();

        if (inScale || isTarget) {
          const octMark = m < saMidi ? '.' : m >= saMidi + 12 ? "'" : '';
          ctx.fillStyle = isTarget ? '#A5B4FC' : semi === 0 ? '#F59E0B' : '#94A3B8';
          ctx.font = semi === 0 || isTarget ? '700 11px Inter, system-ui, sans-serif' : '500 10px Inter, system-ui, sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(octMark === '.' ? `.${sw.display}` : `${sw.display}${octMark}`, leftPad - 8, y + 3.5);
        }
      }

      // Draw glowing pitch contour line
      const samples = samplesRef.current;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      let drawing = false;
      for (let i = 0; i < samples.length; i++) {
        const s = samples[i];
        const age = now - s.t;
        const x = leftPad + plotW * (1 - age / WINDOW_MS);
        if (s.midiFloat == null || x < leftPad) {
          if (drawing) {
            ctx.stroke();
            drawing = false;
          }
          continue;
        }
        const clampedMidi = Math.max(minMidi, Math.min(maxMidi, s.midiFloat));
        const y = midiToY(clampedMidi);

        if (!drawing) {
          ctx.beginPath();
          ctx.strokeStyle = '#10B981';
          ctx.shadowColor = '#10B981';
          ctx.shadowBlur = 8;
          ctx.moveTo(x, y);
          drawing = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      if (drawing) {
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Glowing live head dot
      if (isFresh && cur) {
        const headY = midiToY(Math.max(minMidi, Math.min(maxMidi, cur.midiFloat)));
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(leftPad + plotW, headY, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [saMidi, scaleSemitones, targetMidi]);

  return (
    <div className="ribbon-card">
      <div className="ribbon-header">
        <span className="ribbon-title">LIVE SWARA PITCH CONTOUR</span>
        <span className="ribbon-hint">Watch your note stability glide across Sa Re Ga Ma Pa Dha Ni Sa</span>
      </div>
      <canvas ref={canvasRef} className="ribbon-canvas" />
    </div>
  );
};
