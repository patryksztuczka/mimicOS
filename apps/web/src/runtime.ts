import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import type { ClientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { Layer } from "effect";
import { Atom } from "effect/reactivity";

const WebClientLayer: ClientLayer = Layer.empty;

export const clientAtoms = [Atom.initialValue(clientLayer, WebClientLayer)];
