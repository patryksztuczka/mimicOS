import { Schema } from "effect";

import { Pose } from "./pose.ts";

export const TrackedFrame = Schema.Struct({
  capturedAt: Schema.Finite,
  trackingMillis: Schema.Finite,
  skippedFrames: Schema.Natural,
  pose: Schema.Option(Pose),
});

export type TrackedFrame = typeof TrackedFrame.Type;
