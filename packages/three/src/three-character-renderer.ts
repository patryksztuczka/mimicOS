import {
  CharacterModelLoadError,
  CharacterRenderer,
  CharacterRigError,
  CharacterViewUnavailableError,
} from "@mimic-os/client-runtime/character";
import type { ShownCharacter } from "@mimic-os/client-runtime/character";
import { Duration, Effect, Layer, Scope } from "effect";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { openView } from "./character-view.ts";
import type { CharacterView } from "./character-view.ts";
import { castFigure, freeModel } from "./figure.ts";
import { emptyPosePositions, readPose } from "./pose-positions.ts";
import { bindRig, poseRig, standOnGround } from "./retargeting.ts";
import type { BoundRig } from "./retargeting.ts";
import type { Rig } from "./rig.ts";
import { smoothing, STEADY } from "./smoothing.ts";

export interface ThreeCharacterOptions {
  readonly modelUrl: URL;
  readonly rig: Rig;
}

const loadModel = (modelUrl: URL) =>
  Effect.acquireRelease(
    Effect.tryPromise({
      try: () => new GLTFLoader().loadAsync(modelUrl.href),
      catch: (cause) => new CharacterModelLoadError({ asset: modelUrl.href, cause }),
    }).pipe(Effect.map((file) => file.scene)),
    (model) => Effect.sync(() => freeModel(model)),
  );

const following = (rig: BoundRig, view: CharacterView): ShownCharacter => {
  const positions = emptyPosePositions();
  const smooth = smoothing(STEADY);

  return {
    follow: (pose, capturedAt) =>
      Effect.sync(() => {
        readPose(pose, positions);
        smooth.steady(positions, capturedAt);
        poseRig(rig, positions);
        standOnGround(rig);
        view.redraw();
      }),
  };
};

const make = (options: ThreeCharacterOptions) =>
  Effect.gen(function* () {
    const scope = yield* Effect.scope;

    const [model, forgetModel] = yield* Effect.cachedInvalidateWithTTL(
      loadModel(options.modelUrl).pipe(Scope.provide(scope)),
      Duration.infinity,
    );

    const show = (canvas: HTMLCanvasElement) =>
      Effect.gen(function* () {
        const loaded = yield* model.pipe(Effect.tapError(() => forgetModel));
        const figure = castFigure(loaded, options.rig.hidden);

        const rig = yield* Effect.fromResult(bindRig(figure, options.rig)).pipe(
          Effect.mapError(
            (missing) => new CharacterRigError({ asset: options.modelUrl.href, missing }),
          ),
        );

        const view = yield* Effect.acquireRelease(
          Effect.try({
            try: () => openView(canvas, figure, rig.reach),
            catch: (cause) => new CharacterViewUnavailableError({ cause }),
          }),
          (opened) => Effect.sync(() => opened.close()),
        );

        return following(rig, view);
      });

    return CharacterRenderer.of({ show });
  });

export const ThreeCharacterRenderer = {
  layer: (options: ThreeCharacterOptions): Layer.Layer<CharacterRenderer> =>
    Layer.effect(CharacterRenderer, make(options)),
};
