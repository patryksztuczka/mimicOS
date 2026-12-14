import { HttpApi, OpenApi } from "effect/http-api";

import { HealthHttpApi } from "./system/health.http-api.ts";

export class Api extends HttpApi.make("mimic-os")
  .add(HealthHttpApi)
  .annotateMerge(OpenApi.annotations({ title: "mimic-os API" })) {}
