import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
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
} from "../../shared/data.mjs";
import { slugifyRoute } from "../../shared/generate-gallery.mjs";
import { discoverRoutes } from "../discover-routes.mjs";
import { createIcmodsBridgeInitScript } from "../icmods-bridge.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.resolve(__dirname, "../../screenshots/app-frontend");
const resultsFile = path.join(screenshotsDir, "results.jsonl");
const apiPort = Number(process.env.E2E_API_PORT || 4100);
const locales = ["en-US", "ru-RU"];
const routes = discoverRoutes();

const bridgeSeed = {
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

function recordResult(entry) {
	fs.appendFileSync(resultsFile, JSON.stringify(entry) + "\n", "utf8");
}

for (const locale of locales) {
	test.describe(`app-frontend smoke [${locale}]`, () => {
		for (const route of routes) {
			test(`${route.pattern} -> ${route.urlPath}`, async ({ browser }) => {
				const context = await browser.newContext({
					locale,
					viewport: { width: 1280, height: 800 },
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

				const page = await context.newPage();
				const errors = [];
				const warnings = [];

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

				await fetch(`http://127.0.0.1:${apiPort}/__e2e/reset`, { method: "POST" }).catch(() => {});

				let durationMs = 0;
				let finalRoute = route.urlPath;
				try {
					const startedAt = Date.now();
					await page.goto(route.urlPath, { waitUntil: "networkidle", timeout: 20_000 });
					durationMs = Date.now() - startedAt;
					await page.waitForTimeout(400);
					const parsedUrl = new URL(page.url());
					finalRoute = parsedUrl.pathname + parsedUrl.search;
					const actualPath = parsedUrl.pathname;
					const expectedPath =
						route.pattern === "/browse/modpack"
							? "/library/discovery"
							: new URL(route.urlPath, "http://127.0.0.1").pathname;
					if (actualPath !== expectedPath) {
						errors.push(`unexpected-redirect: expected ${expectedPath}, got ${actualPath}`);
					}
				} catch (err) {
					errors.push(`navigation: ${err.message}`);
				}

				const unknownCmds = await page.evaluate(() => window.__E2E_UNKNOWN_BRIDGE_CMDS__ || []).catch(() => []);
				for (const cmd of unknownCmds) errors.push(`unmocked-bridge: ${cmd}`);

				const localeCalls = await page.evaluate(() => window.__E2E_CACHE_LOCALE_CALLS__ || []).catch(() => []);
				for (const call of localeCalls) {
					if (call.locale !== locale) {
						errors.push(`locale-mismatch: ${call.cmd} sent ${String(call.locale)}, expected ${locale}`);
					}
				}

				const bodyText = await page.evaluate(() => document.body.innerText || "").catch(() => "");
				if (
					route.urlPath === "/browse/mod" ||
					route.urlPath === "/user/e2e_user" ||
					route.urlPath === "/organization/example-org"
				) {
					const expectedDesc =
						locale === "ru-RU"
							? "Канонический мод для локальных смоук-тестов Playwright."
							: "A clean canonical mod used by local Playwright smoke tests.";
					if (!bodyText.includes(expectedDesc)) {
						errors.push(`missing-localized-list-desc: ${route.urlPath} expected "${expectedDesc}"`);
					}
				}
				if (route.urlPath === "/project/example-mod") {
					const expectedDesc =
						locale === "ru-RU"
							? "Канонический мод для локальных смоук-тестов Playwright."
							: "A clean canonical mod used by local Playwright smoke tests.";
					const expectedHeading = locale === "ru-RU" ? "Пример мода" : "Example Mod";
					if (!bodyText.includes(expectedDesc) || !bodyText.includes(expectedHeading)) {
						errors.push(`missing-localized-project: expected "${expectedDesc}" and "${expectedHeading}"`);
					}
				}
				if (route.urlPath === "/project/example-mod/gallery" && locale === "ru-RU") {
					if (!bodyText.includes("Превью") || !bodyText.includes("Демонстрационное изображение")) {
						errors.push("missing-localized-gallery: expected Russian gallery caption");
					}
				}

				const unmocked = await fetch(`http://127.0.0.1:${apiPort}/__e2e/unmocked`)
					.then((r) => r.json())
					.catch(() => []);
				for (const hit of unmocked) errors.push(`unmocked-api: ${hit}`);

				const relShot = path.join(locale, `${slugifyRoute(route.urlPath)}.png`);
				const absShot = path.join(screenshotsDir, relShot);
				fs.mkdirSync(path.dirname(absShot), { recursive: true });
				await page.screenshot({ path: absShot, fullPage: true }).catch(() => {});

				const filteredErrors = errors.filter(
					(err) => !route.allowErrors.some((allowed) => err.includes(allowed)),
				);

				recordResult({
					locale,
					pattern: route.pattern,
					route: route.urlPath,
					finalRoute,
					status: 200,
					durationMs,
					warnings,
					ok: filteredErrors.length === 0,
					errors: filteredErrors,
					screenshot: relShot,
					capturedAt: new Date().toISOString(),
				});

				await context.close();
				expect(filteredErrors, filteredErrors.join("\n")).toEqual([]);
			});
		}
	});
}
