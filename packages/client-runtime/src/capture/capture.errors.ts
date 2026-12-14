import { Schema } from "effect";

export class CameraAccessDeniedError extends Schema.TaggedError<
  CameraAccessDeniedError,
  { readonly brand: unique symbol }
>()("CameraAccessDeniedError", {}) {}

export class CameraNotFoundError extends Schema.TaggedError<
  CameraNotFoundError,
  { readonly brand: unique symbol }
>()("CameraNotFoundError", {}) {}

export class CameraUnavailableError extends Schema.TaggedError<
  CameraUnavailableError,
  { readonly brand: unique symbol }
>()("CameraUnavailableError", { cause: Schema.Defect() }) {}

export class CameraListError extends Schema.TaggedError<
  CameraListError,
  { readonly brand: unique symbol }
>()("CameraListError", { cause: Schema.Defect() }) {}

export class PoseDetectorLoadError extends Schema.TaggedError<
  PoseDetectorLoadError,
  { readonly brand: unique symbol }
>()("PoseDetectorLoadError", { asset: Schema.String, cause: Schema.Defect() }) {}

export class PoseDetectionError extends Schema.TaggedError<
  PoseDetectionError,
  { readonly brand: unique symbol }
>()("PoseDetectionError", { cause: Schema.Defect() }) {}

export type CaptureError =
  | CameraAccessDeniedError
  | CameraNotFoundError
  | CameraUnavailableError
  | PoseDetectorLoadError
  | PoseDetectionError;
