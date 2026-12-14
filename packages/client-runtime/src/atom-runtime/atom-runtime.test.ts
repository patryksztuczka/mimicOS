import { assert, describe, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { Atom, AtomRegistry } from "effect/reactivity";

import { PoseSource } from "../capture/index.ts";
import { CharacterRenderer } from "../character/index.ts";
import { ClientLayerMissingError } from "./atom-runtime.errors.ts";
import { clientLayer, clientRuntime } from "./atom-runtime.ts";
import type { ClientLayer } from "./atom-runtime.ts";

const ready = clientRuntime.atom(Effect.succeed("ready"));

const registryOf = (layers: ReadonlyArray<ClientLayer>) =>
  Effect.acquireRelease(
    Effect.sync(() =>
      AtomRegistry.make({
        initialValues: layers.map((layer) => Atom.initialValue(clientLayer, layer)),
      }),
    ),
    (registry) => Effect.sync(() => registry.dispose()),
  );

describe("clientRuntime", () => {
  it.effect("runs an atom on the client layer the app seeded", () =>
    Effect.gen(function* () {
      const registry = yield* registryOf([
        Layer.mergeAll(Layer.mock(PoseSource, {}), Layer.mock(CharacterRenderer, {})),
      ]);

      assert.strictEqual(yield* AtomRegistry.getResult(registry, ready), "ready");
    }),
  );

  it.effect("stops with the fix when no app seeded the client layer", () =>
    Effect.gen(function* () {
      const registry = yield* registryOf([]);

      const defect = yield* AtomRegistry.getResult(registry, ready).pipe(
        Effect.catchDefect((cause) => Effect.succeed(cause)),
      );

      assert.instanceOf(defect, ClientLayerMissingError);
    }),
  );
});
