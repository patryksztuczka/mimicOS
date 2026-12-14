import { assert, describe, it } from "@effect/vitest";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Deferred, Effect, Layer, Option, Stream } from "effect";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";

import { clientLayer } from "../atom-runtime/index.ts";
import { CharacterRenderer } from "../character/index.ts";
import { capture, latestFrame } from "./capture.atoms.ts";
import type { Capture } from "./capture.atoms.ts";
import { CameraAccessDeniedError, PoseDetectionError } from "./capture.errors.ts";
import { PoseSource } from "./pose-source.ts";
import type { PoseSourceApi } from "./pose-source.ts";

// SAFETY: the atoms hand the preview through untouched, and Node has no MediaStream to construct
const preview = {} as MediaStream;

const frame = (capturedAt: number, skippedFrames = 0): TrackedFrame => ({
  capturedAt,
  trackingMillis: 10,
  skippedFrames,
  pose: Option.none(),
});

const registryWith = (open: PoseSourceApi["open"]) =>
  Effect.acquireRelease(
    Effect.sync(() =>
      AtomRegistry.make({
        initialValues: [
          Atom.initialValue(
            clientLayer,
            Layer.mergeAll(
              Layer.succeed(PoseSource, PoseSource.of({ open })),
              Layer.mock(CharacterRenderer, {}),
            ),
          ),
        ],
      }),
    ),
    (registry) => Effect.sync(() => registry.dispose()),
  );

const sessionOf = (frames: Stream.Stream<TrackedFrame, PoseDetectionError>) =>
  Effect.succeed({ preview, frames });

const closing = (
  closed: Deferred.Deferred<void>,
  frames: Stream.Stream<TrackedFrame, PoseDetectionError>,
) => Effect.acquireRelease(sessionOf(frames), () => Deferred.succeed(closed, undefined));

const ended = (registry: AtomRegistry.AtomRegistry) =>
  AtomRegistry.getResult(registry, capture, { suspendOnWaiting: true });

describe("capture", () => {
  it.effect("publishes every tracked frame in order and clears it when the session ends", () =>
    Effect.gen(function* () {
      const frames = [frame(0), frame(40), frame(80)];
      const registry = yield* registryWith(sessionOf(Stream.fromIterable(frames)));
      const seen: Array<Option.Option<TrackedFrame>> = [];

      registry.subscribe(latestFrame, (latest) => seen.push(latest));
      registry.mount(capture);
      registry.set(capture, undefined);

      yield* ended(registry);

      assert.deepStrictEqual(seen, [
        ...frames.map((tracked) => Option.some(tracked)),
        Option.none(),
      ]);
    }),
  );

  it.effect("runs without statistics until the first window of frames closes", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(sessionOf(Stream.never));

      registry.mount(capture);
      registry.set(capture, undefined);

      const running = yield* AtomRegistry.getResult(registry, capture);

      assert.strictEqual(running.preview, preview);
      assert.isTrue(Option.isNone(running.statistics));
    }),
  );

  it.effect("summarizes each window of frames and adds up the skipped ones", () =>
    Effect.gen(function* () {
      const frames = Array.from({ length: 240 }, (_, index) =>
        frame(index * 40, index % 60 === 59 ? 3 : 0),
      );

      const registry = yield* registryWith(sessionOf(Stream.fromIterable(frames)));
      const whileRunning: Array<Capture> = [];

      registry.subscribe(capture, (result) => {
        if (AsyncResult.isSuccess(result) && result.waiting) whileRunning.push(result.value);
      });
      registry.set(capture, undefined);

      const last = yield* ended(registry);

      assert.deepStrictEqual(
        whileRunning.map((running) => running.statistics),
        [
          Option.none(),
          Option.some({ framesPerSecond: 25, trackingMillis: 10, skippedFrames: 6 }),
          Option.some({ framesPerSecond: 25, trackingMillis: 10, skippedFrames: 12 }),
        ],
      );
      assert.deepStrictEqual(last.statistics, whileRunning.at(-1)?.statistics);
    }),
  );

  it.effect("closes the session and clears the latest frame when it is reset", () =>
    Effect.gen(function* () {
      const closed = yield* Deferred.make<void>();
      const first = frame(0);

      const registry = yield* registryWith(
        closing(closed, Stream.concat(Stream.make(first), Stream.never)),
      );

      registry.mount(latestFrame);
      registry.mount(capture);
      registry.set(capture, undefined);

      yield* AtomRegistry.getResult(registry, capture);

      assert.deepStrictEqual(registry.get(latestFrame), Option.some(first));

      registry.set(capture, Atom.Reset);

      yield* Deferred.await(closed);

      assert.isTrue(AsyncResult.isInitial(registry.get(capture)));
      assert.isFalse(registry.get(capture).waiting);
      assert.isTrue(Option.isNone(registry.get(latestFrame)));
    }),
  );

  it.effect("opens a new session after a reset", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(sessionOf(Stream.never));

      registry.mount(capture);
      registry.set(capture, undefined);
      yield* AtomRegistry.getResult(registry, capture);
      registry.set(capture, Atom.Reset);
      registry.set(capture, undefined);

      const running = yield* AtomRegistry.getResult(registry, capture);

      assert.strictEqual(running.preview, preview);
    }),
  );

  it.effect("fails with the source's error when the session does not open", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(Effect.fail(new CameraAccessDeniedError({})));

      registry.mount(capture);
      registry.set(capture, undefined);

      const error = yield* AtomRegistry.getResult(registry, capture).pipe(Effect.flip);

      assert.strictEqual(error._tag, "CameraAccessDeniedError");
    }),
  );

  it.effect("fails with the tracking error mid-run and closes the session", () =>
    Effect.gen(function* () {
      const closed = yield* Deferred.make<void>();

      const registry = yield* registryWith(
        closing(
          closed,
          Stream.concat(
            Stream.make(frame(0)),
            Stream.fail(new PoseDetectionError({ cause: "lost the WebGL context" })),
          ),
        ),
      );

      registry.mount(capture);
      registry.set(capture, undefined);

      const error = yield* ended(registry).pipe(Effect.flip);

      yield* Deferred.await(closed);

      assert.strictEqual(error._tag, "PoseDetectionError");
      assert.isTrue(Option.isNone(registry.get(latestFrame)));
    }),
  );
});
