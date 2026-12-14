import { ApiOrigin } from "@mimic-os/client-runtime/api-origin";
import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import type { ClientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { SignInMethodsHttpClientLayer } from "@mimic-os/client-runtime/identity";
import { TodosHttpClientLayer } from "@mimic-os/client-runtime/todos";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { Atom } from "effect/reactivity";

const WebClientLayer: ClientLayer = Layer.mergeAll(
  TodosHttpClientLayer,
  SignInMethodsHttpClientLayer,
).pipe(
  Layer.provide(ApiOrigin.layer(globalThis.location.origin)),
  Layer.provide(FetchHttpClient.layer),
);

export const clientAtoms = [Atom.initialValue(clientLayer, WebClientLayer)];
