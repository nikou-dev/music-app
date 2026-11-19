import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const electronDist = path.resolve("node_modules/electron/dist");

if (!existsSync(path.join(electronDist, "electron.exe"))) {
  console.error("Electron distribution not found:", electronDist);
  process.exit(1);
}

console.log("Signing Electron development build with Castlabs EVS...");

const result = spawnSync(
  "py",
  ["-m", "castlabs_evs.vmp", "sign-pkg", electronDist],
  {
    stdio: "inherit",
    shell: false,
  },
);

if (result.error) {
  throw result.error;
}

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log("Electron development build signed successfully.");
