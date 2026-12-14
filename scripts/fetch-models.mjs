import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const MODELS = [
  {
    url: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
    sha256: "5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1",
    path: "apps/web/public/models/pose_landmarker_full.task",
    origin: "MediaPipe Pose Landmarker (full), Apache-2.0",
    needs: "capture cannot track",
  },
  {
    url: "https://raw.githubusercontent.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0/672074b73ba276876a19e8816ecdc5241817ab47/addons/kaykit_character_pack_adventures/Characters/gltf/Knight.glb",
    sha256: "60428e3abc09ba83e595d256e3af8c5c976b46cdae599f0802fc82b4a3445168",
    path: "apps/web/public/models/knight.glb",
    origin: "the Knight of KayKit : Adventurers Character Pack 1.0 by Kay Lousberg, CC0",
    needs: "the character cannot be shown",
  },
];

const DOWNLOAD_TIMEOUT_MS = 120_000;

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

const isCurrent = (file, model) => existsSync(file) && sha256(readFileSync(file)) === model.sha256;

async function download(file, model) {
  const response = await fetch(model.url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });

  if (!response.ok) throw new Error(`${model.url} answered ${String(response.status)}`);

  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = sha256(bytes);

  if (actual !== model.sha256) {
    throw new Error(`${model.url} has SHA-256 ${actual}, expected ${model.sha256}`);
  }

  const partial = `${file}.partial`;

  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(partial, bytes);
  renameSync(partial, file);
}

async function fetchModel(root, model) {
  const file = join(root, model.path);

  if (isCurrent(file, model)) {
    process.stdout.write(`fetch-models: ${model.path} is up to date\n`);

    return true;
  }

  rmSync(file, { force: true });

  try {
    await download(file, model);
  } catch (error) {
    process.stderr.write(
      `fetch-models: ${error instanceof Error ? error.message : String(error)}\n` +
        `fetch-models: ${model.needs} without ${model.path}. Connect to the network and run node scripts/fetch-models.mjs.\n`,
    );

    return false;
  }

  process.stdout.write(`fetch-models: downloaded ${model.path} (${model.origin})\n`);

  return true;
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const fetched = await Promise.all(MODELS.map((model) => fetchModel(root, model)));

  return fetched.every(Boolean) ? 0 : 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main();
}
