import type { CharacterError } from "@mimic-os/client-runtime/character";
import { Match } from "effect";

import { m } from "../../../paraglide/messages.js";

export const characterFailureMessage = (error: CharacterError): string =>
  Match.valueTags(error, {
    CharacterModelLoadError: () => m.character_model_not_loaded(),
    CharacterRigError: () => m.character_rig_not_found(),
    CharacterViewUnavailableError: () => m.character_view_unavailable(),
  });
