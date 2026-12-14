import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import type { ClientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { MediapipePoseSource } from "@mimic-os/mediapipe";
import { Atom } from "effect/reactivity";

const WebClientLayer: ClientLayer = MediapipePoseSource.layer({
  modelUrl: new URL("/models/pose_landmarker_full.task", globalThis.location.origin),
});

export const clientAtoms = [Atom.initialValue(clientLayer, WebClientLayer)];
