import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { slugifyRoute } from "../../shared/generate-gallery.mjs";
import { filterLocales } from "../../shared/run-filters.mjs";
import { discoverRoutes } from "../discover-routes.mjs";
import { routeMocks } from "../route-mocks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotsDir = path.resolve(__dirname, "../../screenshots/frontend");
const resultsFile = path.join(screenshotsDir, "results.jsonl");
const apiPort = Number(process.env.E2E_API_PORT || 4100);
const locales = filterLocales(["en-US", "ru-RU"]);
const routes = discoverRoutes();

function recordResult(entry) {
	fs.appendFileSync(resultsFile, JSON.stringify(entry) + "\n", "utf8");
}

function isIgnoredConsoleError(text) {
	return (
		text.includes("Failed to load resource: net::ERR_FAILED") ||
		text.includes("challenges.cloudflare.com") ||
		text.includes("fonts.googleapis.com")
	);
}

for (const locale of locales) {
	test.describe(`frontend smoke [${locale}]`, () => {
		for (const route of routes) {
			test(`${route.pattern} -> ${route.urlPath}`, async ({ browser, baseURL }) => {
				const context = await browser.newContext({
					locale,
					extraHTTPHeaders: { "Accept-Language": locale },
					viewport: { width: 1280, height: 800 },
				});

				const cookies = [{ name: "locale", value: locale, url: baseURL }];
				const token = routeMocks.tokens[route.persona];
				if (token) cookies.push({ name: "auth-token", value: token, url: baseURL, secure: true });
				await context.addCookies(cookies);

				await context.route("**/*", (r) => {
					const url = r.request().url();
					if (
						url.startsWith("http://localhost:") ||
						url.startsWith("http://127.0.0.1:") ||
						url.startsWith("data:") ||
						url.startsWith("blob:")
					) {
						return r.continue();
					}
					return r.abort();
				});

				const page = await context.newPage();
				const errors = [];
				const warnings = [];

				page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
				page.on("console", (msg) => {
					const text = msg.text();
					if (msg.type() === "error" && !isIgnoredConsoleError(text)) {
						errors.push(`console.error: ${text}`);
					}
					if (msg.type() === "warning") {
						if (/hydration/i.test(text)) {
							errors.push(`hydration: ${text}`);
						} else if (!isIgnoredConsoleError(text)) {
							warnings.push(text);
						}
					}
					if (/Cannot load locale data/i.test(text)) {
						errors.push(`i18n: ${text}`);
					}
				});

				await fetch(`http://127.0.0.1:${apiPort}/__e2e/reset`, { method: "POST" }).catch(() => {});

				let status = 0;
				let durationMs = 0;
				let finalRoute = route.urlPath;
				try {
					const startedAt = Date.now();
					const response = await page.goto(route.urlPath, { waitUntil: "networkidle", timeout: 20_000 });
					durationMs = Date.now() - startedAt;
					status = response?.status() ?? 0;
					const parsedUrl = new URL(page.url());
					finalRoute = parsedUrl.pathname + parsedUrl.search;
					if (status >= 500) errors.push(`http: status ${status}`);
					const html = await page.content();
					if (html.includes("__nuxt_error")) errors.push("ssr: __nuxt_error marker found");
					if (/Cannot load locale data/i.test(html)) errors.push("i18n: Cannot load locale data in HTML");
				} catch (err) {
					errors.push(`navigation: ${err.message}`);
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
					persona: route.persona || null,
					status,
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
