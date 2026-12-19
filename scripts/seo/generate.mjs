import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { services } from "./services.mjs";
import { renderServicePage, renderArticlePage } from "./render.mjs";
import { renderBlogIndex, renderRss } from "./render-blog.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const onlyServices = process.argv.includes("--services-only");

for (const service of services) {
  const html = renderServicePage(service);
  await writeFile(join(root, service.slug), html, "utf8");
  console.log(`${service.slug}: ${html.length} chars`);
}

if (!onlyServices) {
  const { articles } = await import("./articles.mjs");
  await mkdir(join(root, "blog"), { recursive: true });
  for (const [index, article] of articles.entries()) {
    const related = [1, 2].map(offset => articles[(index + offset) % articles.length]);
    const html = renderArticlePage(article, related);
    await writeFile(join(root, "blog", `${article.slug}.html`), html, "utf8");
    console.log(`blog/${article.slug}.html: ${html.length} chars`);
  }
  await writeFile(join(root, "blog.html"), renderBlogIndex(articles), "utf8");
  await writeFile(join(root, "rss.xml"), renderRss(articles), "utf8");
  console.log("blog.html and rss.xml updated");
}
