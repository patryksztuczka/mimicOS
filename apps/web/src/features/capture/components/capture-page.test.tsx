import { RegistryProvider } from "@effect/atom-react";
import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import {
  CameraAccessDeniedError,
  CameraUnavailableError,
  PoseSource,
} from "@mimic-os/client-runtime/capture";
import type { CaptureError, PoseSourceApi } from "@mimic-os/client-runtime/capture";
import { CharacterRenderer } from "@mimic-os/client-runtime/character";
import type { CharacterRendererApi } from "@mimic-os/client-runtime/character";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { fireEvent, render, screen } from "@testing-library/react";
import { Effect, Layer, Option, Stream } from "effect";
import { Atom } from "effect/reactivity";
import { describe, expect, it } from "vite-plus/test";

import { CapturePage } from "./capture-page.tsx";

const WINDOW_OF_FRAMES = 120;

const frames = (count: number): ReadonlyArray<TrackedFrame> =>
  Array.from({ length: count }, (_, index) => ({
    capturedAt: index * 40,
    trackingMillis: 12.34,
    skippedFrames: index === 0 ? 0 : 1,
    pose: Option.none(),
  }));

const sessionOf = (tracked: Stream.Stream<TrackedFrame, CaptureError>) =>
  Effect.succeed({
    preview: new MediaStream(),
    rotation: 0 as const,
    picture: { width: 640, height: 480 },
    frames: tracked,
  });

const showStill: CharacterRendererApi["show"] = () => Effect.succeed({ follow: () => Effect.void });

const renderPage = (session: ReturnType<PoseSourceApi["open"]>, show = showStill) =>
  render(
    <RegistryProvider
      initialValues={[
        Atom.initialValue(
          clientLayer,
          Layer.mergeAll(
            Layer.succeed(
              PoseSource,
              PoseSource.of({ cameras: Stream.never, open: () => session }),
            ),
            Layer.succeed(CharacterRenderer, CharacterRenderer.of({ show })),
          ),
        ),
      ]}
    >
      <CapturePage />
    </RegistryProvider>,
  );

const start = () => fireEvent.click(screen.getByRole("button", { name: "Start capture" }));

describe("CapturePage", () => {
  it("waits for the user to start capture", () => {
    renderPage(sessionOf(Stream.never));

    expect(screen.getByRole("button", { name: "Start capture" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop capture" })).not.toBeInTheDocument();
  });

  it("says it is starting while the camera and the model open", () => {
    renderPage(Effect.never);
    start();

    expect(screen.getByRole("status")).toHaveTextContent("Starting the camera and the pose model.");
    expect(screen.queryByRole("button", { name: "Start capture" })).not.toBeInTheDocument();
  });

  it("shows the preview and says it is measuring until the first window of frames closes", async () => {
    const { container } = renderPage(sessionOf(Stream.never));

    start();

    expect(await screen.findByRole("button", { name: "Stop capture" })).toBeInTheDocument();
    expect(container.querySelector("video")).toHaveProperty("srcObject");
    expect(screen.getByRole("status")).toHaveTextContent("Measuring the frame rate.");
  });

  it("shows the frame rate, the tracking time and the skipped frames once capture runs", async () => {
    renderPage(
      sessionOf(Stream.concat(Stream.fromIterable(frames(WINDOW_OF_FRAMES)), Stream.never)),
    );
    start();

    expect(await screen.findByText("25.0 frames per second")).toBeInTheDocument();
    expect(screen.getByText("12.3 ms")).toBeInTheDocument();
    expect(screen.getByText("119")).toBeInTheDocument();
  });

  it("shows the character while capture runs and closes it when capture stops", async () => {
    const shownOn = Promise.withResolvers<HTMLCanvasElement>();
    const closed = Promise.withResolvers<string>();

    const { container } = renderPage(sessionOf(Stream.never), (canvas) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          shownOn.resolve(canvas);

          return { follow: () => Effect.void };
        }),
        () => Effect.sync(() => closed.resolve("closed")),
      ),
    );

    start();

    const canvas = await shownOn.promise;

    expect(container).toContainElement(canvas);

    fireEvent.click(screen.getByRole("button", { name: "Stop capture" }));

    expect(await closed.promise).toBe("closed");
    expect(container).not.toContainElement(canvas);
  });

  it("stops capture and starts it a second time", async () => {
    renderPage(sessionOf(Stream.never));
    start();
    fireEvent.click(await screen.findByRole("button", { name: "Stop capture" }));

    expect(screen.queryByRole("button", { name: "Stop capture" })).not.toBeInTheDocument();

    start();

    expect(await screen.findByRole("button", { name: "Stop capture" })).toBeInTheDocument();
  });

  it("says how to fix a refused camera, and tries again when asked", async () => {
    const answers = [Effect.fail(new CameraAccessDeniedError({})), sessionOf(Stream.never)][
      Symbol.iterator
    ]();

    renderPage(Effect.suspend(() => answers.next().value ?? Effect.never));
    start();

    expect(await screen.findByRole("alert")).toHaveTextContent(/Allow the camera/);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("button", { name: "Stop capture" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("replaces the preview with the reason when the camera stops mid-run", async () => {
    const { container } = renderPage(
      sessionOf(
        Stream.concat(
          Stream.fromIterable(frames(1)),
          Stream.fail(new CameraUnavailableError({ cause: "unplugged" })),
        ),
      ),
    );

    start();

    expect(await screen.findByRole("alert")).toHaveTextContent(/camera stopped/);
    expect(container.querySelector("video")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
