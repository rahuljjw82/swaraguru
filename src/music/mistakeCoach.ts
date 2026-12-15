import {
  getRecommendedGuitarPosition,
  getSwaraInfo,
  isBlackKey,
  type InstrumentMode,
} from './sargam';

export type EvaluationStatus = 'perfect' | 'close' | 'octave_error' | 'wrong_note';
export type MistakeCategory =
  | 'intonation'
  | 'komal_shuddha'
  | 'octave'
  | 'adjacent_swara'
  | 'big_jump'
  | null;

export interface GuruFeedback {
  status: EvaluationStatus;
  headline: string;
  detail: string;
  guitarTip: string;
  keyboardTip: string;
  semitoneDiff: number;
  centsOff: number;
  mistakeCategory: MistakeCategory;
  detectedMidi: number;
  targetMidi: number;
}

/**
 * Evaluates a student's played pitch against the target note and produces
 * Master Music Teacher (Guru) diagnostics tailored to Guitar & Keyboard.
 */
export function evaluatePlayedNote(params: {
  detectedMidi: number;
  detectedCents: number;
  targetMidi: number;
  saMidi: number;
  instrument: InstrumentMode;
  strictOctave: boolean;
}): GuruFeedback {
  const { detectedMidi, detectedCents, targetMidi, saMidi, strictOctave } = params;
  const detInfo = getSwaraInfo(detectedMidi, saMidi);
  const tgtInfo = getSwaraInfo(targetMidi, saMidi);

  const rawDiff = detectedMidi - targetMidi;
  const samePitchClass = detInfo.swara.semitone === tgtInfo.swara.semitone;
  const targetFret = getRecommendedGuitarPosition(targetMidi);

  const targetGuitarLoc = targetFret
    ? targetFret.fret === 0
      ? `String ${targetFret.stringNum} Open (Fret 0)`
      : `String ${targetFret.stringNum} · Fret ${targetFret.fret} (Finger ${targetFret.finger})`
    : `Find ${tgtInfo.formattedDisplay} (${tgtInfo.western}) on neck`;

  const targetKeyColor = isBlackKey(targetMidi) ? 'black key' : 'white key';
  const targetKeyboardLoc = `Press ${tgtInfo.western} (${targetKeyColor}) for ${tgtInfo.formattedDisplay}`;

  // Case 1: Exact match (or octave-flexible match when strictOctave is false)
  const isNoteMatched = strictOctave ? rawDiff === 0 : samePitchClass;

  if (isNoteMatched) {
    const absCents = Math.abs(detectedCents);
    if (absCents <= 22) {
      return {
        status: 'perfect',
        headline: `Surila! Spot-on ${tgtInfo.swara.name}`,
        detail: `${tgtInfo.formattedDisplay} (${tgtInfo.western}) locked cleanly within ${Math.round(absCents)}¢.`,
        guitarTip: `Great intonation on ${targetGuitarLoc}!`,
        keyboardTip: `Clean strike on ${tgtInfo.western}!`,
        semitoneDiff: 0,
        centsOff: detectedCents,
        mistakeCategory: null,
        detectedMidi,
        targetMidi,
      };
    }

    // Right note, slightly flat or sharp (guitar finger pressure / tuning)
    const dir = detectedCents < 0 ? 'flat (slightly low)' : 'sharp (slightly high)';
    return {
      status: 'close',
      headline: `Right Swara (${tgtInfo.formattedDisplay}), ${dir}`,
      detail: `Off by ${detectedCents > 0 ? '+' : ''}${Math.round(detectedCents)} cents.`,
      guitarTip:
        detectedCents < 0
          ? `Press firmer just behind the fret wire on ${targetGuitarLoc}, or check tuning.`
          : `Relax your finger — don't push/bend the string sideways on ${targetGuitarLoc}.`,
      keyboardTip: `Check if your keyboard transpose/fine-tune is set to 440Hz.`,
      semitoneDiff: 0,
      centsOff: detectedCents,
      mistakeCategory: 'intonation',
      detectedMidi,
      targetMidi,
    };
  }

  // Case 2: Same Swara, wrong Saptak (Octave error in strict mode)
  if (samePitchClass && rawDiff !== 0) {
    const dir = rawDiff < 0 ? 'lower' : 'higher';
    const octaves = Math.round(Math.abs(rawDiff) / 12);
    return {
      status: 'octave_error',
      headline: `Right Swara (${tgtInfo.formattedDisplay}), wrong Saptak!`,
      detail: `You played ${detInfo.saptakName} (${detInfo.western}) — ${octaves} octave ${dir} than target ${tgtInfo.saptakName}.`,
      guitarTip: `Move ${rawDiff < 0 ? 'up to thinner strings / higher frets' : 'down to thicker strings'}: ${targetGuitarLoc}.`,
      keyboardTip: `Shift 1 octave ${rawDiff < 0 ? 'right →' : '← left'}: ${targetKeyboardLoc}.`,
      semitoneDiff: rawDiff,
      centsOff: detectedCents,
      mistakeCategory: 'octave',
      detectedMidi,
      targetMidi,
    };
  }

  // Compute wrapped/signed distance for smart advice
  const diff = strictOctave
    ? rawDiff
    : ((((detInfo.swara.semitone - tgtInfo.swara.semitone) + 18) % 12) - 6);

  const absDiff = Math.abs(diff);
  const direction = diff < 0 ? 'too low' : 'too high';
  const moveDirGuitar = diff < 0 ? `slide ${absDiff} fret${absDiff > 1 ? 's' : ''} UP (toward body)` : `slide ${absDiff} fret${absDiff > 1 ? 's' : ''} DOWN (toward headstock)`;
  const moveDirKeys = diff < 0 ? `move ${absDiff} key${absDiff > 1 ? 's' : ''} RIGHT →` : `move ${absDiff} key${absDiff > 1 ? 's' : ''} LEFT ←`;

  // Case 3: 1-semitone error (Komal vs Shuddha / Tivra Ma confusion — the #1 Indian music mistake!)
  if (absDiff === 1) {
    return {
      status: 'wrong_note',
      headline: `Played ${detInfo.swara.name} (${detInfo.formattedDisplay}) — 1 step ${direction}`,
      detail: `Target is ${tgtInfo.swara.name} (${tgtInfo.formattedDisplay} · ${tgtInfo.western}). Just 1 semitone away!`,
      guitarTip: `${moveDirGuitar} → ${targetGuitarLoc}.`,
      keyboardTip: `${moveDirKeys} → ${targetKeyboardLoc}.`,
      semitoneDiff: diff,
      centsOff: detectedCents,
      mistakeCategory: 'komal_shuddha',
      detectedMidi,
      targetMidi,
    };
  }

  // Case 4: Adjacent Swara (2 semitones)
  if (absDiff === 2) {
    return {
      status: 'wrong_note',
      headline: `Played ${detInfo.formattedDisplay} instead of ${tgtInfo.formattedDisplay} (${direction})`,
      detail: `You landed 2 semitones ${direction} (${detInfo.western} vs ${tgtInfo.western}).`,
      guitarTip: `${moveDirGuitar} → ${targetGuitarLoc}.`,
      keyboardTip: `${moveDirKeys} → ${targetKeyboardLoc}.`,
      semitoneDiff: diff,
      centsOff: detectedCents,
      mistakeCategory: 'adjacent_swara',
      detectedMidi,
      targetMidi,
    };
  }

  // Case 5: Larger jump error
  return {
    status: 'wrong_note',
    headline: `Played ${detInfo.formattedDisplay} (${detInfo.western}) — target is ${tgtInfo.formattedDisplay}`,
    detail: `You are ${absDiff} semitones ${direction}. Listen to the note first or check the glowing dot!`,
    guitarTip: `Aim for ${targetGuitarLoc}.`,
    keyboardTip: `${targetKeyboardLoc}.`,
    semitoneDiff: diff,
    centsOff: detectedCents,
    mistakeCategory: 'big_jump',
    detectedMidi,
    targetMidi,
  };
}
