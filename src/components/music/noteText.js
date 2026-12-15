// Note names and lengths for the song writers in Guitar and Piano.
const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
/** 61 -> "C#4": plain ASCII names that both apps' song text reads. */
export const asciiNote = midi => `${NAMES[midi % 12]}${Math.floor(midi / 12) - 1}`;

export const DURATIONS = [
  { beats: 0.25, name: "16th" },
  { beats: 0.5, name: "8th" },
  { beats: 1, name: "Quarter" },
  { beats: 1.5, name: "Dotted ¼" },
  { beats: 2, name: "Half" },
  { beats: 3, name: "Dotted ½" },
  { beats: 4, name: "Whole" },
];
