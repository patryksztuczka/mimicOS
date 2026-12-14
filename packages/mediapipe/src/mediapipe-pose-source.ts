import { PoseLandmarker } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import {
  CameraListError,
  CameraUnavailableError,
  pictureTurn,
  PoseDetectionError,
  PoseDetectorLoadError,
  PoseSource,
} from "@mimic-os/client-runtime/capture";
import type { CaptureError, PictureTurn } from "@mimic-os/client-runtime/capture";
import type { CameraId } from "@mimic-os/domain/capture/camera";
import type { CaptureSettings } from "@mimic-os/domain/capture/capture-settings";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import {
  Cause,
  Clock,
  Duration,
  Effect,
  Layer,
  Option,
  PubSub,
  Queue,
  Result,
  Scope,
  Stream,
} from "effect";

import { cameraConstraints } from "./camera-constraints.ts";
import { cameraFailure } from "./camera-failure.ts";
import { camerasAmong } from "./listed-cameras.ts";
import { poseFromResult } from "./mediapipe-pose.ts";
import { skippedBetween } from "./skipped-frames.ts";

export interface MediapipeOptions {
  readonly modelUrl: URL;
}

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

const openCamera = (chosen: Option.Option<CameraId>) =>
  Effect.acquireRelease(
    Effect.tryPromise({
      try: () => navigator.mediaDevices.getUserMedia(cameraConstraints(chosen)),
      catch: cameraFailure,
    }),
    (camera) =>
      Effect.sync(() => {
        for (const track of camera.getTracks()) track.stop();
      }),
  );

const listCameras = Effect.tryPromise({
  try: () => navigator.mediaDevices.enumerateDevices(),
  catch: (cause) => new CameraListError({ cause }),
}).pipe(Effect.map(camerasAmong));

const camerasFollowing = (sessionOpened: PubSub.PubSub<void>) =>
  Stream.unwrap(
    Effect.map(listCameras, (listed) =>
      Stream.concat(
        Stream.make(listed),
        Stream.merge(
          Stream.fromPubSub(sessionOpened),
          Stream.fromEventListener(navigator.mediaDevices, "devicechange"),
        ).pipe(Stream.mapEffect(() => listCameras)),
      ),
    ),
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
  turn: PictureTurn,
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
              pose: poseFromResult(detection.success, turn),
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

    const sessionOpened = yield* Effect.acquireRelease(PubSub.sliding<void>(1), PubSub.shutdown);

    const open = (settings: CaptureSettings) =>
      Effect.gen(function* () {
        const detector = yield* landmarker.pipe(Effect.tapError(() => forgetLandmarker));
        const camera = yield* openCamera(settings.camera);

        yield* PubSub.publish(sessionOpened, undefined);

        const video = yield* playing(camera);
        const turn = pictureTurn(settings.rotation);

        yield* Effect.fromResult(track(detector, video, clock.monotonicTimeNanosUnsafe()));

        return {
          preview: camera,
          rotation: settings.rotation,
          picture: turn.size({ width: video.videoWidth, height: video.videoHeight }),
          frames: trackedFrames(video, camera, detector, clock, turn),
        };
      });

    return PoseSource.of({ cameras: camerasFollowing(sessionOpened), open });
  });

export const MediapipePoseSource = {
  layer: (options: MediapipeOptions): Layer.Layer<PoseSource> =>
    Layer.effect(PoseSource, make(options)),
};
