import { PoseLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import {
  CameraUnavailableError,
  PoseDetectionError,
  PoseDetectorLoadError,
  PoseSource,
} from "@mimic-os/client-runtime/capture";
import type { CaptureError } from "@mimic-os/client-runtime/capture";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import {
  Cause,
  Clock,
  Duration,
  Effect,
  Layer,
  Option,
  Queue,
  Result,
  Scope,
  Stream,
} from "effect";

import { cameraFailure } from "./camera-failure.ts";
import { poseFromResult } from "./mediapipe-pose.ts";
import { skippedBetween } from "./skipped-frames.ts";

export interface MediapipeOptions {
  readonly modelUrl: URL;
}

const IDEAL_VIDEO: MediaTrackConstraints = {
  width: { ideal: 1280 },
  height: { ideal: 720 },
};

const NANOS_PER_MILLI = 1_000_000;

const MILLIS_PER_SECOND = 1000;

const loadLandmarker = (modelUrl: URL) =>
  Effect.acquireRelease(
    Effect.tryPromise({
      try: () =>
        PoseLandmarker.createFromOptions(
          { wasmLoaderPath, wasmBinaryPath },
          {
            baseOptions: { modelAssetPath: modelUrl.href, delegate: "GPU" },
            runningMode: "VIDEO",
            numPoses: 1,
          },
        ),
      catch: (cause) => new PoseDetectorLoadError({ asset: modelUrl.href, cause }),
    }),
    (landmarker) => Effect.sync(() => landmarker.close()),
  );

const openCamera = Effect.acquireRelease(
  Effect.tryPromise({
    try: () => navigator.mediaDevices.getUserMedia({ video: IDEAL_VIDEO, audio: false }),
    catch: cameraFailure,
  }),
  (camera) =>
    Effect.sync(() => {
      for (const track of camera.getTracks()) track.stop();
    }),
);

const playing = (camera: MediaStream) =>
  Effect.gen(function* () {
    const video = yield* Effect.acquireRelease(
      Effect.sync(() => {
        const element = document.createElement("video");

        element.muted = true;
        element.playsInline = true;
        element.srcObject = camera;

        return element;
      }),
      (element) =>
        Effect.sync(() => {
          element.pause();
          element.srcObject = null;
        }),
    );

    yield* Effect.tryPromise({
      try: () => video.play(),
      catch: (cause) => new CameraUnavailableError({ cause }),
    });

    return video;
  });

const millisOf = (nanos: bigint) => Number(nanos) / NANOS_PER_MILLI;

const track = (landmarker: PoseLandmarker, video: HTMLVideoElement, startedNanos: bigint) =>
  Result.try({
    try: () => landmarker.detectForVideo(video, millisOf(startedNanos)),
    catch: (cause) => new PoseDetectionError({ cause }),
  });

const trackedFrames = (
  video: HTMLVideoElement,
  camera: MediaStream,
  landmarker: PoseLandmarker,
  clock: Clock.Clock,
) =>
  Stream.callback<TrackedFrame, CaptureError>(
    (queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          let presented = Option.none<number>();
          let request = 0;

          const onFrame: VideoFrameRequestCallback = (_now, metadata) => {
            const started = clock.monotonicTimeNanosUnsafe();
            const detection = track(landmarker, video, started);

            if (Result.isFailure(detection)) {
              Queue.failCauseUnsafe(queue, Cause.fail(detection.failure));

              return;
            }

            Queue.offerUnsafe(queue, {
              capturedAt: metadata.mediaTime * MILLIS_PER_SECOND,
              trackingMillis: millisOf(clock.monotonicTimeNanosUnsafe() - started),
              skippedFrames: skippedBetween(presented, metadata.presentedFrames),
              pose: poseFromResult(detection.success),
            });
            presented = Option.some(metadata.presentedFrames);
            request = video.requestVideoFrameCallback(onFrame);
          };

          const onEnded = () =>
            Queue.failCauseUnsafe(
              queue,
              Cause.fail(
                new CameraUnavailableError({ cause: "The camera stopped sending frames." }),
              ),
            );

          for (const source of camera.getVideoTracks()) source.addEventListener("ended", onEnded);

          request = video.requestVideoFrameCallback(onFrame);

          return () => {
            video.cancelVideoFrameCallback(request);

            for (const source of camera.getVideoTracks()) {
              source.removeEventListener("ended", onEnded);
            }
          };
        }),
        (stop) => Effect.sync(stop),
      ),
    { bufferSize: 1, strategy: "sliding" },
  );

const make = (options: MediapipeOptions) =>
  Effect.gen(function* () {
    const clock = yield* Clock.Clock;
    const scope = yield* Effect.scope;

    const [landmarker, forgetLandmarker] = yield* Effect.cachedInvalidateWithTTL(
      loadLandmarker(options.modelUrl).pipe(Scope.provide(scope)),
      Duration.infinity,
    );

    const open = Effect.gen(function* () {
      const detector = yield* landmarker.pipe(Effect.tapError(() => forgetLandmarker));
      const camera = yield* openCamera;
      const video = yield* playing(camera);

      yield* Effect.fromResult(track(detector, video, clock.monotonicTimeNanosUnsafe()));

      return { preview: camera, frames: trackedFrames(video, camera, detector, clock) };
    });

    return PoseSource.of({ open });
  });

export const MediapipePoseSource = {
  layer: (options: MediapipeOptions): Layer.Layer<PoseSource> =>
    Layer.effect(PoseSource, make(options)),
};
