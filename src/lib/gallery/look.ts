import type { Vec3 } from "./exhibits";

/** How far the visitor has turned their head from facing the exhibit, in radians. */
export interface LookOffset {
  yaw: number;
  pitch: number;
}

/** No looking straight up at the ceiling or down at the floor. */
export const MAX_PITCH = 0.7;
/** Turned further than this, the gallery offers to face the exhibit again. */
export const AWAY = 0.2;

/** The same angle, between -π and π, so turning back to the exhibit never spins more than half a turn. */
export const wrapAngle = (angle: number) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

export const clampPitch = (pitch: number) => Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));

/**
 * A drag of (dx, dy) pixels turns the view as if the visitor grabbed the scene: drag right and
 * the view turns left, drag down and it tilts up. One screen height is one field of view.
 */
export function dragLook(offset: LookOffset, dx: number, dy: number, fovDegrees: number, screenHeight: number): LookOffset {
  const perPixel = (fovDegrees * Math.PI) / 180 / Math.max(1, screenHeight);
  return { yaw: wrapAngle(offset.yaw + dx * perPixel), pitch: clampPitch(offset.pitch + dy * perPixel) };
}

/** The point to look at from `from`, when facing `target` and then turning by `offset`. */
export function lookTarget(from: Vec3, target: Vec3, offset: LookOffset): Vec3 {
  const [dx, dy, dz] = [target[0] - from[0], target[1] - from[1], target[2] - from[2]];
  const length = Math.hypot(dx, dy, dz) || 1;
  const yaw = Math.atan2(dx, dz) + offset.yaw;
  const pitch = Math.max(-1.4, Math.min(1.4, Math.asin(dy / length) + offset.pitch));
  return [
    from[0] + Math.sin(yaw) * Math.cos(pitch) * length,
    from[1] + Math.sin(pitch) * length,
    from[2] + Math.cos(yaw) * Math.cos(pitch) * length,
  ];
}

export const isAway = ({ yaw, pitch }: LookOffset) => Math.abs(yaw) > AWAY || Math.abs(pitch) > AWAY;

/** Stepping closer to the exhibit you are at: this share of the way to it. */
export const CLOSER = 0.3;

/** Where the camera stands after stepping closer to `target`. */
export function stepCloser(position: Vec3, target: Vec3, share = CLOSER): Vec3 {
  return [0, 1, 2].map((i) => position[i] + (target[i] - position[i]) * share) as Vec3;
}
