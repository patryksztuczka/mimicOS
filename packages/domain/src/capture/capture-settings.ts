import { Schema } from "effect";

import { CameraId } from "./camera.ts";
import { Rotation } from "./rotation.ts";

export const CaptureSettings = Schema.Struct({
  camera: Schema.Option(CameraId),
  rotation: Rotation,
});

export type CaptureSettings = typeof CaptureSettings.Type;
