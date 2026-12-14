import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Duration, Effect, Option, Stream } from "effect";
import { AsyncResult, Atom } from "effect/reactivity";

import { clientRuntime } from "../atom-runtime/index.ts";
import type { CaptureError } from "./capture.errors.ts";
import { summarizeFrames } from "./frame-statistics.ts";
import type { FrameStatistics } from "./frame-statistics.ts";
import { PoseSource } from "./pose-source.ts";

export interface Capture {
  readonly preview: MediaStream;
  readonly statistics: Option.Option<FrameStatistics>;
}

const STATISTICS_WINDOW = Duration.millis(500);

const STATISTICS_MAX_FRAMES = 120;

const frame = Atom.make<Option.Option<TrackedFrame>>(Option.none());

export const latestFrame: Atom.Atom<Option.Option<TrackedFrame>> = frame;

export const capture: Atom.AtomResultFn<void, Capture, CaptureError> = clientRuntime.fn<void>()(
  (_, get) =>
    Effect.gen(function* () {
      const source = yield* PoseSource;
      const session = yield* source.open;
      const registry = get.registry;

      const show = (statistics: Option.Option<FrameStatistics>) =>
        Effect.sync(() => {
          const running: Capture = { preview: session.preview, statistics };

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
    }).pipe(Effect.scoped),
);
