import { describe, expect, it } from 'vitest';
import { cameraRelative, HALF_SIZE, JOG_SPEED, step, WALK_SPEED, type Walker } from '../src/movement';

const origin: Walker = { x: 0, z: 0, heading: 0 };

describe('step', () => {
  it('stays put and keeps heading without input', () => {
    const w = { x: 1, z: 2, heading: 1 };
    expect(step(w, { x: 0, z: 0 }, 1)).toEqual(w);
  });

  it('does not move faster diagonally', () => {
    const w = step(origin, { x: 1, z: 1 }, 1);
    expect(Math.hypot(w.x, w.z)).toBeCloseTo(WALK_SPEED);
  });

  it('covers more ground when jogging', () => {
    expect(step(origin, { x: 1, z: 0 }, 1, JOG_SPEED).x).toBeCloseTo(JOG_SPEED);
  });

  it('faces the direction of travel', () => {
    expect(step(origin, { x: 1, z: 0 }, 0.1).heading).toBeCloseTo(Math.PI / 2);
  });

  it('cannot leave the plane', () => {
    expect(step(origin, { x: -1, z: 0 }, 100).x).toBe(-HALF_SIZE);
  });
});

describe('cameraRelative', () => {
  const forward = { x: 0, z: -1 };
  const right = { x: 1, z: 0 };

  it('changes nothing with the camera in its starting position', () => {
    expect(cameraRelative(right, 0)).toEqual(right);
  });

  it('keeps forward and right tied to the camera after a quarter turn', () => {
    const f = cameraRelative(forward, Math.PI / 2);
    expect(f.x).toBeCloseTo(-1);
    expect(f.z).toBeCloseTo(0);
    const r = cameraRelative(right, Math.PI / 2);
    expect(r.x).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(-1);
  });
});
