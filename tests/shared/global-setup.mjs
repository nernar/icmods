import fs from "node:fs";
import path from "node:path";

export function createGlobalSetup(screenshotsDir) {
	const resultsFile = path.join(screenshotsDir, "results.jsonl");
	return async function globalSetup() {
		fs.rmSync(screenshotsDir, { recursive: true, force: true });
		fs.mkdirSync(screenshotsDir, { recursive: true });
		fs.writeFileSync(resultsFile, "", "utf8");
	};
}
