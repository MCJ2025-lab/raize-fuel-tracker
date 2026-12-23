import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const wwwDir = path.join(rootDir, "www");
const filesToCopy = ["index.html", "app.js", "styles.css", "manifest.webmanifest"];

fs.mkdirSync(wwwDir, { recursive: true });
for (const file of filesToCopy) {
  const src = path.join(rootDir, file);
  const dst = path.join(wwwDir, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
  }
}
const iconsSrc = path.join(rootDir, "icons");
const iconsDst = path.join(wwwDir, "icons");
if (fs.existsSync(iconsSrc)) {
  fs.cpSync(iconsSrc, iconsDst, { recursive: true });
}
console.log(`Copied ${filesToCopy.join(", ")}, icons/ -> www/`);
