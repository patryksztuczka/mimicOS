import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import type { ClientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { Effect, Layer } from "effect";
import { Atom } from "effect/reactivity";

const origin = globalThis.location.origin;

const loadMediapipe = () => import("@mimic-os/mediapipe");

const loadThree = () => import("@mimic-os/three");

export const loadCaptureAdapters = (): Promise<void> =>
  Promise.all([loadMediapipe(), loadThree()]).then(() => undefined);

const WebClientLayer: ClientLayer = Layer.mergeAll(
  Layer.unwrap(
    Effect.promise(loadMediapipe).pipe(
      Effect.map(({ MediapipePoseSource }) =>
        MediapipePoseSource.layer({
          modelUrl: new URL("/models/pose_landmarker_full.task", origin),
        }),
      ),
    ),
  ),
  Layer.unwrap(
    Effect.promise(loadThree).pipe(
      Effect.map(({ SOLDIER, ThreeCharacterRenderer }) =>
        ThreeCharacterRenderer.layer({
          modelUrl: new URL("/models/soldier.glb", origin),
          rig: SOLDIER,
        }),
      ),
    ),
  ),
);

export const clientAtoms = [Atom.initialValue(clientLayer, WebClientLayer)];
