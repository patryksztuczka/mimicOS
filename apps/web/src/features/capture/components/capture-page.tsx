import { useAtom } from "@effect/atom-react";
import { capture } from "@mimic-os/client-runtime/capture";
import { Button } from "@mimic-os/ui/components/button";
import { AsyncResult, Atom } from "effect/reactivity";
import type { ReactNode } from "react";

import { m } from "../../../paraglide/messages.js";
import { CharacterView } from "../../character/index.ts";
import { CameraPicker } from "./camera-picker.tsx";
import { CameraView } from "./camera-view.tsx";
import { captureFailureMessage } from "./capture-failure.ts";
import { FrameStatisticsLine } from "./frame-statistics-line.tsx";
import { TurnControl } from "./turn-control.tsx";

const Failure = ({ message }: { readonly message: string }) => (
  <p role="alert" className="max-w-[560px] text-[17px] leading-[27px]">
    {message}
  </p>
);

export const CapturePage = () => {
  const [state, run] = useAtom(capture);
  const start = () => run();
  const stop = () => run(Atom.Reset);
  const starting = state.waiting && !AsyncResult.isSuccess(state);

  const retry = (
    <Button type="button" onClick={start}>
      {m.capture_retry()}
    </Button>
  );

  const message = (): ReactNode =>
    starting ? (
      <p role="status" className="text-[17px] text-muted-foreground">
        {m.capture_starting()}
      </p>
    ) : (
      AsyncResult.matchWithError(state, {
        onInitial: () => (
          <p className="max-w-[560px] text-[17px] leading-[27px] text-muted-foreground">
            {m.capture_lead()}
          </p>
        ),
        onError: (error) => <Failure message={captureFailureMessage(error)} />,
        onDefect: () => <Failure message={m.capture_failed()} />,
        onSuccess: () => null,
      })
    );

  const views = (): ReactNode =>
    AsyncResult.isSuccess(state) ? (
      <>
        <div className="grid gap-4 md:grid-cols-2 lg:-mx-24 xl:-mx-48">
          <CameraView
            preview={state.value.preview}
            rotation={state.value.rotation}
            picture={state.value.picture}
          />
          <CharacterView />
        </div>
        <FrameStatisticsLine statistics={state.value.statistics} />
      </>
    ) : null;

  const action = (): ReactNode =>
    starting
      ? null
      : AsyncResult.matchWithError(state, {
          onInitial: () => (
            <Button type="button" onClick={start}>
              {m.capture_start()}
            </Button>
          ),
          onError: () => retry,
          onDefect: () => retry,
          onSuccess: () => (
            <Button type="button" variant="outline" onClick={stop}>
              {m.capture_stop()}
            </Button>
          ),
        });

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-display text-[44px] leading-[0.97]">
        {m.capture_title()}
        <span className="text-brand">.</span>
      </h2>
      {message()}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        {action()}
        <CameraPicker />
        <TurnControl />
      </div>
      {views()}
    </section>
  );
};
