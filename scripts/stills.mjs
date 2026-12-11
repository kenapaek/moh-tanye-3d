import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "fs";

const OUT = "out/stills";
mkdirSync(OUT, { recursive: true });

const FRAMES = [165, 600, 795, 1100, 1510, 1610, 1770, 1950];
const BROWSER = "/usr/bin/chromium";
const GL = process.env.REMOTION_GL || "swiftshader";

console.log(`Bundling TaniShort (gl=${GL})...`);
const serveUrl = await bundle({ entryPoint: "src/index.ts" });
const composition = await selectComposition({
  serveUrl,
  id: "TaniShort",
  chromiumOptions: { gl: GL },
});

for (const frame of FRAMES) {
  const output = `${OUT}/f${String(frame).padStart(4, "0")}.png`;
  await renderStill({
    composition,
    serveUrl,
    frame,
    output,
    scale: 0.666667,
      chromiumOptions: { gl: GL },
  });
  console.log("Rendered", output);
}
