import { cp, copyFile, mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAssets } from "./build-assets.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");
const distDir = path.join(projectRoot, "dist");
const clientDir = path.join(distDir, "client");
const serverDir = path.join(distDir, "server");
const stagingDir = path.join(projectRoot, `.dist-staging-${process.pid}`);
const backupDir = path.join(projectRoot, `.dist-previous-${process.pid}`);

const requiredPages = [
  "index.html",
  "diagnostic.html",
  "coding.html",
  "carplay.html",
  "chiptuning.html",
  "retrofit.html",
  "remote.html",
  "fdl-coding.html",
  "vo-coding.html",
  "bmw-programming.html",
  "blog.html",
  "privacy.html",
  "404.html"
];
const requiredFiles = ["robots.txt", "sitemap.xml", "rss.xml", "favicon.ico", "CNAME"];

const rootEntries = await readdir(projectRoot, { withFileTypes: true });
const publicFiles = rootEntries
  .filter(entry => entry.isFile() && entry.name.endsWith(".html"))
  .map(entry => entry.name);
const blogFiles = (await readdir(path.join(projectRoot, "blog"), { withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name.endsWith(".html"))
  .map(entry => entry.name);
if (blogFiles.length < 10) throw new Error("Blog articles are missing from the source project");

for (const file of [...requiredPages, ...requiredFiles]) {
  if (!publicFiles.includes(file) && !rootEntries.some(entry => entry.isFile() && entry.name === file)) {
    throw new Error(`Required public file is missing: ${file}`);
  }
}

let previousMoved = false;
try {
  await rm(stagingDir, { recursive: true, force: true });
  await mkdir(path.join(stagingDir, "client"), { recursive: true });
  await mkdir(path.join(stagingDir, "server"), { recursive: true });

  for (const file of [...new Set([...publicFiles, ...requiredFiles])]) {
    await copyFile(path.join(projectRoot, file), path.join(stagingDir, "client", file));
  }
  await cp(path.join(projectRoot, "assets"), path.join(stagingDir, "client", "assets"), { recursive: true });
  await cp(path.join(projectRoot, "blog"), path.join(stagingDir, "client", "blog"), { recursive: true });
  await copyFile(path.join(projectRoot, "worker", "index.js"), path.join(stagingDir, "server", "index.js"));
  const assets = await buildAssets(path.join(stagingDir, "client"), projectRoot);

  for (const file of [...requiredPages, ...requiredFiles]) {
    const info = await stat(path.join(stagingDir, "client", file));
    if (!info.isFile() || info.size === 0) throw new Error(`Built file is missing or empty: ${file}`);
  }
  for (const file of blogFiles) {
    const info = await stat(path.join(stagingDir, "client", "blog", file));
    if (!info.isFile() || info.size === 0) throw new Error(`Built blog file is missing or empty: ${file}`);
  }

  await rm(backupDir, { recursive: true, force: true });
  try {
    await rename(distDir, backupDir);
    previousMoved = true;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  await rename(stagingDir, distDir);
  if (previousMoved) await rm(backupDir, { recursive: true, force: true });
  previousMoved = false;
} catch (error) {
  await rm(stagingDir, { recursive: true, force: true });
  if (previousMoved) {
    await rm(distDir, { recursive: true, force: true });
    await rename(backupDir, distDir);
  }
  throw error;
}

console.log(`Static site built: ${publicFiles.length} root HTML pages + ${blogFiles.length} blog pages + ${requiredFiles.length} root files + assets + worker`);
