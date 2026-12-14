import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Context } from "effect";
import type { Effect, Scope, Stream } from "effect";

import type { CaptureError } from "./capture.errors.ts";

export interface CaptureSession {
  readonly preview: MediaStream;
  readonly frames: Stream.Stream<TrackedFrame, CaptureError>;
}

export interface PoseSourceApi {
  readonly open: Effect.Effect<CaptureSession, CaptureError, Scope.Scope>;
}

export class PoseSource extends Context.Service<PoseSource, PoseSourceApi>()(
  "mimic-os/client-runtime/capture/PoseSource",
) {}
