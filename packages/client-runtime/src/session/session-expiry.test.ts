import { assert, describe, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { AtomRegistry } from "effect/reactivity";

import { onSessionExpired, SessionExpiry, sessionExpiries } from "./session-expiry.ts";

const makeRegistry = Effect.acquireRelease(
  Effect.sync(() => AtomRegistry.make()),
  (registry) => Effect.sync(() => registry.dispose()),
);

const expireIn = (registry: AtomRegistry.AtomRegistry) =>
  SessionExpiry.use((expiry) => expiry.expire).pipe(
    Effect.provide(
      SessionExpiry.layer.pipe(Layer.provide(Layer.succeed(AtomRegistry.AtomRegistry, registry))),
    ),
  );

describe("sessionExpiries", () => {
  it.effect("counts every session a client reports as expired", () =>
    Effect.gen(function* () {
      const registry = yield* makeRegistry;

      registry.mount(sessionExpiries);

      yield* expireIn(registry);
      yield* expireIn(registry);

      assert.strictEqual(registry.get(sessionExpiries), 2);
    }),
  );

  it.effect("tells a watcher once per expired session", () =>
    Effect.gen(function* () {
      const registry = yield* makeRegistry;
      const heard: Array<true> = [];

      yield* Effect.acquireRelease(
        Effect.sync(() => onSessionExpired(registry, () => heard.push(true))),
        (unsubscribe) => Effect.sync(unsubscribe),
      );

      yield* expireIn(registry);

      assert.deepStrictEqual(heard, [true]);
    }),
  );

  it.effect("stays at zero until a session expires", () =>
    Effect.gen(function* () {
      const registry = yield* makeRegistry;

      assert.strictEqual(registry.get(sessionExpiries), 0);
    }),
  );
});
