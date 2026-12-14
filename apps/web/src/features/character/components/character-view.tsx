import { useAtom } from "@effect/atom-react";
import { character } from "@mimic-os/client-runtime/character";
import { AsyncResult, Atom } from "effect/reactivity";
import { useEffect, useRef } from "react";

import { m } from "../../../paraglide/messages.js";
import { characterFailureMessage } from "./character-failure.ts";

const Failure = ({ message }: { readonly message: string }) => (
  <p role="alert" className="absolute inset-0 flex items-center justify-center p-6 text-center">
    {message}
  </p>
);

export const CharacterView = () => {
  const [state, show] = useAtom(character);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const surface = canvas.current;

    if (surface === null) return undefined;

    show(surface);

    return () => show(Atom.Reset);
  }, [show]);

  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-[10px] bg-muted md:aspect-auto">
      <canvas ref={canvas} className="absolute inset-0 block size-full" />
      {state.waiting ? (
        <p role="status" className="absolute inset-x-0 bottom-3 text-center text-muted-foreground">
          {m.character_loading()}
        </p>
      ) : (
        AsyncResult.matchWithError(state, {
          onInitial: () => null,
          onSuccess: () => null,
          onError: (error) => <Failure message={characterFailureMessage(error)} />,
          onDefect: () => <Failure message={m.character_failed()} />,
        })
      )}
    </div>
  );
};
