import { Effect, Layer } from "effect";
import { Atom } from "effect/reactivity";

import type { PoseSource } from "../capture/index.ts";
import type { CharacterRenderer } from "../character/index.ts";
import { ClientLayerMissingError } from "./atom-runtime.errors.ts";

export type ClientServices = PoseSource | CharacterRenderer;

export type ClientLayer = Layer.Layer<ClientServices>;

const layerUnset: ClientLayer = Layer.effectContext(
  Effect.die(
    new ClientLayerMissingError({
      fix: "Seed the app's AtomRegistry with Atom.initialValue(clientLayer, <the app's client layer>).",
    }),
  ),
);

export const clientLayer = Atom.make<ClientLayer>(layerUnset).pipe(Atom.keepAlive);

export const clientRuntime = Atom.runtime((get) => get(clientLayer));
