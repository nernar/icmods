import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	collection,
	organization,
	projects,
	projectTranslations,
	publicUsers,
	searchHit,
	tags,
	teamMembers,
	threads,
	versions,
} from "../shared/data.mjs";
import { createIcmodsBridgeInitScript } from "./icmods-bridge.mjs";
import { filterLocales, filterViewports } from "../shared/run-filters.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const screenshotsDir = path.resolve(__dirname, "../screenshots/app-frontend");
export const resultsFile = path.join(screenshotsDir, "results.jsonl");
export const apiPort = Number(process.env.E2E_API_PORT || 4100);

const allLocales = ["en-US", "ru-RU"];
const allViewports = [
	{ key: "tablet", label: "1280×800", width: 1280, height: 800, deviceScaleFactor: 1 },
	{ key: "compact", label: "720×360", width: 720, height: 360, deviceScaleFactor: 2 },
];

export const locales = filterLocales(allLocales);
export const viewports = filterViewports(allViewports);

export const bridgeSeed = {
	projects,
	projectTranslations,
	versions,
	users: publicUsers,
	teamMembers,
	organization,
	collection,
	threads,
	searchHits: projects.map(searchHit),
	tags,
	auth: null,
	settings: {
		theme: "dark",
		collapsed_navigation: false,
		feature_flags: {},
		max_concurrent_downloads: 4,
		max_concurrent_writes: 4,
		default_page: "Library",
		onboarded: true,
		festive_decorations: false,
		telemetry: false,
	},
	profiles: [
		{
			name: "Example Pack",
			path: "example-pack",
			game_version: "1.16.201-arm64",
			loader: "innercore",
			loader_version: "latest",
			groups: [],
			icon_path: null,
			created: "2025-06-15T10:00:00.000Z",
			modified: "2026-12-28T12:00:00.000Z",
			last_played: "2026-12-28T12:00:00.000Z",
			submitted_time_played: 3600,
			recent_time_played: 120,
			install_stage: "installed",
			linked_data: { project_id: "E2EPRJ01", version_id: "E2EVER01", locked: false },
		},
	],
	projectsByProfile: {
		"example-pack": {
			"example-mod.icmod": {
				sha1: "0000000000000000000000000000000000000001",
				project_type: "mod",
				file_name: "example-mod.icmod",
				title: "Example Mod",
				description: "Mock installed mod",
				project_author: "e2e_admin",
				project_version: "1.0.0",
				project_icon: null,
				has_config: true,
				metadata: { project_id: "E2EPRJ01", version_id: "E2EVER01" },
			},
		},
	},
	configsByKey: {
		"example-pack:example-mod.icmod": { enabled: true, debugMode: false },
	},
	logs: [
		{
			filename: "latest.log",
			live: false,
			size: 128,
			modified: "2026-12-28T12:00:00.000Z",
		},
	],
};

export function recordResult(entry) {
	fs.appendFileSync(resultsFile, JSON.stringify(entry) + "\n", "utf8");
}

export async function createAppContext(browser, locale, vp) {
	const context = await browser.newContext({
		locale,
		viewport: { width: vp.width, height: vp.height },
		deviceScaleFactor: vp.deviceScaleFactor || 1,
	});

	await context.addInitScript((lang) => {
		localStorage.setItem("icmods_language", lang);
	}, locale);
	await context.addInitScript(createIcmodsBridgeInitScript(bridgeSeed));

	await context.route("**/*", async (r) => {
		const url = r.request().url();
		if (
			url.startsWith("http://localhost:") ||
			url.startsWith("http://127.0.0.1:") ||
			url.startsWith("data:") ||
			url.startsWith("blob:")
		) {
			return r.continue();
		}
		const parsed = new URL(url);
		if (parsed.hostname === "cdn.inner-core.org" && parsed.pathname.startsWith("/fonts/")) {
			return r.abort();
		}
		if (
			parsed.hostname === "api.inner-core.org" ||
			parsed.hostname === "cdn.inner-core.org" ||
			parsed.hostname === "api.mclo.gs"
		) {
			const localUrl = `http://127.0.0.1:${apiPort}${parsed.pathname}${parsed.search}`;
			const resp = await r.fetch({ url: localUrl });
			return r.fulfill({ response: resp });
		}
		return r.abort();
	});

	return context;
}

export function attachPageCollectors(page, errors, warnings) {
	page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
	page.on("console", (msg) => {
		const text = msg.text();
		if (msg.type() === "error" && !text.includes("net::ERR_FAILED")) {
			errors.push(`console.error: ${text}`);
		}
		if (msg.type() === "warning" && !text.includes("net::ERR_FAILED")) {
			warnings.push(text);
		}
		if (/Cannot load locale data/i.test(text)) {
			errors.push(`i18n: ${text}`);
		}
	});
}

export async function resetMockApi() {
	await fetch(`http://127.0.0.1:${apiPort}/__e2e/reset`, { method: "POST" }).catch(() => {});
}

export async function collectRuntimeErrors(page, locale, errors) {
	const unknownCmds = await page.evaluate(() => window.__E2E_UNKNOWN_BRIDGE_CMDS__ || []).catch(() => []);
	for (const cmd of unknownCmds) errors.push(`unmocked-bridge: ${cmd}`);

	const localeCalls = await page.evaluate(() => window.__E2E_CACHE_LOCALE_CALLS__ || []).catch(() => []);
	for (const call of localeCalls) {
		if (call.locale !== locale) {
			errors.push(`locale-mismatch: ${call.cmd} sent ${String(call.locale)}, expected ${locale}`);
		}
	}

	const unmocked = await fetch(`http://127.0.0.1:${apiPort}/__e2e/unmocked`)
		.then((r) => r.json())
		.catch(() => []);
	for (const hit of unmocked) errors.push(`unmocked-api: ${hit}`);
}

export async function saveScreenshot(page, vp, locale, slug) {
	const relShot = path.join(vp.key, locale, `${slug}.png`);
	const absShot = path.join(screenshotsDir, relShot);
	fs.mkdirSync(path.dirname(absShot), { recursive: true });
	await page.screenshot({ path: absShot, fullPage: true }).catch(() => {});
	return relShot;
}
