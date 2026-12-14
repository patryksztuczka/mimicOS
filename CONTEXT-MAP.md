# Context map

## Contexts

- [Capture](./docs/internals/capture/GLOSSARY.md): turns what a camera sees into the pose of the person in front of it, frame by frame.
- [Character](./docs/internals/character/GLOSSARY.md): shows a 3D figure and makes it take the Pose that Capture finds.

## Relationships

Character follows Capture. It takes Pose, Body Point and Landmark as Capture defines them and asks for no other form. Capture knows nothing about Character.

## Where each context's documents live

Each context keeps its glossary, its ADRs and any module files in its own folder under [docs/internals](./docs/internals). Decisions that belong to no single context live in [docs/internals/system/adr](./docs/internals/system/adr).

| Context            | Docs                                                   | Code                                                                                                | ADRs cited as |
| ------------------ | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------- | ------------- |
| Capture            | [docs/internals/capture](./docs/internals/capture)     | `packages/domain/src/capture`, `packages/client-runtime/src/capture`, its Pose Sources              | Capture ADR   |
| Character          | [docs/internals/character](./docs/internals/character) | `packages/client-runtime/src/character`, its Character Renderers, `apps/web/src/features/character` | Character ADR |
| none (system-wide) | [docs/internals/system](./docs/internals/system)       |                                                                                                     | root ADR      |
