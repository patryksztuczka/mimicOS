import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import type { ClientLayer } from "@mimic-os/client-runtime/atom-runtime";
import { Effect, Layer } from "effect";
import { Atom } from "effect/reactivity";

const origin = globalThis.location.origin;

const loadMediapipe = () => import("@mimic-os/mediapipe");

export const loadCaptureAdapters = (): Promise<void> => loadMediapipe().then(() => undefined);

const WebClientLayer: ClientLayer = Layer.unwrap(
  Effect.promise(loadMediapipe).pipe(
    Effect.map(({ MediapipePoseSource }) =>
      MediapipePoseSource.layer({
        modelUrl: new URL("/models/pose_landmarker_full.task", origin),
      }),
    ),
  ),
);

export const clientAtoms = [Atom.initialValue(clientLayer, WebClientLayer)];
