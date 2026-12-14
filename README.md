# mimicOS

Real-time motion capture from ordinary cameras, driving a 3D character live. Stand in front of a webcam, wave your arm, and the character waves back.

## Status

Two slices work, in a browser and in the desktop app: the capture page shows the camera you choose with your skeleton drawn over it, turned upright when the camera stands on its side, and reports the frame rate and the tracking time, and a 3D soldier beside it moves as you do ([Capture](docs/user/capture.md)). Recording, choosing a character and more than one camera at once are not built yet.

The soldier is the Vanguard character from Adobe Mixamo. It is not CC0 and it is not in this repository. Mixamo's terms allow using a character inside a project and do not allow redistributing its file, so `pnpm install` downloads it from the three.js examples ([the models capture downloads](docs/operations/development.md#capture)).

## Stack

- **Effect 4.0.7** on every server surface: `HttpApi`, CLI, SQL, Schema, Config. Pinned below 4.1.0 because Alchemy 2.0.0-beta.84 needs `effect/Crypto`.
- **React 19** with React Router, Effect atoms for data, Tailwind 4, shadcn components and Paraglide for UI strings (English; add a locale in `apps/web/project.inlang`).
- **Electron** for the desktop app, a window around the same web app.
- **A Node server in a container** for the api and the static SPA, one process on one origin.
- **Any Postgres**: Docker locally, Testcontainers in tests.
- **Alchemy 2** (beta): the infrastructure is an Effect program in `apps/infra/alchemy.run.ts`.
- **Vite+ 1.4.0** (`vp`): dev server, build, Vitest, oxlint, oxfmt, task runner and Git hooks.
- **TypeScript 7** with Effect diagnostics, **pnpm 11**, **Node 26**.

Every rule that a tool can check is a lint rule, a type, an Effect diagnostic, a hook or a CI step, so a mistake fails `pnpm verify` on your machine instead of waiting for a reviewer. Whatever no tool can check is in [AGENTS.md](AGENTS.md).

## Quickstart

```sh
pnpm install
pnpm dev
```

`pnpm dev` prints the web URL. With it running, open the desktop app from a second terminal:

```sh
pnpm dev:desktop
```

[Local development](docs/operations/development.md) covers what to install first, ports, environment variables and the desktop app. The rest of the documentation is indexed in [docs/README.md](docs/README.md).

## Deploy

mimicOS runs on your own machine and nothing is deployed yet. The container stack from the template is still in place:

```sh
pnpm build
pnpm run deploy      # alchemy deploy; plain `pnpm deploy` is a pnpm built-in
```

One Alchemy stack builds the api image and runs it on a Docker host, this machine or a server over SSH, against a Postgres you bring. Point `DATABASE_URL` at the database first. [Deploy](docs/operations/deploy.md) covers that.

## Thanks

mimicOS started from [boberstack](https://github.com/patryksztuczka/boberstack), which borrows from people who got there first:

- [rat-stack](https://github.com/joelhooks/rat-stack) by Joel Hooks: the biggest inspiration for the template. See [`UPSTREAM.md`](UPSTREAM.md).
- [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan: the principle, playbook and review skills in `.agents/skills/` started there. See [`.agents/skills/UPSTREAM.md`](.agents/skills/UPSTREAM.md).
- [anti-slop](https://github.com/dmmulroy/anti-slop) by Dillon Mulroy: the `anti-slop` lint rules. See [`tools/oxlint/anti-slop/UPSTREAM.md`](tools/oxlint/anti-slop/UPSTREAM.md).

## Origin

This project started from the template at https://github.com/patryksztuczka/boberstack, commit [`94855ac`](https://github.com/patryksztuczka/boberstack/tree/94855ac7249085d9f965e5dd0c01ae919df68234), on 2026-12-14.

Setup cut the mobile app, the todos example, authentication together with mail, MCP with code mode, the Effect RPC transport, the welcome page and the beaver, and the Cloudflare Workers host. To cut a part later or bring one back, read its section in the template's [keep-or-cut skill](https://github.com/patryksztuczka/boberstack/blob/94855ac7249085d9f965e5dd0c01ae919df68234/.agents/skills/keep-or-cut/SKILL.md): it lists every file and line the part touches. To bring a part back, copy those from the template, then compare with the template's latest `master` for newer versions.
