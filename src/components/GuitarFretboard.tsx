import React, { useEffect, useRef, useState } from 'react';
import {
  GUITAR_STRINGS,
  WESTERN_NOTES,
  getAllGuitarPositions,
  getRecommendedGuitarPosition,
  getSwaraInfo,
  formatNoteLabel,
  type LabelMode,
} from '../music/sargam';
import type { EvaluationStatus } from '../music/mistakeCoach';

interface GuitarFretboardProps {
  saMidi: number;
  labelMode: LabelMode;
  scaleSemitones: number[];
  targetMidi?: number | null;
  detectedMidi?: number | null;
  evalStatus?: EvaluationStatus | null;
  demoMidi?: number | null;
  onPlayNote: (midi: number) => void;
}

const NUM_FRETS = 12;
const INLAY_FRETS = [3, 5, 7, 9, 12];

export const GuitarFretboard: React.FC<GuitarFretboardProps> = ({
  saMidi,
  labelMode,
  scaleSemitones,
  targetMidi,
  detectedMidi,
  evalStatus,
  demoMidi,
  onPlayNote,
}) => {
  const [pluckedString, setPluckedString] = useState<number | null>(null);

  const recommendedPos = targetMidi != null ? getRecommendedGuitarPosition(targetMidi) : null;
  const board = useRef<HTMLDivElement>(null);
  const focusFret = recommendedPos?.fret;
  useEffect(() => {
    const panel = board.current;
    const marker = panel?.querySelector<SVGRectElement>('[data-guide] rect');
    if (!panel || !marker) return;
    const target = marker.getBoundingClientRect();
    const view = panel.getBoundingClientRect();
    if (target.left < view.left || target.right > view.right) {
      panel.scrollLeft += target.left - view.left - (view.width - target.width) / 2;
    }
  }, [focusFret, demoMidi]);

  const altTargetPositions = targetMidi != null ? getAllGuitarPositions(targetMidi, NUM_FRETS) : [];
  const detectedPositions = detectedMidi != null ? getAllGuitarPositions(detectedMidi, NUM_FRETS) : [];

  // Choose closest detected position to recommended target so correction arrow makes visual sense
  const primaryDetectedPos =
    detectedPositions.length > 0
      ? recommendedPos
        ? [...detectedPositions].sort(
            (a, b) =>
              Math.abs(a.stringIndex - recommendedPos.stringIndex) * 4 +
              Math.abs(a.fret - recommendedPos.fret) -
              (Math.abs(b.stringIndex - recommendedPos.stringIndex) * 4 +
                Math.abs(b.fret - recommendedPos.fret))
          )[0]
        : detectedPositions[0]
      : null;

  const width = 940;
  const height = 228;
  const leftMargin = 62; // open string column + string names
  const nutX = 96;
  const rightMargin = 18;
  const usableWidth = width - nutX - rightMargin;
  const topY = 30;
  const bottomY = 188;
  const stringGap = (bottomY - topY) / 5;

  // Realistic slightly tapered fret spacing
  const fretX = (fret: number): number => {
    if (fret === 0) return nutX;
    // Slight logarithmic taper while keeping high frets roomy & readable
    const t = fret / NUM_FRETS;
    const curved = Math.pow(t, 0.92);
    return nutX + curved * usableWidth;
  };

  const fretCenterX = (fret: number): number => {
    if (fret === 0) return nutX - 20;
    return (fretX(fret - 1) + fretX(fret)) / 2;
  };

  const stringY = (idx: number) => topY + idx * stringGap;

  const handlePluck = (midi: number, stringIdx: number) => {
    setPluckedString(stringIdx);
    onPlayNote(midi);
    setTimeout(() => setPluckedString((cur) => (cur === stringIdx ? null : cur)), 320);
  };

  const isCorrect =
    detectedMidi != null &&
    targetMidi != null &&
    (evalStatus === 'perfect' || evalStatus === 'close');

  const isWrong =
    detectedMidi != null &&
    targetMidi != null &&
    (evalStatus === 'wrong_note' || evalStatus === 'octave_error');

  return (
    <div className="instrument-panel guitar-panel">
      <div className="instrument-panel-header">
        <div className="instrument-title-group">
          <span className="instrument-badge guitar-badge">GUITAR</span>
          <span className="instrument-sub">E A D G B e · Tap any fret</span>
        </div>
        {recommendedPos && targetMidi != null && (
          <div className="instrument-callout">
            <strong>{getSwaraInfo(targetMidi, saMidi).formattedDisplay}</strong> ({getSwaraInfo(targetMidi, saMidi).western}) →{' '}
            <strong>Str {recommendedPos.stringNum}</strong> ·{' '}
            <strong>{recommendedPos.fret === 0 ? 'Open' : `Fret ${recommendedPos.fret}`}</strong>
            {recommendedPos.finger > 0 && (
              <span className="finger-chip">F{recommendedPos.finger}</span>
            )}
          </div>
        )}
      </div>

      <div className="fretboard-scroll" ref={board}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="guitar-svg"
          role="img"
          aria-label="Interactive Guitar Fretboard with Indian Sargam Notes"
        >
          <defs>
            <linearGradient id="rosewood" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B2317" />
              <stop offset="35%" stopColor="#2A170E" />
              <stop offset="70%" stopColor="#351E13" />
              <stop offset="100%" stopColor="#1F1009" />
            </linearGradient>
            <linearGradient id="metalFret" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="50%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="boneNut" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E2D9C8" />
              <stop offset="50%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <filter id="nodeGlow">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Rosewood neck body */}
          <rect
            x={nutX}
            y={topY - 14}
            width={usableWidth + 8}
            height={bottomY - topY + 28}
            rx="6"
            fill="url(#rosewood)"
            stroke="#5C3A28"
            strokeWidth="1.5"
          />

          {/* Subtle woodgrain lines */}
          {[0.18, 0.42, 0.66, 0.85].map((r, i) => (
            <line
              key={i}
              x1={nutX + 4}
              y1={topY - 10 + (bottomY - topY + 20) * r}
              x2={width - rightMargin}
              y2={topY - 10 + (bottomY - topY + 20) * r}
              stroke="rgba(255,214,170,0.045)"
              strokeWidth="2"
            />
          ))}

          {/* Pearl inlay dots */}
          {INLAY_FRETS.map((f) => {
            const cx = fretCenterX(f);
            const midY = (topY + bottomY) / 2;
            if (f === 12) {
              return (
                <g key={f} opacity="0.45">
                  <circle cx={cx} cy={midY - stringGap * 1.1} r="5.5" fill="#FDE68A" />
                  <circle cx={cx} cy={midY + stringGap * 1.1} r="5.5" fill="#FDE68A" />
                </g>
              );
            }
            return <circle key={f} cx={cx} cy={midY} r="5.5" fill="#FDE68A" opacity="0.42" />;
          })}

          {/* Bone nut */}
          <rect
            x={nutX - 5}
            y={topY - 15}
            width="8"
            height={bottomY - topY + 30}
            rx="2"
            fill="url(#boneNut)"
          />

          {/* Fret wires & fret numbers */}
          {Array.from({ length: NUM_FRETS }, (_, i) => i + 1).map((f) => {
            const x = fretX(f);
            return (
              <g key={f}>
                <rect
                  x={x - 1.5}
                  y={topY - 13}
                  width="3"
                  height={bottomY - topY + 26}
                  fill="url(#metalFret)"
                  opacity="0.85"
                />
                <text
                  x={fretCenterX(f)}
                  y={height - 10}
                  textAnchor="middle"
                  fill={INLAY_FRETS.includes(f) ? '#F59E0B' : '#94A3B8'}
                  fontSize="11"
                  fontWeight={INLAY_FRETS.includes(f) ? '700' : '500'}
                >
                  {f}
                </text>
              </g>
            );
          })}
          <text x={fretCenterX(0)} y={height - 10} textAnchor="middle" fill="#94A3B8" fontSize="10" fontWeight="600">
            OPEN
          </text>

          {/* 6 Guitar Strings */}
          {GUITAR_STRINGS.map((st, idx) => {
            const y = stringY(idx);
            const isVibrating = pluckedString === idx;
            const isTargetString = recommendedPos?.stringIndex === idx;
            return (
              <g key={st.stringNum}>
                <text
                  x={leftMargin - 38}
                  y={y + 4}
                  fill={isTargetString ? '#F59E0B' : '#94A3B8'}
                  fontSize="11"
                  fontWeight={isTargetString ? '700' : '600'}
                >
                  {st.name.split(' ')[0]}
                </text>
                <text
                  x={leftMargin - 16}
                  y={y + 4}
                  fill="#64748B"
                  fontSize="9"
                >
                  {st.stringNum}
                </text>
                <line
                  x1={nutX - 30}
                  y1={y}
                  x2={width - rightMargin + 6}
                  y2={y}
                  stroke={
                    isVibrating
                      ? '#FDE047'
                      : idx >= 3
                      ? '#D4A373' // wound bronze bass strings
                      : '#CBD5E1' // plain steel treble strings
                  }
                  strokeWidth={isVibrating ? st.gauge + 1.2 : st.gauge}
                  opacity={isVibrating ? 1 : 0.88}
                  className={isVibrating ? 'string-vibrate' : undefined}
                />
              </g>
            );
          })}

          {/* Interactive Clickable Fret Cells + Scale Dots */}
          {GUITAR_STRINGS.map((st, sIdx) =>
            Array.from({ length: NUM_FRETS + 1 }, (_, fret) => {
              const midi = st.openMidi + fret;
              const info = getSwaraInfo(midi, saMidi);
              const inScale = scaleSemitones.includes(info.swara.semitone);
              const isSa = info.swara.semitone === 0;
              const isPrimaryTarget =
                recommendedPos?.stringIndex === sIdx && recommendedPos?.fret === fret;
              const isAltTarget =
                !isPrimaryTarget &&
                altTargetPositions.some((p) => p.stringIndex === sIdx && p.fret === fret);
              const isDemo = demoMidi === midi;
              const isDetectedHere =
                primaryDetectedPos?.stringIndex === sIdx && primaryDetectedPos?.fret === fret;

              const cx = fretCenterX(fret);
              const cy = stringY(sIdx);
              const label = formatNoteLabel(midi, saMidi, labelMode);
              const shortLabel = label.length > 5 ? info.formattedDisplay : label;

              return (
                <g
                  key={`${sIdx}-${fret}`}
                  data-guide={(demoMidi != null ? isDemo : isPrimaryTarget) || undefined}
                  className="fret-hit-group"
                  onClick={() => handlePluck(midi, sIdx)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Generous invisible hit area */}
                  <rect
                    x={cx - 22}
                    y={cy - 14}
                    width="44"
                    height="28"
                    fill="transparent"
                  />

                  {/* Clean, crisp scale membership dot — single readable label (no inner overlap!) */}
                  {inScale && !isPrimaryTarget && !isDetectedHere && !isDemo && (
                    <g opacity={isAltTarget ? 0.9 : 0.66}>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isAltTarget ? 11.5 : 10}
                        fill={isSa ? '#F59E0B' : '#1E293B'}
                        stroke={isAltTarget ? '#818CF8' : info.swara.color}
                        strokeWidth={isAltTarget ? 2 : 1.3}
                      />
                      <text
                        x={cx}
                        y={cy + 3.2}
                        textAnchor="middle"
                        fill={isSa ? '#0B0E17' : '#F8FAFC'}
                        fontSize="8.5"
                        fontWeight="800"
                      >
                        {labelMode === 'western'
                          ? WESTERN_NOTES[midi % 12]
                          : labelMode === 'hindi'
                          ? info.swara.hindi
                          : info.swara.display}
                      </text>
                    </g>
                  )}

                  {/* Demo playback glow */}
                  {isDemo && (
                    <g filter="url(#nodeGlow)">
                      <circle cx={cx} cy={cy} r="13" fill="#F59E0B" stroke="#FFFBEB" strokeWidth="2" />
                      <text x={cx} y={cy + 4} textAnchor="middle" fill="#0B0E17" fontSize="9.5" fontWeight="800">
                        {shortLabel}
                      </text>
                    </g>
                  )}

                  {/* Primary Target Swara Beacon */}
                  {isPrimaryTarget && !isDemo && (
                    <g filter="url(#nodeGlow)">
                      <circle
                        cx={cx}
                        cy={cy}
                        r="16"
                        fill="none"
                        stroke={isCorrect ? '#10B981' : '#818CF8'}
                        strokeWidth="2"
                        opacity="0.65"
                        className="pulse-ring"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r="13.5"
                        fill={isCorrect ? '#10B981' : '#6366F1'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy + 3.5}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize={shortLabel.length > 3 ? '8.5' : '9.5'}
                        fontWeight="800"
                      >
                        {labelMode === 'western' ? info.western : shortLabel}
                      </text>
                      {/* Finger number mini badge */}
                      {recommendedPos.finger > 0 && (
                        <g transform={`translate(${cx + 11}, ${cy - 11})`}>
                          <circle r="6.5" fill="#F59E0B" stroke="#0B0E17" strokeWidth="1.2" />
                          <text y="3" textAnchor="middle" fill="#0B0E17" fontSize="8" fontWeight="800">
                            {recommendedPos.finger}
                          </text>
                        </g>
                      )}
                    </g>
                  )}

                  {/* Detected note indicator (Free Play OR Wrong Note Mistake) */}
                  {isDetectedHere && !isPrimaryTarget && (
                    <g filter="url(#nodeGlow)">
                      <circle
                        cx={cx}
                        cy={cy}
                        r="12.5"
                        fill={isWrong ? '#F43F5E' : '#10B981'}
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy + 3.8}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="9"
                        fontWeight="800"
                      >
                        {info.swara.display}
                      </text>
                    </g>
                  )}
                </g>
              );
            })
          )}

          {/* Visual Correction Arrow from Wrong Played Fret → Target Fret */}
          {isWrong && primaryDetectedPos && recommendedPos && (
            <g>
              <line
                x1={fretCenterX(primaryDetectedPos.fret)}
                y1={stringY(primaryDetectedPos.stringIndex)}
                x2={fretCenterX(recommendedPos.fret)}
                y2={stringY(recommendedPos.stringIndex)}
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeDasharray="5 4"
                opacity="0.9"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
