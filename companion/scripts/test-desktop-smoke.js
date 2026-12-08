const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");

async function main() {
  assert.ok(process.argv[2], "Pass the built standalone application directory");
  const bundle = path.resolve(process.argv[2]);
  assert.ok(fs.existsSync(path.join(bundle, "resources/app.asar")));
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "companion-desktop-"));
  try {
    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;
  for (const script of ["electron-desktop-smoke.js", "electron-browser-runtime-smoke.js", "electron-basic-chat-smoke.js", "electron-browser-foundation.js", "electron-media-ownership-smoke.js", "electron-widgets-direct-smoke.js", "electron-archipelago-smoke.js", "electron-pokemon-smoke.js", "electron-controller-smoke.js", "electron-countdown-smoke.js", "electron-navigation-smoke.js", "electron-help-smoke.js", "electron-integrations-smoke.js", "electron-chat-core-smoke.js", "electron-stream-launch-smoke.js", "electron-reminders-smoke.js", "electron-wheel-smoke.js", "electron-walk-ons-smoke.js", "electron-sound-player-smoke.js", "electron-shoutout-clips-smoke.js", "electron-self-clips-smoke.js", "electron-brb-smoke.js", "electron-reactive-cameras-smoke.js", "electron-audio-routing-smoke.js", "electron-scene-links-smoke.js", "electron-named-timers-smoke.js", "electron-redeem-checklist-smoke.js"]) {
    const profile = path.join(temporary, script); fs.mkdirSync(profile);
    const code = await new Promise((resolve, reject) => {
      const child = spawn(require("electron"), [path.join(__dirname, script), bundle, profile], {
        env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"]
      });
      child.stdout.pipe(process.stdout);
      child.stderr.pipe(process.stderr);
      child.once("error", reject);
      child.once("exit", resolve);
    });
    assert.equal(code, 0, "Hidden desktop smoke failed");
    }
  } finally {
    assert.ok(path.resolve(temporary).startsWith(path.resolve(os.tmpdir()) + path.sep));
    fs.rmSync(temporary, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
