import type { Camera } from "@mimic-os/domain/capture/camera";
import type { CaptureSettings } from "@mimic-os/domain/capture/capture-settings";
import type { PictureSize } from "@mimic-os/domain/capture/picture-size";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Duration, Effect, Option, Stream } from "effect";
import type { Cause } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";

import { clientRuntime } from "../atom-runtime/index.ts";
import type { CameraListError, CaptureError } from "./capture.errors.ts";
import { summarizeFrames } from "./frame-statistics.ts";
import type { FrameStatistics } from "./frame-statistics.ts";
import { PoseSource } from "./pose-source.ts";

export interface Capture {
  readonly preview: MediaStream;
  readonly rotation: Rotation;
  readonly picture: PictureSize;
  readonly statistics: Option.Option<FrameStatistics>;
}

const STATISTICS_WINDOW = Duration.millis(500);

const STATISTICS_MAX_FRAMES = 120;

const frame = Atom.make<Option.Option<TrackedFrame>>(Option.none());

export const latestFrame: Atom.Atom<Option.Option<TrackedFrame>> = frame;

export const captureSettings: Atom.Writable<CaptureSettings> = Atom.make<CaptureSettings>({
  camera: Option.none(),
  rotation: 0,
}).pipe(Atom.keepAlive);

export const cameras: Atom.Atom<
  AsyncResult.AsyncResult<ReadonlyArray<Camera>, CameraListError | Cause.NoSuchElementError>
> = clientRuntime.atom(Stream.unwrap(PoseSource.useSync((source) => source.cameras)));

const runSession = (settings: CaptureSettings, get: Atom.FnContext) =>
  Effect.gen(function* () {
    const source = yield* PoseSource;
    const session = yield* source.open(settings);
    const registry = get.registry;

    const show = (statistics: Option.Option<FrameStatistics>) =>
      Effect.sync(() => {
        const running: Capture = {
          preview: session.preview,
          rotation: session.rotation,
          picture: session.picture,
          statistics,
        };

        get.setSelf<AsyncResult.AsyncResult<Capture, CaptureError>>(
          AsyncResult.success(running, { waiting: true }),
        );

        return running;
      });

    const opened = yield* show(Option.none());

    const last = yield* session.frames.pipe(
      Stream.tap((tracked) => Effect.sync(() => registry.set(frame, Option.some(tracked)))),
      Stream.groupedWithin(STATISTICS_MAX_FRAMES, STATISTICS_WINDOW),
      Stream.mapAccum(
        () => 0,
        (skippedBefore, frames) => {
          const statistics = summarizeFrames(frames, STATISTICS_WINDOW, skippedBefore);

          return [statistics.skippedFrames, [statistics]];
        },
      ),
      Stream.mapEffect((statistics) => show(Option.some(statistics))),
      Stream.runLast,
      Effect.ensuring(Effect.sync(() => registry.set(frame, Option.none()))),
    );

    return Option.getOrElse(last, () => opened);
  }).pipe(Effect.scoped);

export const capture: Atom.AtomResultFn<void, Capture, CaptureError> = clientRuntime.fn<void>()(
  (_, get) =>
    get.stream(captureSettings).pipe(
      Stream.switchMap((settings) => Stream.fromEffect(runSession(settings, get))),
      Stream.runHead,
      Effect.flatMap(Effect.fromOption),
      Effect.catchTag("NoSuchElementError", (error) => Effect.die(error)),
    ),
);
