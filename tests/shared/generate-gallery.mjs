import fs from "node:fs";
import path from "node:path";
import { dedupeResults } from "./run-filters.mjs";

function escapeHtml(text) {
	return String(text)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

const BRAND_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="28" height="28" aria-hidden="true">
	<defs>
		<clipPath id="icLogoInner"><path d="m512 512h-512l512-512z" fill="none"/></clipPath>
		<clipPath id="icLogoOuter"><path d="m0 512v-512h512z" fill="none"/></clipPath>
	</defs>
	<g clip-path="url(#icLogoInner)">
		<circle cx="256" cy="256" r="256" fill="#1aa6b7"/>
		<path d="m293.94 89.587c97.43 15.431 163.9 106.92 148.47 204.35-15.431 97.43-106.92 163.9-204.35 148.47-97.43-15.431-163.9-106.92-148.47-204.35 15.431-97.43 106.92-163.9 204.35-148.47z" fill="#fc8b11"/>
		<path d="m274.74 104.81-17.01 35.797-22.621 3.5827-27.239-28.789-29.546 15.054 7.2812 38.959-16.195 16.196-38.959-7.2806-15.055 29.546 28.79 27.238-3.5831 22.623-35.798 17.009 5.1883 32.752 39.302 5.1147 10.398 20.407-18.964 34.802 23.448 23.448 34.802-18.962 20.407 10.398 5.1159 39.302 32.751 5.1873 17.01-35.797 22.621-3.5827 27.239 28.789 29.546-15.054-7.2812-38.959 16.195-16.196 38.959 7.2806 15.055-29.546-28.79-27.238 3.5831-22.623 35.798-17.009-5.1883-32.752-39.302-5.1147-10.398-20.407 18.964-34.802-23.448-23.448-34.802 18.962-20.407-10.398-5.1159-39.302zm3.6693 82.818a79.351 79.351 0 0 1 65.961 90.787 79.351 79.351 0 0 1-90.787 65.961 79.351 79.351 0 0 1-65.961-90.787 79.351 79.351 0 0 1 90.787-65.961z" fill="#ffddb8"/>
		<path d="m64.252 425.61 361.36-361.36 22.135 22.135-361.36 361.36z" fill="#1aa6b7"/>
	</g>
	<g clip-path="url(#icLogoOuter)">
		<circle cx="256" cy="256" r="256" fill="#88fefe"/>
		<path d="m232.28 26.32-16.021 54.379-31.156 10.123-44.924-34.576-38.373 27.879 19.003 53.41-19.255 26.504-56.668-1.568-14.658 45.109 46.768 32.04v32.761l-46.768 32.039 14.658 45.11 56.668-1.568 19.255 26.503-19.003 53.411 38.373 27.879 44.924-34.577 31.156 10.123 16.021 54.379h47.43l16.022-54.379 31.156-10.123 44.924 34.577 38.373-27.879-19.004-53.411 19.256-26.503 56.668 1.568 14.658-45.11-46.768-32.039v-32.761l46.768-32.04-14.658-45.109-56.668 1.568-19.256-26.504 19.004-53.41-38.373-27.879-44.924 34.576-31.156-10.123-16.022-54.379zm23.715 116.18c62.685 0 113.5 50.816 113.5 113.5 0 62.685-50.815 113.5-113.5 113.5-62.684 0-113.5-50.816-113.5-113.5 0-62.684 50.816-113.5 113.5-113.5z" fill="#fff"/>
	</g>
</svg>`;

const SEARCH_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const EXTERNAL_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
const CHECK_CIRCLE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>`;
const X_CIRCLE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
const LANGUAGES_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>`;
const GRID_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`;
const LIST_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>`;
const X_ICON_SVG = `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"/></svg>`;
const LEFT_ARROW_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>`;
const RIGHT_ARROW_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
const UNDO_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>`;
const USER_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
const USERS_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`;
const SHIELD_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`;
const MONITOR_SMARTPHONE_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h8"/><path d="M10 19v-3.96 3.15"/><path d="M7 19h5"/><rect width="6" height="10" x="16" y="12" rx="2"/></svg>`;
const MONITOR_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>`;
const SMARTPHONE_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/></svg>`;
const WARNING_ICON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
const CHEVRON_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;

function viewportPriority(viewport) {
	const lower = String(viewport || "").toLowerCase();
	if (lower === "tablet" || lower === "desktop") return 0;
	if (lower === "compact" || lower === "mobile" || lower === "phone") return 1;
	return 2;
}

function compareViewport(a, b) {
	const pDiff = viewportPriority(a) - viewportPriority(b);
	if (pDiff !== 0) return pDiff;
	return String(a || "").localeCompare(String(b || ""));
}

function isModeratorPersona(persona) {
	const lower = String(persona || "").toLowerCase();
	return lower === "admin" || lower === "moderator";
}

function localePriority(locale) {
	const lower = String(locale || "").toLowerCase();
	if (lower.startsWith("en")) return 0;
	if (lower.startsWith("ru")) return 1;
	return 2;
}

function compareLocale(a, b) {
	const pDiff = localePriority(a) - localePriority(b);
	if (pDiff !== 0) return pDiff;
	return String(a).localeCompare(String(b));
}

function readPngSize(filePath) {
	let fd = null;
	try {
		fd = fs.openSync(filePath, "r");
		const buf = Buffer.alloc(24);
		const bytesRead = fs.readSync(fd, buf, 0, 24, 0);
		if (
			bytesRead >= 24 &&
			buf.readUInt32BE(0) === 0x89504e47 &&
			buf.readUInt32BE(4) === 0x0d0a1a0a &&
			buf.toString("ascii", 12, 16) === "IHDR"
		) {
			return {
				width: buf.readUInt32BE(16),
				height: buf.readUInt32BE(20),
			};
		}
		return null;
	} catch {
		return null;
	} finally {
		if (fd !== null) {
			try {
				fs.closeSync(fd);
			} catch {}
		}
	}
}

function formatDuration(ms) {
	if (!Number.isFinite(ms) || ms <= 0) return "";
	if (ms < 1000) return `${Math.round(ms)} ms`;
	return `${(ms / 1000).toFixed(2)} s`;
}

function normalizeRouteForCompare(value) {
	try {
		const url = new URL(value, "http://localhost");
		return url.pathname + decodeURIComponent(url.search);
	} catch {
		return value;
	}
}

function readRunMeta(screenshotsDir) {
	const metaFile = path.join(screenshotsDir, "run-meta.json");
	try {
		if (fs.existsSync(metaFile)) {
			const parsed = JSON.parse(fs.readFileSync(metaFile, "utf8"));
			if (parsed && parsed.commit) return parsed;
		}
	} catch {}
	return { commit: "", dirty: false };
}

function buildGroups(rawItems, baseUrl, screenshotsDir) {
	const map = new Map();
	for (const item of rawItems) {
		const key = `${item.pattern}\0${item.route}`;
		let group = map.get(key);
		if (!group) {
			group = {
				pattern: item.pattern,
				route: item.route,
				externalUrl: baseUrl
					? `${baseUrl.replace(/\/+$/, "")}${item.route.startsWith("/") ? "" : "/"}${item.route}`
					: "",
				persona: item.persona || "",
				variants: [],
			};
			map.set(key, group);
		}
		if (!group.persona && item.persona) group.persona = item.persona;
		const errText = item.errors && item.errors.length > 0 ? item.errors.join("\n") : "";
		const warningList = Array.isArray(item.warnings) ? item.warnings : [];
		const pngSize = screenshotsDir ? readPngSize(path.join(screenshotsDir, item.screenshot)) : null;
		group.variants.push({
			locale: item.locale,
			viewport: item.viewport || "",
			viewportLabel: item.viewportLabel || item.viewport || "",
			ok: Boolean(item.ok),
			statusLabel: item.status ? `HTTP ${item.status}` : item.ok ? "Pass" : "Fail",
			src: item.screenshot.replace(/\\/g, "/"),
			resolution: pngSize ? `${pngSize.width}×${pngSize.height}` : "",
			durationLabel: formatDuration(item.durationMs),
			finalRoute:
				item.finalRoute && normalizeRouteForCompare(item.finalRoute) !== normalizeRouteForCompare(item.route)
					? item.finalRoute
					: "",
			persona: item.persona || "",
			isMod: isModeratorPersona(item.persona),
			warningsCount: warningList.length,
			warningsText: warningList.join("\n"),
			errors: errText,
		});
	}

	const groups = [...map.values()];
	for (const group of groups) {
		group.variants.sort((a, b) => compareViewport(a.viewport, b.viewport) || compareLocale(a.locale, b.locale));
		group.isMod = group.variants.some((v) => v.isMod);
		group.anyFail = group.variants.some((v) => !v.ok);
		group.warningsCount = group.variants.reduce((sum, v) => sum + v.warningsCount, 0);
	}

	groups.sort((a, b) => {
		const failDiff = (a.anyFail ? 0 : 1) - (b.anyFail ? 0 : 1);
		if (failDiff !== 0) return failDiff;
		return String(a.pattern).localeCompare(String(b.pattern));
	});

	return groups;
}

export function createGalleryTeardown(screenshotsDir, title, { baseUrl = null } = {}) {
	const resultsFile = path.join(screenshotsDir, "results.jsonl");
	return async function generateGallery() {
		if (!fs.existsSync(resultsFile)) return;
		const parsedItems = fs
			.readFileSync(resultsFile, "utf8")
			.split(/\r?\n/)
			.filter(Boolean)
			.map((line) => JSON.parse(line));
		const rawItems = dedupeResults(parsedItems);
		if (rawItems.length !== parsedItems.length) {
			fs.writeFileSync(resultsFile, rawItems.map((item) => JSON.stringify(item)).join("\n") + "\n", "utf8");
		}

		const runMeta = readRunMeta(screenshotsDir);
		const commitLabel = runMeta.commit ? `${runMeta.commit}${runMeta.dirty ? "*" : ""}` : "";
		const groups = buildGroups(rawItems, baseUrl, screenshotsDir);
		const allLocales = Array.from(new Set(rawItems.map((i) => i.locale))).sort(compareLocale);
		const allViewports = Array.from(new Set(rawItems.map((i) => i.viewport || "").filter(Boolean))).sort(
			compareViewport,
		);
		const hasMultipleViewports = allViewports.length >= 2;
		const hasModGroups = groups.some((g) => g.isMod);
		const hasNonModGroups = groups.some((g) => !g.isMod);
		const hasRoleSwitch = hasModGroups && hasNonModGroups;
		const defaultLocales = allLocales.slice(0, 2);
		const passed = groups.filter((g) => !g.anyFail).length;
		const failed = groups.length - passed;

		const viewportSwitchHtml = hasMultipleViewports
			? `<button type="button" class="icon-switch-btn" id="viewportSwitch" title="Viewport: Both (${escapeHtml(allViewports.slice(0, 2).join(" & "))})" aria-label="Viewport: Both">${MONITOR_SMARTPHONE_SVG}</button>`
			: "";
		const roleSwitchHtml = hasRoleSwitch
			? `<button type="button" class="icon-switch-btn" id="roleSwitch" title="Access: All routes" aria-label="Access: All routes">${USERS_ICON_SVG}</button>`
			: "";

		const langOptionsHtml = allLocales
			.map((loc) => {
				const order = defaultLocales.indexOf(loc);
				return `<button type="button" class="dropdown-option${order !== -1 ? " selected" : ""}" data-locale-option="${escapeHtml(loc)}" aria-pressed="${order !== -1 ? "true" : "false"}">
					<span class="order-badge">${order !== -1 ? order + 1 : ""}</span>
					<span class="option-label">${escapeHtml(loc)}</span>
				</button>`;
			})
			.join("\n\t\t\t\t\t");

		const cards = groups
			.map((group, idx) => {
				const statusKey = group.anyFail ? "fail" : "pass";
				const primaryStatus = group.anyFail
					? group.variants.find((v) => !v.ok)?.statusLabel || "Fail"
					: group.variants[0]?.statusLabel || "Pass";

				const subtitleHtml = group.externalUrl
					? `<a class="card-subtitle-link" href="${escapeHtml(group.externalUrl)}" target="_blank" rel="noopener" title="${escapeHtml(group.externalUrl)}">
							<span>${escapeHtml(group.route)}</span>
							${EXTERNAL_ICON_SVG}
						</a>`
					: `<p class="card-subtitle">${escapeHtml(group.route)}</p>`;

				const variantsJson = JSON.stringify(group.variants).replace(/</g, "\\u003c");
				const errSearch = group.variants
					.filter((v) => v.errors)
					.map((v) => v.errors)
					.join(" ")
					.toLowerCase();
				const localesSearch = group.variants.map((v) => v.locale).join(" ");
				const viewportsSearch = group.variants.map((v) => `${v.viewport} ${v.viewportLabel}`).join(" ");
				const searchBlob =
					`${group.pattern} ${group.route} ${localesSearch} ${viewportsSearch} ${group.persona} ${primaryStatus} ${errSearch}`.toLowerCase();

				const initialShots = group.variants.filter((v) => defaultLocales.includes(v.locale));
				const shotCount = initialShots.length || 1;
				const mediaClass = shotCount >= 3 ? " has-four-thumbs" : shotCount === 2 ? " has-two-thumbs" : "";
				const mediaKey = initialShots.map((v) => `${v.viewport}:${v.locale}`).join(",");
				const thumbsHtml = initialShots
					.map((v) => {
						const label = v.viewport ? `${v.viewportLabel || v.viewport}, ${v.locale}` : v.locale;
						return `<button type="button" class="card-thumb" data-open-locale="${escapeHtml(v.locale)}" data-open-viewport="${escapeHtml(v.viewport)}" aria-label="Open ${escapeHtml(group.pattern)} (${escapeHtml(label)})"><img loading="lazy" src="${escapeHtml(v.src)}" alt="${escapeHtml(group.pattern)} (${escapeHtml(label)})" /></button>`;
					})
					.join("");

				const localeKeys = Array.from(new Set(group.variants.map((v) => v.locale)));
				const localesHtml = localeKeys
					.map((loc) => {
						const failedLoc = group.variants.some((v) => v.locale === loc && !v.ok);
						return `<span class="${failedLoc ? "locale-fail" : ""}">${escapeHtml(loc)}</span>`;
					})
					.join(", ");

				const vpKeys = Array.from(new Set(group.variants.map((v) => v.viewport).filter(Boolean)));
				const viewportsCatHtml =
					hasMultipleViewports && vpKeys.length > 0
						? `<span class="cat-item">${MONITOR_SMARTPHONE_SVG}<span>${vpKeys
								.map((vp) => {
									const failedVp = group.variants.some((v) => v.viewport === vp && !v.ok);
									return `<span class="${failedVp ? "locale-fail" : ""}">${escapeHtml(vp)}</span>`;
								})
								.join(", ")}</span></span>`
						: "";

				const errBlocks = group.variants
					.filter((v) => v.errors)
					.map((v) => {
						const prefix = v.viewport ? `${v.viewport}/${v.locale}` : v.locale;
						return group.variants.length > 1 ? `[${prefix}]\n${v.errors}` : v.errors;
					})
					.join("\n\n");

				const personaCatHtml = group.persona
					? `<span class="cat-item">${group.isMod ? SHIELD_ICON_SVG : USER_ICON_SVG}<span>${escapeHtml(group.persona)}</span></span>`
					: "";
				const warningsCatHtml =
					group.warningsCount > 0
						? `<span class="cat-item cat-warn" title="Console warnings">${WARNING_ICON_SVG}<span>${group.warningsCount}</span></span>`
						: "";

				return `<article class="project-card ${statusKey}${mediaClass}" data-index="${idx}" data-status="${statusKey}" data-mod="${group.isMod ? "1" : "0"}" data-pattern="${escapeHtml(group.pattern)}" data-route="${escapeHtml(group.route)}" data-external-url="${escapeHtml(group.externalUrl)}" data-search="${escapeHtml(searchBlob)}" data-variants='${escapeHtml(variantsJson)}'>
					<div class="card-media" data-media-key="${escapeHtml(mediaKey)}">
						${thumbsHtml}
					</div>
					<div class="card-details">
						<div class="card-meta">
							<h3 class="card-title">${escapeHtml(group.pattern)}</h3>
							${subtitleHtml}
							<div class="card-categories">
								<span class="cat-item cat-status ${group.anyFail ? "cat-fail" : "cat-pass"}">${group.anyFail ? X_CIRCLE_SVG : CHECK_CIRCLE_SVG}<span>${escapeHtml(primaryStatus)}</span></span>
								<span class="cat-item">${LANGUAGES_ICON_SVG}<span>${localesHtml}</span></span>
								${viewportsCatHtml}
								${personaCatHtml}
								${warningsCatHtml}
							</div>
						</div>
						<pre class="card-errors"${errBlocks ? "" : ' style="display:none;"'}>${escapeHtml(errBlocks)}</pre>
					</div>
				</article>`;
			})
			.join("\n");

		const html = `<!doctype html>
<html lang="en" class="dark-mode">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${escapeHtml(title)} (${passed} Pass / ${failed} Fail)</title>
	<style>
		:root {
			--color-bg: #16181c;
			--color-raised-bg: #26292f;
			--color-dropdown-bg: #2e323a;
			--color-button-bg: hsl(222, 13%, 30%);
			--color-button-bg-hover: #494f58;
			--color-divider: #474b54;
			--color-text: #b0bac5;
			--color-text-dark: #ecf9fb;
			--color-secondary: #96a2b0;
			--color-icon: #96a2b0;
			--color-brand: #88fefe;
			--color-brand-highlight: rgba(29, 190, 210, 0.25);
			--color-brand-shadow: rgba(29, 190, 210, 0.7);
			--color-green: #1bd96a;
			--color-green-highlight: rgba(27, 217, 106, 0.2);
			--color-red: #ff496e;
			--color-red-highlight: rgba(255, 73, 110, 0.22);
			--color-orange: #ffa347;
			--color-warning-banner-text: hsl(0, 100%, 96%);
			--color-warning-banner-bg: hsl(356, 18%, 18%);
			--color-warning-banner-side: hsl(357, 78%, 40%);
			--shadow-card: rgba(0, 0, 0, 0.25) 0px 2px 4px 0px;
			--shadow-floating: 0px 8px 24px rgba(0, 0, 0, 0.45);
			--size-rounded-xs: 0.5rem;
			--size-rounded-sm: 0.75rem;
			--size-rounded-card: 1rem;
			--font-standard: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Oxygen, Ubuntu, Roboto, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif;
			--mono-font: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
		}

		* { box-sizing: border-box; }

		html, body {
			margin: 0;
			padding: 0;
			background-color: var(--color-bg);
			color: var(--color-text);
			font-family: var(--font-standard);
			font-size: 15px;
			font-weight: 500;
			color-scheme: dark;
			min-height: 100vh;
			line-height: 1.4;
		}

		a { color: inherit; text-decoration: none; }
		button, input { font-family: inherit; }

		button:focus-visible, a:focus-visible {
			outline: 2px solid var(--color-brand);
			outline-offset: 2px;
		}

		.shell {
			max-width: 80rem;
			margin: 0 auto;
			padding: 0 1.25rem 2.5rem;
		}

		/* Row 1: Header with brand + Status NavTabs + Languages (max 2) dropdown */
		.navbar {
			min-height: 4rem;
			padding: 0.75rem 0;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 1rem;
			flex-wrap: wrap;
		}

		.brand {
			display: inline-flex;
			align-items: center;
			gap: 0.6rem;
			color: var(--color-text-dark);
			font-weight: 500;
			font-size: 1.15rem;
			letter-spacing: -0.015em;
			white-space: nowrap;
		}

		.brand-commit {
			color: var(--color-secondary);
			font-size: 0.85rem;
			font-weight: 400;
			font-family: var(--mono-font);
		}

		.brand svg { width: 1.75rem; height: 1.75rem; flex: 0 0 auto; }

		.header-filters {
			display: flex;
			align-items: center;
			gap: 0.65rem;
			flex-wrap: wrap;
		}

		.reset-icon-btn {
			display: none;
			align-items: center;
			justify-content: center;
			width: 2.5rem;
			height: 2.5rem;
			padding: 0;
			border: none;
			border-radius: 0.75rem;
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
			color: var(--color-secondary);
			cursor: pointer;
			transition: background-color 0.15s ease, color 0.15s ease;
			flex: 0 0 auto;
		}

		.reset-icon-btn.visible { display: inline-flex; }
		.reset-icon-btn svg { width: 1.05rem; height: 1.05rem; }
		.reset-icon-btn:hover { background-color: #2f333b; color: var(--color-text-dark); }

		.icon-switch-btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 2.5rem;
			height: 2.5rem;
			padding: 0;
			border: none;
			border-radius: 0.75rem;
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
			color: var(--color-secondary);
			cursor: pointer;
			transition: background-color 0.15s ease, color 0.15s ease;
			flex: 0 0 auto;
		}

		.icon-switch-btn svg { width: 1.1rem; height: 1.1rem; }
		.icon-switch-btn:hover { background-color: #2f333b; color: var(--color-text-dark); }
		.icon-switch-btn.is-filtered {
			background-color: var(--color-brand-highlight);
			color: var(--color-brand);
		}
		.icon-switch-btn.is-filtered:hover {
			background-color: rgba(29, 190, 210, 0.34);
			color: var(--color-brand);
		}

		.navtabs {
			display: inline-flex;
			align-items: center;
			gap: 0.25rem;
			padding: 0.25rem;
			border-radius: 1rem;
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
		}

		.navtab-btn {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			padding: 0.45rem 0.9rem;
			border: none;
			border-radius: 0.75rem;
			background: transparent;
			color: var(--color-secondary);
			font-size: 0.875rem;
			font-weight: 700;
			cursor: pointer;
			transition: background-color 0.15s ease, color 0.15s ease;
			white-space: nowrap;
		}

		.navtab-btn svg { width: 1.05rem; height: 1.05rem; flex: 0 0 auto; }
		.navtab-btn:hover { color: var(--color-text-dark); background: rgba(255, 255, 255, 0.05); }

		.navtab-btn[data-status="pass"].active {
			background-color: var(--color-green-highlight);
			color: var(--color-green);
		}

		.navtab-btn[data-status="fail"].active {
			background-color: var(--color-red-highlight);
			color: var(--color-red);
		}

		.tab-count {
			font-size: 0.78rem;
			font-weight: 700;
			opacity: 0.82;
		}

		/* Unified custom DropdownSelect matching site styling */
		.dropdown { position: relative; }

		.dropdown-trigger {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			height: 2.5rem;
			padding: 0 0.85rem;
			border: none;
			border-radius: 0.75rem;
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
			color: var(--color-text-dark);
			font-size: 0.875rem;
			font-weight: 700;
			cursor: pointer;
			transition: background-color 0.12s ease, border-radius 0.12s ease;
			white-space: nowrap;
		}

		.dropdown-trigger:hover { background-color: #2f333b; }
		.dropdown-trigger .prefix { color: var(--color-text-dark); font-weight: 700; }
		.dropdown-trigger .value { color: var(--color-secondary); font-weight: 600; }
		.dropdown-trigger svg { width: 1rem; height: 1rem; color: var(--color-secondary); flex: 0 0 auto; }
		.dropdown-trigger .chevron { display: inline-flex; transition: transform 0.18s ease; }

		.dropdown.open .dropdown-trigger {
			border-radius: 0.75rem 0.75rem 0 0;
			background-color: var(--color-dropdown-bg);
		}
		.dropdown.open .dropdown-trigger .chevron { transform: rotate(180deg); }

		.dropdown-menu {
			position: absolute;
			top: 100%;
			left: 0;
			min-width: 100%;
			width: max-content;
			max-width: min(20rem, 90vw);
			padding: 0.25rem 0;
			border-radius: 0 0 0.75rem 0.75rem;
			background-color: var(--color-dropdown-bg);
			box-shadow: var(--shadow-floating);
			display: none;
			flex-direction: column;
			z-index: 30;
			overflow: hidden;
		}

		.dropdown.align-right .dropdown-menu {
			left: auto;
			right: 0;
			border-radius: 0 0 0.75rem 0.75rem;
		}

		.dropdown.open .dropdown-menu { display: flex; }

		.dropdown-item,
		.dropdown-option {
			display: flex;
			align-items: center;
			gap: 0.6rem;
			width: 100%;
			border: none;
			background: transparent;
			color: var(--color-text);
			font-size: 0.875rem;
			font-weight: 500;
			padding: 0.55rem 0.9rem;
			text-align: left;
			cursor: pointer;
			white-space: nowrap;
			transition: background-color 0.12s ease, color 0.12s ease;
		}

		.dropdown-item:hover,
		.dropdown-option:hover:not(:disabled) {
			background-color: rgba(255, 255, 255, 0.06);
			color: var(--color-text-dark);
		}

		.dropdown-item.selected {
			color: var(--color-brand);
			font-weight: 700;
			background-color: rgba(29, 190, 210, 0.12);
		}

		.dropdown-option.selected {
			color: var(--color-text-dark);
			font-weight: 700;
		}

		.dropdown-option:disabled {
			opacity: 0.45;
			cursor: not-allowed;
		}

		.order-badge {
			width: 1.15rem;
			height: 1.15rem;
			border-radius: 0.35rem;
			background: rgba(255, 255, 255, 0.08);
			color: var(--color-secondary);
			font-size: 0.72rem;
			font-weight: 800;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex: 0 0 auto;
		}

		.dropdown-option.selected .order-badge {
			background: var(--color-brand-highlight);
			color: var(--color-brand);
		}

		.option-label { flex: 1 1 auto; }

		/* Row 2: Search + Sort + View toggle + Showing count */
		.controls-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.65rem;
			margin: 0.35rem 0 1rem;
		}

		.search-wrap {
			position: relative;
			flex: 1 1 260px;
			display: flex;
			align-items: center;
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-sm);
			box-shadow: var(--shadow-card);
		}

		.search-wrap svg {
			position: absolute;
			left: 0.85rem;
			width: 1rem;
			height: 1rem;
			color: var(--color-secondary);
			pointer-events: none;
		}

		.search-wrap input {
			width: 100%;
			min-height: 2.5rem;
			border: none;
			border-radius: var(--size-rounded-sm);
			background: transparent;
			color: var(--color-text-dark);
			padding: 0.5rem 2.3rem 0.5rem 2.45rem;
			font-size: 0.9rem;
			font-weight: 500;
			outline: none;
		}

		.search-wrap input::placeholder { color: var(--color-secondary); opacity: 0.8; }
		.search-wrap input:focus { box-shadow: 0 0 0 0.2rem var(--color-brand-shadow); }

		.clear-btn {
			position: absolute;
			right: 0.45rem;
			width: 1.65rem;
			height: 1.65rem;
			border: none;
			border-radius: 0.4rem;
			background: transparent;
			color: var(--color-secondary);
			display: none;
			align-items: center;
			justify-content: center;
			cursor: pointer;
			padding: 0;
		}

		.clear-btn svg { position: static; width: 0.95rem; height: 0.95rem; pointer-events: none; }
		.clear-btn.visible { display: inline-flex; }
		.clear-btn:hover { background: var(--color-button-bg); color: var(--color-text-dark); }

		.view-tabs {
			display: inline-flex;
			align-items: center;
			gap: 0.2rem;
			padding: 0.2rem;
			min-height: 2.5rem;
			border-radius: var(--size-rounded-sm);
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
		}

		.view-btn {
			width: 2.1rem;
			height: 2.1rem;
			border: none;
			border-radius: 0.5rem;
			background: transparent;
			color: var(--color-secondary);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			cursor: pointer;
			transition: background-color 0.15s ease, color 0.15s ease;
		}

		.view-btn svg { width: 1.05rem; height: 1.05rem; }
		.view-btn:hover { color: var(--color-text-dark); }
		.view-btn.active {
			background-color: var(--color-brand-highlight);
			color: var(--color-brand);
		}

		.results-count {
			font-size: 0.85rem;
			color: var(--color-secondary);
			white-space: nowrap;
			margin-left: auto;
		}

		.results-count strong { color: var(--color-text-dark); }

		/* Cards grid */
		.results-grid {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
			gap: 0.85rem;
		}

		.results-grid.view-list {
			grid-template-columns: 1fr;
			gap: 0.5rem;
		}

		.project-card {
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-card);
			box-shadow: var(--shadow-card);
			overflow: hidden;
			display: flex;
			flex-direction: column;
			outline: 2px solid transparent;
			outline-offset: -2px;
			cursor: pointer;
			transition: box-shadow 0.15s ease, outline-color 0.15s ease;
		}

		.project-card:hover { box-shadow: var(--shadow-floating); }
		.project-card.fail { outline-color: var(--color-red); }

		/* Clean unobstructed media slot (1 or 2 full-bleed images, NO language overlays) */
		.card-media {
			display: grid;
			grid-template-columns: 1fr;
			gap: 2px;
			width: 100%;
			aspect-ratio: 16 / 10;
			padding: 0;
			border: none;
			background: var(--color-bg);
			overflow: hidden;
		}

		.project-card.has-two-thumbs .card-media {
			grid-template-columns: 1fr 1fr;
			aspect-ratio: 16 / 5;
		}

		.project-card.has-four-thumbs .card-media {
			grid-template-columns: 1fr 1fr;
			grid-template-rows: 1fr 1fr;
			aspect-ratio: 16 / 10;
		}

		.card-thumb {
			display: block;
			width: 100%;
			height: 100%;
			min-width: 0;
			min-height: 0;
			padding: 0;
			border: none;
			background: transparent;
			cursor: zoom-in;
			overflow: hidden;
		}

		.card-media img {
			width: 100%;
			height: 100%;
			object-fit: cover;
			object-position: top;
			display: block;
			transition: filter 0.15s ease;
		}

		.card-thumb:hover img { filter: brightness(0.9); }

		.card-details {
			display: flex;
			flex-direction: column;
			min-width: 0;
		}

		.card-meta {
			padding: 0.85rem 1rem 0.9rem;
			display: flex;
			flex-direction: column;
			gap: 0.25rem;
			min-width: 0;
		}

		/* Up to 2 lines for both titles and subtitles */
		.card-title {
			margin: 0;
			font-size: 1rem;
			font-weight: 800;
			color: var(--color-text-dark);
			line-height: 1.2;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
			word-break: break-word;
		}

		.card-subtitle {
			margin: 0;
			color: var(--color-secondary);
			font-size: 0.8rem;
			font-weight: 500;
			line-height: 1.22;
			display: -webkit-box;
			-webkit-line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
			word-break: break-all;
		}

		.card-subtitle-link {
			display: inline-flex;
			align-items: center;
			gap: 0.35rem;
			width: fit-content;
			max-width: 100%;
			color: var(--color-secondary);
			font-size: 0.8rem;
			font-weight: 500;
			line-height: 1.22;
			transition: color 0.12s ease;
		}

		.card-subtitle-link span {
			display: -webkit-box;
			-webkit-line-clamp: 2;
			-webkit-box-orient: vertical;
			overflow: hidden;
			word-break: break-all;
		}

		.card-subtitle-link svg {
			width: 0.85rem;
			height: 0.85rem;
			flex: 0 0 auto;
		}

		.card-subtitle-link:hover {
			color: var(--color-text-dark);
			text-decoration: underline;
		}

		.card-categories {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.75rem;
			margin-top: 0.25rem;
			font-size: 0.8rem;
			font-weight: 600;
			color: var(--color-icon);
		}

		.cat-item {
			display: inline-flex;
			align-items: center;
			gap: 0.3rem;
		}

		.cat-item svg { width: 0.95rem; height: 0.95rem; flex: 0 0 auto; }
		.cat-pass { color: var(--color-green); font-weight: 700; }
		.cat-fail { color: var(--color-red); font-weight: 700; }
		.cat-warn { color: var(--color-orange); font-weight: 700; }
		.locale-fail { color: var(--color-red); font-weight: 700; }

		.card-errors {
			margin: 0 1rem 0.9rem;
			padding: 0.55rem 0.75rem;
			border-radius: var(--size-rounded-xs);
			border-left: 3px solid var(--color-warning-banner-side);
			background: var(--color-warning-banner-bg);
			color: var(--color-warning-banner-text);
			font-size: 0.74rem;
			font-family: var(--mono-font);
			white-space: pre-wrap;
			word-break: break-word;
			max-height: 150px;
			overflow: auto;
			cursor: text;
		}

		/* Compact list mode: fixed 98px row (fits 2-line title + 2-line subtitle + tags cleanly) */
		.results-grid.view-list .project-card {
			display: grid;
			grid-template-columns: 160px minmax(0, 1fr);
			grid-template-rows: 98px auto;
			align-items: stretch;
		}

		.results-grid.view-list .project-card.has-two-thumbs {
			grid-template-columns: 282px minmax(0, 1fr);
		}

		.results-grid.view-list .card-media {
			aspect-ratio: auto;
			width: 100%;
			height: 98px;
			grid-column: 1;
			grid-row: 1;
		}

		.results-grid.view-list .card-details { display: contents; }

		.results-grid.view-list .card-meta {
			grid-column: 2;
			grid-row: 1;
			height: 98px;
			padding: 0.45rem 0.95rem;
			justify-content: center;
			gap: 0.16rem;
			overflow: hidden;
		}

		.results-grid.view-list .card-title { font-size: 0.92rem; }
		.results-grid.view-list .card-subtitle,
		.results-grid.view-list .card-subtitle-link { font-size: 0.77rem; }
		.results-grid.view-list .card-categories { margin-top: 0.12rem; font-size: 0.76rem; }

		.results-grid.view-list .card-errors {
			grid-column: 1 / -1;
			grid-row: 2;
			margin: 0;
			border-radius: 0;
			border-left: none;
			border-top: 1px solid var(--color-divider);
		}

		.empty-state {
			display: none;
			text-align: center;
			padding: 2.5rem 1.5rem;
			border-radius: var(--size-rounded-card);
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
		}

		.empty-state.visible { display: block; }
		.empty-state h2 { margin: 0 0 0.35rem; color: var(--color-text-dark); font-size: 1.15rem; font-weight: 800; }
		.empty-state p { margin: 0 0 1rem; color: var(--color-secondary); }

		.btn-reset {
			background: var(--color-button-bg);
			color: var(--color-text-dark);
			border: none;
			border-radius: var(--size-rounded-sm);
			padding: 0.5rem 1rem;
			font-size: 0.875rem;
			font-weight: 700;
			cursor: pointer;
		}

		.btn-reset:hover { background: var(--color-button-bg-hover); }

		/* Lightbox modal: full-width screenshots + gallery.vue-style floating bottom bar */
		.lightbox {
			position: fixed;
			inset: 0;
			z-index: 50;
			background: rgba(0, 0, 0, 0.72);
			backdrop-filter: blur(4px);
			display: none;
			flex-direction: column;
			gap: 0.85rem;
			padding: 1.25rem;
		}

		.lightbox.open { display: flex; }

		.lightbox-body {
			flex: 1 1 auto;
			min-height: 0;
			width: 100%;
			overflow: auto;
			display: flex;
			flex-direction: column;
		}

		.lightbox-floating {
			flex: 0 0 auto;
			width: 100%;
			display: flex;
			align-items: center;
			justify-content: space-between;
			flex-wrap: nowrap;
			gap: 1rem;
			padding: 0.75rem 1rem;
			border-radius: var(--size-rounded-card);
			background-color: var(--color-raised-bg);
			box-shadow: var(--shadow-floating);
		}

		.lightbox-meta {
			flex: 1 1 auto;
			min-width: 0;
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 0.25rem 0.75rem;
		}

		.lightbox-title {
			color: var(--color-text-dark);
			font-weight: 800;
			font-size: 0.98rem;
			line-height: 1.25;
			max-width: 100%;
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.lightbox-meta .card-subtitle,
		.lightbox-meta .card-subtitle-link {
			max-width: 100%;
			line-height: 1.25;
		}

		.lightbox-meta .card-subtitle {
			display: block;
			-webkit-line-clamp: unset;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			word-break: normal;
		}

		.lightbox-meta .card-subtitle-link span {
			display: block;
			-webkit-line-clamp: unset;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			word-break: normal;
		}

		.lightbox-actions {
			flex: 0 0 auto;
			margin-left: auto;
			display: flex;
			align-items: center;
			gap: 0.5rem;
		}

		.circle-button {
			width: 2rem;
			height: 2rem;
			padding: 0;
			border: none;
			border-radius: 9999px;
			display: inline-flex;
			align-items: center;
			justify-content: center;
			background-color: var(--color-button-bg);
			color: var(--color-text);
			box-shadow: inset 0px -1px 1px rgb(17 24 39 / 10%);
			cursor: pointer;
			transition: background-color 0.15s ease, color 0.15s ease;
			flex: 0 0 auto;
		}

		.circle-button svg { width: 1rem; height: 1rem; }

		.circle-button:hover {
			background-color: var(--color-button-bg-hover);
			color: #ffffff;
		}

		.circle-button:active {
			background-color: var(--color-button-bg-active);
			color: #ffffff;
		}

		.lightbox-grid {
			width: 100%;
			display: grid;
			grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
			gap: 1rem;
			align-items: start;
			margin: auto 0;
		}

		.lightbox-grid.single-locale {
			grid-template-columns: 1fr;
		}

		.lightbox-grid.quad-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}

		.lb-variant-img-btn {
			display: block;
			width: 100%;
			padding: 0;
			border: none;
			background: var(--color-bg);
			cursor: zoom-in;
		}

		.lb-variant-img-btn img {
			transition: filter 0.15s ease;
		}

		.lb-variant-img-btn:hover img {
			filter: brightness(0.92);
		}

		.lb-variant {
			background: var(--color-raised-bg);
			border-radius: var(--size-rounded-sm);
			box-shadow: var(--shadow-card);
			overflow: hidden;
		}

		.lb-variant.is-fail { outline: 2px solid var(--color-red); outline-offset: -2px; }

		.lb-variant-head {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
			padding: 0.55rem 0.8rem;
			border-bottom: 1px solid var(--color-divider);
			font-size: 0.82rem;
			font-weight: 700;
		}

		.lb-variant-left {
			flex: 1 1 auto;
			min-width: 0;
			display: inline-flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 0.35rem 0.65rem;
		}

		.lb-variant-right {
			flex: 0 0 auto;
			display: inline-flex;
			align-items: center;
			gap: 0.65rem;
			white-space: nowrap;
		}

		.lb-meta-text {
			color: var(--color-secondary);
			font-weight: 500;
			font-size: 0.78rem;
			white-space: nowrap;
		}

		.lb-redirect {
			color: var(--color-brand);
			font-family: var(--mono-font);
			font-size: 0.75rem;
			font-weight: 500;
			word-break: break-all;
		}

		.lb-variant img {
			width: 100%;
			height: auto;
			display: block;
			background: var(--color-bg);
		}

		.lb-variant .card-errors {
			margin: 0;
			border-radius: 0;
			border-left: none;
			border-top: 1px solid var(--color-divider);
			max-height: none;
		}

		.lb-png-link {
			flex: 0 0 auto;
			white-space: nowrap;
			display: inline-flex;
			align-items: center;
			gap: 0.25rem;
			color: var(--color-secondary);
			font-size: 0.78rem;
			font-weight: 600;
		}

		.lb-png-link svg { width: 0.85rem; height: 0.85rem; }
		.lb-png-link:hover { color: var(--color-text-dark); }

		@media (max-width: 720px) {
			.results-count { margin-left: 0; }
			.results-grid { grid-template-columns: 1fr; }
			.results-grid.view-list .project-card,
			.results-grid.view-list .project-card.has-two-thumbs { grid-template-columns: 140px minmax(0, 1fr); }
			.lightbox-grid,
			.lightbox-grid.quad-grid { grid-template-columns: 1fr; }
		}
	</style>
</head>
<body>
	<div class="shell">
		<header class="navbar">
			<div class="brand">
				${BRAND_LOGO_SVG}
				<span>${escapeHtml(title)}</span>
				${commitLabel ? `<span class="brand-commit">${escapeHtml(commitLabel)}</span>` : ""}
			</div>
			<div class="header-filters">
				<button type="button" class="reset-icon-btn" id="resetBtn" title="Reset filters" aria-label="Reset filters">${UNDO_ICON_SVG}</button>
				<nav class="navtabs" aria-label="Status filter">
					<button type="button" class="navtab-btn active" data-status="pass" aria-pressed="true">
						${CHECK_CIRCLE_SVG}
						<span>Pass</span>
						<span class="tab-count">${passed}</span>
					</button>
					<button type="button" class="navtab-btn active" data-status="fail" aria-pressed="true">
						${X_CIRCLE_SVG}
						<span>Fail</span>
						<span class="tab-count">${failed}</span>
					</button>
				</nav>
				${viewportSwitchHtml}
				${roleSwitchHtml}
				<div class="dropdown align-right" id="langDropdown">
					<button type="button" class="dropdown-trigger" id="langTrigger" aria-expanded="false" aria-haspopup="true">
						${LANGUAGES_ICON_SVG}
						<span class="prefix">Languages:</span>
						<span class="value" id="langLabel">${defaultLocales.length}/2</span>
						<span class="chevron">${CHEVRON_SVG}</span>
					</button>
					<div class="dropdown-menu" role="group" aria-label="Select up to 2 languages">
						${langOptionsHtml}
					</div>
				</div>
			</div>
		</header>

		<div class="controls-row">
			<div class="search-wrap">
				${SEARCH_ICON_SVG}
				<input id="searchInput" type="search" placeholder="Search routes, patterns, or errors..." autocomplete="off" />
				<button type="button" id="clearSearch" class="clear-btn" aria-label="Clear search">${X_ICON_SVG}</button>
			</div>
			<div class="dropdown" id="sortDropdown">
				<button type="button" class="dropdown-trigger" id="sortTrigger" aria-expanded="false" aria-haspopup="listbox">
					<span class="prefix">Sort by:</span>
					<span class="value" id="sortLabel">Status</span>
					<span class="chevron">${CHEVRON_SVG}</span>
				</button>
				<div class="dropdown-menu" role="listbox" aria-label="Sort results">
					<button type="button" class="dropdown-item selected" role="option" data-sort="status">Status</button>
					<button type="button" class="dropdown-item" role="option" data-sort="pattern-asc">Pattern (A–Z)</button>
					<button type="button" class="dropdown-item" role="option" data-sort="pattern-desc">Pattern (Z–A)</button>
					<button type="button" class="dropdown-item" role="option" data-sort="route-asc">URL (A–Z)</button>
					<button type="button" class="dropdown-item" role="option" data-sort="route-desc">URL (Z–A)</button>
				</div>
			</div>
			<div class="view-tabs" role="group" aria-label="View mode">
				<button type="button" class="view-btn active" data-view="grid" title="Grid view" aria-label="Grid view">${GRID_ICON_SVG}</button>
				<button type="button" class="view-btn" data-view="list" title="Compact list view" aria-label="Compact list view">${LIST_ICON_SVG}</button>
			</div>
			<div class="results-count" id="resultsMeta">
				Showing <strong>${groups.length}</strong> of <strong>${groups.length}</strong> routes
			</div>
		</div>

		<main class="results-grid" id="resultsGrid">
			${cards}
		</main>

		<div class="empty-state" id="emptyState">
			<h2>No matching screenshots</h2>
			<p>Adjust your status, language, or search filters to view results.</p>
			<button type="button" class="btn-reset" id="emptyReset">Reset filters</button>
		</div>
	</div>

	<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Screenshot preview">
		<div class="lightbox-body" id="lbBody">
			<div class="lightbox-grid" id="lbGrid"></div>
		</div>
		<div class="lightbox-floating">
			<div class="lightbox-meta">
				<span class="lightbox-title" id="lbTitle"></span>
				<a class="card-subtitle-link" id="lbExternal" href="#" target="_blank" rel="noopener" style="display:none;">
					<span id="lbRoute"></span>
					${EXTERNAL_ICON_SVG}
				</a>
				<span class="card-subtitle" id="lbRoutePlain" style="display:none;"></span>
			</div>
			<div class="lightbox-actions">
				<button type="button" class="circle-button" id="lbShowAll" title="Show all languages" aria-label="Show all languages" style="display:none;">${GRID_ICON_SVG}</button>
				<button type="button" class="circle-button" id="lbPrev" aria-label="Previous route">${LEFT_ARROW_SVG}</button>
				<button type="button" class="circle-button" id="lbNext" aria-label="Next route">${RIGHT_ARROW_SVG}</button>
				<button type="button" class="circle-button" id="lbClose" aria-label="Close preview">${X_ICON_SVG}</button>
			</div>
		</div>
	</div>

	<script>
		const CHECK_ICON = ${JSON.stringify(CHECK_CIRCLE_SVG)};
		const X_ICON = ${JSON.stringify(X_CIRCLE_SVG)};
		const LANG_ICON = ${JSON.stringify(LANGUAGES_ICON_SVG)};
		const EXT_ICON = ${JSON.stringify(EXTERNAL_ICON_SVG)};
		const USER_ICON = ${JSON.stringify(USER_ICON_SVG)};
		const USERS_ICON = ${JSON.stringify(USERS_ICON_SVG)};
		const SHIELD_ICON = ${JSON.stringify(SHIELD_ICON_SVG)};
		const MONITOR_SMARTPHONE_ICON = ${JSON.stringify(MONITOR_SMARTPHONE_SVG)};
		const MONITOR_ICON = ${JSON.stringify(MONITOR_ICON_SVG)};
		const SMARTPHONE_ICON = ${JSON.stringify(SMARTPHONE_ICON_SVG)};
		const WARN_ICON = ${JSON.stringify(WARNING_ICON_SVG)};
		const MAX_LANGS = 2;
		const DEFAULT_LOCALES = ${JSON.stringify(defaultLocales)};
		const ALL_VIEWPORTS = ${JSON.stringify(allViewports)};

		const grid = document.getElementById("resultsGrid");
		const cards = [...grid.querySelectorAll(".project-card")];
		const resetBtn = document.getElementById("resetBtn");
		const statusButtons = [...document.querySelectorAll(".navtab-btn[data-status]")];
		const viewportSwitch = document.getElementById("viewportSwitch");
		const roleSwitch = document.getElementById("roleSwitch");
		const langDropdown = document.getElementById("langDropdown");
		const langTrigger = document.getElementById("langTrigger");
		const langLabel = document.getElementById("langLabel");
		const langOptions = [...document.querySelectorAll("[data-locale-option]")];
		const sortDropdown = document.getElementById("sortDropdown");
		const sortTrigger = document.getElementById("sortTrigger");
		const sortLabel = document.getElementById("sortLabel");
		const sortItems = [...document.querySelectorAll(".dropdown-item[data-sort]")];
		const searchInput = document.getElementById("searchInput");
		const clearSearch = document.getElementById("clearSearch");
		const resultsMeta = document.getElementById("resultsMeta");
		const emptyState = document.getElementById("emptyState");
		const STORAGE_VIEW = "icmods_smoke_view";

		const selectedStatuses = new Set(["pass", "fail"]);
		let selectedLocales = [...DEFAULT_LOCALES];
		let viewportMode = "both";
		let roleMode = "all";
		let sortMode = "status";
		let visibleCards = [...cards];

		function getVariants(card) {
			try {
				return JSON.parse(card.dataset.variants || "[]");
			} catch {
				return [];
			}
		}

		function syncViewportSwitchUI() {
			if (!viewportSwitch) return;
			const first = ALL_VIEWPORTS[0] || "tablet";
			const second = ALL_VIEWPORTS[1] || "compact";
			let icon = MONITOR_SMARTPHONE_ICON;
			let label = "Viewport: Both (" + first + " & " + second + ")";
			if (viewportMode === first) {
				icon = MONITOR_ICON;
				label = "Viewport: " + first + " only";
			} else if (viewportMode === second) {
				icon = SMARTPHONE_ICON;
				label = "Viewport: " + second + " only";
			}
			viewportSwitch.innerHTML = icon;
			viewportSwitch.title = label;
			viewportSwitch.setAttribute("aria-label", label);
			viewportSwitch.classList.toggle("is-filtered", viewportMode !== "both");
		}

		function syncRoleSwitchUI() {
			if (!roleSwitch) return;
			let icon = USERS_ICON;
			let label = "Access: All routes";
			if (roleMode === "non-mod") {
				icon = USER_ICON;
				label = "Access: User / guest only";
			} else if (roleMode === "mod") {
				icon = SHIELD_ICON;
				label = "Access: Moderator / admin only";
			}
			roleSwitch.innerHTML = icon;
			roleSwitch.title = label;
			roleSwitch.setAttribute("aria-label", label);
			roleSwitch.classList.toggle("is-filtered", roleMode !== "all");
		}

		function syncLanguageUI() {
			langLabel.textContent = selectedLocales.length + "/" + MAX_LANGS;
			const atCap = selectedLocales.length >= MAX_LANGS;
			for (const btn of langOptions) {
				const loc = btn.dataset.localeOption;
				const idx = selectedLocales.indexOf(loc);
				const active = idx !== -1;
				btn.classList.toggle("selected", active);
				btn.setAttribute("aria-pressed", active ? "true" : "false");
				btn.disabled = !active && atCap;
				btn.querySelector(".order-badge").textContent = active ? String(idx + 1) : "";
			}
		}

		function getActiveVariants(card) {
			const variants = getVariants(card);
			const chosen = [];
			const viewports = viewportMode === "both" ? (ALL_VIEWPORTS.length > 0 ? ALL_VIEWPORTS : [""]) : [viewportMode];
			for (const vp of viewports) {
				for (const loc of selectedLocales) {
					const match = variants.find((v) => v.locale === loc && (vp === "" || v.viewport === vp));
					if (match) chosen.push(match);
				}
			}
			return chosen;
		}

		function renderCardMedia(card) {
			const isList = grid.classList.contains("view-list");
			const chosen = getActiveVariants(card);
			const displayed = isList ? chosen.slice(0, 2) : chosen;
			const media = card.querySelector(".card-media");
			card.classList.toggle("has-two-thumbs", displayed.length === 2);
			card.classList.toggle("has-four-thumbs", !isList && displayed.length >= 3);
			const nextKey = (isList ? "list:" : "grid:") + displayed.map((v) => (v.viewport || "") + ":" + v.locale).join(",");
			if (media.dataset.mediaKey === nextKey) return;
			media.dataset.mediaKey = nextKey;
			media.innerHTML = "";
			for (const v of displayed) {
				const label = v.viewport ? (v.viewportLabel || v.viewport) + ", " + v.locale : v.locale;
				const btn = document.createElement("button");
				btn.type = "button";
				btn.className = "card-thumb";
				btn.dataset.openLocale = v.locale;
				btn.dataset.openViewport = v.viewport || "";
				btn.setAttribute("aria-label", "Open " + card.dataset.pattern + " (" + label + ")");
				const img = document.createElement("img");
				img.loading = "lazy";
				img.src = v.src;
				img.alt = card.dataset.pattern + " (" + label + ")";
				btn.appendChild(img);
				media.appendChild(btn);
			}
		}

		function hasFilterChanges() {
			if (selectedStatuses.size !== 2 || !selectedStatuses.has("pass") || !selectedStatuses.has("fail")) return true;
			if (selectedLocales.length !== DEFAULT_LOCALES.length || selectedLocales.some((loc, i) => loc !== DEFAULT_LOCALES[i])) return true;
			if (viewportMode !== "both") return true;
			if (roleMode !== "all") return true;
			if (searchInput.value.trim().length > 0) return true;
			if (sortMode !== "status") return true;
			return false;
		}

		function applyView(mode) {
			const isList = mode === "list";
			grid.classList.toggle("view-list", isList);
			document.querySelectorAll(".view-btn").forEach((btn) => {
				btn.classList.toggle("active", btn.dataset.view === (isList ? "list" : "grid"));
			});
			for (const card of cards) renderCardMedia(card);
			try { localStorage.setItem(STORAGE_VIEW, isList ? "list" : "grid"); } catch {}
		}

		function matchesRoleFilter(card) {
			if (roleMode === "all") return true;
			const isMod = card.dataset.mod === "1";
			return roleMode === "mod" ? isMod : !isMod;
		}

		function updateFilters() {
			syncLanguageUI();
			syncViewportSwitchUI();
			syncRoleSwitchUI();
			const query = searchInput.value.trim().toLowerCase();
			clearSearch.classList.toggle("visible", query.length > 0);
			resetBtn.classList.toggle("visible", hasFilterChanges());

			const sorted = [...cards].sort((a, b) => {
				if (sortMode === "pattern-asc") {
					return a.dataset.pattern.localeCompare(b.dataset.pattern);
				}
				if (sortMode === "pattern-desc") {
					return b.dataset.pattern.localeCompare(a.dataset.pattern);
				}
				if (sortMode === "route-asc") {
					return a.dataset.route.localeCompare(b.dataset.route);
				}
				if (sortMode === "route-desc") {
					return b.dataset.route.localeCompare(a.dataset.route);
				}
				const failDiff = (a.dataset.status === "fail" ? 0 : 1) - (b.dataset.status === "fail" ? 0 : 1);
				return failDiff || a.dataset.pattern.localeCompare(b.dataset.pattern);
			});

			visibleCards = [];
			for (const card of sorted) {
				grid.appendChild(card);
				renderCardMedia(card);
				const show =
					selectedLocales.length > 0 &&
					selectedStatuses.has(card.dataset.status) &&
					matchesRoleFilter(card) &&
					(!query || card.dataset.search.includes(query));
				card.style.display = show ? "" : "none";
				if (show) visibleCards.push(card);
			}

			resultsMeta.innerHTML = "Showing <strong>" + visibleCards.length + "</strong> of <strong>" + cards.length + "</strong> routes";
			emptyState.classList.toggle("visible", visibleCards.length === 0);
		}

		function resetAll() {
			selectedStatuses.add("pass");
			selectedStatuses.add("fail");
			statusButtons.forEach((btn) => {
				btn.classList.add("active");
				btn.setAttribute("aria-pressed", "true");
			});
			selectedLocales = [...DEFAULT_LOCALES];
			viewportMode = "both";
			roleMode = "all";
			searchInput.value = "";
			sortMode = "status";
			sortLabel.textContent = "Status";
			sortItems.forEach((btn) => btn.classList.toggle("selected", btn.dataset.sort === "status"));
			updateFilters();
		}

		function closeDropdowns() {
			langDropdown.classList.remove("open");
			langTrigger.setAttribute("aria-expanded", "false");
			sortDropdown.classList.remove("open");
			sortTrigger.setAttribute("aria-expanded", "false");
		}

		statusButtons.forEach((btn) => {
			btn.addEventListener("click", () => {
				const key = btn.dataset.status;
				if (selectedStatuses.has(key)) selectedStatuses.delete(key);
				else selectedStatuses.add(key);
				const active = selectedStatuses.has(key);
				btn.classList.toggle("active", active);
				btn.setAttribute("aria-pressed", active ? "true" : "false");
				updateFilters();
			});
		});

		if (viewportSwitch) {
			viewportSwitch.addEventListener("click", () => {
				const first = ALL_VIEWPORTS[0] || "tablet";
				const second = ALL_VIEWPORTS[1] || "compact";
				viewportMode = viewportMode === "both" ? first : viewportMode === first ? second : "both";
				updateFilters();
			});
		}

		if (roleSwitch) {
			roleSwitch.addEventListener("click", () => {
				roleMode = roleMode === "all" ? "non-mod" : roleMode === "non-mod" ? "mod" : "all";
				updateFilters();
			});
		}

		langTrigger.addEventListener("click", (e) => {
			e.stopPropagation();
			const wasOpen = langDropdown.classList.contains("open");
			closeDropdowns();
			if (!wasOpen) {
				langDropdown.classList.add("open");
				langTrigger.setAttribute("aria-expanded", "true");
			}
		});
		langOptions.forEach((btn) => {
			btn.addEventListener("click", (e) => {
				e.stopPropagation();
				const loc = btn.dataset.localeOption;
				const idx = selectedLocales.indexOf(loc);
				if (idx !== -1) {
					selectedLocales.splice(idx, 1);
				} else if (selectedLocales.length < MAX_LANGS) {
					selectedLocales.push(loc);
				}
				updateFilters();
			});
		});

		sortTrigger.addEventListener("click", (e) => {
			e.stopPropagation();
			const wasOpen = sortDropdown.classList.contains("open");
			closeDropdowns();
			if (!wasOpen) {
				sortDropdown.classList.add("open");
				sortTrigger.setAttribute("aria-expanded", "true");
			}
		});
		sortItems.forEach((btn) => {
			btn.addEventListener("click", () => {
				sortMode = btn.dataset.sort;
				sortLabel.textContent = btn.textContent;
				sortItems.forEach((b) => b.classList.toggle("selected", b === btn));
				closeDropdowns();
				updateFilters();
			});
		});
		document.addEventListener("click", (e) => {
			if (!langDropdown.contains(e.target) && !sortDropdown.contains(e.target)) {
				closeDropdowns();
			}
		});
		searchInput.addEventListener("input", updateFilters);
		clearSearch.addEventListener("click", () => { searchInput.value = ""; searchInput.focus(); updateFilters(); });
		resetBtn.addEventListener("click", resetAll);
		document.getElementById("emptyReset").addEventListener("click", resetAll);
		document.querySelectorAll(".view-btn").forEach((btn) => {
			btn.addEventListener("click", () => applyView(btn.dataset.view));
		});

		const lightbox = document.getElementById("lightbox");
		const lbBody = document.getElementById("lbBody");
		const lbTitle = document.getElementById("lbTitle");
		const lbRoute = document.getElementById("lbRoute");
		const lbRoutePlain = document.getElementById("lbRoutePlain");
		const lbExternal = document.getElementById("lbExternal");
		const lbGrid = document.getElementById("lbGrid");
		const lbShowAll = document.getElementById("lbShowAll");
		let activeLightboxPos = -1;
		let activeLightboxLocale = null;
		let activeLightboxViewport = null;

		function renderLightbox(pos, locale = activeLightboxLocale, viewport = activeLightboxViewport) {
			if (visibleCards.length === 0) return;
			activeLightboxPos = (pos + visibleCards.length) % visibleCards.length;
			const card = visibleCards[activeLightboxPos];
			const variants = getVariants(card);
			const activeVariants = getActiveVariants(card);
			const focusedVariant = locale
				? variants.find((v) => v.locale === locale && (viewport === null || (v.viewport || "") === viewport))
				: null;
			activeLightboxLocale = focusedVariant ? focusedVariant.locale : null;
			activeLightboxViewport = focusedVariant ? focusedVariant.viewport || "" : null;
			const shownVariants = focusedVariant ? [focusedVariant] : activeVariants.length > 0 ? activeVariants : variants;

			lbTitle.textContent = card.dataset.pattern;
			lbRoute.textContent = card.dataset.route;
			lbRoutePlain.textContent = card.dataset.route;
			if (card.dataset.externalUrl) {
				lbExternal.href = card.dataset.externalUrl;
				lbExternal.style.display = "";
				lbRoutePlain.style.display = "none";
			} else {
				lbExternal.removeAttribute("href");
				lbExternal.style.display = "none";
				lbRoutePlain.style.display = "";
			}

			lbShowAll.style.display = activeLightboxLocale ? "" : "none";
			lbGrid.classList.toggle("single-locale", Boolean(activeLightboxLocale));
			lbGrid.classList.toggle("quad-grid", !activeLightboxLocale && shownVariants.length >= 3);
			lbGrid.innerHTML = "";
			for (const v of shownVariants) {
				const cell = document.createElement("div");
				cell.className = "lb-variant" + (v.ok ? "" : " is-fail");

				const head = document.createElement("div");
				head.className = "lb-variant-head";

				const left = document.createElement("div");
				left.className = "lb-variant-left";

				const langSpan = document.createElement("span");
				langSpan.className = "cat-item";
				langSpan.innerHTML = LANG_ICON + "<span></span>";
				langSpan.querySelector("span").textContent = v.locale;

				const statusSpan = document.createElement("span");
				statusSpan.className = "cat-item " + (v.ok ? "cat-pass" : "cat-fail");
				statusSpan.innerHTML = (v.ok ? CHECK_ICON : X_ICON) + "<span></span>";
				statusSpan.querySelector("span").textContent = v.statusLabel;

				left.appendChild(langSpan);
				if (v.viewport) {
					const vpSpan = document.createElement("span");
					vpSpan.className = "cat-item lb-meta-text";
					const vpIcon = v.viewport === (ALL_VIEWPORTS[1] || "compact") ? SMARTPHONE_ICON : MONITOR_ICON;
					vpSpan.innerHTML = vpIcon + "<span></span>";
					vpSpan.querySelector("span").textContent = v.viewportLabel || v.viewport;
					left.appendChild(vpSpan);
				}
				left.appendChild(statusSpan);

				if (v.persona) {
					const roleSpan = document.createElement("span");
					roleSpan.className = "cat-item lb-meta-text";
					roleSpan.innerHTML = (v.isMod ? SHIELD_ICON : USER_ICON) + "<span></span>";
					roleSpan.querySelector("span").textContent = v.persona;
					left.appendChild(roleSpan);
				}

				if (v.warningsCount > 0) {
					const warnSpan = document.createElement("span");
					warnSpan.className = "cat-item cat-warn";
					warnSpan.title = v.warningsText || "Console warnings";
					warnSpan.innerHTML = WARN_ICON + "<span></span>";
					warnSpan.querySelector("span").textContent = String(v.warningsCount);
					left.appendChild(warnSpan);
				}

				if (v.finalRoute) {
					const redirectSpan = document.createElement("span");
					redirectSpan.className = "lb-redirect";
					redirectSpan.textContent = "→ " + v.finalRoute;
					left.appendChild(redirectSpan);
				}

				const right = document.createElement("div");
				right.className = "lb-variant-right";

				const resSpan = document.createElement("span");
				resSpan.className = "lb-meta-text";
				resSpan.textContent = v.resolution || "";
				if (!v.resolution) resSpan.style.display = "none";
				right.appendChild(resSpan);

				if (v.durationLabel) {
					const durSpan = document.createElement("span");
					durSpan.className = "lb-meta-text";
					durSpan.textContent = v.durationLabel;
					right.appendChild(durSpan);
				}

				const pngLink = document.createElement("a");
				pngLink.className = "lb-png-link";
				pngLink.href = v.src;
				pngLink.target = "_blank";
				pngLink.rel = "noopener";
				pngLink.innerHTML = "<span>PNG</span>" + EXT_ICON;
				right.appendChild(pngLink);

				head.appendChild(left);
				head.appendChild(right);

				const img = document.createElement("img");
				img.src = v.src;
				img.alt = card.dataset.pattern + " (" + v.locale + ")";
				if (!v.resolution) {
					img.addEventListener("load", () => {
						if (img.naturalWidth && img.naturalHeight) {
							resSpan.textContent = img.naturalWidth + "×" + img.naturalHeight;
							resSpan.style.display = "";
						}
					}, { once: true });
				}

				cell.appendChild(head);
				if (activeLightboxLocale) {
					cell.appendChild(img);
				} else {
					const expandBtn = document.createElement("button");
					expandBtn.type = "button";
					expandBtn.className = "lb-variant-img-btn";
					expandBtn.dataset.expandLocale = v.locale;
					expandBtn.dataset.expandViewport = v.viewport || "";
					const expandLabel = v.viewport ? (v.viewportLabel || v.viewport) + ", " + v.locale : v.locale;
					expandBtn.setAttribute("aria-label", "Expand " + card.dataset.pattern + " (" + expandLabel + ")");
					expandBtn.appendChild(img);
					cell.appendChild(expandBtn);
				}

				if (v.errors) {
					const pre = document.createElement("pre");
					pre.className = "card-errors";
					pre.textContent = v.errors;
					cell.appendChild(pre);
				}

				lbGrid.appendChild(cell);
			}

			lbBody.scrollTop = 0;
			lightbox.classList.add("open");
			document.body.style.overflow = "hidden";
		}

		function stepLightbox(delta) {
			if (visibleCards.length === 0) return;
			if (!activeLightboxLocale) {
				renderLightbox(activeLightboxPos + delta, null, null);
				return;
			}
			for (let step = 1; step <= visibleCards.length; step++) {
				const candidate = (activeLightboxPos + delta * step + visibleCards.length * step) % visibleCards.length;
				const hasMatch = getVariants(visibleCards[candidate]).some(
					(v) =>
						v.locale === activeLightboxLocale &&
						(activeLightboxViewport === null || (v.viewport || "") === activeLightboxViewport),
				);
				if (hasMatch) {
					renderLightbox(candidate, activeLightboxLocale, activeLightboxViewport);
					return;
				}
			}
		}

		function closeLightbox() {
			lightbox.classList.remove("open");
			document.body.style.overflow = "";
			activeLightboxPos = -1;
			activeLightboxLocale = null;
			activeLightboxViewport = null;
		}

		grid.addEventListener("click", (e) => {
			if (e.target.closest("a, .card-errors")) return;
			const card = e.target.closest(".project-card");
			if (!card) return;
			const pos = visibleCards.indexOf(card);
			if (pos === -1) return;
			const thumb = e.target.closest("[data-open-locale]");
			renderLightbox(pos, thumb ? thumb.dataset.openLocale : null, thumb ? thumb.dataset.openViewport : null);
		});

		lbGrid.addEventListener("click", (e) => {
			const expandBtn = e.target.closest("[data-expand-locale]");
			if (!expandBtn) return;
			renderLightbox(activeLightboxPos, expandBtn.dataset.expandLocale, expandBtn.dataset.expandViewport);
		});

		lbShowAll.addEventListener("click", () => renderLightbox(activeLightboxPos, null, null));
		document.getElementById("lbClose").addEventListener("click", closeLightbox);
		document.getElementById("lbPrev").addEventListener("click", () => stepLightbox(-1));
		document.getElementById("lbNext").addEventListener("click", () => stepLightbox(1));
		lightbox.addEventListener("click", (e) => {
			if (e.target === lightbox || e.target === lbBody || e.target === lbGrid) closeLightbox();
		});
		window.addEventListener("keydown", (e) => {
			if (e.key === "Escape") {
				closeDropdowns();
				if (lightbox.classList.contains("open")) closeLightbox();
				return;
			}
			if (!lightbox.classList.contains("open")) return;
			if (e.key === "ArrowLeft") stepLightbox(-1);
			else if (e.key === "ArrowRight") stepLightbox(1);
		});

		try {
			applyView(localStorage.getItem(STORAGE_VIEW) || "grid");
		} catch {
			applyView("grid");
		}
		updateFilters();
	</script>
</body>
</html>`;

		fs.writeFileSync(path.join(screenshotsDir, "index.html"), html, "utf8");
		console.log(
			`[gallery] Generated ${path.join(screenshotsDir, "index.html")} (${passed} Pass / ${failed} Fail routes)`,
		);
	};
}

export function slugifyRoute(urlPath) {
	const clean = urlPath.replace(/^\//, "").replace(/[^a-zA-Z0-9_-]+/g, "_") || "home";
	return clean.replace(/^_+|_+$/g, "") || "home";
}
