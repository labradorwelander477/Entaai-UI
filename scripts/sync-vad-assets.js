const fs = require("fs");
const path = require("path");

const projectRoot = path.resolve(__dirname, "..");
const publicRoot = path.join(projectRoot, "public");
const vadTarget = path.join(publicRoot, "vad");
const onnxTarget = path.join(vadTarget, "onnxruntime");

const vadPackageDist = path.join(projectRoot, "node_modules", "@ricky0123", "vad-web", "dist");
const onnxPackageDist = path.join(projectRoot, "node_modules", "onnxruntime-web", "dist");

function ensureDir(dirPath) {
    fs.mkdirSync(dirPath, {recursive: true});
}

function copyFile(src, dst) {
    fs.copyFileSync(src, dst);
    console.log(`[sync-vad-assets] copied ${path.relative(projectRoot, dst)}`);
}

function copyRequiredVadFiles() {
    const files = [
        "silero_vad_legacy.onnx",
        "silero_vad_v5.onnx",
        "vad.worklet.bundle.min.js",
    ];
    for (const fileName of files) {
        const src = path.join(vadPackageDist, fileName);
        const dst = path.join(vadTarget, fileName);
        if (!fs.existsSync(src)) {
            throw new Error(`Missing VAD asset: ${src}`);
        }
        copyFile(src, dst);
    }
}

function copyOnnxRuntimeFiles() {
    const files = fs.readdirSync(onnxPackageDist);
    for (const fileName of files) {
        const src = path.join(onnxPackageDist, fileName);
        const stat = fs.statSync(src);
        if (!stat.isFile()) continue;
        if (!/\.(wasm|js)$/i.test(fileName)) continue;
        const dst = path.join(onnxTarget, fileName);
        copyFile(src, dst);
    }
}

function main() {
    ensureDir(vadTarget);
    ensureDir(onnxTarget);
    copyRequiredVadFiles();
    copyOnnxRuntimeFiles();
    console.log("[sync-vad-assets] done");
}

main();

