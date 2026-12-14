import { useAtom } from "@effect/atom-react";
import { capture } from "@mimic-os/client-runtime/capture";
import { Button } from "@mimic-os/ui/components/button";
import { AsyncResult, Atom } from "effect/reactivity";
import type { ReactNode } from "react";

import { m } from "../../../paraglide/messages.js";
import { CharacterView } from "../../character/index.ts";
import { CameraView } from "./camera-view.tsx";
import { captureFailureMessage } from "./capture-failure.ts";
import { FrameStatisticsLine } from "./frame-statistics-line.tsx";

const Failure = ({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) => (
  <>
    <p role="alert" className="max-w-[560px] text-[17px] leading-[27px]">
      {message}
    </p>
    <div>
      <Button type="button" onClick={onRetry}>
        {m.capture_retry()}
      </Button>
    </div>
  </>
);

export const CapturePage = () => {
  const [state, run] = useAtom(capture);
  const start = () => run();
  const stop = () => run(Atom.Reset);

  const body = (): ReactNode => {
    if (state.waiting && !AsyncResult.isSuccess(state)) {
      return (
        <p role="status" className="text-[17px] text-muted-foreground">
          {m.capture_starting()}
        </p>
      );
    }

    return AsyncResult.matchWithError(state, {
      onInitial: () => (
        <>
          <p className="max-w-[560px] text-[17px] leading-[27px] text-muted-foreground">
            {m.capture_lead()}
          </p>
          <div>
            <Button type="button" onClick={start}>
              {m.capture_start()}
            </Button>
          </div>
        </>
      ),
      onError: (error) => <Failure message={captureFailureMessage(error)} onRetry={start} />,
      onDefect: () => <Failure message={m.capture_failed()} onRetry={start} />,
      onSuccess: ({ value }) => (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:-mx-24 xl:-mx-48">
            <CameraView preview={value.preview} />
            <CharacterView />
          </div>
          <FrameStatisticsLine statistics={value.statistics} />
          <div>
            <Button type="button" variant="outline" onClick={stop}>
              {m.capture_stop()}
            </Button>
          </div>
        </>
      ),
    });
  };

  return (
    <section className="flex flex-col gap-6">
      <h2 className="font-display text-[44px] leading-[0.97]">
        {m.capture_title()}
        <span className="text-brand">.</span>
      </h2>
      {body()}
    </section>
  );
};
