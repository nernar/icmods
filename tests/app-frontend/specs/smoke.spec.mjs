import { expect, test } from "@playwright/test";
import { slugifyRoute } from "../../shared/generate-gallery.mjs";
import { discoverRoutes } from "../discover-routes.mjs";
import {
	attachPageCollectors,
	collectRuntimeErrors,
	createAppContext,
	locales,
	recordResult,
	resetMockApi,
	saveScreenshot,
	viewports,
} from "../fixtures.mjs";

const routes = discoverRoutes();

for (const vp of viewports) {
	for (const locale of locales) {
		test.describe(`app-frontend smoke [${vp.key}/${locale}]`, () => {
			for (const route of routes) {
				test(`${route.pattern} -> ${route.urlPath}`, async ({ browser }) => {
					const context = await createAppContext(browser, locale, vp);
					const page = await context.newPage();
					const errors = [];
					const warnings = [];
					attachPageCollectors(page, errors, warnings);

					await resetMockApi();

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
							errors.push(
								`missing-localized-project: expected "${expectedDesc}" and "${expectedHeading}"`,
							);
						}
					}
					if (route.urlPath === "/project/example-mod/gallery" && locale === "ru-RU") {
						if (!bodyText.includes("Превью") || !bodyText.includes("Демонстрационное изображение")) {
							errors.push("missing-localized-gallery: expected Russian gallery caption");
						}
					}

					await collectRuntimeErrors(page, locale, errors);

					const relShot = await saveScreenshot(page, vp, locale, slugifyRoute(route.urlPath));
					const filteredErrors = errors.filter(
						(err) => !route.allowErrors.some((allowed) => err.includes(allowed)),
					);

					recordResult({
						locale,
						viewport: vp.key,
						viewportLabel: vp.label,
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
}
