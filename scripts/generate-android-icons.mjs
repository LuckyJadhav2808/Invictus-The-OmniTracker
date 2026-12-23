import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const masterSvgPath = path.join(rootDir, "public", "icon.svg");
const publicIconsDir = path.join(rootDir, "public", "icons");
const resDir = path.join(rootDir, "android", "app", "src", "main", "res");

// Transparent-canvas Strobi Die-Cut Sticker SVG for Android Adaptive Icons & Splash Screens
const strobiStickerSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512" fill="none">
  <!-- Tiny Sparkle Star Accent -->
  <path
    d="M396 118L403.5 139.5L425 147L403.5 154.5L396 176L388.5 154.5L367 147L388.5 139.5Z"
    fill="#F3D87B"
  />
  <!-- Die-Cut Sticker Backing -->
  <g>
    <path d="M256 174V112" stroke="#FFFFFF" stroke-width="58" stroke-linecap="round" />
    <circle cx="256" cy="108" r="46" fill="#FFFFFF" />
    <circle cx="256" cy="294" r="158" fill="#FFFFFF" />
  </g>
  <!-- Antenna Stem & Gold Orb -->
  <path d="M256 174V114" stroke="#1B1917" stroke-width="22" stroke-linecap="round" />
  <circle cx="256" cy="108" r="28" fill="#E6BA62" />
  <circle cx="247" cy="99" r="7" fill="#FAF7F2" opacity="0.65" />
  <!-- Main Sunlit Sky Body -->
  <circle cx="256" cy="294" r="130" fill="#67C7E4" />
  <!-- Soft Paper-Cut Top Highlight Arc -->
  <path
    d="M174 232C194 201 224 186 256 186"
    stroke="#FFFFFF"
    stroke-width="20"
    stroke-linecap="round"
    opacity="0.48"
  />
  <!-- Warm Expressive Eyes -->
  <circle cx="212" cy="292" r="20" fill="#1B1917" />
  <circle cx="300" cy="292" r="20" fill="#1B1917" />
  <!-- Rosy Coral Blush Cheeks -->
  <ellipse cx="176" cy="326" rx="22" ry="14" fill="#F2A79A" opacity="0.92" />
  <ellipse cx="336" cy="326" rx="22" ry="14" fill="#F2A79A" opacity="0.92" />
  <!-- Confident Warm Smile -->
  <path
    d="M218 338C234 362 278 362 294 338"
    stroke="#1B1917"
    stroke-width="18"
    stroke-linecap="round"
  />
</svg>`;

const DENSITIES = {
  "mipmap-mdpi": { launcher: 48, foreground: 108 },
  "mipmap-hdpi": { launcher: 72, foreground: 162 },
  "mipmap-xhdpi": { launcher: 96, foreground: 216 },
  "mipmap-xxhdpi": { launcher: 144, foreground: 324 },
  "mipmap-xxxhdpi": { launcher: 192, foreground: 432 },
};

function createIco(pngBuffers) {
  const headerSize = 6;
  const entrySize = 16;
  const numImages = pngBuffers.length;
  let offset = headerSize + entrySize * numImages;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(numImages, 4);

  const entries = [];
  for (const img of pngBuffers) {
    const entry = Buffer.alloc(entrySize);
    entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
    entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(img.buffer.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += img.buffer.length;
  }

  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.buffer)]);
}

function buildSplashWordmarkSvg(width, height, bgHex, fgHex) {
  const isPortrait = height >= width;
  const minDim = Math.min(width, height);
  const mascotSize = Math.min(Math.round(minDim * (isPortrait ? 0.34 : 0.38)), 340);
  const fontSize = Math.max(Math.round(mascotSize * 0.14), 22);
  const subFontSize = Math.max(Math.round(fontSize * 0.44), 11);
  const gap = Math.round(mascotSize * 0.08);
  const totalHeight = mascotSize + gap + fontSize + Math.round(subFontSize * 1.5);
  const topY = Math.round((height - totalHeight) / 2);
  const textY = topY + mascotSize + gap + fontSize;
  const subY = textY + Math.round(subFontSize * 1.45);
  const cx = Math.round(width / 2);

  return {
    mascotSize,
    mascotTop: topY,
    mascotLeft: Math.round((width - mascotSize) / 2),
    overlaySvg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <rect width="${width}" height="${height}" fill="${bgHex}" />
      <text
        x="${cx}"
        y="${textY}"
        text-anchor="middle"
        font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        font-weight="900"
        font-size="${fontSize}"
        letter-spacing="${Math.round(fontSize * 0.12)}"
        fill="${fgHex}"
      >INVICTUS</text>
      <text
        x="${cx}"
        y="${subY}"
        text-anchor="middle"
        font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        font-weight="700"
        font-size="${subFontSize}"
        letter-spacing="${Math.max(Math.round(subFontSize * 0.18), 1)}"
        fill="${fgHex}"
        opacity="0.52"
      >OMNITRACKER</text>
    </svg>`,
  };
}

async function generateAllIcons() {
  console.log("Generating Invictus Strobi Icons & Option A Splash Screens from:", masterSvgPath);

  if (!fs.existsSync(masterSvgPath)) {
    throw new Error(`Master icon SVG not found at ${masterSvgPath}`);
  }

  const svgBuffer = fs.readFileSync(masterSvgPath);
  const stickerBuffer = Buffer.from(strobiStickerSvg);

  // 1. PWA Icons in public/icons
  if (!fs.existsSync(publicIconsDir)) fs.mkdirSync(publicIconsDir, { recursive: true });
  fs.writeFileSync(path.join(publicIconsDir, "icon-512.png"), await sharp(svgBuffer).resize(512, 512).png().toBuffer());
  fs.writeFileSync(path.join(publicIconsDir, "icon-192.png"), await sharp(svgBuffer).resize(192, 192).png().toBuffer());
  console.log("  ✓ Updated public/icons/icon-192.png & icon-512.png");

  // 2. Favicon multi-res
  const ico16 = await sharp(svgBuffer).resize(16, 16).png().toBuffer();
  const ico32 = await sharp(svgBuffer).resize(32, 32).png().toBuffer();
  const ico48 = await sharp(svgBuffer).resize(48, 48).png().toBuffer();
  fs.writeFileSync(
    path.join(rootDir, "src", "app", "favicon.ico"),
    createIco([
      { width: 16, height: 16, buffer: ico16 },
      { width: 32, height: 32, buffer: ico32 },
      { width: 48, height: 48, buffer: ico48 },
    ])
  );
  console.log("  ✓ Updated src/app/favicon.ico");

  // 3. Android Mipmap Launcher Icons (all 5 densities)
  for (const [folder, dims] of Object.entries(DENSITIES)) {
    const targetDir = path.join(resDir, folder);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    // A) Full squircle icon
    await sharp(svgBuffer).resize(dims.launcher, dims.launcher).png().toFile(path.join(targetDir, "ic_launcher.png"));

    // B) Round circular mask icon
    const circleSvg = Buffer.from(
      `<svg width="${dims.launcher}" height="${dims.launcher}"><circle cx="${dims.launcher / 2}" cy="${dims.launcher / 2}" r="${dims.launcher / 2}" fill="#ffffff"/></svg>`
    );
    await sharp(svgBuffer)
      .resize(dims.launcher, dims.launcher)
      .composite([{ input: circleSvg, blend: "dest-in" }])
      .png()
      .toFile(path.join(targetDir, "ic_launcher_round.png"));

    // C) Adaptive icon foreground (die-cut Strobi centered inside 72dp safe viewport)
    const contentSize = Math.round(dims.foreground * 0.66);
    const resizedSticker = await sharp(stickerBuffer).resize(contentSize, contentSize).toBuffer();
    const offset = Math.round((dims.foreground - contentSize) / 2);

    await sharp({
      create: {
        width: dims.foreground,
        height: dims.foreground,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([{ input: resizedSticker, top: offset, left: offset }])
      .png()
      .toFile(path.join(targetDir, "ic_launcher_foreground.png"));

    console.log(`  ✓ Generated ${folder} Strobi launcher icons (${dims.launcher}px / fg ${dims.foreground}px)`);
  }

  // 4. Adaptive icon background -> Warm Espresso #1B1917 (matches public/icon.svg)
  const bgXmlPath = path.join(resDir, "values", "ic_launcher_background.xml");
  fs.writeFileSync(
    bgXmlPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1B1917</color>\n</resources>\n`,
    "utf8"
  );
  const bgVectorPath = path.join(resDir, "drawable", "ic_launcher_background.xml");
  fs.writeFileSync(
    bgVectorPath,
    `<?xml version="1.0" encoding="utf-8"?>\n<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="108dp"\n    android:height="108dp"\n    android:viewportWidth="108"\n    android:viewportHeight="108">\n    <path\n        android:fillColor="#1B1917"\n        android:pathData="M0,0h108v108h-108z" />\n</vector>\n`,
    "utf8"
  );
  console.log("  ✓ Updated ic_launcher_background to Warm Espresso #1B1917");

  // 5. Android 12+ splash animated icon (288x288 transparent canvas, centered inside 192px safe circle)
  const splashIconCanvas = 288;
  const splashIconInner = 192;
  const splashIconBuf = await sharp(stickerBuffer).resize(splashIconInner, splashIconInner).toBuffer();
  const splashIconOffset = Math.round((splashIconCanvas - splashIconInner) / 2);
  await sharp({
    create: {
      width: splashIconCanvas,
      height: splashIconCanvas,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: splashIconBuf, top: splashIconOffset, left: splashIconOffset }])
    .png()
    .toFile(path.join(resDir, "drawable", "splash_strobi_icon.png"));
  console.log("  ✓ Generated drawable/splash_strobi_icon.png (Android 12+ safe-zone icon)");

  // 6. Generate Day (#FAF7F2) splash.png across all 11 densities
  const splashDirs = [
    { dir: "drawable", w: 480, h: 320 },
    { dir: "drawable-port-mdpi", w: 320, h: 480 },
    { dir: "drawable-port-hdpi", w: 480, h: 800 },
    { dir: "drawable-port-xhdpi", w: 720, h: 1280 },
    { dir: "drawable-port-xxhdpi", w: 960, h: 1600 },
    { dir: "drawable-port-xxxhdpi", w: 1280, h: 1920 },
    { dir: "drawable-land-mdpi", w: 480, h: 320 },
    { dir: "drawable-land-hdpi", w: 800, h: 480 },
    { dir: "drawable-land-xhdpi", w: 1280, h: 720 },
    { dir: "drawable-land-xxhdpi", w: 1600, h: 960 },
    { dir: "drawable-land-xxxhdpi", w: 1920, h: 1280 },
  ];

  for (const item of splashDirs) {
    const fullDir = path.join(resDir, item.dir);
    if (!fs.existsSync(fullDir)) fs.mkdirSync(fullDir, { recursive: true });
    const spec = buildSplashWordmarkSvg(item.w, item.h, "#FAF7F2", "#1B1917");
    const mascotBuf = await sharp(stickerBuffer).resize(spec.mascotSize, spec.mascotSize).toBuffer();

    await sharp(Buffer.from(spec.overlaySvg))
      .composite([{ input: mascotBuf, top: spec.mascotTop, left: spec.mascotLeft }])
      .png()
      .toFile(path.join(fullDir, "splash.png"));
  }
  console.log("  ✓ Generated Day splash.png (#FAF7F2 Warm Cream + Strobi + INVICTUS) across all 11 densities");

  // 7. Generate Night (#111110) splash.png in drawable-night
  const nightDir = path.join(resDir, "drawable-night");
  fs.mkdirSync(nightDir, { recursive: true });
  const nightSpec = buildSplashWordmarkSvg(960, 1600, "#111110", "#FAF7F2");
  const nightMascot = await sharp(stickerBuffer).resize(nightSpec.mascotSize, nightSpec.mascotSize).toBuffer();
  await sharp(Buffer.from(nightSpec.overlaySvg))
    .composite([{ input: nightMascot, top: nightSpec.mascotTop, left: nightSpec.mascotLeft }])
    .png()
    .toFile(path.join(nightDir, "splash.png"));
  console.log("  ✓ Generated drawable-night/splash.png (#111110 Velvet Obsidian + Strobi + INVICTUS)");

  console.log("\n🎉 All Strobi Android icons & Option A day/night splash screens generated!");
}

generateAllIcons().catch((err) => {
  console.error("Icon generation error:", err);
  process.exit(1);
});
