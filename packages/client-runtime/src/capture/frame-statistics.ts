import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Duration } from "effect";

export interface FrameStatistics {
  readonly framesPerSecond: number;
  readonly trackingMillis: number;
  readonly skippedFrames: number;
}

const MILLIS_PER_SECOND = 1000;

const sum = (values: ReadonlyArray<number>) => values.reduce((total, value) => total + value, 0);

const framesPerSecond = (frames: ReadonlyArray<TrackedFrame>, window: Duration.Duration) => {
  const first = frames.at(0);
  const last = frames.at(-1);
  const span = first === undefined || last === undefined ? 0 : last.capturedAt - first.capturedAt;

  return span > 0
    ? ((frames.length - 1) * MILLIS_PER_SECOND) / span
    : frames.length / Duration.toSeconds(window);
};

export const summarizeFrames = (
  frames: ReadonlyArray<TrackedFrame>,
  window: Duration.Duration,
  skippedBefore: number,
): FrameStatistics => ({
  framesPerSecond: framesPerSecond(frames, window),
  trackingMillis:
    frames.length === 0 ? 0 : sum(frames.map((frame) => frame.trackingMillis)) / frames.length,
  skippedFrames: skippedBefore + sum(frames.map((frame) => frame.skippedFrames)),
});
