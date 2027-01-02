import { expect, test } from "@playwright/test";
import { slugifyRoute } from "../../shared/generate-gallery.mjs";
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

const dialogScenarios = [
	{
		pattern: "dialog:app-settings/appearance",
		route: "/library#app-settings-appearance",
		urlPath: "/library",
		open: async (page) => {
			const btns = page.locator(".app-grid-statusbar section button");
			await btns.nth((await btns.count()) - 2).click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
	{
		pattern: "dialog:app-settings/language",
		route: "/library#app-settings-language",
		urlPath: "/library",
		open: async (page) => {
			const btns = page.locator(".app-grid-statusbar section button");
			await btns.nth((await btns.count()) - 2).click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
			await page.locator(".modal-container.shown .border-divider button").nth(1).click();
		},
	},
	{
		pattern: "dialog:app-settings/privacy",
		route: "/library#app-settings-privacy",
		urlPath: "/library",
		open: async (page) => {
			const btns = page.locator(".app-grid-statusbar section button");
			await btns.nth((await btns.count()) - 2).click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
			await page.locator(".modal-container.shown .border-divider button").nth(2).click();
		},
	},
	{
		pattern: "dialog:app-settings/performance",
		route: "/library#app-settings-performance",
		urlPath: "/library",
		open: async (page) => {
			const btns = page.locator(".app-grid-statusbar section button");
			await btns.nth((await btns.count()) - 2).click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
			await page.locator(".modal-container.shown .border-divider button").nth(3).click();
		},
	},
	{
		pattern: "dialog:sign-in",
		route: "/library#sign-in",
		urlPath: "/library",
		open: async (page) => {
			await page.locator(".app-grid-statusbar section button").last().click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
	{
		pattern: "dialog:create-modpack",
		route: "/library#create-modpack",
		urlPath: "/library",
		open: async (page) => {
			await page.locator(".joined-buttons button").first().click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
	{
		pattern: "dialog:instance-settings/general",
		route: "/instance/example-pack#settings-general",
		urlPath: "/instance/example-pack",
		open: async (page) => {
			await page.locator('.app-viewport button:has(svg circle[cx="12"][cy="12"][r="3"])').first().click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
	{
		pattern: "dialog:instance-settings/installation",
		route: "/instance/example-pack#settings-installation",
		urlPath: "/instance/example-pack",
		open: async (page) => {
			await page.locator('.app-viewport button:has(svg circle[cx="12"][cy="12"][r="3"])').first().click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
			await page.locator(".modal-container.shown .border-divider button").nth(1).click();
		},
	},
	{
		pattern: "dialog:export-modpack",
		route: "/instance/example-pack#export-modpack",
		urlPath: "/instance/example-pack",
		open: async (page) => {
			const settingsBtn = page.locator('.app-viewport button:has(svg circle[cx="12"][cy="12"][r="3"])').first();
			await settingsBtn.locator("xpath=following::button[1]").click();
			await page.getByText(/Export modpack|Экспортировать сборку/i).click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
	{
		pattern: "dialog:remove-mod-confirm",
		route: "/instance/example-pack#remove-mod-confirm",
		urlPath: "/instance/example-pack",
		open: async (page) => {
			await page
				.locator('input[id^="mod-"][id$="-toggle"]')
				.first()
				.locator("xpath=following::button[2]")
				.click();
			await page.locator(".modal-container.shown").waitFor({ state: "visible" });
		},
	},
];

for (const vp of viewports) {
	for (const locale of locales) {
		test.describe(`app-frontend dialogs [${vp.key}/${locale}]`, () => {
			for (const scenario of dialogScenarios) {
				test(scenario.pattern, async ({ browser }) => {
					const context = await createAppContext(browser, locale, vp);
					const page = await context.newPage();
					const errors = [];
					const warnings = [];
					attachPageCollectors(page, errors, warnings);

					await resetMockApi();

					let durationMs = 0;
					try {
						const startedAt = Date.now();
						await page.goto(scenario.urlPath, { waitUntil: "networkidle", timeout: 20_000 });
						await page.waitForTimeout(300);
						await scenario.open(page);
						await page.waitForTimeout(350);
						durationMs = Date.now() - startedAt;
					} catch (err) {
						errors.push(`dialog: ${err.message}`);
					}

					await collectRuntimeErrors(page, locale, errors);

					const relShot = await saveScreenshot(page, vp, locale, slugifyRoute(scenario.pattern));

					recordResult({
						locale,
						viewport: vp.key,
						viewportLabel: vp.label,
						pattern: scenario.pattern,
						route: scenario.route,
						finalRoute: scenario.route,
						status: 200,
						durationMs,
						warnings,
						ok: errors.length === 0,
						errors,
						screenshot: relShot,
						capturedAt: new Date().toISOString(),
					});

					await context.close();
					expect(errors, errors.join("\n")).toEqual([]);
				});
			}
		});
	}
}
