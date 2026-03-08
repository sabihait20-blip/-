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
  let vite: any;
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist"), { index: false }));
  }

  app.get("*", async (req, res) => {
    try {
      let template = "";
      if (process.env.NODE_ENV !== "production") {
        template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);
      } else {
        template = fs.readFileSync(path.resolve(__dirname, "dist/index.html"), "utf-8");
      }

      const postId = req.query.post;
      if (postId && typeof postId === "string") {
        try {
          // Fetch post from Firestore REST API
          const projectId = "gen-lang-client-0513016851";
          const databaseId = "ai-studio-d240f92f-7df7-4dcf-aa48-8252bc86bc93";
          const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/news/${postId}`;
          
          const response = await fetch(url);
          if (response.ok) {
            const data = await response.json();
            if (data.fields) {
              const escapeHtml = (str: string) => str.replace(/"/g, '&quot;');
              const title = escapeHtml(data.fields.title?.stringValue || "শ্রীবরদী২১৩০");
              const description = escapeHtml(data.fields.summary?.stringValue || "বাংলাদেশের সর্বশেষ সংবাদ সবার আগে পেতে আমাদের সাথেই থাকুন।");
              const image = data.fields.image?.stringValue || "https://i.postimg.cc/FFnwx2kM/IMG-20260307-173941.png";
              
              // Replace OG tags
              template = template.replace(/<meta property="og:title" content="[^"]*" \/>/, () => `<meta property="og:title" content="${title}" />`);
              template = template.replace(/<meta property="og:description" content="[^"]*" \/>/, () => `<meta property="og:description" content="${description}" />`);
              template = template.replace(/<meta property="og:image" content="[^"]*" \/>/, () => `<meta property="og:image" content="${image}" />`);
            }
          }
        } catch (err) {
          console.error("Error fetching post for OG tags:", err);
        }
      }

      res.status(200).set({ "Content-Type": "text/html" }).end(template);
    } catch (e) {
      res.status(500).end(e instanceof Error ? e.message : String(e));
    }
  });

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
