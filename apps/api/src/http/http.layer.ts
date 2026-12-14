import { Api } from "@mimic-os/domain/api";
import { Layer } from "effect";
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api";

import { HealthHttpLayer } from "./health.http.ts";

export const HttpLayer = Layer.mergeAll(
  HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(
    Layer.provide(HealthHttpLayer),
  ),
  HttpApiScalar.layer(Api, { path: "/api/docs" }),
);
