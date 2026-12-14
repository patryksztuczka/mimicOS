import { BODY_POINTS } from "@mimic-os/domain/capture/body-point";
import { Vector3 } from "three";

import { FOLLOWED_FROM } from "./pose-positions.ts";
import type { PosePositions } from "./pose-positions.ts";

export interface SmoothingOptions {
  readonly stillCutoffHertz: number;
  readonly speedCoefficient: number;
  readonly speedCutoffHertz: number;
}

export const STEADY: SmoothingOptions = {
  stillCutoffHertz: 1,
  speedCoefficient: 12,
  speedCutoffHertz: 3,
};

export interface Smoothing {
  readonly steady: (positions: PosePositions, capturedAt: number) => void;
}

interface SteadyPoint {
  readonly seen: Vector3;
  readonly steady: Vector3;
  readonly velocity: Vector3;
}

const MILLIS_PER_SECOND = 1000;

const GAP_SECONDS = 1;

const FULL_TURN = Math.PI * 2;

const weightOf = (cutoffHertz: number, seconds: number) => {
  const reach = FULL_TURN * cutoffHertz * seconds;

  return reach / (reach + 1);
};

export const smoothing = (options: SmoothingOptions): Smoothing => {
  const points = BODY_POINTS.map((point) => ({
    point,
    seen: new Vector3(),
    steady: new Vector3(),
    velocity: new Vector3(),
  }));

  const moved = new Vector3();
  let steadiedAt = Number.NaN;

  const restart = (positions: PosePositions) => {
    for (const { point, seen, steady, velocity } of points) {
      seen.copy(positions.at[point]);
      steady.copy(positions.at[point]);
      velocity.set(0, 0, 0);
    }
  };

  const advance = (state: SteadyPoint, position: Vector3, visible: boolean, seconds: number) => {
    moved.subVectors(position, state.seen).divideScalar(seconds);
    state.velocity.lerp(moved, weightOf(options.speedCutoffHertz, seconds));
    state.seen.copy(position);

    const cutoff =
      options.stillCutoffHertz + (visible ? options.speedCoefficient * state.velocity.length() : 0);

    position.copy(state.steady.lerp(position, weightOf(cutoff, seconds)));
  };

  return {
    steady: (positions, capturedAt) => {
      const seconds = (capturedAt - steadiedAt) / MILLIS_PER_SECOND;

      if (seconds === 0) {
        for (const { point, steady } of points) positions.at[point].copy(steady);

        return;
      }

      steadiedAt = capturedAt;

      if (!(seconds > 0 && seconds <= GAP_SECONDS)) {
        restart(positions);

        return;
      }

      for (const state of points) {
        advance(
          state,
          positions.at[state.point],
          positions.visibility[state.point] >= FOLLOWED_FROM,
          seconds,
        );
      }
    },
  };
};
