import { Effect, Layer } from "effect";
import { HttpMiddleware, HttpRouter } from "effect/http";
import type { SqlClient } from "effect/sql";

import { HttpLayer } from "./http/http.layer.ts";

export const AppLayer = HttpLayer;

export const isApiPath = (pathname: string) => pathname === "/api" || pathname.startsWith("/api/");

export const ApiHandler = <E, R>(sql: Layer.Layer<SqlClient.SqlClient, E, R>) =>
  Effect.gen(function* () {
    const app = yield* HttpRouter.toHttpEffect(AppLayer.pipe(Layer.provide(sql)));

    return { fetch: HttpMiddleware.logger(app) };
  });
