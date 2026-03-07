import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// API to get the source code for download
app.get("/api/source-code", (req, res) => {
  try {
    const appPath = path.join(__dirname, "src", "App.tsx");
    const typesPath = path.join(__dirname, "src", "types.ts");
    const cssPath = path.join(__dirname, "src", "index.css");
    
    const appCode = fs.readFileSync(appPath, "utf-8");
    const typesCode = fs.readFileSync(typesPath, "utf-8");
    const cssCode = fs.readFileSync(cssPath, "utf-8");

    res.json({
      "App.tsx": appCode,
      "types.ts": typesCode,
      "index.css": cssCode
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to read source files" });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  if (!process.env.VERCEL) {
    app.listen(Number(PORT), "0.0.0.0", () => {
      console.log(`Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
