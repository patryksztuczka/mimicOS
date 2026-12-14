import { describe, expect, it } from "vite-plus/test";

import { emptyPosePositions } from "./pose-positions.ts";
import type { PosePositions } from "./pose-positions.ts";
import { smoothing, STEADY } from "./smoothing.ts";

const FRAME_MILLIS = 1000 / 30;

const MILLIMETRE = 0.001;

const CENTIMETRE = 0.01;

const watched = (): PosePositions => {
  const positions = emptyPosePositions();

  positions.visibility.left_wrist = 1;

  return positions;
};

describe("smoothing", () => {
  it("keeps a body point within a millimetre while its landmark jitters by a centimetre", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);
    const steadied: Array<number> = [];

    for (let frame = 0; frame < 120; frame += 1) {
      positions.at.left_wrist.set(0.3 + (frame % 2 === 0 ? 0.5 : -0.5) * CENTIMETRE, 0, 0);
      smooth.steady(positions, frame * FRAME_MILLIS);
      steadied.push(positions.at.left_wrist.x);
    }

    for (const x of steadied.slice(30)) expect(Math.abs(x - 0.3)).toBeLessThan(MILLIMETRE);
  });

  it("is within two centimetres of a hand that moves a metre a second, 100 ms later", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);
    const behind: Array<number> = [];

    for (let frame = 0; frame < 45; frame += 1) {
      const movingFor = Math.max(0, frame - 15) * FRAME_MILLIS;
      const x = movingFor / 1000;

      positions.at.left_wrist.set(x, 0, 0);
      smooth.steady(positions, frame * FRAME_MILLIS);

      if (movingFor >= 100) behind.push(x - positions.at.left_wrist.x);
    }

    for (const distance of behind) expect(distance).toBeLessThan(2 * CENTIMETRE);
  });

  it("takes the new position as it is after a gap of a second", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);

    smooth.steady(positions, 0);
    positions.at.left_wrist.set(1, 0, 0);
    smooth.steady(positions, 1500);

    expect(positions.at.left_wrist.x).toBe(1);
  });

  it("takes the new position as it is when the capture time goes back", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);

    smooth.steady(positions, 1000);
    positions.at.left_wrist.set(1, 0, 0);
    smooth.steady(positions, 500);

    expect(positions.at.left_wrist.x).toBe(1);
  });

  it("changes nothing when the same capture time comes twice", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);

    smooth.steady(positions, 0);
    positions.at.left_wrist.set(0.1, 0, 0);
    smooth.steady(positions, FRAME_MILLIS);

    const steadied = positions.at.left_wrist.x;

    positions.at.left_wrist.set(0.9, 0, 0);
    smooth.steady(positions, FRAME_MILLIS);

    expect(positions.at.left_wrist.x).toBe(steadied);

    const once = watched();
    const smoothOnce = smoothing(STEADY);

    smoothOnce.steady(once, 0);
    once.at.left_wrist.set(0.1, 0, 0);
    smoothOnce.steady(once, FRAME_MILLIS);
    once.at.left_wrist.set(0.2, 0, 0);
    smoothOnce.steady(once, 2 * FRAME_MILLIS);
    positions.at.left_wrist.set(0.2, 0, 0);
    smooth.steady(positions, 2 * FRAME_MILLIS);

    expect(positions.at.left_wrist.x).toBe(once.at.left_wrist.x);
  });

  it("moves a body point the camera cannot see less than one it can see", () => {
    const positions = watched();
    const smooth = smoothing(STEADY);

    smooth.steady(positions, 0);
    positions.at.left_wrist.set(0.5, 0, 0);
    positions.at.right_wrist.set(0.5, 0, 0);
    smooth.steady(positions, FRAME_MILLIS);

    expect(positions.at.right_wrist.x).toBeGreaterThan(0);
    expect(positions.at.right_wrist.x).toBeLessThan(positions.at.left_wrist.x);
  });
});
