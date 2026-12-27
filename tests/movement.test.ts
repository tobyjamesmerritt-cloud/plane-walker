import { describe, expect, it } from 'vitest';
import { HALF_SIZE, JOG_SPEED, step, WALK_SPEED, type Walker } from '../src/movement';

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
