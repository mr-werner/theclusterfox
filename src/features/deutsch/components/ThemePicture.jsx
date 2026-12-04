// Pictures for words: an emoji, or a close-up of the scene where the word
// is drawn (the plane's aileron, the kitchen's dishwasher).

import { SCENES, SCENE_W, SCENE_H } from "../data/scenes";
import { SceneArt } from "./SceneArt";

/** A zoomed-in piece of a scene, ringed where the word is. */
export function SceneCrop({ sceneId, spot, ring = true, label }) {
  const w = 260;
  const h = 175;
  const x = Math.min(Math.max(spot.x - w / 2, 0), SCENE_W - w);
  const y = Math.min(Math.max(spot.y - h / 2, 0), SCENE_H - h);
  return (
    <svg className="df-crop" viewBox={`${x} ${y} ${w} ${h}`} role="img" aria-label={label ?? "Picture"}>
      <SceneArt id={sceneId} scene={SCENES[sceneId]} />
      {ring && (
        <g className="df-crop-ring">
          <circle cx={spot.x} cy={spot.y} r="26" fill="none" stroke="#ffcc33" strokeWidth="5" />
          <circle cx={spot.x} cy={spot.y} r="26" fill="none" stroke="#1a1400" strokeWidth="1.5" strokeDasharray="4 5" />
        </g>
      )}
    </svg>
  );
}

export function Picture({ pic, label, className = "" }) {
  if (!pic) return null;
  if (pic.kind === "emoji") {
    return (
      <span className={`df-pic is-emoji ${className}`} role="img" aria-label={label ?? "Picture"}>
        {pic.emoji}
      </span>
    );
  }
  return (
    <span className={`df-pic is-scene ${className}`}>
      <SceneCrop sceneId={pic.sceneId} spot={pic.spot} label={label} />
    </span>
  );
}
