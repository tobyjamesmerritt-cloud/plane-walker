export const SPEED = 4; // units per second
export const HALF_SIZE = 20; // the plane spans -HALF_SIZE..HALF_SIZE

export interface Walker {
  x: number;
  z: number;
  heading: number; // radians about +Y; 0 faces +Z
}

export interface Input {
  x: number; // -1 (left) to 1 (right)
  z: number; // -1 (away from camera) to 1 (towards camera)
}

const clamp = (v: number) => Math.min(HALF_SIZE, Math.max(-HALF_SIZE, v));

/** Advance the walker by dt seconds. Pure, so it can be tested without a browser. */
export function step(w: Walker, input: Input, dt: number): Walker {
  const length = Math.hypot(input.x, input.z);
  if (length === 0) return w;
  const dx = input.x / length; // normalised: diagonals are no faster
  const dz = input.z / length;
  return {
    x: clamp(w.x + dx * SPEED * dt),
    z: clamp(w.z + dz * SPEED * dt),
    heading: Math.atan2(dx, dz),
  };
}
