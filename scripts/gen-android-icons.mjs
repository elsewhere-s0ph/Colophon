// Icone launcher adaptive per Colophon (richiede sharp, in devDependencies).
// Sorgenti nella root della PWA (Colophon non usa public/):
//   icon-maskable-512.png  — icona chiara (giorno, safe-area maskable)
//   icon-512.png           — icona scura (notte)
//   icon.svg               — glyph per "themed icons" (opzionale)
// Genera in android/app/src/main/res/: mipmap legacy, adaptive day/night, monochrome.
//
// Adaptive icons (API 26+): ogni layer è 108dp ma il launcher mostra solo il
// 66% centrale e il mask (cerchio, squircle) taglia ancora i bordi. Mettere
// l'opera intera nel layer background la fa risultare "zoomata": l'opera va
// ridotta e centrata nel FOREGROUND (qui all'82% del layer, come l'icona
// background del colore del bordo dell'opera stessa, così si fonde senza cornice.
import sharp from "sharp";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LIGHT_SRC = "icon-maskable-512.png";
const DARK_SRC = "icon-512.png";
const MONO_SRC = "icon.svg";
const RES = "android/app/src/main/res";
const FG_SCALE = 0.82; // come il ritaglio maskable della PWA (~80% dell\'opera visibile nel launcher)
const MONO_SCALE = 0.66; // il glyph monochrome resta dentro la safe zone
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

let light = existsSync(LIGHT_SRC) ? LIGHT_SRC : DARK_SRC;
let dark = existsSync(DARK_SRC) ? DARK_SRC : light;
if (!existsSync(light)) {
  console.error("::error::nessuna sorgente icona trovata (icon-maskable-512.png / icon-512.png)");
  process.exit(1);
}
const hasMono = existsSync(MONO_SRC);
if (!hasMono) console.log("WARN: " + MONO_SRC + " assente, themed icons disattivate");

const LEGACY = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const ADAPTIVE = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

function circleMask(s) {
  return Buffer.from(
    `<svg width="${s}" height="${s}" xmlns="http://www.w3.org/2000/svg">` +
    `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="#ffffff"/></svg>`
  );
}

// Colore del bordo dell'opera (striscia a metà del lato sinistro): diventa il
// background del layer adaptive, così l'opera rimpicciolita non mostra cornice.
async function edgeColor(src) {
  try {
    const meta = await sharp(src).metadata();
    const W = meta.width || 512, H = meta.height || 512;
    const w = Math.max(4, Math.round(W * 0.06));
    const h = Math.max(4, Math.round(H * 0.06));
    const st = await sharp(src)
      .extract({ left: 0, top: Math.round((H - h) / 2), width: w, height: h })
      .stats();
    return { ...st.dominant, alpha: 1 };
  } catch {
    return { r: 245, g: 242, b: 235, alpha: 1 };
  }
}

async function solidPng(s, color, file) {
  await sharp({ create: { width: s, height: s, channels: 4, background: color } })
    .png().toFile(file);
}

// Opera ridotta e centrata sul layer, con bordo trasparente
async function foregroundPng(src, s, file) {
  const fg = Math.round(s * FG_SCALE);
  const pad = Math.max(0, Math.floor((s - fg) / 2));
  const rest = s - fg - pad;
  await sharp(src).resize(fg, fg, { fit: "contain", background: TRANSPARENT })
    .extend({ top: pad, bottom: rest, left: pad, right: rest, background: TRANSPARENT })
    .png().toFile(file);
}

// Legacy: launcher Android < 8 (opera intera, full-bleed: qui il mask non taglia)
for (const [d, s] of Object.entries(LEGACY)) {
  const dir = join(RES, "mipmap-" + d);
  mkdirSync(dir, { recursive: true });
  await sharp(light).resize(s, s, { fit: "cover" }).png().toFile(join(dir, "ic_launcher.png"));
  await sharp(light).resize(s, s, { fit: "cover" })
    .composite([{ input: circleMask(s), blend: "dest-in" }]).png()
    .toFile(join(dir, "ic_launcher_round.png"));
}

// Adaptive: giorno e notte, background = colore del bordo, foreground = opera al 66%
const LIGHT_BG = await edgeColor(light);
const DARK_BG = await edgeColor(dark);
for (const [d, s] of Object.entries(ADAPTIVE)) {
  const dayDir = join(RES, "drawable-" + d);
  const nightDir = join(RES, "drawable-night-" + d);
  mkdirSync(dayDir, { recursive: true });
  mkdirSync(nightDir, { recursive: true });
  await solidPng(s, LIGHT_BG, join(dayDir, "ic_launcher_background.png"));
  await solidPng(s, DARK_BG, join(nightDir, "ic_launcher_background.png"));
  await foregroundPng(light, s, join(dayDir, "ic_launcher_foreground.png"));
  await foregroundPng(dark, s, join(nightDir, "ic_launcher_foreground.png"));
  if (hasMono) {
    // Il glyph monocromo sta anche lui dentro la zona visibile, non a tutto layer
    const fg = Math.round(s * MONO_SCALE);
    const pad = Math.max(0, Math.floor((s - fg) / 2));
    const rest = s - fg - pad;
    await sharp(MONO_SRC, { density: 300 })
      .resize(fg, fg, { fit: "contain", background: TRANSPARENT })
      .extend({ top: pad, bottom: rest, left: pad, right: rest, background: TRANSPARENT })
      .png().toFile(join(dayDir, "ic_launcher_monochrome.png"));
  }
}

const mono = hasMono ? `    <monochrome android:drawable="@drawable/ic_launcher_monochrome"/>\n` : "";
const ADAPTIVE_XML =
  `<?xml version="1.0" encoding="utf-8"?>\n` +
  `<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n` +
  `    <background android:drawable="@drawable/ic_launcher_background"/>\n` +
  `    <foreground android:drawable="@drawable/ic_launcher_foreground"/>\n` +
  mono +
  `</adaptive-icon>\n`;

const anydpi = join(RES, "mipmap-anydpi-v26");
mkdirSync(anydpi, { recursive: true });
writeFileSync(join(anydpi, "ic_launcher.xml"), ADAPTIVE_XML);
writeFileSync(join(anydpi, "ic_launcher_round.xml"), ADAPTIVE_XML);

console.log("Icone launcher generate in " + RES + " (light: " + light + ", dark: " + dark + ", mono: " + hasMono + ")");
