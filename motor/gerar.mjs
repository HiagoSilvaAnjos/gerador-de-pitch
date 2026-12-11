// Gera o vídeo de um projeto.
//   node motor/gerar.mjs <projeto> --previa   narração e uma folha com quadros, para conferir
//   node motor/gerar.mjs <projeto>            vídeo completo, com trilha
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.argv[2]) {
  console.error("uso: node motor/gerar.mjs <pasta-do-projeto> [--previa]");
  process.exit(1);
}
const ENGINE = fileURLToPath(new URL(".", import.meta.url));
const project = resolve(process.argv[2]);
const preview = process.argv.includes("--previa");

// Prefere o Python do ambiente virtual do repositório.
const python =
  [process.env.PYTHON, join(ENGINE, "..", ".venv", "Scripts", "python.exe"), join(ENGINE, "..", ".venv", "bin", "python")].find(
    (path) => path && existsSync(path),
  ) ?? "python";

const run = (command, script, ...args) => {
  const result = spawnSync(command, [join(ENGINE, script), project, ...args], {
    stdio: "inherit",
    env: { ...process.env, PYTHONIOENCODING: "utf-8" },
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

mkdirSync(join(project, "build"), { recursive: true });
run(python, "narrar.py");
run(process.execPath, "render.mjs", ...(preview ? ["--previa"] : []));
if (!preview) {
  run(python, "trilha.py");
  run(python, "finalizar.py");
}
