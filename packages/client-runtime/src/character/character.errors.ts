import { Schema } from "effect";

export class CharacterModelLoadError extends Schema.TaggedError<
  CharacterModelLoadError,
  { readonly brand: unique symbol }
>()("CharacterModelLoadError", { asset: Schema.String, cause: Schema.Defect() }) {}

export class CharacterRigError extends Schema.TaggedError<
  CharacterRigError,
  { readonly brand: unique symbol }
>()("CharacterRigError", { asset: Schema.String, missing: Schema.Array(Schema.String) }) {}

export class CharacterViewUnavailableError extends Schema.TaggedError<
  CharacterViewUnavailableError,
  { readonly brand: unique symbol }
>()("CharacterViewUnavailableError", { cause: Schema.Defect() }) {}

export type CharacterError =
  | CharacterModelLoadError
  | CharacterRigError
  | CharacterViewUnavailableError;
