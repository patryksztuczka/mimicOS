import { Effect, Option, Stream } from "effect";
import type { Atom } from "effect/reactivity";

import { clientRuntime } from "../atom-runtime/index.ts";
import { latestFrame } from "../capture/index.ts";
import { CharacterRenderer } from "./character-renderer.ts";
import type { CharacterError } from "./character.errors.ts";

export const character: Atom.AtomResultFn<HTMLCanvasElement, void, CharacterError> =
  clientRuntime.fn<HTMLCanvasElement>()((canvas, get) =>
    Effect.gen(function* () {
      const renderer = yield* CharacterRenderer;
      const shown = yield* renderer.show(canvas);

      yield* get.stream(latestFrame).pipe(
        Stream.runForEach((latest) =>
          Option.match(
            Option.flatMap(latest, (tracked) =>
              Option.map(tracked.pose, (pose) => shown.follow(pose, tracked.capturedAt)),
            ),
            { onNone: () => Effect.void, onSome: (followed) => followed },
          ),
        ),
        Effect.forkScoped,
      );
    }),
  );
