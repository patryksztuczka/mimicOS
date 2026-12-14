import { assert, describe, it } from "@effect/vitest";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Duration, Option } from "effect";

import { summarizeFrames } from "./frame-statistics.ts";

const WINDOW = Duration.millis(500);

const frame = (capturedAt: number, trackingMillis: number, skippedFrames = 0): TrackedFrame => ({
  capturedAt,
  trackingMillis,
  skippedFrames,
  pose: Option.none(),
});

describe("summarizeFrames", () => {
  it("reads the frame rate from the frames' own capture times", () => {
    const frames = Array.from({ length: 16 }, (_, index) => frame(index * 40, 10));

    assert.strictEqual(summarizeFrames(frames, WINDOW, 0).framesPerSecond, 25);
  });

  it("counts a single frame against the window", () => {
    assert.strictEqual(summarizeFrames([frame(120, 10)], WINDOW, 0).framesPerSecond, 2);
  });

  it("averages the tracking time", () => {
    const frames = [frame(0, 8), frame(33, 12), frame(66, 16)];

    assert.strictEqual(summarizeFrames(frames, WINDOW, 0).trackingMillis, 12);
  });

  it("adds the frames skipped in this window to the ones skipped before", () => {
    const frames = [frame(0, 30), frame(100, 30, 2), frame(166, 30, 1)];

    assert.strictEqual(summarizeFrames(frames, WINDOW, 4).skippedFrames, 7);
  });

  it("reports nothing tracked for an empty window and keeps the skipped count", () => {
    assert.deepStrictEqual(summarizeFrames([], WINDOW, 4), {
      framesPerSecond: 0,
      trackingMillis: 0,
      skippedFrames: 4,
    });
  });
});
