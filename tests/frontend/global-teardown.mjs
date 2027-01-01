import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGalleryTeardown } from "../shared/generate-gallery.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export default createGalleryTeardown(path.resolve(__dirname, "../screenshots/frontend"), "icmods/frontend", {
	baseUrl: "https://inner-core.org",
});
