// Metres per second, matched to each animation's stride so the feet do not slide.
export const WALK_SPEED = 1;
export const JOG_SPEED = 3.5;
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

/** Turn screen-relative input into world axes, so "forward" is always away from the camera. */
export function cameraRelative(input: Input, yaw: number): Input {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { x: input.x * cos + input.z * sin, z: input.z * cos - input.x * sin };
}

/** Advance the walker by dt seconds. Pure, so it can be tested without a browser. */
export function step(w: Walker, input: Input, dt: number, speed = WALK_SPEED): Walker {
  const length = Math.hypot(input.x, input.z);
  if (length === 0) return w;
  const dx = input.x / length; // normalised: diagonals are no faster
  const dz = input.z / length;
  return {
    x: clamp(w.x + dx * speed * dt),
    z: clamp(w.z + dz * speed * dt),
    heading: Math.atan2(dx, dz),
  };
}
