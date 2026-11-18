const { spawnSync } = require("node:child_process");

exports.default = async function (context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  console.log("Signing Windows application with Castlabs EVS...");

  const result = spawnSync(
    "py",
    ["-m", "castlabs_evs.vmp", "sign-pkg", context.appOutDir],
    {
      stdio: "inherit",
      shell: false,
    },
  );

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error("Castlabs VMP signing failed.");
  }

  console.log("Castlabs VMP signing completed.");
};
