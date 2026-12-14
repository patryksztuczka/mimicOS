# Context map

## Contexts

- [Capture](./docs/internals/capture/GLOSSARY.md): turns what a camera sees into the pose of the person in front of it, frame by frame.

## Relationships

None yet. Capture is the only context.

## Where each context's documents live

Each context keeps its glossary, its ADRs and any module files in its own folder under [docs/internals](./docs/internals). Decisions that belong to no single context live in [docs/internals/system/adr](./docs/internals/system/adr).

| Context            | Docs                                               | Code                                                                                   | ADRs cited as |
| ------------------ | -------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------- |
| Capture            | [docs/internals/capture](./docs/internals/capture) | `packages/domain/src/capture`, `packages/client-runtime/src/capture`, its Pose Sources | Capture ADR   |
| none (system-wide) | [docs/internals/system](./docs/internals/system)   |                                                                                        | root ADR      |
