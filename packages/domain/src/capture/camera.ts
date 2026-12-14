import { Schema } from "effect";

export const CameraId = Schema.NonEmptyString.pipe(Schema.brand("CameraId"));

export type CameraId = typeof CameraId.Type;

export const Camera = Schema.Struct({
  id: CameraId,
  name: Schema.Option(Schema.NonEmptyString),
});

export type Camera = typeof Camera.Type;
