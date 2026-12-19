// Small helpers the WitFox screens share. The clock hook and colors come
// from The Impostor Answer, which uses the same fox avatars.
export { colorHex, names, useSecondsLeft } from "../../impostor/components/util.js";

export const inviteLink = (code) => `${window.location.origin}/wit?room=${code}`;

/** "+1,200" style points. */
export const pts = (n) => `${n > 0 ? "+" : ""}${Number(n || 0).toLocaleString()}`;
