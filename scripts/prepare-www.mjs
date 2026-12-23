import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const wwwDir = path.join(rootDir, "www");
const filesToCopy = ["index.html", "app.js", "styles.css"];

fs.mkdirSync(wwwDir, { recursive: true });
for (const file of filesToCopy) {
  const src = path.join(rootDir, file);
  const dst = path.join(wwwDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
  }
}
console.log(`Copied ${filesToCopy.join(", ")} -> www/`);
