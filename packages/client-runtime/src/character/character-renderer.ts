import type { Pose } from "@mimic-os/domain/capture/pose";
import { Context } from "effect";
import type { Effect, Scope } from "effect";

import type { CharacterError } from "./character.errors.ts";

export interface ShownCharacter {
  readonly follow: (pose: Pose, capturedAt: number) => Effect.Effect<void>;
}

export interface CharacterRendererApi {
  readonly show: (
    canvas: HTMLCanvasElement,
  ) => Effect.Effect<ShownCharacter, CharacterError, Scope.Scope>;
}

export class CharacterRenderer extends Context.Service<CharacterRenderer, CharacterRendererApi>()(
  "mimic-os/client-runtime/character/CharacterRenderer",
) {}
