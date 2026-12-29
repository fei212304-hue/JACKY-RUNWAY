#!/usr/bin/env node
/**
 * Zero-dependency static server for the built `dist/` folder.
 * Also exported for scripts/capture.mjs, which starts a temporary server on an
 * ephemeral port before taking screenshots.
 */
import { createServer } from "node:http";
import { stat, readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const distRoot = resolve(projectRoot, "dist");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
};

/**
 * Start serving `dist/`.
 * @param {{port?: number, host?: string, quiet?: boolean}} options
 * @returns {Promise<{server: import("node:http").Server, url: string, port: number, close: () => Promise<void>}>}
 */
export function startStaticServer({ port = 4173, host = "127.0.0.1", quiet = false } = {}) {
  const server = createServer(async (req, res) => {
    try {
      if (!req.url) throw new Error("Missing URL");
      if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
        res.end("Method Not Allowed");
        return;
      }

      const pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      let relative = pathname.replace(/^\/+/, "");
      if (!relative || relative.endsWith("/")) relative += "index.html";
      let filePath = resolve(distRoot, relative);
      if (filePath !== distRoot && !filePath.startsWith(distRoot + sep)) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Forbidden");
        return;
      }

      let info;
      try {
        info = await stat(filePath);
      } catch {
        info = null;
      }
      if (!info || !info.isFile()) {
        // Single-page app: unknown extension-less paths fall back to index.html.
        if (!extname(relative)) {
          filePath = resolve(distRoot, "index.html");
          info = await stat(filePath).catch(() => null);
        }
      }
      if (!info || !info.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }

      const data = await readFile(filePath);
      const type = MIME[extname(filePath).toLowerCase()] || "application/octet-stream";
      // Browsers need byte-range responses to seek inside <video>/<audio>.
      // GitHub Pages and Vite's dev server support this; mirror it locally too.
      const range = req.headers.range;
      const rangeMatch = typeof range === "string" ? range.match(/^bytes=(\d*)-(\d*)$/) : null;
      if (rangeMatch && (rangeMatch[1] || rangeMatch[2])) {
        const size = data.length;
        let start;
        let end;
        if (rangeMatch[1] === "") {
          // suffix-byte-range-spec: bytes=-N means the last N bytes.
          const suffix = Number(rangeMatch[2]);
          start = Math.max(0, size - suffix);
          end = size - 1;
        } else {
          start = Number(rangeMatch[1]);
          end = rangeMatch[2] === "" ? size - 1 : Math.min(Number(rangeMatch[2]), size - 1);
        }
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= size || end < start) {
          res.writeHead(416, {
            "Content-Range": `bytes */${size}`,
            "Content-Type": "text/plain; charset=utf-8",
          });
          res.end("Range Not Satisfiable");
          return;
        }
        const chunk = data.subarray(start, end + 1);
        res.writeHead(206, {
          "Content-Type": type,
          "Content-Length": chunk.length,
          "Content-Range": `bytes ${start}-${end}/${size}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=3600",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(req.method === "HEAD" ? undefined : chunk);
        return;
      }
      res.writeHead(200, {
        "Content-Type": type,
        "Content-Length": data.length,
        "Accept-Ranges": "bytes",
        "Cache-Control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(req.method === "HEAD" ? undefined : data);
    } catch (error) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end(`Server error: ${error instanceof Error ? error.message : "unknown"}`);
    }
  });

  return new Promise((resolveStart, rejectStart) => {
    server.once("error", rejectStart);
    server.listen(port, host, () => {
      const address = server.address();
      const actualPort = typeof address === "object" && address ? address.port : port;
      const url = `http://${host}:${actualPort}`;
      if (!quiet) {
        console.log(`JACKY RUNWAY preview → ${url}`);
        console.log(`Serving ${distRoot}`);
      }
      resolveStart({
        server,
        url,
        port: actualPort,
        close: () =>
          new Promise((resolveClose, rejectClose) =>
            server.close((error) => (error ? rejectClose(error) : resolveClose())),
          ),
      });
    });
  });
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  startStaticServer({
    port: Number(process.env.PORT || 4173),
    host: process.env.HOST || "127.0.0.1",
  }).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
