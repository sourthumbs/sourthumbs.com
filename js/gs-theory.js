// Guitar Shark — Deterministic Music Theory, Tunings, Capo/Transpose, Chords, Scales & Practice Link Engine
// Works identically in Browser and Node.js (for automated tests & static build)

(function (global) {
  "use strict";

  const NOTES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const NOTES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];

  const NOTE_TO_INDEX = {
    C: 0, "B#": 0,
    "C#": 1, Db: 1,
    D: 2,
    "D#": 3, Eb: 3,
    E: 4, Fb: 4,
    F: 5, "E#": 5,
    "F#": 6, Gb: 6,
    G: 7,
    "G#": 8, Ab: 8,
    A: 9,
    "A#": 10, Bb: 10,
    B: 11, Cb: 11,
  };

  function midiToFreq(midi, a4 = 440) {
    return a4 * Math.pow(2, (midi - 69) / 12);
  }

  function freqToNoteInfo(freq, a4 = 440, preferFlats = false) {
    if (!freq || freq <= 0) return null;
    const midiFloat = 12 * Math.log2(freq / a4) + 69;
    const midi = Math.round(midiFloat);
    const cents = (midiFloat - midi) * 100;
    const idx = ((midi % 12) + 12) % 12;
    const octave = Math.floor(midi / 12) - 1;
    const name = (preferFlats ? NOTES_FLAT : NOTES_SHARP)[idx];
    return { midi, name, octave, label: `${name}${octave}`, cents, targetFreq: midiToFreq(midi, a4) };
  }

  const TUNINGS = {
    standard: {
      id: "standard",
      name: "Standard Guitar",
      shortName: "Standard",
      instrument: "Guitar",
      minFreq: 55,
      maxFreq: 600,
      preferFlats: false,
      strings: [
        { n: 6, name: "E2", note: "E", midi: 40 },
        { n: 5, name: "A2", note: "A", midi: 45 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "G3", note: "G", midi: 55 },
        { n: 2, name: "B3", note: "B", midi: 59 },
        { n: 1, name: "E4", note: "E", midi: 64 },
      ],
    },
    "drop-d": {
      id: "drop-d",
      name: "Drop D Guitar",
      shortName: "Drop D",
      instrument: "Guitar",
      minFreq: 45,
      maxFreq: 550,
      preferFlats: false,
      strings: [
        { n: 6, name: "D2", note: "D", midi: 38 },
        { n: 5, name: "A2", note: "A", midi: 45 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "G3", note: "G", midi: 55 },
        { n: 2, name: "B3", note: "B", midi: 59 },
        { n: 1, name: "E4", note: "E", midi: 64 },
      ],
    },
    "half-step-down": {
      id: "half-step-down",
      name: "Half-Step Down (Eb)",
      shortName: "Eb Standard",
      instrument: "Guitar",
      minFreq: 48,
      maxFreq: 550,
      preferFlats: true,
      strings: [
        { n: 6, name: "Eb2", note: "Eb", midi: 39 },
        { n: 5, name: "Ab2", note: "Ab", midi: 44 },
        { n: 4, name: "Db3", note: "Db", midi: 49 },
        { n: 3, name: "Gb3", note: "Gb", midi: 54 },
        { n: 2, name: "Bb3", note: "Bb", midi: 58 },
        { n: 1, name: "Eb4", note: "Eb", midi: 63 },
      ],
    },
    bass: {
      id: "bass",
      name: "Bass Guitar (4-String)",
      shortName: "Bass 4",
      instrument: "Bass",
      minFreq: 28,
      maxFreq: 300,
      preferFlats: false,
      strings: [
        { n: 4, name: "E1", note: "E", midi: 28 },
        { n: 3, name: "A1", note: "A", midi: 33 },
        { n: 2, name: "D2", note: "D", midi: 38 },
        { n: 1, name: "G2", note: "G", midi: 43 },
      ],
    },
    "bass-5": {
      id: "bass-5",
      name: "Bass Guitar (5-String)",
      shortName: "Bass 5",
      instrument: "Bass",
      minFreq: 27,
      maxFreq: 300,
      preferFlats: false,
      strings: [
        { n: 5, name: "B0", note: "B", midi: 23 },
        { n: 4, name: "E1", note: "E", midi: 28 },
        { n: 3, name: "A1", note: "A", midi: 33 },
        { n: 2, name: "D2", note: "D", midi: 38 },
        { n: 1, name: "G2", note: "G", midi: 43 },
      ],
    },
    ukulele: {
      id: "ukulele",
      name: "Ukulele (High-G)",
      shortName: "Ukulele",
      instrument: "Ukulele",
      minFreq: 150,
      maxFreq: 800,
      preferFlats: false,
      strings: [
        { n: 4, name: "G4", note: "G", midi: 67 },
        { n: 3, name: "C4", note: "C", midi: 60 },
        { n: 2, name: "E4", note: "E", midi: 64 },
        { n: 1, name: "A4", note: "A", midi: 69 },
      ],
    },
    "ukulele-low-g": {
      id: "ukulele-low-g",
      name: "Ukulele (Low-G)",
      shortName: "Uke Low-G",
      instrument: "Ukulele",
      minFreq: 150,
      maxFreq: 800,
      preferFlats: false,
      strings: [
        { n: 4, name: "G3", note: "G", midi: 55 },
        { n: 3, name: "C4", note: "C", midi: 60 },
        { n: 2, name: "E4", note: "E", midi: 64 },
        { n: 1, name: "A4", note: "A", midi: 69 },
      ],
    },
    "open-g": {
      id: "open-g",
      name: "Open G Guitar",
      shortName: "Open G",
      instrument: "Guitar",
      minFreq: 45,
      maxFreq: 550,
      preferFlats: false,
      strings: [
        { n: 6, name: "D2", note: "D", midi: 38 },
        { n: 5, name: "G2", note: "G", midi: 43 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "G3", note: "G", midi: 55 },
        { n: 2, name: "B3", note: "B", midi: 59 },
        { n: 1, name: "D4", note: "D", midi: 62 },
      ],
    },
    dadgad: {
      id: "dadgad",
      name: "DADGAD Guitar",
      shortName: "DADGAD",
      instrument: "Guitar",
      minFreq: 45,
      maxFreq: 550,
      preferFlats: false,
      strings: [
        { n: 6, name: "D2", note: "D", midi: 38 },
        { n: 5, name: "A2", note: "A", midi: 45 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "G3", note: "G", midi: 55 },
        { n: 2, name: "A3", note: "A", midi: 57 },
        { n: 1, name: "D4", note: "D", midi: 62 },
      ],
    },
    "open-d": {
      id: "open-d",
      name: "Open D Guitar",
      shortName: "Open D",
      instrument: "Guitar",
      minFreq: 45,
      maxFreq: 550,
      preferFlats: false,
      strings: [
        { n: 6, name: "D2", note: "D", midi: 38 },
        { n: 5, name: "A2", note: "A", midi: 45 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "F#3", note: "F#", midi: 54 },
        { n: 2, name: "A3", note: "A", midi: 57 },
        { n: 1, name: "D4", note: "D", midi: 62 },
      ],
    },
    baritone: {
      id: "baritone",
      name: "Baritone Guitar (B–B)",
      shortName: "Baritone",
      instrument: "Guitar",
      minFreq: 35,
      maxFreq: 450,
      preferFlats: false,
      strings: [
        { n: 6, name: "B1", note: "B", midi: 35 },
        { n: 5, name: "E2", note: "E", midi: 40 },
        { n: 4, name: "A2", note: "A", midi: 45 },
        { n: 3, name: "D3", note: "D", midi: 50 },
        { n: 2, name: "F#3", note: "F#", midi: 54 },
        { n: 1, name: "B3", note: "B", midi: 59 },
      ],
    },
    mandolin: {
      id: "mandolin",
      name: "Mandolin / Violin (GDAE)",
      shortName: "Mandolin",
      instrument: "Mandolin",
      minFreq: 130,
      maxFreq: 1200,
      preferFlats: false,
      strings: [
        { n: 4, name: "G3", note: "G", midi: 55 },
        { n: 3, name: "D4", note: "D", midi: 62 },
        { n: 2, name: "A4", note: "A", midi: 69 },
        { n: 1, name: "E5", note: "E", midi: 76 },
      ],
    },
    banjo: {
      id: "banjo",
      name: "5-String Banjo (Open G)",
      shortName: "Banjo",
      instrument: "Banjo",
      minFreq: 90,
      maxFreq: 650,
      preferFlats: false,
      strings: [
        { n: 5, name: "G4", note: "G", midi: 67 },
        { n: 4, name: "D3", note: "D", midi: 50 },
        { n: 3, name: "G3", note: "G", midi: 55 },
        { n: 2, name: "B3", note: "B", midi: 59 },
        { n: 1, name: "D4", note: "D", midi: 62 },
      ],
    },
    chromatic: {
      id: "chromatic",
      name: "Chromatic (Any Instrument)",
      shortName: "Chromatic",
      instrument: "Chromatic",
      minFreq: 27,
      maxFreq: 2200,
      preferFlats: false,
      strings: [],
    },
  };

  // Playable open-position & movable guitar chord voicings (frets low-E to high-E, -1 = muted)
  const OPEN_VOICINGS = {
    "C": [-1, 3, 2, 0, 1, 0],
    "Cm": [-1, 3, 5, 5, 4, 3],
    "C7": [-1, 3, 2, 3, 1, 0],
    "Cmaj7": [-1, 3, 2, 0, 0, 0],
    "Cm7": [-1, 3, 5, 3, 4, 3],
    "Csus2": [-1, 3, 0, 0, 1, 3],
    "Csus4": [-1, 3, 3, 0, 1, 1],
    "Cadd9": [-1, 3, 2, 0, 3, 0],
    "D": [-1, -1, 0, 2, 3, 2],
    "Dm": [-1, -1, 0, 2, 3, 1],
    "D7": [-1, -1, 0, 2, 1, 2],
    "Dmaj7": [-1, -1, 0, 2, 2, 2],
    "Dm7": [-1, -1, 0, 2, 1, 1],
    "Dsus2": [-1, -1, 0, 2, 3, 0],
    "Dsus4": [-1, -1, 0, 2, 3, 3],
    "Dadd9": [-1, 5, 4, 2, 3, 0],
    "E": [0, 2, 2, 1, 0, 0],
    "Em": [0, 2, 2, 0, 0, 0],
    "E7": [0, 2, 0, 1, 0, 0],
    "Emaj7": [0, 2, 1, 1, 0, 0],
    "Em7": [0, 2, 2, 0, 3, 0],
    "Esus4": [0, 2, 2, 2, 0, 0],
    "F": [1, 3, 3, 2, 1, 1],
    "Fmaj7": [-1, -1, 3, 2, 1, 0],
    "Fm": [1, 3, 3, 1, 1, 1],
    "Fsus2": [-1, -1, 3, 0, 1, 1],
    "Fadd9": [-1, -1, 3, 2, 1, 3],
    "G": [3, 2, 0, 0, 0, 3],
    "Gm": [3, 5, 5, 3, 3, 3],
    "G7": [3, 2, 0, 0, 0, 1],
    "Gmaj7": [3, 2, 0, 0, 0, 2],
    "Gm7": [3, 5, 3, 3, 3, 3],
    "Gsus2": [3, 0, 0, 0, 3, 3],
    "Gsus4": [3, 3, 0, 0, 1, 3],
    "Gadd9": [3, 0, 0, 2, 0, 3],
    "A": [-1, 0, 2, 2, 2, 0],
    "Am": [-1, 0, 2, 2, 1, 0],
    "A7": [-1, 0, 2, 0, 2, 0],
    "Amaj7": [-1, 0, 2, 1, 2, 0],
    "Am7": [-1, 0, 2, 0, 1, 0],
    "Asus2": [-1, 0, 2, 2, 0, 0],
    "Asus4": [-1, 0, 2, 2, 3, 0],
    "Aadd9": [-1, 0, 2, 4, 2, 0],
    "B": [-1, 2, 4, 4, 4, 2],
    "Bm": [-1, 2, 4, 4, 3, 2],
    "B7": [-1, 2, 1, 2, 0, 2],
    "Bm7": [-1, 2, 0, 2, 0, 2],
  };

  // E-shape & A-shape movable templates for any root & quality
  const MOVABLE_E = {
    "": [0, 2, 2, 1, 0, 0],
    "m": [0, 2, 2, 0, 0, 0],
    "7": [0, 2, 0, 1, 0, 0],
    "maj7": [0, 2, 1, 1, 0, 0],
    "m7": [0, 2, 0, 0, 0, 0],
    "sus2": [0, 2, 4, 4, -1, -1],
    "sus4": [0, 2, 2, 2, 0, 0],
    "add9": [0, 2, 4, 1, 0, 0],
    "5": [0, 2, 2, -1, -1, -1],
    "dim": [0, 1, 2, 0, -1, -1],
    "aug": [0, 3, 2, 1, 1, 0],
  };
  const MOVABLE_A = {
    "": [-1, 0, 2, 2, 2, 0],
    "m": [-1, 0, 2, 2, 1, 0],
    "7": [-1, 0, 2, 0, 2, 0],
    "maj7": [-1, 0, 2, 1, 2, 0],
    "m7": [-1, 0, 2, 0, 1, 0],
    "sus2": [-1, 0, 2, 2, 0, 0],
    "sus4": [-1, 0, 2, 2, 3, 0],
    "add9": [-1, 0, 2, 4, 2, 0],
    "dim": [-1, 0, 1, 2, 1, -1],
    "5": [-1, 0, 2, 2, -1, -1],
  };

  function parseChordSymbol(token) {
    const clean = String(token || "").trim();
    const m = clean.match(/^([A-G])([#b]?)(m7|maj7|add9|sus2|sus4|dim|aug|m|7|5)?(?:\/([A-G][#b]?))?$/);
    if (!m) return null;
    const rootName = m[1] + (m[2] || "");
    const root = NOTE_TO_INDEX[rootName];
    if (root === undefined) return null;
    const quality = m[3] || "";
    const bassName = m[4] || null;
    const bass = bassName ? NOTE_TO_INDEX[bassName] : null;
    return { raw: clean, root, rootName, quality, bass, bassName };
  }

  function formatNote(index, preferFlats = false) {
    const i = ((index % 12) + 12) % 12;
    return (preferFlats ? NOTES_FLAT : NOTES_SHARP)[i];
  }

  function transposeChordSymbol(token, semitones, preferFlats = false) {
    const parsed = parseChordSymbol(token);
    if (!parsed) return token;
    const newRoot = formatNote(parsed.root + semitones, preferFlats);
    const newBass = parsed.bass !== null ? "/" + formatNote(parsed.bass + semitones, preferFlats) : "";
    return `${newRoot}${parsed.quality}${newBass}`;
  }

  function transposeText(text, semitones, preferFlats = false) {
    return String(text || "").replace(/\b([A-G][#b]?(?:m7|maj7|add9|sus2|sus4|dim|aug|m|7|5)?(?:\/[A-G][#b]?)?)(?=\s|$|,|\)|\]|\|)/g, (match) => {
      return transposeChordSymbol(match, semitones, preferFlats);
    });
  }

  function getChordVoicing(rootName, quality = "") {
    const key = `${rootName}${quality}`;
    if (OPEN_VOICINGS[key]) {
      return { name: key, frets: OPEN_VOICINGS[key].slice() };
    }
    const rootIdx = NOTE_TO_INDEX[rootName];
    if (rootIdx === undefined) return null;
    // Try A-shape if lower fret, else E-shape
    const fretE = (rootIdx - 4 + 12) % 12;
    const fretA = (rootIdx - 9 + 12) % 12;
    const hasE = Boolean(MOVABLE_E[quality]);
    const hasA = Boolean(MOVABLE_A[quality]);
    const useA = hasA && (!hasE || (fretA <= 7 && fretA < fretE));
    const tpl = useA ? MOVABLE_A[quality] : (MOVABLE_E[quality] || MOVABLE_E[""]);
    const shift = useA ? fretA : fretE;
    const frets = tpl.map((f) => (f < 0 ? -1 : f + shift));
    return { name: key, frets };
  }

  function voicingToFrequencies(frets, a4 = 440) {
    const openMidis = [40, 45, 50, 55, 59, 64];
    const out = [];
    frets.forEach((f, i) => {
      if (f >= 0) out.push(midiToFreq(openMidis[i] + f, a4));
    });
    return out;
  }

  // Easy open guitar chords for "Make These Chords Easier" capo scoring
  const EASY_OPEN_SHAPES = new Set([
    "C", "D", "Dm", "E", "Em", "G", "A", "Am", "Cadd9", "G7", "D7", "A7", "E7", "Em7", "Am7", "Dsus2", "Dsus4", "Asus2", "Asus4", "Fmaj7",
  ]);
  const MEDIUM_SHAPES = new Set(["F", "Bm", "B7", "Bm7", "Cmaj7", "Dmaj7", "Amaj7"]);

  function recommendCapo(chordListInput) {
    const tokens = Array.isArray(chordListInput)
      ? chordListInput
      : String(chordListInput || "").split(/[\s,|]+/).filter(Boolean);
    const parsed = tokens.map(parseChordSymbol).filter(Boolean);
    if (!parsed.length) return [];

    const results = [];
    for (let capo = 0; capo <= 9; capo++) {
      let score = 0;
      const shapes = [];
      let easyCount = 0;
      let barreCount = 0;
      for (const ch of parsed) {
        const shapeRoot = formatNote(ch.root - capo, false);
        const shapeName = `${shapeRoot}${ch.quality}`;
        shapes.push({
          sounding: ch.raw,
          shape: shapeName,
          root: (ch.root - capo + 12) % 12,
          quality: ch.quality,
        });
        if (EASY_OPEN_SHAPES.has(shapeName)) {
          score += 10;
          easyCount += 1;
        } else if (MEDIUM_SHAPES.has(shapeName)) {
          score += 4;
        } else {
          score -= 5;
          barreCount += 1;
        }
      }
      // Gentle preference for lower capo frets when tied (fewer neck crowding issues)
      score -= capo * 0.45;
      results.push({
        capo,
        score: Math.round(score * 10) / 10,
        easyCount,
        barreCount,
        total: parsed.length,
        shapes,
      });
    }
    results.sort((a, b) => b.score - a.score);
    return results;
  }

  // Scales
  const SCALES = {
    "minor-pentatonic": { name: "Minor Pentatonic", intervals: [0, 3, 5, 7, 10] },
    "major-pentatonic": { name: "Major Pentatonic", intervals: [0, 2, 4, 7, 9] },
    blues: { name: "Blues", intervals: [0, 3, 5, 6, 7, 10] },
    major: { name: "Major (Ionian)", intervals: [0, 2, 4, 5, 7, 9, 11] },
    "natural-minor": { name: "Natural Minor (Aeolian)", intervals: [0, 2, 3, 5, 7, 8, 10] },
    dorian: { name: "Dorian", intervals: [0, 2, 3, 5, 7, 9, 10] },
    mixolydian: { name: "Mixolydian", intervals: [0, 2, 4, 5, 7, 9, 10] },
    lydian: { name: "Lydian", intervals: [0, 2, 4, 6, 7, 9, 11] },
    phrygian: { name: "Phrygian", intervals: [0, 1, 3, 5, 7, 8, 10] },
  };

  // Circle of Fifths & Nashville Numbers
  const CIRCLE_OF_FIFTHS = [
    { key: "C", relMinor: "Am", sig: "0", flats: false },
    { key: "G", relMinor: "Em", sig: "1#", flats: false },
    { key: "D", relMinor: "Bm", sig: "2#", flats: false },
    { key: "A", relMinor: "F#m", sig: "3#", flats: false },
    { key: "E", relMinor: "C#m", sig: "4#", flats: false },
    { key: "B", relMinor: "G#m", sig: "5#", flats: false },
    { key: "F#", relMinor: "D#m", sig: "6#", flats: false },
    { key: "Db", relMinor: "Bbm", sig: "5b", flats: true },
    { key: "Ab", relMinor: "Fm", sig: "4b", flats: true },
    { key: "Eb", relMinor: "Cm", sig: "3b", flats: true },
    { key: "Bb", relMinor: "Gm", sig: "2b", flats: true },
    { key: "F", relMinor: "Dm", sig: "1b", flats: true },
  ];

  const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
  const MAJOR_QUALITIES = ["", "m", "m", "", "", "m", "dim"];
  const ROMAN = ["I", "ii", "iii", "IV", "V", "vi", "vii°"];
  const NASHVILLE = ["1", "2m", "3m", "4", "5", "6m", "7°"];

  function getDiatonicChords(keyName) {
    const entry = CIRCLE_OF_FIFTHS.find((c) => c.key === keyName) || CIRCLE_OF_FIFTHS[0];
    const rootIdx = NOTE_TO_INDEX[entry.key];
    return MAJOR_INTERVALS.map((semi, i) => ({
      degree: i + 1,
      roman: ROMAN[i],
      nashville: NASHVILLE[i],
      chord: formatNote(rootIdx + semi, entry.flats) + MAJOR_QUALITIES[i],
      root: formatNote(rootIdx + semi, entry.flats),
      quality: MAJOR_QUALITIES[i],
    }));
  }

  function chordsToNashville(chordText, keyName) {
    const rootIdx = NOTE_TO_INDEX[keyName];
    if (rootIdx === undefined) return chordText;
    return String(chordText || "").split(/[\s,|]+/).filter(Boolean).map((tok) => {
      const ch = parseChordSymbol(tok);
      if (!ch) return tok;
      const semi = (ch.root - rootIdx + 12) % 12;
      const degIdx = MAJOR_INTERVALS.indexOf(semi);
      if (degIdx === -1) {
        // Chromatic degree (e.g. b7, b3)
        const flatIdx = MAJOR_INTERVALS.indexOf((semi + 1) % 12);
        const label = flatIdx >= 0 ? `b${flatIdx + 1}` : `#${degIdx + 1}`;
        return `${label}${ch.quality}`;
      }
      const suffix = ch.quality === "m" ? "m" : ch.quality;
      return `${degIdx + 1}${suffix}`;
    }).join("  ");
  }

  // Shareable Practice Session Parser / Builder (versioned, strictly clamped)
  function parsePracticeSession(pathname, search) {
    const params = new URLSearchParams(search || "");
    const segs = String(pathname || "").split("/").filter(Boolean);
    let tuning = params.get("tuning") || "standard";
    const pIdx = segs.indexOf("practice");
    if (pIdx >= 0 && segs[pIdx + 1] && TUNINGS[segs[pIdx + 1]]) {
      tuning = segs[pIdx + 1];
    }
    if (!TUNINGS[tuning]) tuning = "standard";

    const clamp = (v, min, max, fallback) => {
      if (v === null || v === undefined || String(v).trim() === "") return fallback;
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(min, Math.min(max, Math.round(n))) : fallback;
    };

    const bpm = clamp(params.get("bpm"), 30, 300, 80);
    const target = clamp(params.get("target"), bpm, 300, Math.min(300, bpm + 30));
    const step = clamp(params.get("step"), 0, 25, 5);
    const bars = clamp(params.get("bars"), 1, 32, 4);
    const capo = clamp(params.get("capo"), 0, 9, 0);
    const rawSig = params.get("sig") || "4/4";
    const allowedSigs = ["2/4", "3/4", "4/4", "5/4", "6/8", "7/8"];
    const sig = allowedSigs.includes(rawSig) ? rawSig : "4/4";
    const rawChords = (params.get("chords") || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => parseChordSymbol(s) !== null)
      .slice(0, 12);
    const title = String(params.get("title") || "").replace(/[<>]/g, "").trim().slice(0, 80);

    return { v: 1, tuning, bpm, target, step, bars, sig, capo, chords: rawChords, title };
  }

  function buildPracticeUrl(session, origin = "https://guitarshark.app") {
    const t = TUNINGS[session.tuning] ? session.tuning : "standard";
    const q = new URLSearchParams();
    q.set("bpm", String(session.bpm || 80));
    if (session.target && session.target > (session.bpm || 80)) {
      q.set("target", String(session.target));
      q.set("step", String(session.step ?? 5));
      q.set("bars", String(session.bars ?? 4));
    }
    if (session.sig && session.sig !== "4/4") q.set("sig", session.sig);
    if (session.capo && session.capo > 0) q.set("capo", String(session.capo));
    if (session.chords && session.chords.length) q.set("chords", session.chords.join(","));
    if (session.title) q.set("title", session.title.slice(0, 80));
    return `${origin.replace(/\/+$/, "")}/practice/${t}/?${q.toString()}`;
  }

  const api = {
    NOTES_SHARP,
    NOTES_FLAT,
    NOTE_TO_INDEX,
    TUNINGS,
    SCALES,
    CIRCLE_OF_FIFTHS,
    midiToFreq,
    freqToNoteInfo,
    parseChordSymbol,
    formatNote,
    transposeChordSymbol,
    transposeText,
    getChordVoicing,
    voicingToFrequencies,
    recommendCapo,
    getDiatonicChords,
    chordsToNashville,
    parsePracticeSession,
    buildPracticeUrl,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.GuitarSharkTheory = api;
})(typeof window !== "undefined" ? window : globalThis);
