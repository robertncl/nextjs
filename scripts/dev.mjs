// Runs `next dev` and opens the app in the default browser once the server is ready.
// Extra arguments are passed through to `next dev`. Set BROWSER=none to skip opening.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { release } from "node:os";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");

const child = spawn(
  process.execPath,
  [nextBin, "dev", "--turbopack", ...process.argv.slice(2)],
  {
    stdio: ["inherit", "pipe", "inherit"],
    env: { FORCE_COLOR: "1", ...process.env },
  },
);

let url;
let opened = process.env.BROWSER === "none";

child.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  if (opened) return;

  const text = chunk.toString().replace(/\x1b\[[0-9;]*m/g, "");
  url ??= text.match(/Local:\s+(https?:\/\/\S+)/)?.[1];
  if (url && text.includes("Ready")) {
    opened = true;
    openBrowser(url);
  }
});

function openBrowser(target) {
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [target]]
      : process.platform === "win32" || /microsoft/i.test(release())
        ? ["explorer.exe", [target]]
        : ["xdg-open", [target]];

  const opener = spawn(cmd, args, { stdio: "ignore", detached: true });
  opener.on("error", () =>
    console.log(`Could not open a browser; visit ${target}`),
  );
  opener.unref();
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
