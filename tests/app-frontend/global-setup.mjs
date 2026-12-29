import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGlobalSetup } from "../shared/global-setup.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export default createGlobalSetup(path.resolve(__dirname, "../screenshots/app-frontend"));
