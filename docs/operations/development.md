# Local development

You need Node 26.13.0 (`.node-version`), pnpm 11.28.9 and Docker.

## Start the stack

```sh
pnpm install     # also installs the Git hooks
pnpm dev         # Postgres in Docker, migrations, the api via node --watch, the web app via vp dev
pnpm dev:doctor  # in a second terminal: checks the stack
```

`pnpm dev` prints the URLs. Open the web URL. The CLI's `db migrate` command applies `packages/database/migrations/` to the local database on every start.

Ports come from a hash of the checkout path, so two worktrees can run `pnpm dev` at once. Each checkout gets its own Compose project and database. [AGENTS.md](../../AGENTS.md#commands) lists where the state and logs live and the variables that override the ports.

`pnpm dev:status` shows what is running, `pnpm dev:stop` stops it, and `pnpm db:down` also stops this checkout's Postgres.

## Environment

[`.env.schema`](../../.env.schema) declares every variable. Put local values in `.env.local`, which Git ignores, and run `pnpm env:check` to validate them.

## Desktop app

`apps/desktop` is an Electron window around the same web app (root ADR 0008). With `pnpm dev` running, start it in a second terminal:

```sh
pnpm dev:desktop                                      # builds the main process and opens the window on this checkout's Vite server
pnpm dev:desktop -- --remote-debugging-port=9333      # the same, with DevTools on port 9333 for agent-browser --cdp 9333
```

The window opens the web URL `pnpm dev` printed, so Vite's hot reload works as in a browser. A change to `apps/desktop/src` needs a restart: quit the window and run the command again. Each checkout keeps its cookies, cache and single-instance lock in `.dev/desktop`, so a second worktree opens its own window.

Bundle mode is what a packaged app will do. It serves `apps/web/dist` from disk and sends `/api` to the app named by `DESKTOP_APP_URL`. To try it against the local api:

```sh
pnpm --filter @mimic-os/web build
pnpm --filter @mimic-os/desktop run build
DESKTOP_APP_URL=<api URL from pnpm dev> DESKTOP_USER_DATA_DIR=$PWD/.dev/desktop-bundle pnpm --filter @mimic-os/desktop start
```

Electron downloads its binary the first time it starts, not at install. Run it from a terminal that does not set `ELECTRON_RUN_AS_NODE`: an Electron-based editor can set it, and then the window starts as plain Node. `pnpm dev:desktop` removes it for you.

The window and the Dock show Electron's default icon until the app has one of its own. Packaging comes later: electron-builder will build the macOS `.icns` and the Windows `.ico` from that icon, and sign the app.

## Capture

Capture needs two files that are not in Git. `pnpm install` downloads them: the web app's `prepare` script runs `scripts/fetch-models.mjs`, which fetches each one from a pinned URL, checks its SHA-256 and writes it to `apps/web/public/models/`.

| File                        | Size   | What it is                                                                                                                         |
| --------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `pose_landmarker_full.task` | 9 MB   | the MediaPipe Pose Landmarker model, Apache-2.0, from Google's model storage                                                       |
| `soldier.glb`               | 2.2 MB | the Vanguard character from Adobe Mixamo, as the three.js examples ship it, from the three.js repository at the commit behind r187 |

The soldier is not CC0 and not ours to hand out. Mixamo's terms allow using a character inside a project and do not allow redistributing its file as an asset. So `soldier.glb` is never committed and never published on its own. The script downloads it, and it reaches a user only inside the running app.

The script skips a file that is already there with the right checksum, so an install without a network works once both exist. To fetch them by hand:

```sh
node scripts/fetch-models.mjs
```

The image build runs the same script, and so does every CI job that installs. To change a file, change its URL and its checksum in the script together, and keep the line that names its origin and licence true. The script does not delete a file it no longer lists, so remove a retired one from `apps/web/public/models/` by hand. Nothing else needs a step: the WebAssembly runtime comes from `@mediapipe/tasks-vision` and three.js from `three`, both through the bundler.

The web build puts MediaPipe and three.js in chunks of their own, which the browser fetches when `/capture` opens. Keep it that way: `apps/web/src/runtime.ts` imports an adapter package with a dynamic `import()`, never with an `import` statement.

Open `/capture` on the web URL and start capture. The soldier appears beside the preview and follows the pose. The browser asks for the camera once per origin; `localhost` counts as a secure origin, so the camera works without HTTPS.

### A fake camera

Chromium can play a file as the camera, which is how capture is checked without a person in front of the machine. The file is an MJPEG or Y4M clip:

```sh
CLIP=/absolute/path/to/person.mjpeg
pnpm -s browser --args "--use-fake-ui-for-media-stream,--use-fake-device-for-media-stream,--use-file-for-fake-video-capture=$CLIP" open <web URL>/capture
pnpm dev:desktop -- --use-fake-device-for-media-stream --use-file-for-fake-video-capture=$CLIP --remote-debugging-port=9333
```

Keep a clip of a real person out of the repository, and its screenshots in `.scratch/evidence/`.

Leave `--use-fake-ui-for-media-stream` out when you start the desktop app. It makes Chromium grant every camera and microphone request before the app's own permission rules run, so a run with it proves nothing about them.

### The camera in the desktop app

The desktop app answers permission requests itself, without a prompt. It grants the camera to its own origin, which is the web URL in development and the app URL in bundle mode, and only when the page asks for video alone. A request that includes the microphone, any other permission and any other origin are refused. The rule is `allowsPermission` in `apps/desktop/src/permissions.ts`.

macOS asks for camera access on top of that. In development the app is the Electron binary started from your terminal, so the system prompt names the terminal or the editor, and the grant belongs to it. A packaged app will need its own camera usage description; packaging comes later.

## Before you push

`pnpm check:changed` checks the files you touched. `pnpm verify` runs what CI runs, and the pre-push hook runs it too. Add `pnpm test:integration` when you touched SQL, migrations or an endpoint.
