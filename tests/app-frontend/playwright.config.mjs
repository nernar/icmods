import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsRoot = path.resolve(__dirname, "..");
const apiPort = Number(process.env.E2E_API_PORT || 4100);
const appPort = Number(process.env.E2E_APP_PORT || 4173);

export default defineConfig({
	testDir: "./specs",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 30_000,
	expect: {
		timeout: 10_000,
	},
	outputDir: "../test-results/app-frontend",
	reporter: [
		["list"],
		["html", { outputFolder: "../playwright-report/app-frontend", open: "never" }],
	],
	globalSetup: "./global-setup.mjs",
	globalTeardown: "./global-teardown.mjs",
	use: {
		baseURL: `http://127.0.0.1:${appPort}`,
		headless: true,
		viewport: { width: 1280, height: 800 },
		ignoreHTTPSErrors: true,
		trace: "retain-on-failure",
	},
	webServer: [
		{
			command: "node shared/mock-api/server.mjs",
			url: `http://127.0.0.1:${apiPort}/__e2e/unmocked`,
			cwd: testsRoot,
			reuseExistingServer: !process.env.CI,
			stdout: "pipe",
			stderr: "pipe",
			env: {
				E2E_API_PORT: String(apiPort),
				E2E_API_MODE: process.env.E2E_API_MODE || "replay",
			},
		},
		{
			command: "node app-frontend/app-server.mjs",
			url: `http://127.0.0.1:${appPort}/`,
			cwd: testsRoot,
			reuseExistingServer: !process.env.CI,
			stdout: "pipe",
			stderr: "pipe",
			env: {
				E2E_APP_PORT: String(appPort),
			},
		},
	],
});
