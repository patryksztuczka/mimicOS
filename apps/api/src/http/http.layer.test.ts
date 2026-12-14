import { assert, describe, it } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { HttpRouter, HttpServer } from "effect/http";

import { HttpLayer } from "./http.layer.ts";

const send = (handler: (request: Request) => Promise<Response>, request: Request) =>
  Effect.promise(() => handler(request));

const serve = Effect.gen(function* () {
  const { handler, dispose } = HttpRouter.toWebHandler(
    HttpLayer.pipe(Layer.provide(HttpServer.layerServices)),
    { disableLogger: true },
  );

  yield* Effect.addFinalizer(() => Effect.promise(dispose));

  return handler;
});

describe("HttpLayer", () => {
  it.effect("answers the health check", () =>
    Effect.gen(function* () {
      const handler = yield* serve;
      const response = yield* send(handler, new Request("http://localhost/api/health"));

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(yield* Effect.promise(() => response.json()), { status: "ok" });
    }),
  );

  it.effect("answers 404 for a path the api does not serve", () =>
    Effect.gen(function* () {
      const handler = yield* serve;
      const response = yield* send(handler, new Request("http://localhost/api/nope"));

      assert.strictEqual(response.status, 404);
    }),
  );
});
