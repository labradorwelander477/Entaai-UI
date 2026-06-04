const fs = require("fs");
const path = require("path");

const version = process.env.GITHUB_SHA || process.env.COMMIT_SHA || `${Date.now()}`;
const payload = {
    version,
    built_at: new Date().toISOString(),
};

const outPath = path.join(__dirname, "..", "public", "build.json");
fs.writeFileSync(outPath, JSON.stringify(payload, null, 2), "utf8");

const versionPath = path.join(__dirname, "..", "public", "build-version.js");
const versionScript = `window.__ASSISTANT_UI_VERSION=${JSON.stringify(payload.version)};`;
fs.writeFileSync(versionPath, versionScript, "utf8");
