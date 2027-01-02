import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsRoot = path.resolve(__dirname, "..");

const args = process.argv.slice(2);
const suite = args.shift();
if (suite !== "frontend" && suite !== "app-frontend") {
	console.error(
		"Usage: node shared/run-e2e.mjs <frontend|app-frontend> [--locale=ru-RU] [--viewport=compact] [--spec=dialogs] [--merge] [playwright args...]",
	);
	process.exit(1);
}

const configPath = `${suite}/playwright.config.mjs`;
const env = { ...process.env };
const locales = [];
const viewports = [];
const passthrough = [];
let hasPartialFlag = false;

for (let i = 0; i < args.length; i++) {
	const arg = args[i];
	if (arg === "--") continue;
	if (arg === "--merge" || arg === "--partial") {
		env.E2E_MERGE = "1";
		continue;
	}
	if (arg.startsWith("--locale=") || arg.startsWith("--locales=")) {
		locales.push(arg.slice(arg.indexOf("=") + 1));
		hasPartialFlag = true;
		continue;
	}
	if ((arg === "--locale" || arg === "--locales") && args[i + 1]) {
		locales.push(args[++i]);
		hasPartialFlag = true;
		continue;
	}
	if (arg.startsWith("--viewport=") || arg.startsWith("--viewports=")) {
		viewports.push(arg.slice(arg.indexOf("=") + 1));
		hasPartialFlag = true;
		continue;
	}
	if ((arg === "--viewport" || arg === "--viewports") && args[i + 1]) {
		viewports.push(args[++i]);
		hasPartialFlag = true;
		continue;
	}
	if (arg.startsWith("--spec=")) {
		const spec = arg.slice("--spec=".length).replace(/\.spec\.mjs$/i, "");
		passthrough.push(`${suite}/specs/${spec}.spec.mjs`);
		hasPartialFlag = true;
		continue;
	}
	if (arg === "--spec" && args[i + 1]) {
		const spec = args[++i].replace(/\.spec\.mjs$/i, "");
		passthrough.push(`${suite}/specs/${spec}.spec.mjs`);
		hasPartialFlag = true;
		continue;
	}
	if (arg === "-g" || arg === "--grep" || arg.startsWith("--grep=")) {
		hasPartialFlag = true;
	}
	passthrough.push(arg);
}

if (locales.length > 0) {
	env.E2E_LOCALES = locales.join(",");
}
if (viewports.length > 0) {
	env.E2E_VIEWPORTS = viewports.join(",");
}
if (hasPartialFlag) {
	env.E2E_MERGE = "1";
}

const playwrightCli = path.join(testsRoot, "node_modules", "@playwright", "test", "cli.js");
const child = spawn(process.execPath, [playwrightCli, "test", "-c", configPath, ...passthrough], {
	cwd: testsRoot,
	env,
	stdio: "inherit",
});

child.on("exit", (code, signal) => {
	if (signal) {
		process.kill(process.pid, signal);
	}
	process.exit(code ?? 1);
});
