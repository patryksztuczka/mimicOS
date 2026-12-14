import { assert, describe, it } from "@effect/vitest";
import { Auth, SocialSignIn } from "@mimic-os/auth";
import { Effect, Layer, Option } from "effect";
import { HttpRouter, HttpServer } from "effect/http";

import { HttpLayer } from "./http.layer.ts";

const send = (handler: (request: Request) => Promise<Response>, request: Request) =>
  Effect.promise(() => handler(request));

const serve = Effect.gen(function* () {
  const { handler, dispose } = HttpRouter.toWebHandler(
    HttpLayer.pipe(
      Layer.provide(SocialSignIn.layer({ github: Option.none(), google: Option.none() })),
      Layer.provide(Layer.mock(Auth)({})),
      Layer.provide(HttpServer.layerServices),
    ),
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

  it.effect("lists the sign-in methods without a session", () =>
    Effect.gen(function* () {
      const handler = yield* serve;
      const response = yield* send(handler, new Request("http://localhost/api/sign-in-methods"));

      assert.strictEqual(response.status, 200);
      assert.deepStrictEqual(yield* Effect.promise(() => response.json()), {
        emailVerificationRequired: true,
        socialProviders: [],
      });
    }),
  );
});
