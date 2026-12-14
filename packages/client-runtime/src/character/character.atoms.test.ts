import { assert, describe, it } from "@effect/vitest";
import type { Pose } from "@mimic-os/domain/capture/pose";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { Deferred, Effect, Layer, Option, Queue, Stream } from "effect";
import { AsyncResult, Atom, AtomRegistry } from "effect/reactivity";

import { clientLayer } from "../atom-runtime/index.ts";
import { capture, PoseSource } from "../capture/index.ts";
import type { PoseSourceApi } from "../capture/index.ts";
import { CharacterRenderer } from "./character-renderer.ts";
import type { CharacterRendererApi, ShownCharacter } from "./character-renderer.ts";
import { character } from "./character.atoms.ts";
import { CharacterModelLoadError } from "./character.errors.ts";

type Session = ReturnType<PoseSourceApi["open"]>;

interface Followed {
  readonly pose: Pose;
  readonly capturedAt: number;
}

// SAFETY: the atom hands the canvas through untouched, and Node has no canvas to construct
const canvas = {} as HTMLCanvasElement;

// SAFETY: the atom hands the preview through untouched, and Node has no MediaStream to construct
const preview = {} as MediaStream;

// SAFETY: the atom hands a pose through untouched, so the tests only tell one pose from another
const somePose = (): Pose => ({ landmarks: {} }) as Pose;

const frame = (capturedAt: number, pose: Option.Option<Pose>): TrackedFrame => ({
  capturedAt,
  trackingMillis: 10,
  skippedFrames: 0,
  pose,
});

const sessionOf = (frames: ReadonlyArray<TrackedFrame>): Session =>
  Effect.succeed({
    preview,
    rotation: 0,
    picture: { width: 640, height: 480 },
    frames: Stream.fromIterable(frames),
  });

const noCamera: Session = Effect.never;

const registryWith = (session: Session, show: CharacterRendererApi["show"]) =>
  Effect.acquireRelease(
    Effect.sync(() =>
      AtomRegistry.make({
        initialValues: [
          Atom.initialValue(
            clientLayer,
            Layer.mergeAll(
              Layer.succeed(
                PoseSource,
                PoseSource.of({ cameras: Stream.never, open: () => session }),
              ),
              Layer.succeed(CharacterRenderer, CharacterRenderer.of({ show })),
            ),
          ),
        ],
      }),
    ),
    (registry) => Effect.sync(() => registry.dispose()),
  );

const recording = (followed: Queue.Queue<Followed>): ShownCharacter => ({
  follow: (pose, capturedAt) => Queue.offer(followed, { pose, capturedAt }),
});

const still: ShownCharacter = { follow: () => Effect.void };

const showOn = (registry: AtomRegistry.AtomRegistry) => {
  registry.mount(character);
  registry.set(character, canvas);

  return AtomRegistry.getResult(registry, character);
};

const captureOnce = (registry: AtomRegistry.AtomRegistry) => {
  registry.mount(capture);
  registry.set(capture, undefined);

  return AtomRegistry.getResult(registry, capture, { suspendOnWaiting: true });
};

describe("character", () => {
  it.effect("gives the renderer every tracked pose in order, with its capture time", () =>
    Effect.gen(function* () {
      const followed = yield* Queue.unbounded<Followed>();
      const poses = [somePose(), somePose(), somePose()];

      const registry = yield* registryWith(
        sessionOf(poses.map((pose, index) => frame(index * 40, Option.some(pose)))),
        () => Effect.succeed(recording(followed)),
      );

      yield* showOn(registry);
      yield* captureOnce(registry);

      const given = yield* Queue.take(followed).pipe(Effect.replicateEffect(poses.length));

      assert.deepStrictEqual(
        given.map((each) => each.capturedAt),
        [0, 40, 80],
      );
      assert.isTrue(given.every((each, index) => each.pose === poses[index]));
    }),
  );

  it.effect("gives the renderer nothing for a frame with nobody in it, or once capture ends", () =>
    Effect.gen(function* () {
      const followed = yield* Queue.unbounded<Followed>();
      const first = somePose();
      const second = somePose();

      const sessions = [
        sessionOf([
          frame(0, Option.none()),
          frame(40, Option.some(first)),
          frame(80, Option.none()),
        ]),
        sessionOf([frame(120, Option.some(second))]),
      ][Symbol.iterator]();

      const registry = yield* registryWith(
        Effect.suspend(() => sessions.next().value ?? noCamera),
        () => Effect.succeed(recording(followed)),
      );

      yield* showOn(registry);
      yield* captureOnce(registry);
      yield* captureOnce(registry);

      const given = yield* Queue.take(followed).pipe(Effect.replicateEffect(2));

      assert.deepStrictEqual(
        given.map((each) => each.capturedAt),
        [40, 120],
      );
      assert.strictEqual(yield* Queue.size(followed), 0);
    }),
  );

  it.effect("closes the shown character when it is reset", () =>
    Effect.gen(function* () {
      const closed = yield* Deferred.make<void>();

      const registry = yield* registryWith(noCamera, () =>
        Effect.acquireRelease(Effect.succeed(still), () => Deferred.succeed(closed, undefined)),
      );

      yield* showOn(registry);
      registry.set(character, Atom.Reset);
      yield* Deferred.await(closed);

      assert.isTrue(AsyncResult.isInitial(registry.get(character)));
    }),
  );

  it.effect("shows the canvas a second time after a reset", () =>
    Effect.gen(function* () {
      const shownOn: Array<HTMLCanvasElement> = [];

      const registry = yield* registryWith(noCamera, (given) =>
        Effect.sync(() => {
          shownOn.push(given);

          return still;
        }),
      );

      yield* showOn(registry);
      registry.set(character, Atom.Reset);
      registry.set(character, canvas);
      yield* AtomRegistry.getResult(registry, character);

      assert.deepStrictEqual(shownOn, [canvas, canvas]);
    }),
  );

  it.effect("fails with the renderer's error when the model does not load", () =>
    Effect.gen(function* () {
      const registry = yield* registryWith(noCamera, () =>
        Effect.fail(new CharacterModelLoadError({ asset: "/models/soldier.glb", cause: "404" })),
      );

      const error = yield* showOn(registry).pipe(Effect.flip);

      assert.strictEqual(error._tag, "CharacterModelLoadError");
    }),
  );
});
