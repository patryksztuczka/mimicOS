# Context map

## Contexts

- [Identity](./docs/internals/identity/GLOSSARY.md): owns every User, how they sign in and their Sessions. Sign-in runs on better-auth (Identity ADR 0001).

## Relationships

None yet: Identity is the only context.

## Where each context's documents live

Each context keeps its glossary, its ADRs and any module files in its own folder under [docs/internals](./docs/internals). Decisions that belong to no single context live in [docs/internals/system/adr](./docs/internals/system/adr).

| Context            | Docs                                                 | Code                                                                                    | ADRs cited as |
| ------------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------- |
| Identity           | [docs/internals/identity](./docs/internals/identity) | `packages/auth`, `packages/domain/src/identity`, `packages/client-runtime/src/identity` | Identity ADR  |
| none (system-wide) | [docs/internals/system](./docs/internals/system)     |                                                                                         | root ADR      |

Identity has no folder in `packages/core` yet: better-auth holds its rules, and the adapter in `packages/auth` maps them to the contract. It gets one when Identity grows rules of its own.
