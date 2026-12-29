import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "../../apps/app-frontend/dist");
const port = Number(process.env.E2E_APP_PORT || 4173);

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
	".woff": "font/woff",
};

const server = http.createServer((req, res) => {
	const rawUrl = (req.url || "/").split("?")[0];
	const relPath = rawUrl === "/" ? "index.html" : decodeURIComponent(rawUrl).replace(/^\/+/, "");
	let filePath = path.resolve(distDir, relPath);

	if (!filePath.startsWith(distDir)) {
		res.writeHead(403);
		res.end("Forbidden");
		return;
	}

	if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
		if (path.extname(relPath)) {
			res.writeHead(404);
			res.end("Not found");
			return;
		}
		filePath = path.join(distDir, "index.html");
	}

	const ext = path.extname(filePath).toLowerCase();
	res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
	fs.createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
	console.log(`[app-server] Serving ${distDir} on http://127.0.0.1:${port}`);
});
