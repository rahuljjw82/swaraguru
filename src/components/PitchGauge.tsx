import React from 'react';
import { getSwaraInfo, type LabelMode } from '../music/sargam';
import type { PitchReading } from '../audio/pitchDetector';
import type { EvaluationStatus } from '../music/mistakeCoach';

interface PitchGaugeProps {
  reading: PitchReading | null;
  rms: number;
  saMidi: number;
  labelMode: LabelMode;
  targetMidi?: number | null;
  status?: EvaluationStatus | null;
  micActive: boolean;
}

export const PitchGauge: React.FC<PitchGaugeProps> = ({
  reading,
  rms,
  saMidi,
  labelMode,
  targetMidi,
  status,
  micActive,
}) => {
  const info = reading ? getSwaraInfo(reading.midi, saMidi) : null;
  const targetInfo = targetMidi != null ? getSwaraInfo(targetMidi, saMidi) : null;

  const clampedCents = reading ? Math.max(-50, Math.min(50, reading.cents)) : 0;
  const needleAngle = (clampedCents / 50) * 66;
  const inTune = reading !== null && Math.abs(reading.cents) <= 18;

  const accentColor =
    status === 'perfect' || (!status && inTune)
      ? '#10B981'
      : status === 'close'
      ? '#F59E0B'
      : status === 'wrong_note' || status === 'octave_error'
      ? '#F43F5E'
      : reading
      ? '#818CF8'
      : '#64748B';

  const levelPct = Math.min(100, Math.round(rms * 420));

  return (
    <div className="pitch-gauge-card compact">
      <div className="pitch-gauge-header">
        <span className="pitch-gauge-title">
          {micActive ? 'LIVE PITCH' : 'NOTE DETECTOR'}
        </span>
        <div className="mic-meter-wrap" title="Microphone Input Level">
          <div className="mic-meter-track">
            <div
              className="mic-meter-fill"
              style={{
                width: `${micActive ? Math.max(4, levelPct) : 0}%`,
                background: levelPct > 18 ? '#10B981' : '#64748B',
              }}
            />
          </div>
          <span className="mic-meter-label">{micActive ? 'ON' : 'OFF'}</span>
        </div>
      </div>

      <div className="pitch-compact-body">
        <svg viewBox="0 0 220 112" className="pitch-arc-svg compact" aria-label="Pitch accuracy meter">
          <path
            d="M 28 100 A 82 82 0 0 1 192 100"
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 84 22 A 82 82 0 0 1 136 22"
            fill="none"
            stroke="#10B981"
            strokeWidth="10"
            strokeLinecap="round"
            opacity={inTune ? 1 : 0.65}
          />
          <text x="20" y="109" fill="#94A3B8" fontSize="9.5" fontWeight="700">
            ♭
          </text>
          <text x="110" y="12" textAnchor="middle" fill="#10B981" fontSize="9" fontWeight="800">
            SURILA
          </text>
          <text x="200" y="109" textAnchor="end" fill="#94A3B8" fontSize="9.5" fontWeight="700">
            ♯
          </text>

          <g
            transform={`rotate(${needleAngle} 110 100)`}
            style={{ transition: 'transform 90ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          >
            <line
              x1="110"
              y1="100"
              x2="110"
              y2="28"
              stroke={accentColor}
              strokeWidth={reading ? 3.2 : 2}
              strokeLinecap="round"
              opacity={reading ? 1 : 0.35}
            />
            <circle cx="110" cy="30" r={reading ? 4 : 2.8} fill={accentColor} opacity={reading ? 1 : 0.35} />
          </g>
          <circle cx="110" cy="100" r="6" fill="#0F172A" stroke={accentColor} strokeWidth="2.5" />
        </svg>

        <div className="pitch-readout-compact">
          {info ? (
            <>
              <div className="pitch-swara-main" style={{ color: accentColor }}>
                {labelMode === 'hindi'
                  ? info.formattedHindi
                  : labelMode === 'western'
                  ? info.western
                  : info.formattedDisplay}
              </div>
              <div className="pitch-sub-row">
                <span>{info.western}</span>
                <span>·</span>
                <span>{Math.round(reading!.frequency)}Hz</span>
              </div>
              <span className="pitch-cents-pill" style={{ borderColor: accentColor, color: accentColor }}>
                {Math.abs(reading!.cents) <= 12
                  ? 'In Tune ✓'
                  : `${reading!.cents > 0 ? '+' : ''}${Math.round(reading!.cents)}¢`}
              </span>
            </>
          ) : (
            <div className="pitch-idle">
              <div className="pitch-idle-main">
                {targetInfo ? `${targetInfo.formattedDisplay} · ${targetInfo.western}` : 'Ready'}
              </div>
              <div className="pitch-idle-sub">
                {micActive ? 'Listening…' : 'Tap Auto-Mic or play below'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
