import type { Vec3 } from "./exhibits";

/** The same angle, between -π and π, so a turn never goes more than half way round. */
export const wrapAngle = (angle: number) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

/** Stepping closer to the exhibit you are at: this share of the way to it. */
export const CLOSER = 0.3;

/** Where the camera stands after stepping closer to `target`. */
export function stepCloser(position: Vec3, target: Vec3, share = CLOSER): Vec3 {
  return [0, 1, 2].map((i) => position[i] + (target[i] - position[i]) * share) as Vec3;
}
