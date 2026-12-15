import React, { useEffect, useRef, useState } from 'react';
import {
  getKeyboardFingerHint,
  getSwaraInfo,
  isBlackKey,
  type LabelMode,
  WESTERN_NOTES,
} from '../music/sargam';
import type { EvaluationStatus } from '../music/mistakeCoach';

interface StudioKeyboardProps {
  saMidi: number;
  labelMode: LabelMode;
  scaleSemitones: number[];
  targetMidi?: number | null;
  detectedMidi?: number | null;
  evalStatus?: EvaluationStatus | null;
  demoMidi?: number | null;
  onPlayNote: (midi: number) => void;
}

// 29 keys: C3 (48) through E5 (76) — covers Mandra Pa..Taar Ga across every Sa tonic cleanly!
const START_MIDI = 48;
const END_MIDI = 76;

export const StudioKeyboard: React.FC<StudioKeyboardProps> = ({
  saMidi,
  labelMode,
  scaleSemitones,
  targetMidi,
  detectedMidi,
  evalStatus,
  demoMidi,
  onPlayNote,
}) => {
  const [pressedMidi, setPressedMidi] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const whiteKeys: number[] = [];
  const blackKeys: { midi: number; leftWhiteIndex: number }[] = [];

  for (let m = START_MIDI; m <= END_MIDI; m++) {
    if (!isBlackKey(m)) {
      whiteKeys.push(m);
    } else {
      blackKeys.push({ midi: m, leftWhiteIndex: whiteKeys.length - 1 });
    }
  }

  // Gently auto-center the Madhya Sa / active target key on narrow screens
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth + 4) return;
    const focusMidi = targetMidi ?? saMidi + 4;
    const ratio = Math.max(0, Math.min(1, (focusMidi - START_MIDI) / (END_MIDI - START_MIDI)));
    const targetScroll = ratio * el.scrollWidth - el.clientWidth * 0.45;
    el.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' });
  }, [targetMidi, saMidi]);

  const whiteKeyW = 48;
  const whiteKeyH = 166;
  const blackKeyW = 30;
  const blackKeyH = 104;
  const totalW = whiteKeys.length * whiteKeyW;

  const triggerKey = (midi: number) => {
    setPressedMidi(midi);
    onPlayNote(midi);
    setTimeout(() => setPressedMidi((cur) => (cur === midi ? null : cur)), 240);
  };

  const isCorrect =
    detectedMidi != null &&
    targetMidi != null &&
    (evalStatus === 'perfect' || evalStatus === 'close');

  const isWrong =
    detectedMidi != null &&
    targetMidi != null &&
    (evalStatus === 'wrong_note' || evalStatus === 'octave_error');

  const targetInfo = targetMidi != null ? getSwaraInfo(targetMidi, saMidi) : null;
  const targetFinger = targetInfo ? getKeyboardFingerHint(targetInfo.semitoneOffset) : null;

  const getKeyDisplay = (midi: number) => {
    const info = getSwaraInfo(midi, saMidi);
    const western = WESTERN_NOTES[((midi % 12) + 12) % 12];
    if (labelMode === 'hindi') return { primary: info.swara.hindi, secondary: western };
    if (labelMode === 'western') return { primary: info.western, secondary: info.swara.display };
    if (labelMode === 'both') return { primary: info.formattedDisplay, secondary: western };
    return { primary: info.formattedDisplay, secondary: western };
  };

  return (
    <div className="instrument-panel keyboard-panel">
      <div className="instrument-panel-header">
        <div className="instrument-title-group">
          <span className="instrument-badge keyboard-badge">KEYBOARD</span>
          <span className="instrument-sub">Tap keys · A–L · USB MIDI</span>
        </div>
        {targetInfo && targetFinger && (
          <div className="instrument-callout">
            <strong>{targetInfo.formattedDisplay}</strong> ({targetInfo.western})
            <span className="finger-chip">RH {targetFinger}</span>
          </div>
        )}
      </div>

      <div className="keyboard-scroll" ref={scrollRef}>
        <svg
          viewBox={`0 0 ${totalW} ${whiteKeyH + 10}`}
          className="keyboard-svg"
          role="img"
          aria-label="Interactive Piano Keyboard with Indian Sargam Labels"
        >
          <defs>
            <linearGradient id="whiteKeyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="86%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id="blackKeyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#273142" />
              <stop offset="70%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>

          {/* White Keys */}
          {whiteKeys.map((midi, idx) => {
            const x = idx * whiteKeyW;
            const info = getSwaraInfo(midi, saMidi);
            const inScale = scaleSemitones.includes(info.swara.semitone);
            const isSa = info.swara.semitone === 0;
            const isTarget = targetMidi === midi;
            const isDemo = demoMidi === midi;
            const isDetected = detectedMidi === midi;
            const isPressed = pressedMidi === midi;
            const labels = getKeyDisplay(midi);

            let fill = 'url(#whiteKeyGrad)';
            if (isDemo) fill = '#FDE68A';
            else if (isTarget && isCorrect) fill = '#6EE7B7';
            else if (isTarget) fill = '#C7D2FE';
            else if (isDetected && isWrong) fill = '#FDA4AF';
            else if (isDetected) fill = '#A7F3D0';
            else if (isPressed) fill = '#E0E7FF';

            return (
              <g
                key={midi}
                onClick={() => triggerKey(midi)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={x + 1.5}
                  y={isPressed ? 3 : 1}
                  width={whiteKeyW - 3}
                  height={whiteKeyH - (isPressed ? 2 : 0)}
                  rx="6"
                  fill={fill}
                  stroke={isTarget ? '#4F46E5' : isDetected ? '#059669' : '#334155'}
                  strokeWidth={isTarget || isDetected ? 2.5 : 1}
                />

                {/* Scale membership indicator dot */}
                {inScale && (
                  <circle
                    cx={x + whiteKeyW / 2}
                    cy={whiteKeyH - 46}
                    r={isSa ? 5 : 3.5}
                    fill={isSa ? '#F59E0B' : info.swara.color}
                    opacity={isTarget || isDetected ? 1 : 0.7}
                  />
                )}

                {/* Finger badge on target key */}
                {isTarget && targetFinger && (
                  <g transform={`translate(${x + whiteKeyW / 2}, ${whiteKeyH - 66})`}>
                    <circle r="10" fill="#4F46E5" />
                    <text y="3.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                      {targetFinger}
                    </text>
                  </g>
                )}

                {/* Primary Swara label */}
                <text
                  x={x + whiteKeyW / 2}
                  y={whiteKeyH - 24}
                  textAnchor="middle"
                  fill={isTarget ? '#1E1B4B' : isSa ? '#B45309' : '#0F172A'}
                  fontSize="12"
                  fontWeight={isSa || isTarget ? '800' : '700'}
                >
                  {labels.primary}
                </text>

                {/* Secondary Western label */}
                {labels.secondary && (
                  <text
                    x={x + whiteKeyW / 2}
                    y={whiteKeyH - 9}
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="9.5"
                    fontWeight="600"
                  >
                    {labels.secondary}
                  </text>
                )}
              </g>
            );
          })}

          {/* Black Keys */}
          {blackKeys.map(({ midi, leftWhiteIndex }) => {
            const x = (leftWhiteIndex + 1) * whiteKeyW - blackKeyW / 2;
            const info = getSwaraInfo(midi, saMidi);
            const inScale = scaleSemitones.includes(info.swara.semitone);
            const isSa = info.swara.semitone === 0;
            const isTarget = targetMidi === midi;
            const isDemo = demoMidi === midi;
            const isDetected = detectedMidi === midi;
            const isPressed = pressedMidi === midi;
            const labels = getKeyDisplay(midi);

            let fill = 'url(#blackKeyGrad)';
            if (isDemo) fill = '#D97706';
            else if (isTarget && isCorrect) fill = '#059669';
            else if (isTarget) fill = '#4F46E5';
            else if (isDetected && isWrong) fill = '#E11D48';
            else if (isDetected) fill = '#10B981';
            else if (isPressed) fill = '#334155';

            return (
              <g
                key={midi}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerKey(midi);
                }}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={x}
                  y={isPressed ? 2 : 0}
                  width={blackKeyW}
                  height={blackKeyH}
                  rx="5"
                  fill={fill}
                  stroke={isTarget ? '#A5B4FC' : isDetected ? '#6EE7B7' : '#020617'}
                  strokeWidth={isTarget || isDetected ? 2.2 : 1.2}
                />

                {/* Scale dot */}
                {inScale && (
                  <circle
                    cx={x + blackKeyW / 2}
                    cy={blackKeyH - 36}
                    r={isSa ? 4.5 : 3}
                    fill={isSa ? '#F59E0B' : info.swara.color}
                  />
                )}

                {isTarget && targetFinger && (
                  <g transform={`translate(${x + blackKeyW / 2}, ${blackKeyH - 54})`}>
                    <circle r="8.5" fill="#F59E0B" />
                    <text y="3" textAnchor="middle" fill="#0B0E17" fontSize="9.5" fontWeight="800">
                      {targetFinger}
                    </text>
                  </g>
                )}

                <text
                  x={x + blackKeyW / 2}
                  y={blackKeyH - 18}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {labels.primary}
                </text>
                {labels.secondary && (
                  <text
                    x={x + blackKeyW / 2}
                    y={blackKeyH - 6}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="8"
                  >
                    {labels.secondary}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
