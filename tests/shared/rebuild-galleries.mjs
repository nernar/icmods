import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGalleryTeardown } from "./generate-gallery.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsRoot = path.resolve(__dirname, "../screenshots");

const suites = [
	{ dir: "frontend", title: "Frontend Smoke" },
	{ dir: "app-frontend", title: "App Frontend Smoke" },
];

for (const suite of suites) {
	await createGalleryTeardown(path.join(screenshotsRoot, suite.dir), suite.title)();
}
