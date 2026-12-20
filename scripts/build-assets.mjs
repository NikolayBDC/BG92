import { copyFile, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);
const { transform } = require("lightningcss");
const hash = bytes => createHash("sha256").update(bytes).digest("hex").slice(0, 8);

const fontSources = [
  { name: "manrope-cyrillic", family: "Manrope", weight: "400 800", range: "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116" },
  {
    name: "manrope-latin-ext", family: "Manrope", weight: "400 800",
    range: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"
  },
  {
    name: "manrope-latin", family: "Manrope", weight: "400 800",
    range: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
  },
  {
    name: "unbounded-latin", family: "Unbounded", weight: "500 700",
    range: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
  }
];
const styleSources = [
  "site.css", "inner.css", "seo.css", "corporate.css", "theme.css", "newyear-2027.css", "refinement-2027.css"
];
const heroSources = {
  small: { file: "hero-garage-960.webp", output: width => `hero-garage-960.${width}.webp` },
  medium: { file: "hero-garage-1280.webp", output: width => `hero-garage-1280.${width}.webp` },
  large: { file: "hero-garage-1805.webp", output: width => `hero-garage.${width}.webp` }
};

function rewriteHtml(html, references) {
  let output = html.replace(/assets\/bg92-2027\.[a-f0-9]{8}\.css/g, `assets/${references.stylesheet}`);
  for (const [name, filename] of Object.entries(references.fonts)) {
    output = output.replace(new RegExp(`assets/fonts/${name}\\.[a-f0-9]{8}\\.woff2`, "g"), `assets/fonts/${filename}`);
  }
  return output.replace(/assets\/hero-garage(?:-(960|1280|1805))?(?:\.[a-f0-9]{8})?\.webp/g,
    (_, width) => `assets/${width === "960" ? references.heroSmall : width === "1280" ? references.heroMedium : references.heroLarge}`);
}

export async function buildAssets(clientDir, projectRoot) {
  const sourceDir = path.join(projectRoot, "src");
  const assetsDir = path.join(clientDir, "assets");
  const fontsDir = path.join(assetsDir, "fonts");
  await mkdir(fontsDir, { recursive: true });

  // Generated files are rebuilt from src; remove stale content hashes.
  for (const name of await readdir(assetsDir)) {
    if (/^bg92-2027\.[a-f0-9]{8}\.css$/.test(name) || /^hero-garage(?:-\d+)?\.[a-f0-9]{8}\.webp$/.test(name)) {
      await rm(path.join(assetsDir, name), { force: true });
    }
  }
  for (const name of await readdir(fontsDir)) {
    if (/\.woff2$/.test(name)) await rm(path.join(fontsDir, name), { force: true });
  }

  const fontReferences = {};
  let fontCss = "";
  for (const font of fontSources) {
    const bytes = await readFile(path.join(sourceDir, "fonts", `${font.name}.woff2`));
    const filename = `${font.name}.${hash(bytes)}.woff2`;
    fontReferences[font.name] = filename;
    await copyFile(path.join(sourceDir, "fonts", `${font.name}.woff2`), path.join(fontsDir, filename));
    fontCss += `@font-face{font-family:'${font.family}';font-style:normal;font-weight:${font.weight};font-display:swap;src:url('fonts/${filename}') format('woff2');unicode-range:${font.range}}`;
  }
  for (const license of ["OFL-Manrope.txt", "OFL-Unbounded.txt"]) {
    await copyFile(path.join(sourceDir, "fonts", license), path.join(fontsDir, license));
  }

  const heroReferences = {};
  for (const [size, hero] of Object.entries(heroSources)) {
    const bytes = await readFile(path.join(sourceDir, "images", hero.file));
    heroReferences[size] = hero.output(hash(bytes));
    await copyFile(path.join(sourceDir, "images", hero.file), path.join(assetsDir, heroReferences[size]));
  }

  const heroCss = `:root{--hero-image:url("${heroReferences.large}")}` +
    `@media(max-width:1280px){:root{--hero-image:url("${heroReferences.medium}")}}` +
    `@media(max-width:480px){:root{--hero-image:url("${heroReferences.small}")}}`;
  let css = heroCss + fontCss;
  for (const layer of styleSources) {
    let body = await readFile(path.join(sourceDir, "styles", layer), "utf8");
    body = body.replaceAll('url("hero-garage.webp")', "var(--hero-image)").replaceAll("url('hero-garage.webp')", "var(--hero-image)");
    if (body.includes("hero-garage.webp")) throw new Error(`Unresolved hero reference in ${layer}`);
    css += `/* ${layer} */\n${body}\n`;
  }
  const result = transform({
    filename: "bg92.css",
    code: Buffer.from(css),
    minify: true,
    targets: { chrome: 100, firefox: 100, safari: 15, edge: 100 }
  });
  const minified = Buffer.from(result.code);
  const stylesheet = `bg92-2027.${hash(minified)}.css`;
  await writeFile(path.join(assetsDir, stylesheet), minified);
  const references = { stylesheet, fonts: fontReferences, heroSmall: heroReferences.small, heroMedium: heroReferences.medium, heroLarge: heroReferences.large };

  for (const file of [
    ...(await readdir(clientDir)).filter(name => name.endsWith(".html")).map(name => path.join(clientDir, name)),
    ...(await readdir(path.join(clientDir, "blog"))).filter(name => name.endsWith(".html")).map(name => path.join(clientDir, "blog", name))
  ]) {
    const html = await readFile(file, "utf8");
    if (!html.includes("assets/bg92-2027.")) continue;
    const rewritten = rewriteHtml(html, references);
    if (/assets\/hero-garage(?:-\d+)?\.webp/.test(rewritten) || !rewritten.includes(`assets/${stylesheet}`)) {
      throw new Error(`Unrewritten generated reference in ${file}`);
    }
    await writeFile(file, rewritten);
  }
  return {
    stylesheet,
    stylesheetBytes: minified.length,
    fonts: fontReferences,
    hero: { small: heroReferences.small, medium: heroReferences.medium, large: heroReferences.large }
  };
}
