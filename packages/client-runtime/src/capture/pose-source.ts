import type { Camera } from "@mimic-os/domain/capture/camera";
import type { CaptureSettings } from "@mimic-os/domain/capture/capture-settings";
import type { PictureSize } from "@mimic-os/domain/capture/picture-size";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Context } from "effect";
import type { Effect, Scope, Stream } from "effect";

import type { CameraListError, CaptureError } from "./capture.errors.ts";

export interface CaptureSession {
  readonly preview: MediaStream;
  readonly rotation: Rotation;
  readonly picture: PictureSize;
  readonly frames: Stream.Stream<TrackedFrame, CaptureError>;
}

export interface PoseSourceApi {
  readonly cameras: Stream.Stream<ReadonlyArray<Camera>, CameraListError>;
  readonly open: (
    settings: CaptureSettings,
  ) => Effect.Effect<CaptureSession, CaptureError, Scope.Scope>;
}

export class PoseSource extends Context.Service<PoseSource, PoseSourceApi>()(
  "mimic-os/client-runtime/capture/PoseSource",
) {}
