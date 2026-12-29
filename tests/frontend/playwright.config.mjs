import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "@playwright/test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const testsRoot = path.resolve(__dirname, "..");
const webEntry = path.resolve(testsRoot, "../apps/frontend/.output/server/index.mjs");
const apiPort = Number(process.env.E2E_API_PORT || 4100);
const webPort = Number(process.env.E2E_WEB_PORT || 3000);

export default defineConfig({
	testDir: "./specs",
	fullyParallel: false,
	workers: 1,
	retries: 0,
	timeout: 30_000,
	expect: {
		timeout: 10_000,
	},
	outputDir: "../test-results/frontend",
	reporter: [
		["list"],
		["html", { outputFolder: "../playwright-report/frontend", open: "never" }],
	],
	globalSetup: "./global-setup.mjs",
	globalTeardown: "./global-teardown.mjs",
	use: {
		baseURL: `http://localhost:${webPort}`,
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
			command: `node "${webEntry}"`,
			url: `http://127.0.0.1:${webPort}/`,
			cwd: path.resolve(testsRoot, "../apps/frontend"),
			reuseExistingServer: !process.env.CI,
			timeout: 30_000,
			stdout: "pipe",
			stderr: "pipe",
			env: {
				PORT: String(webPort),
				HOST: "127.0.0.1",
				BASE_URL: `http://127.0.0.1:${apiPort}/v2/`,
				NUXT_API_BASE_URL: `http://127.0.0.1:${apiPort}/v2/`,
				NUXT_PUBLIC_API_BASE_URL: `http://127.0.0.1:${apiPort}/v2/`,
				NUXT_PUBLIC_SITE_URL: `http://localhost:${webPort}`,
				RATE_LIMIT_IGNORE_KEY: "e2e-test-key",
			},
		},
	],
});
