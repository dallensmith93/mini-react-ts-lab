import fs from "node:fs";
import path from "node:path";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/new-app.mjs app-31-name");
  process.exit(1);
}

const root = process.cwd();
const appDir = path.join(root, "apps", slug);
const srcDir = path.join(appDir, "src");

if (fs.existsSync(appDir)) {
  console.error(`App already exists: ${slug}`);
  process.exit(1);
}

fs.mkdirSync(srcDir, { recursive: true });

fs.writeFileSync(path.join(appDir, "package.json"), JSON.stringify({
  name: `@mini/${slug}`,
  private: true,
  version: "0.1.0",
  type: "module",
  scripts: {
    dev: "vite",
    build: "vite build",
    typecheck: "tsc --noEmit"
  },
  dependencies: {
    react: "^19.0.0",
    "react-dom": "^19.0.0",
    "@mini/ui": "0.1.0",
    "@mini/utils": "0.1.0"
  },
  devDependencies: {
    typescript: "^5.9.0",
    vite: "^6.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0"
  }
}, null, 2) + "\n");

fs.writeFileSync(path.join(appDir, "index.html"), `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${slug}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`);

fs.writeFileSync(path.join(srcDir, "main.tsx"), `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

function App() {
  return <main>${slug}</main>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
`);

console.log(`Created apps/${slug}`);
