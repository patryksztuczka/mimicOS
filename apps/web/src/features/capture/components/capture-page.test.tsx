import { RegistryProvider } from "@effect/atom-react";
import { clientLayer } from "@mimic-os/client-runtime/atom-runtime";
import {
  CameraAccessDeniedError,
  CameraUnavailableError,
  pictureTurn,
  PoseSource,
} from "@mimic-os/client-runtime/capture";
import type { CaptureError, CaptureSession, PoseSourceApi } from "@mimic-os/client-runtime/capture";
import { CharacterRenderer } from "@mimic-os/client-runtime/character";
import type { CharacterRendererApi } from "@mimic-os/client-runtime/character";
import { CameraId } from "@mimic-os/domain/capture/camera";
import type { Camera } from "@mimic-os/domain/capture/camera";
import type { CaptureSettings } from "@mimic-os/domain/capture/capture-settings";
import type { Rotation } from "@mimic-os/domain/capture/rotation";
import type { TrackedFrame } from "@mimic-os/domain/capture/tracked-frame";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

type Session = ReturnType<PoseSourceApi["open"]>;

const CAMERA_PICTURE = { width: 1280, height: 720 };

const builtIn: Camera = { id: CameraId.make("built-in"), name: Option.some("FaceTime HD Camera") };

const phone: Camera = { id: CameraId.make("phone"), name: Option.some("iPhone Camera") };

const turnedBy = (
  rotation: Rotation,
  tracked: Stream.Stream<TrackedFrame, CaptureError> = Stream.never,
): CaptureSession => ({
  preview: new MediaStream(),
  rotation,
  picture: pictureTurn(rotation).size(CAMERA_PICTURE),
  frames: tracked,
});

const sessionOf = (tracked: Stream.Stream<TrackedFrame, CaptureError>): Session =>
  Effect.succeed(turnedBy(0, tracked));

const offering = (...lists: ReadonlyArray<ReadonlyArray<Camera>>): PoseSourceApi["cameras"] =>
  Stream.concat(Stream.fromIterable(lists), Stream.never);

const showStill: CharacterRendererApi["show"] = () => Effect.succeed({ follow: () => Effect.void });

const renderSource = (source: PoseSourceApi, show = showStill) =>
  render(
    <RegistryProvider
      initialValues={[
        Atom.initialValue(
          clientLayer,
          Layer.mergeAll(
            Layer.succeed(PoseSource, PoseSource.of(source)),
            Layer.succeed(CharacterRenderer, CharacterRenderer.of({ show })),
          ),
        ),
      ]}
    >
      <CapturePage />
    </RegistryProvider>,
  );

const renderPage = (session: Session, show = showStill) =>
  renderSource({ cameras: Stream.never, open: () => session }, show);

const recordingSessions = () => {
  const opened: Array<CaptureSettings> = [];
  const closed: Array<CaptureSettings> = [];

  const open: PoseSourceApi["open"] = (settings) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        opened.push(settings);

        return turnedBy(settings.rotation);
      }),
      () => Effect.sync(() => closed.push(settings)),
    );

  return { open, opened, closed };
};

const start = () => fireEvent.click(screen.getByRole("button", { name: "Start capture" }));

const stopButton = () => screen.findByRole("button", { name: "Stop capture" });

const previewOf = (container: HTMLElement) => container.querySelector("video");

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

  it("offers the system default until the system lists its Cameras", () => {
    renderPage(sessionOf(Stream.never));

    expect(screen.getByRole("combobox", { name: "Camera" })).toHaveDisplayValue("System default");
    expect(screen.getAllByRole("option")).toHaveLength(1);
  });

  it("opens capture on the Camera the user chooses", async () => {
    const sessions = recordingSessions();

    renderSource({ cameras: offering([builtIn, phone]), open: sessions.open });

    await screen.findByRole("option", { name: "iPhone Camera" });
    fireEvent.change(screen.getByRole("combobox", { name: "Camera" }), {
      target: { value: phone.id },
    });
    start();
    await stopButton();

    expect(sessions.opened).toEqual([{ camera: Option.some(phone.id), rotation: 0 }]);
    expect(screen.getByRole("combobox", { name: "Camera" })).toHaveDisplayValue("iPhone Camera");
  });

  it("numbers the Cameras until the system gives their names", async () => {
    renderSource({
      cameras: offering(
        [
          { ...builtIn, name: Option.none() },
          { ...phone, name: Option.none() },
        ],
        [builtIn, phone],
      ),
      open: () => sessionOf(Stream.never),
    });

    expect(await screen.findByRole("option", { name: "FaceTime HD Camera" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "iPhone Camera" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Camera 1" })).not.toBeInTheDocument();
  });

  it("shows the preview as the camera sends it when the picture is not turned", async () => {
    const { container } = renderPage(sessionOf(Stream.never));

    start();
    await stopButton();

    expect(previewOf(container)?.style.transform).toContain("rotate(0deg)");
    expect(previewOf(container)?.parentElement?.style.aspectRatio).toBe("1280 / 720");
  });

  it("turns the picture before capture starts and opens capture with that turn", async () => {
    const sessions = recordingSessions();
    const { container } = renderSource({ cameras: Stream.never, open: sessions.open });

    fireEvent.click(screen.getByRole("button", { name: "Turn right" }));

    expect(screen.getByText("Turned 90°")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Stop capture" })).not.toBeInTheDocument();

    start();
    await stopButton();

    expect(sessions.opened).toEqual([{ camera: Option.none(), rotation: 90 }]);
    expect(previewOf(container)?.style.transform).toContain("rotate(90deg)");
    expect(previewOf(container)?.parentElement?.style.aspectRatio).toBe("720 / 1280");
    expect(container.querySelector("canvas")).toHaveAttribute("width", "720");
    expect(container.querySelector("canvas")).toHaveAttribute("height", "1280");
  });

  it("goes round in quarter turns either way", () => {
    renderPage(sessionOf(Stream.never));

    fireEvent.click(screen.getByRole("button", { name: "Turn left" }));

    expect(screen.getByText("Turned 270°")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Turn right" }));
    fireEvent.click(screen.getByRole("button", { name: "Turn right" }));

    expect(screen.getByText("Turned 90°")).toBeInTheDocument();
  });

  it("restarts capture with the new turn when the picture is turned while it runs", async () => {
    const sessions = recordingSessions();
    const { container } = renderSource({ cameras: Stream.never, open: sessions.open });

    start();
    await stopButton();
    fireEvent.click(screen.getByRole("button", { name: "Turn left" }));

    await waitFor(() => expect(previewOf(container)?.style.transform).toContain("rotate(270deg)"));

    expect(sessions.opened).toEqual([
      { camera: Option.none(), rotation: 0 },
      { camera: Option.none(), rotation: 270 },
    ]);
    expect(sessions.closed).toEqual([{ camera: Option.none(), rotation: 0 }]);
    expect(screen.getByRole("button", { name: "Stop capture" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("restarts capture on another Camera chosen while it runs, then stops and starts again", async () => {
    const sessions = recordingSessions();
    const onPhone = { camera: Option.some(phone.id), rotation: 0 };

    renderSource({ cameras: offering([builtIn, phone]), open: sessions.open });

    start();
    await stopButton();
    fireEvent.change(screen.getByRole("combobox", { name: "Camera" }), {
      target: { value: phone.id },
    });

    await waitFor(() => expect(sessions.opened.at(-1)).toEqual(onPhone));
    await waitFor(() => expect(sessions.closed).toEqual([{ camera: Option.none(), rotation: 0 }]));

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    fireEvent.click(await stopButton());

    await waitFor(() => expect(sessions.closed.at(-1)).toEqual(onPhone));

    start();
    await stopButton();

    expect(sessions.opened.at(-1)).toEqual(onPhone);
  });

  it("keeps the Camera and the turn to choose from when capture fails", async () => {
    renderPage(Effect.fail(new CameraAccessDeniedError({})));
    start();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Camera" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Turn right" })).toBeInTheDocument();
  });
});
