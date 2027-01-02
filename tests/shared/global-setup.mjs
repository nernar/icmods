import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { isPartialRun } from "./run-filters.mjs";

function readGitMeta(cwd) {
	try {
		const commit = execSync("git rev-parse --short HEAD", {
			cwd,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();
		const dirty = Boolean(
			execSync("git status --porcelain", {
				cwd,
				encoding: "utf8",
				stdio: ["ignore", "pipe", "ignore"],
			}).trim(),
		);
		return { commit, dirty };
	} catch {
		return { commit: "", dirty: false };
	}
}

export function createGlobalSetup(screenshotsDir) {
	const resultsFile = path.join(screenshotsDir, "results.jsonl");
	const metaFile = path.join(screenshotsDir, "run-meta.json");
	return async function globalSetup() {
		const partial = isPartialRun();
		if (partial && fs.existsSync(resultsFile)) {
			fs.mkdirSync(screenshotsDir, { recursive: true });
		} else {
			fs.rmSync(screenshotsDir, { recursive: true, force: true });
			fs.mkdirSync(screenshotsDir, { recursive: true });
			fs.writeFileSync(resultsFile, "", "utf8");
		}
		const git = readGitMeta(path.resolve(screenshotsDir, ".."));
		fs.writeFileSync(metaFile, JSON.stringify({ ...git, timestamp: new Date().toISOString() }, null, "\t"), "utf8");
	};
}
