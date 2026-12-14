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
    url: "https://raw.githubusercontent.com/mrdoob/three.js/7e89746a687bb88271253698fa108b1dd59825d0/examples/models/gltf/Soldier.glb",
    sha256: "dfb230fc1f942f259dd00281a1186953ad602fc5d69067ce63e24b2aa439736b",
    path: "apps/web/public/models/soldier.glb",
    origin:
      "the Vanguard character from Adobe Mixamo, as the three.js examples at r187 ship it; not CC0: Mixamo's terms allow use inside a project and do not allow redistributing the file",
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
