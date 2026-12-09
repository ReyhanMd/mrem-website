/** Reports which WebGL renderer headless Chromium gets on this machine (GPU or SwiftShader). */
import { chromium } from "@playwright/test";

for (const args of [[], ["--enable-gpu", "--use-angle=d3d11", "--ignore-gpu-blocklist"]]) {
  const browser = await chromium.launch({ headless: true, args });
  const page = await browser.newPage();
  const info = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "no webgl2";
    const d = gl.getExtension("WEBGL_debug_renderer_info");
    return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  });
  console.log(JSON.stringify(args), "=>", info);
  await browser.close();
}
