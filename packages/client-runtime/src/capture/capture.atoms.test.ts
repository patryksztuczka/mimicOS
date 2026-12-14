import { assert, describe, it } from "@effect/vitest";
import { CameraId } from "@mimic-os/domain/capture/camera";
import type { Camera } from "@mimic-os/domain/capture/camera";
import type { CaptureSettings } from "@mimic-os/domain/capture/capture-settings";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Deferred, Effect, Layer, Option, Queue, Stream } from "effect";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";

import { clientLayer } from "../atom-runtime/index.ts";
import { CharacterRenderer } from "../character/index.ts";
import { cameras, capture, captureSettings, latestFrame } from "./capture.atoms.ts";
import type { Capture } from "./capture.atoms.ts";
import { CameraAccessDeniedError, CameraListError, PoseDetectionError } from "./capture.errors.ts";
import { pictureTurn } from "./picture-turn.ts";
import { PoseSource } from "./pose-source.ts";
import type { CaptureSession, PoseSourceApi } from "./pose-source.ts";

type Session = ReturnType<PoseSourceApi["open"]>;

// SAFETY: the atoms hand the preview through untouched, and Node has no MediaStream to construct
const preview = {} as MediaStream;

const CAMERA_PICTURE = { width: 1280, height: 720 };

const builtIn: Camera = { id: CameraId.make("built-in"), name: Option.some("FaceTime HD Camera") };

const phone: Camera = { id: CameraId.make("phone"), name: Option.some("iPhone Camera") };

const frame = (capturedAt: number, skippedFrames = 0): TrackedFrame => ({
  capturedAt,
  trackingMillis: 10,
  skippedFrames,
  pose: Option.none(),
});

const registryOf = (source: PoseSourceApi) =>
  Effect.acquireRelease(
    Effect.sync(() =>
      AtomRegistry.make({
        initialValues: [
          Atom.initialValue(
            clientLayer,
            Layer.mergeAll(
              Layer.succeed(PoseSource, PoseSource.of(source)),
              Layer.mock(CharacterRenderer, {}),
            ),
          ),
        ],
      }),
    ),
    (registry) => Effect.sync(() => registry.dispose()),
  );

const registryWith = (session: Session) =>
  registryOf({ cameras: Stream.never, open: () => session });

const turnedBy = (
  rotation: Rotation,
  frames: Stream.Stream<TrackedFrame, PoseDetectionError>,
): CaptureSession => ({
  preview,
  rotation,
  picture: pictureTurn(rotation).size(CAMERA_PICTURE),
  frames,
});

const sessionOf = (frames: Stream.Stream<TrackedFrame, PoseDetectionError>): Session =>
  Effect.succeed(turnedBy(0, frames));

const closing = (
  closed: Deferred.Deferred<void>,
  frames: Stream.Stream<TrackedFrame, PoseDetectionError>,
): Session => Effect.acquireRelease(sessionOf(frames), () => Deferred.succeed(closed, undefined));

const eventually = <A, E>(
  registry: AtomRegistry.AtomRegistry,
  atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
  holds: (value: A) => boolean,
) =>
  AtomRegistry.toStream(registry, atom).pipe(
    Stream.filter((result) => AsyncResult.isSuccess(result) && holds(result.value)),
    Stream.runHead,
    Effect.andThen(AtomRegistry.getResult(registry, atom)),
  );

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

      const published = yield* AtomRegistry.toStream(registry, latestFrame).pipe(
        Stream.filter(Option.isSome),
        Stream.runHead,
      );

      assert.deepStrictEqual(Option.flatten(published), Option.some(first));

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

  it.effect("opens the session on the chosen Camera with the chosen Rotation", () =>
    Effect.gen(function* () {
      const opened = yield* Queue.unbounded<CaptureSettings>();
      const chosen: CaptureSettings = { camera: Option.some(phone.id), rotation: 270 };

      const registry = yield* registryOf({
        cameras: Stream.never,
        open: (settings) =>
          Queue.offer(opened, settings).pipe(Effect.as(turnedBy(settings.rotation, Stream.never))),
      });

      registry.set(captureSettings, chosen);
      registry.mount(capture);
      registry.set(capture, undefined);

      const running = yield* AtomRegistry.getResult(registry, capture);

      assert.deepStrictEqual(yield* Queue.take(opened), chosen);
      assert.strictEqual(running.rotation, 270);
      assert.deepStrictEqual(running.picture, { width: 720, height: 1280 });
    }),
  );

  it.effect("closes the session and opens one with the new settings when they change mid-run", () =>
    Effect.gen(function* () {
      const closed = yield* Queue.unbounded<CaptureSettings>();
      const before: CaptureSettings = { camera: Option.none(), rotation: 0 };
      const after: CaptureSettings = { camera: Option.some(phone.id), rotation: 90 };

      const registry = yield* registryOf({
        cameras: Stream.never,
        open: (settings) =>
          Effect.acquireRelease(Effect.succeed(turnedBy(settings.rotation, Stream.never)), () =>
            Queue.offer(closed, settings),
          ),
      });

      registry.mount(capture);
      registry.set(capture, undefined);
      yield* AtomRegistry.getResult(registry, capture);
      registry.set(captureSettings, after);

      assert.deepStrictEqual(yield* Queue.take(closed), before);

      const running = yield* eventually(registry, capture, (now) => now.rotation === 90);

      assert.deepStrictEqual(running.picture, { width: 720, height: 1280 });
    }),
  );

  it.effect("stays stopped when the settings change before it starts and after it stops", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(sessionOf(Stream.never));

      registry.mount(capture);
      registry.set(captureSettings, { camera: Option.none(), rotation: 90 });

      assert.isTrue(AsyncResult.isInitial(registry.get(capture)));
      assert.isFalse(registry.get(capture).waiting);

      registry.set(capture, undefined);
      yield* AtomRegistry.getResult(registry, capture);
      registry.set(capture, Atom.Reset);
      registry.set(captureSettings, { camera: Option.none(), rotation: 180 });

      assert.isTrue(AsyncResult.isInitial(registry.get(capture)));
      assert.isFalse(registry.get(capture).waiting);
    }),
  );
});

describe("captureSettings", () => {
  it.effect("starts on the Camera the system picks, with the picture as it comes", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(Effect.never);

      assert.deepStrictEqual(registry.get(captureSettings), {
        camera: Option.none(),
        rotation: 0,
      });
    }),
  );
});

describe("cameras", () => {
  it.effect("lists the Cameras the source offers and follows the list when it changes", () =>
    Effect.gen(function* () {
      const offered = yield* Queue.unbounded<ReadonlyArray<Camera>>();

      const registry = yield* registryOf({
        cameras: Stream.fromQueue(offered),
        open: () => Effect.never,
      });

      registry.mount(cameras);
      yield* Queue.offer(offered, [builtIn]);

      assert.deepStrictEqual(yield* AtomRegistry.getResult(registry, cameras), [builtIn]);

      yield* Queue.offer(offered, [builtIn, phone]);

      assert.deepStrictEqual(
        yield* eventually(registry, cameras, (listed) => listed.length === 2),
        [builtIn, phone],
      );
    }),
  );

  it.effect("fails with the source's error when the Cameras cannot be listed", () =>
    Effect.gen(function* () {
      const registry = yield* registryOf({
        cameras: Stream.fail(new CameraListError({ cause: "no mediaDevices" })),
        open: () => Effect.never,
      });

      registry.mount(cameras);

      const error = yield* AtomRegistry.getResult(registry, cameras).pipe(Effect.flip);

      assert.strictEqual(error._tag, "CameraListError");
    }),
  );
});
