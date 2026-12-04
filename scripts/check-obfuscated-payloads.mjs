import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const forbiddenFiles = new Set([
  "init",
  "apps/api/init",
  "apps/web/init",
  "packages/api-client/init",
  "packages/types/init",
  "packages/validation/init",
  ".vscode/eslint",
]);

const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const gitExecutable = process.platform === "win32" ? "git.exe" : "git";
const result = spawnSync(gitExecutable, ["-C", repositoryRoot, "ls-files"], {
  encoding: "utf8",
});

if (result.status !== 0) {
  console.error(result.stderr || "Unable to list tracked files.");
  process.exit(1);
}

const trackedFiles = result.stdout.split(/\r?\n/).filter(Boolean);
const findings = [];
const knownSignatures = [
  ["function ", "ehtNw_"].join(""),
  ["function ", "iOAUAlks"].join(""),
  ["Text", "Decoder"].join(""),
  ["global.i", " = 'A10-"].join(""),
  ["ETH_", "RPC_URL"].join(""),
  ["/0x/", "cls"].join(""),
  ['spawn("node",', '["-i"]'].join(""),
  ["global.r", "=require"].join(""),
];

for (const file of trackedFiles) {
  const normalized = file.replaceAll("\\", "/");

  const absolutePath = path.join(repositoryRoot, normalized);

  if (forbiddenFiles.has(normalized) && existsSync(absolutePath)) {
    findings.push(`${normalized}: unexpected executable startup file`);
    continue;
  }

  if (!/\.(?:c?js|mjs|json|ts|tsx)$/.test(normalized)) continue;

  const content = readFileSync(absolutePath, "utf8");

  if (/\bnode\s+["']?(?:\.\/)?init\b/.test(content)) {
    findings.push(`${normalized}: invokes an unexpected init payload`);
  }

  for (const signature of knownSignatures) {
    if (content.includes(signature)) {
      findings.push(`${normalized}: contains a known obfuscation signature`);
    }
  }
}

if (findings.length > 0) {
  console.error("Security check failed:\n" + findings.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}

console.log("Security check passed: no known startup payloads were found.");
