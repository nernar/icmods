import fs from "node:fs";
import path from "node:path";

function escapeHtml(text) {
	return String(text)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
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

export function createGalleryTeardown(screenshotsDir, title) {
	const resultsFile = path.join(screenshotsDir, "results.jsonl");
	return async function generateGallery() {
		if (!fs.existsSync(resultsFile)) return;
		const items = fs
			.readFileSync(resultsFile, "utf8")
			.split(/\r?\n/)
			.filter(Boolean)
			.map((line) => JSON.parse(line));

		const passed = items.filter((i) => i.ok).length;
		const failed = items.length - passed;
		const locales = Array.from(new Set(items.map((i) => i.locale))).sort();
		const localeCounts = Object.fromEntries(
			locales.map((loc) => [loc, items.filter((i) => i.locale === loc).length]),
		);

		const localeOptionsHtml = locales
			.map(
				(loc) => `<label class="facet-option">
					<input type="checkbox" name="locale" value="${escapeHtml(loc)}" checked />
					<span class="facet-check" aria-hidden="true"></span>
					<span class="facet-label">${escapeHtml(loc)}</span>
					<span class="facet-count">${localeCounts[loc]}</span>
				</label>`,
			)
			.join("\n\t\t\t\t");

		const cards = items
			.map((item, idx) => {
				const errText = item.errors && item.errors.length > 0 ? item.errors.join("\n") : "";
				const errHtml = errText
					? `<pre class="card-errors">${escapeHtml(errText)}</pre>`
					: "";
				const imgSrc = escapeHtml(item.screenshot.replace(/\\/g, "/"));
				const statusKey = item.ok ? "ok" : "fail";
				const searchBlob = `${item.route} ${item.pattern} ${item.locale} ${errText}`.toLowerCase();
				return `<article class="result-card ${statusKey}" data-index="${idx}" data-locale="${escapeHtml(item.locale)}" data-status="${statusKey}" data-route="${escapeHtml(item.route)}" data-pattern="${escapeHtml(item.pattern)}" data-search="${escapeHtml(searchBlob)}" data-src="${imgSrc}" data-status-code="${escapeHtml(item.status ?? "")}">
					<button type="button" class="card-preview" data-open-lightbox="${idx}" aria-label="Preview ${escapeHtml(item.route)} (${escapeHtml(item.locale)})">
						<img loading="lazy" src="${imgSrc}" alt="${escapeHtml(item.route)} (${escapeHtml(item.locale)})" />
					</button>
					<div class="card-body">
						<div class="card-header">
							<h3 class="card-title">${escapeHtml(item.route)}</h3>
							<span class="status-badge badge-${statusKey}">${item.ok ? "Success" : "Failed"}</span>
						</div>
						<p class="card-subtitle">${escapeHtml(item.pattern)}</p>
						<div class="card-tags">
							<span class="card-tag">${escapeHtml(item.locale)}</span>
							${item.status ? `<span class="card-tag">HTTP ${escapeHtml(item.status)}</span>` : ""}
						</div>
						${errHtml}
						<div class="card-actions">
							<button type="button" class="btn btn-sm" data-open-lightbox="${idx}">Preview</button>
							<a class="btn btn-sm btn-transparent" href="${imgSrc}" target="_blank" rel="noopener">Open PNG</a>
						</div>
					</div>
				</article>`;
			})
			.join("\n");

		const generatedAt = new Date().toISOString().replace("T", " ").slice(0, 19) + " UTC";

		const html = `<!doctype html>
<html lang="en">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1" />
	<title>${escapeHtml(title)} (${passed} OK / ${failed} FAIL)</title>
	<style>
		/* Palette & tokens mirrored from apps/frontend/src/assets/styles/global.scss & packages/assets/styles/variables.scss */
		:root {
			--brand-cyan-light: #1aa6b7;
			--brand-cyan-dark: #88fefe;
			--brand-cyan-dark-accent: #1dbed2;
			--brand-orange-light: #e08325;
			--brand-orange-dark: #ffa347;

			--size-rounded-xs: 0.5rem;
			--size-rounded-sm: 0.75rem;
			--size-rounded-card: 1rem;
			--size-rounded-max: 999999999px;
			--preview-height: 220px;

			--font-standard: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Oxygen, Ubuntu, Roboto, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif;
			--mono-font: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
		}

		.light-mode {
			color-scheme: light;
			--color-secondary: #6b7280;
			--color-text: hsl(221, 39%, 11%);
			--color-text-dark: #1a202c;
			--color-heading: #2c313d;
			--color-bg: #e5e7eb;
			--color-raised-bg: #ffffff;
			--color-divider: hsl(220, 13%, 91%);
			--color-divider-dark: #c8cdd3;
			--color-brand: #1aa6b7;
			--color-brand-highlight: rgba(26, 166, 183, 0.25);
			--color-brand-shadow: rgba(26, 166, 183, 0.5);
			--color-brand-inverted: #ffffff;
			--color-button-bg: hsl(220, 13%, 91%);
			--color-button-text: var(--color-text-dark);
			--color-button-bg-hover: #d9dce0;
			--color-button-text-hover: #1b1e24;
			--color-green: #00af5c;
			--color-green-bg: rgba(0, 175, 92, 0.12);
			--color-red: #cb2245;
			--color-red-bg: rgba(203, 34, 69, 0.12);
			--color-warning-banner-text: hsl(0, 11%, 16%);
			--color-warning-banner-bg: hsl(0, 100%, 95%);
			--color-warning-banner-side: hsl(357, 78%, 40%);
			--shadow-inset-sm: inset 0px -1px 2px hsla(221, 39%, 11%, 0.08);
			--shadow-card: rgba(50, 50, 100, 0.1) 0px 2px 4px 0px;
			--shadow-floating: hsla(0, 0%, 0%, 0.1) 0px 4px 6px -1px, hsla(0, 0%, 0%, 0.1) 0px 2px 4px -1px;
			--hover-filter: brightness(96%);
		}

		.dark-mode {
			color-scheme: dark;
			--color-secondary: #96a2b0;
			--color-text: #b0bac5;
			--color-text-dark: #ecf9fb;
			--color-heading: #c4cfdd;
			--color-bg: #16181c;
			--color-raised-bg: #26292f;
			--color-divider: #474b54;
			--color-divider-dark: #646c75;
			--color-brand: #88fefe;
			--color-brand-highlight: rgba(29, 190, 210, 0.25);
			--color-brand-shadow: rgba(29, 190, 210, 0.5);
			--color-brand-inverted: #000000;
			--color-button-bg: hsl(222, 13%, 30%);
			--color-button-text: var(--color-text);
			--color-button-bg-hover: #494f58;
			--color-button-text-hover: #ffffff;
			--color-green: #1bd96a;
			--color-green-bg: rgba(27, 217, 106, 0.2);
			--color-red: #ff496e;
			--color-red-bg: rgba(255, 73, 110, 0.2);
			--color-warning-banner-text: hsl(0, 100%, 96%);
			--color-warning-banner-bg: hsl(356, 18%, 18%);
			--color-warning-banner-side: hsl(357, 78%, 40%);
			--shadow-inset-sm: inset 0px -1px 1px hsla(221, 39%, 11%, 0.25);
			--shadow-card: rgba(0, 0, 0, 0.25) 0px 2px 4px 0px;
			--shadow-floating: hsla(0, 0%, 0%, 0.2) 0px 8px 20px -2px, rgba(0, 0, 0, 0.14) 0px 2px 6px -1px;
			--hover-filter: brightness(115%);
		}

		.oled-mode {
			color-scheme: dark;
			--color-secondary: #96a2b0;
			--color-text: #b0bac5;
			--color-text-dark: #ecf9fb;
			--color-heading: #c4cfdd;
			--color-bg: #000000;
			--color-raised-bg: #101013;
			--color-divider: #2c3134;
			--color-divider-dark: #2c3134;
			--color-brand: #88fefe;
			--color-brand-highlight: rgba(29, 190, 210, 0.25);
			--color-brand-shadow: rgba(29, 190, 210, 0.5);
			--color-brand-inverted: #000000;
			--color-button-bg: #222329;
			--color-button-text: var(--color-text);
			--color-button-bg-hover: #2d2d32;
			--color-button-text-hover: #ffffff;
			--color-green: #1bd96a;
			--color-green-bg: rgba(27, 217, 106, 0.2);
			--color-red: #ff496e;
			--color-red-bg: rgba(255, 73, 110, 0.2);
			--color-warning-banner-text: hsl(0, 100%, 96%);
			--color-warning-banner-bg: hsl(0, 45%, 11%);
			--color-warning-banner-side: hsl(357, 78%, 40%);
			--shadow-inset-sm: inset 0px -1px 1px hsla(221, 39%, 11%, 0.25);
			--shadow-card: rgba(0, 0, 0, 0.45) 0px 2px 4px 0px;
			--shadow-floating: rgba(0, 0, 0, 0.65) 0px 10px 28px;
			--hover-filter: brightness(120%);
		}

		.retro-mode {
			color-scheme: dark;
			--color-secondary: #777a74;
			--color-text: #c3c4b3;
			--color-text-dark: #e6e2d1;
			--color-heading: #e6e2d1;
			--color-bg: #191917;
			--color-raised-bg: #1d1e1b;
			--color-divider: #3a3b38;
			--color-divider-dark: #4f514c;
			--color-brand: #88fefe;
			--color-brand-highlight: rgba(29, 190, 210, 0.25);
			--color-brand-shadow: rgba(29, 190, 210, 0.5);
			--color-brand-inverted: #000000;
			--color-button-bg: #3a3b38;
			--color-button-text: var(--color-text);
			--color-button-bg-hover: #494b47;
			--color-button-text-hover: #e6e2d1;
			--color-green: rgb(60, 219, 54);
			--color-green-bg: rgba(60, 219, 54, 0.2);
			--color-red: rgb(232, 32, 13);
			--color-red-bg: rgba(232, 32, 13, 0.2);
			--color-warning-banner-text: #e6e2d1;
			--color-warning-banner-bg: hsl(8, 35%, 16%);
			--color-warning-banner-side: rgb(232, 32, 13);
			--shadow-inset-sm: inset 0px -1px 1px rgba(0, 0, 0, 0.25);
			--shadow-card: rgba(0, 0, 0, 0.35) 0px 2px 4px 0px;
			--shadow-floating: rgba(0, 0, 0, 0.5) 0px 10px 24px;
			--hover-filter: brightness(115%);
		}

		* { box-sizing: border-box; }

		body {
			margin: 0;
			background-color: var(--color-bg);
			color: var(--color-text);
			font-family: var(--font-standard);
			font-size: 15px;
			font-weight: 500;
			min-height: 100vh;
			line-height: 1.4;
		}

		a { color: inherit; text-decoration: none; }

		button, select, input { font-family: inherit; }

		button:focus-visible, a:focus-visible {
			outline: 0.2rem solid var(--color-brand-shadow);
			outline-offset: 1px;
		}

		.navbar {
			max-width: 80rem;
			margin: 0 auto;
			padding: 0.75rem 1.25rem;
			min-height: 3.5rem;
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 1rem;
			flex-wrap: wrap;
		}

		.brand {
			display: inline-flex;
			align-items: center;
			gap: 0.65rem;
			color: var(--color-text-dark);
			font-weight: 800;
			font-size: 1.15rem;
			letter-spacing: -0.015em;
		}

		.nav-pills {
			display: inline-flex;
			align-items: center;
			gap: 0.35rem;
			flex-wrap: wrap;
		}

		.nav-pill {
			display: inline-flex;
			align-items: center;
			gap: 0.4rem;
			padding: 0.45rem 0.85rem;
			border-radius: var(--size-rounded-sm);
			font-size: 0.875rem;
			font-weight: 700;
			color: var(--color-text);
			background: transparent;
		}

		.nav-pill.active {
			background: var(--color-brand-highlight);
			color: var(--color-text-dark);
		}

		.nav-pill.ok {
			color: var(--color-green);
			background: var(--color-green-bg);
		}

		.nav-pill.fail {
			color: var(--color-red);
			background: var(--color-red-bg);
		}

		.nav-right {
			display: inline-flex;
			align-items: center;
			gap: 0.5rem;
		}

		.timestamp {
			font-size: 0.78rem;
			color: var(--color-secondary);
			font-weight: 500;
		}

		.page-container {
			max-width: 80rem;
			margin: 0 auto;
			padding: 0.5rem 1.25rem 2.5rem;
			display: grid;
			grid-template-columns: 18rem minmax(0, 1fr);
			gap: 1rem;
			align-items: start;
		}

		.sidebar {
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
			position: sticky;
			top: 1rem;
		}

		.base-card {
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-card);
			padding: 1rem 1.125rem;
			box-shadow: var(--shadow-card);
			outline: 2px solid transparent;
			outline-offset: -2px;
		}

		.facet-header {
			display: flex;
			align-items: center;
			justify-content: space-between;
			margin-bottom: 0.5rem;
		}

		.facet-title {
			margin: 0;
			font-size: 0.95rem;
			font-weight: 800;
			color: var(--color-text-dark);
		}

		.facet-action {
			background: transparent;
			border: none;
			color: var(--color-brand);
			font-size: 0.78rem;
			font-weight: 700;
			padding: 0.1rem 0.25rem;
			border-radius: 0.35rem;
			cursor: pointer;
		}

		.facet-action:hover { text-decoration: underline; }

		.facet-list {
			display: flex;
			flex-direction: column;
			gap: 0.25rem;
		}

		.facet-option {
			position: relative;
			display: flex;
			align-items: center;
			gap: 0.55rem;
			padding: 0.4rem 0.55rem;
			border-radius: var(--size-rounded-xs);
			color: var(--color-text);
			cursor: pointer;
			user-select: none;
			transition: background-color 0.12s ease, color 0.12s ease;
		}

		.facet-option:hover {
			background-color: var(--color-button-bg);
			color: var(--color-text-dark);
		}

		.facet-option input {
			position: absolute;
			opacity: 0;
			pointer-events: none;
		}

		.facet-check {
			width: 1rem;
			height: 1rem;
			border-radius: 0.25rem;
			background-color: var(--color-button-bg);
			box-shadow: var(--shadow-inset-sm);
			display: inline-flex;
			align-items: center;
			justify-content: center;
			flex: 0 0 auto;
			transition: background-color 0.12s ease;
		}

		.facet-option input:checked + .facet-check {
			background-color: var(--color-brand);
		}

		.facet-option input:checked + .facet-check::after {
			content: "";
			width: 0.45rem;
			height: 0.25rem;
			border-left: 2px solid var(--color-brand-inverted);
			border-bottom: 2px solid var(--color-brand-inverted);
			transform: rotate(-45deg) translate(0.5px, -0.5px);
		}

		.facet-option:has(input:checked) {
			color: var(--color-text-dark);
			font-weight: 700;
		}

		.facet-option[data-status="ok"] input:checked + .facet-check {
			background-color: var(--color-green);
		}

		.facet-option[data-status="fail"] input:checked + .facet-check {
			background-color: var(--color-red);
		}

		.facet-label {
			flex: 1 1 auto;
			font-size: 0.875rem;
		}

		.facet-count {
			font-size: 0.78rem;
			font-weight: 600;
			color: var(--color-secondary);
		}

		.setting-row + .setting-row {
			margin-top: 0.75rem;
		}

		.setting-label {
			display: block;
			font-size: 0.78rem;
			font-weight: 700;
			color: var(--color-secondary);
			margin-bottom: 0.35rem;
		}

		.segmented {
			display: grid;
			grid-template-columns: repeat(2, 1fr);
			gap: 0.25rem;
			background: var(--color-bg);
			padding: 0.2rem;
			border-radius: var(--size-rounded-xs);
		}

		.segmented.cols-3 {
			grid-template-columns: repeat(3, 1fr);
		}

		.segmented button {
			background: transparent;
			border: none;
			border-radius: 0.375rem;
			color: var(--color-secondary);
			font-weight: 700;
			font-size: 0.8rem;
			padding: 0.35rem 0.5rem;
			cursor: pointer;
			transition: background-color 0.12s ease, color 0.12s ease;
		}

		.segmented button.active {
			background: var(--color-raised-bg);
			color: var(--color-text-dark);
			box-shadow: var(--shadow-card);
		}

		.btn {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			gap: 0.4rem;
			background-color: var(--color-button-bg);
			color: var(--color-button-text);
			border: none;
			border-radius: var(--size-rounded-sm);
			padding: 0.5rem 0.9rem;
			font-size: 0.875rem;
			font-weight: 700;
			box-shadow: var(--shadow-inset-sm);
			cursor: pointer;
			transition: filter 0.12s ease, background-color 0.12s ease, color 0.12s ease, transform 0.05s ease;
		}

		.btn:hover {
			filter: var(--hover-filter);
			color: var(--color-button-text-hover);
		}

		.btn:active { transform: scale(0.97); }
		.btn-sm { padding: 0.35rem 0.7rem; font-size: 0.8rem; border-radius: var(--size-rounded-xs); }
		.btn-block { width: 100%; }

		.btn-transparent {
			background: transparent;
			box-shadow: none;
			color: var(--color-secondary);
		}

		.btn-transparent:hover {
			background: var(--color-button-bg);
			filter: none;
			color: var(--color-text-dark);
		}

		.select-control {
			width: 100%;
			background-color: var(--color-button-bg);
			color: var(--color-button-text);
			border: none;
			border-radius: var(--size-rounded-sm);
			padding: 0.45rem 0.7rem;
			font-size: 0.85rem;
			font-weight: 600;
			min-height: 36px;
			box-shadow: var(--shadow-inset-sm);
			cursor: pointer;
		}

		.select-control:focus {
			outline: none;
			box-shadow: 0 0 0 0.2rem var(--color-brand-shadow);
		}

		.content {
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
			min-width: 0;
		}

		.search-bar {
			position: relative;
			display: flex;
			align-items: center;
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-sm);
			box-shadow: var(--shadow-card);
		}

		.search-bar svg {
			position: absolute;
			left: 0.9rem;
			width: 1rem;
			height: 1rem;
			color: var(--color-secondary);
			pointer-events: none;
		}

		.search-bar input {
			width: 100%;
			min-height: 42px;
			border: none;
			background: transparent;
			color: var(--color-text-dark);
			padding: 0.6rem 2.4rem 0.6rem 2.5rem;
			font-size: 0.925rem;
			font-weight: 500;
			border-radius: var(--size-rounded-sm);
			outline: none;
		}

		.search-bar input::placeholder {
			color: var(--color-secondary);
		}

		.search-bar input:focus {
			box-shadow: 0 0 0 0.22rem var(--color-brand-shadow);
		}

		.clear-btn {
			position: absolute;
			right: 0.5rem;
			background: transparent;
			border: none;
			color: var(--color-secondary);
			cursor: pointer;
			font-size: 1.1rem;
			line-height: 1;
			padding: 0.25rem 0.45rem;
			border-radius: 0.4rem;
			display: none;
		}

		.clear-btn.visible { display: inline-flex; }
		.clear-btn:hover { background: var(--color-button-bg); color: var(--color-text-dark); }

		.toolbar-row {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
		}

		.toolbar-controls {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem;
		}

		.inline-select {
			display: inline-flex;
			align-items: center;
			gap: 0.45rem;
			background: var(--color-raised-bg);
			box-shadow: var(--shadow-card);
			border-radius: var(--size-rounded-xs);
			padding: 0 0.55rem 0 0.7rem;
			font-size: 0.85rem;
			color: var(--color-secondary);
			min-height: 36px;
		}

		.inline-select select {
			background: transparent;
			color: var(--color-text-dark);
			border: none;
			font-weight: 700;
			font-size: 0.85rem;
			cursor: pointer;
			padding: 0.35rem 0;
			outline: none;
		}

		.inline-select select option {
			background: var(--color-raised-bg);
			color: var(--color-text-dark);
		}

		.results-count {
			font-size: 0.85rem;
			color: var(--color-secondary);
		}

		.results-count strong { color: var(--color-text-dark); }

		.results-grid {
			display: grid;
			grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
			gap: 0.75rem;
		}

		.results-grid.view-list {
			grid-template-columns: 1fr;
		}

		.result-card {
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-card);
			box-shadow: var(--shadow-card);
			overflow: hidden;
			display: flex;
			flex-direction: column;
			outline: 2px solid transparent;
			outline-offset: -2px;
			transition: box-shadow 0.15s ease, outline-color 0.15s ease;
		}

		.result-card:hover {
			box-shadow: var(--shadow-floating);
		}

		.result-card.fail {
			outline-color: var(--color-red);
		}

		.results-grid.view-list .result-card {
			flex-direction: row;
			align-items: stretch;
		}

		.card-preview {
			display: block;
			width: 100%;
			padding: 0;
			border: none;
			background: var(--color-bg);
			cursor: zoom-in;
			overflow: hidden;
		}

		.results-grid.view-list .card-preview {
			flex: 0 0 260px;
		}

		.card-preview img {
			width: 100%;
			height: var(--preview-height);
			object-fit: cover;
			object-position: top;
			display: block;
		}

		.results-grid.view-list .card-preview img {
			height: 100%;
			min-height: 132px;
			max-height: 200px;
		}

		.card-body {
			padding: 0.875rem 1rem;
			display: flex;
			flex-direction: column;
			gap: 0.35rem;
			flex: 1 1 auto;
			min-width: 0;
		}

		.card-header {
			display: flex;
			align-items: flex-start;
			justify-content: space-between;
			gap: 0.5rem;
		}

		.card-title {
			margin: 0;
			font-size: 0.98rem;
			font-weight: 800;
			color: var(--color-text-dark);
			word-break: break-word;
		}

		.card-subtitle {
			margin: 0;
			font-size: 0.8rem;
			color: var(--color-secondary);
			font-family: var(--mono-font);
			word-break: break-all;
		}

		.status-badge {
			flex: 0 0 auto;
			font-size: 0.72rem;
			font-weight: 700;
			padding: 0.18rem 0.55rem;
			border-radius: var(--size-rounded-max);
		}

		.badge-ok { background: var(--color-green-bg); color: var(--color-green); }
		.badge-fail { background: var(--color-red-bg); color: var(--color-red); }

		.card-tags {
			display: flex;
			flex-wrap: wrap;
			gap: 0.35rem;
			margin-top: 0.1rem;
		}

		.card-tag {
			font-size: 0.74rem;
			font-weight: 700;
			color: var(--color-secondary);
			background: var(--color-button-bg);
			padding: 0.15rem 0.5rem;
			border-radius: var(--size-rounded-max);
		}

		.card-errors {
			margin: 0.35rem 0 0;
			padding: 0.6rem 0.75rem;
			border-radius: var(--size-rounded-xs);
			border-left: 3px solid var(--color-warning-banner-side);
			background: var(--color-warning-banner-bg);
			color: var(--color-warning-banner-text);
			font-size: 0.75rem;
			font-family: var(--mono-font);
			white-space: pre-wrap;
			word-break: break-word;
			max-height: 160px;
			overflow: auto;
		}

		.card-actions {
			margin-top: auto;
			padding-top: 0.45rem;
			display: flex;
			align-items: center;
			justify-content: flex-end;
			gap: 0.35rem;
		}

		.empty-state {
			display: none;
			text-align: center;
			padding: 2.5rem 1.5rem;
		}

		.empty-state.visible { display: block; }
		.empty-state h2 { margin: 0 0 0.4rem; color: var(--color-text-dark); font-weight: 800; font-size: 1.2rem; }
		.empty-state p { margin: 0 0 1rem; color: var(--color-secondary); }

		.lightbox {
			position: fixed;
			inset: 0;
			z-index: 50;
			background: rgba(0, 0, 0, 0.72);
			backdrop-filter: blur(4px);
			display: none;
			align-items: center;
			justify-content: center;
			padding: 1.25rem;
		}

		.lightbox.open { display: flex; }

		.lightbox-dialog {
			width: min(1240px, 100%);
			max-height: 92vh;
			background-color: var(--color-raised-bg);
			border-radius: var(--size-rounded-card);
			box-shadow: var(--shadow-floating);
			display: flex;
			flex-direction: column;
			overflow: hidden;
		}

		.lightbox-header {
			padding: 0.875rem 1.25rem;
			border-bottom: 1px solid var(--color-divider);
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.75rem;
			flex-wrap: wrap;
		}

		.lightbox-title {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			color: var(--color-text-dark);
			font-weight: 800;
			font-size: 0.95rem;
			word-break: break-all;
		}

		.lightbox-actions {
			display: flex;
			align-items: center;
			gap: 0.35rem;
		}

		.lightbox-body {
			overflow: auto;
			padding: 1.25rem;
			background-color: var(--color-bg);
			display: flex;
			flex-direction: column;
			gap: 0.75rem;
			align-items: center;
		}

		.lightbox-body img {
			max-width: 100%;
			height: auto;
			border-radius: var(--size-rounded-sm);
			box-shadow: var(--shadow-card);
		}

		.lightbox-errors { width: 100%; margin: 0; }

		@media (max-width: 900px) {
			.page-container { grid-template-columns: 1fr; }
			.sidebar { position: static; }
			.results-grid.view-list .result-card { flex-direction: column; }
			.results-grid.view-list .card-preview { flex: none; }
		}
	</style>
</head>
<body>
	<header class="navbar">
		<div class="brand">
			${BRAND_LOGO_SVG}
			<span>${escapeHtml(title)}</span>
		</div>
		<div class="nav-pills">
			<span class="nav-pill active">${items.length} total</span>
			<span class="nav-pill ok">${passed} success</span>
			<span class="nav-pill fail">${failed} failed</span>
		</div>
		<div class="nav-right">
			<span class="timestamp">${escapeHtml(generatedAt)}</span>
			<select id="themeSelect" class="select-control" style="width:auto;" aria-label="Theme">
				<option value="light">Light</option>
				<option value="dark">Dark</option>
				<option value="oled">OLED</option>
				<option value="retro">Retro</option>
			</select>
		</div>
	</header>

	<div class="page-container">
		<aside class="sidebar">
			<section class="base-card">
				<div class="facet-header">
					<h2 class="facet-title">Status</h2>
					<button type="button" class="facet-action" data-select-all="status">All</button>
				</div>
				<div class="facet-list">
					<label class="facet-option" data-status="ok">
						<input type="checkbox" name="status" value="ok" checked />
						<span class="facet-check" aria-hidden="true"></span>
						<span class="facet-label">Success</span>
						<span class="facet-count">${passed}</span>
					</label>
					<label class="facet-option" data-status="fail">
						<input type="checkbox" name="status" value="fail" checked />
						<span class="facet-check" aria-hidden="true"></span>
						<span class="facet-label">Failed</span>
						<span class="facet-count">${failed}</span>
					</label>
				</div>
			</section>

			<section class="base-card">
				<div class="facet-header">
					<h2 class="facet-title">Languages</h2>
					<button type="button" class="facet-action" data-select-all="locale">All</button>
				</div>
				<div class="facet-list">
					${localeOptionsHtml}
				</div>
			</section>

			<section class="base-card">
				<div class="facet-header">
					<h2 class="facet-title">Display</h2>
				</div>
				<div class="setting-row">
					<span class="setting-label">View mode</span>
					<div class="segmented" role="group" aria-label="View mode">
						<button type="button" data-view="grid" class="active">Grid</button>
						<button type="button" data-view="list">List</button>
					</div>
				</div>
				<div class="setting-row" id="previewSizeRow">
					<span class="setting-label">Preview height</span>
					<div class="segmented cols-3" role="group" aria-label="Preview height">
						<button type="button" data-height="180px">S</button>
						<button type="button" data-height="220px" class="active">M</button>
						<button type="button" data-height="340px">L</button>
					</div>
				</div>
				<div class="setting-row">
					<button type="button" id="resetFilters" class="btn btn-block">Reset filters</button>
				</div>
			</section>
		</aside>

		<main class="content">
			<div class="search-bar">
				<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
					<circle cx="11" cy="11" r="8"></circle>
					<line x1="21" y1="21" x2="16.65" y2="16.65"></line>
				</svg>
				<input id="searchInput" type="search" placeholder="Search routes, patterns, or errors..." autocomplete="off" />
				<button type="button" id="clearSearch" class="clear-btn" aria-label="Clear search">&times;</button>
			</div>

			<div class="toolbar-row">
				<div class="toolbar-controls">
					<label class="inline-select">
						<span>Sort by:</span>
						<select id="sortSelect" aria-label="Sort results">
							<option value="default">Default</option>
							<option value="fail-first">Failures first</option>
							<option value="route-asc">Route (A–Z)</option>
							<option value="route-desc">Route (Z–A)</option>
						</select>
					</label>
				</div>
				<div class="results-count" id="resultsMeta">
					Showing <strong>${items.length}</strong> of <strong>${items.length}</strong> checks
				</div>
			</div>

			<section class="results-grid" id="resultsGrid">
				${cards}
			</section>

			<div class="base-card empty-state" id="emptyState">
				<h2>No matching screenshots</h2>
				<p>Adjust your status, language, or search filters to view results.</p>
				<button type="button" class="btn" id="emptyReset">Reset filters</button>
			</div>
		</main>
	</div>

	<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Screenshot preview">
		<div class="lightbox-dialog">
			<div class="lightbox-header">
				<div class="lightbox-title">
					<span id="lbBadge" class="status-badge"></span>
					<span id="lbLocale" class="card-tag"></span>
					<span id="lbRoute"></span>
				</div>
				<div class="lightbox-actions">
					<button type="button" class="btn btn-sm" id="lbPrev" aria-label="Previous screenshot">&larr;</button>
					<button type="button" class="btn btn-sm" id="lbNext" aria-label="Next screenshot">&rarr;</button>
					<a class="btn btn-sm" id="lbOpen" href="#" target="_blank" rel="noopener">Open PNG</a>
					<button type="button" class="btn btn-sm" id="lbClose" aria-label="Close preview">&times;</button>
				</div>
			</div>
			<div class="lightbox-body">
				<pre class="card-errors lightbox-errors" id="lbErrors" style="display:none;"></pre>
				<img id="lbImg" src="" alt="" />
			</div>
		</div>
	</div>

	<script>
		const root = document.documentElement;
		const grid = document.getElementById("resultsGrid");
		const cards = [...grid.querySelectorAll(".result-card")];
		const statusInputs = [...document.querySelectorAll('input[name="status"]')];
		const localeInputs = [...document.querySelectorAll('input[name="locale"]')];
		const searchInput = document.getElementById("searchInput");
		const clearSearch = document.getElementById("clearSearch");
		const sortSelect = document.getElementById("sortSelect");
		const resultsMeta = document.getElementById("resultsMeta");
		const emptyState = document.getElementById("emptyState");
		const themeSelect = document.getElementById("themeSelect");
		const previewSizeRow = document.getElementById("previewSizeRow");

		const THEME_CLASSES = ["light-mode", "dark-mode", "oled-mode", "retro-mode"];
		const STORAGE_THEME = "icmods_smoke_theme";
		const STORAGE_VIEW = "icmods_smoke_view";
		const STORAGE_HEIGHT = "icmods_smoke_height";

		function detectDefaultTheme() {
			return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
		}

		function applyTheme(theme) {
			const safe = ["light", "dark", "oled", "retro"].includes(theme) ? theme : detectDefaultTheme();
			THEME_CLASSES.forEach((cls) => root.classList.remove(cls));
			root.classList.add(safe + "-mode");
			themeSelect.value = safe;
			try { localStorage.setItem(STORAGE_THEME, safe); } catch {}
		}

		function applyView(mode) {
			const isList = mode === "list";
			grid.classList.toggle("view-list", isList);
			previewSizeRow.style.display = isList ? "none" : "";
			document.querySelectorAll("[data-view]").forEach((btn) => {
				btn.classList.toggle("active", btn.dataset.view === (isList ? "list" : "grid"));
			});
			try { localStorage.setItem(STORAGE_VIEW, isList ? "list" : "grid"); } catch {}
		}

		function applyHeight(height) {
			root.style.setProperty("--preview-height", height);
			document.querySelectorAll("[data-height]").forEach((btn) => {
				btn.classList.toggle("active", btn.dataset.height === height);
			});
			try { localStorage.setItem(STORAGE_HEIGHT, height); } catch {}
		}

		let visibleCards = [...cards];

		function updateFilters() {
			const selectedStatuses = new Set(statusInputs.filter((i) => i.checked).map((i) => i.value));
			const selectedLocales = new Set(localeInputs.filter((i) => i.checked).map((i) => i.value));
			const query = searchInput.value.trim().toLowerCase();
			clearSearch.classList.toggle("visible", query.length > 0);

			const sortMode = sortSelect.value;
			const sorted = [...cards].sort((a, b) => {
				if (sortMode === "fail-first") {
					const diff = (a.dataset.status === "fail" ? 0 : 1) - (b.dataset.status === "fail" ? 0 : 1);
					if (diff !== 0) return diff;
				} else if (sortMode === "route-asc") {
					return a.dataset.route.localeCompare(b.dataset.route) || a.dataset.locale.localeCompare(b.dataset.locale);
				} else if (sortMode === "route-desc") {
					return b.dataset.route.localeCompare(a.dataset.route) || a.dataset.locale.localeCompare(b.dataset.locale);
				}
				return Number(a.dataset.index) - Number(b.dataset.index);
			});

			visibleCards = [];
			for (const card of sorted) {
				grid.appendChild(card);
				const matchStatus = selectedStatuses.has(card.dataset.status);
				const matchLocale = selectedLocales.has(card.dataset.locale);
				const matchQuery = !query || card.dataset.search.includes(query);
				const show = matchStatus && matchLocale && matchQuery;
				card.style.display = show ? "" : "none";
				if (show) visibleCards.push(card);
			}

			resultsMeta.innerHTML = "Showing <strong>" + visibleCards.length + "</strong> of <strong>" + cards.length + "</strong> checks";
			emptyState.classList.toggle("visible", visibleCards.length === 0);
		}

		function resetAll() {
			statusInputs.forEach((i) => { i.checked = true; });
			localeInputs.forEach((i) => { i.checked = true; });
			searchInput.value = "";
			sortSelect.value = "default";
			updateFilters();
		}

		statusInputs.forEach((i) => i.addEventListener("change", updateFilters));
		localeInputs.forEach((i) => i.addEventListener("change", updateFilters));
		searchInput.addEventListener("input", updateFilters);
		sortSelect.addEventListener("change", updateFilters);
		clearSearch.addEventListener("click", () => { searchInput.value = ""; searchInput.focus(); updateFilters(); });
		document.getElementById("resetFilters").addEventListener("click", resetAll);
		document.getElementById("emptyReset").addEventListener("click", resetAll);

		document.querySelectorAll("[data-select-all]").forEach((btn) => {
			btn.addEventListener("click", () => {
				const inputs = btn.dataset.selectAll === "status" ? statusInputs : localeInputs;
				inputs.forEach((i) => { i.checked = true; });
				updateFilters();
			});
		});

		document.querySelectorAll("[data-view]").forEach((btn) => {
			btn.addEventListener("click", () => applyView(btn.dataset.view));
		});
		document.querySelectorAll("[data-height]").forEach((btn) => {
			btn.addEventListener("click", () => applyHeight(btn.dataset.height));
		});
		themeSelect.addEventListener("change", () => applyTheme(themeSelect.value));

		const lightbox = document.getElementById("lightbox");
		const lbImg = document.getElementById("lbImg");
		const lbRoute = document.getElementById("lbRoute");
		const lbLocale = document.getElementById("lbLocale");
		const lbBadge = document.getElementById("lbBadge");
		const lbOpen = document.getElementById("lbOpen");
		const lbErrors = document.getElementById("lbErrors");
		let activeLightboxPos = -1;

		function renderLightbox(pos) {
			if (visibleCards.length === 0) return;
			activeLightboxPos = (pos + visibleCards.length) % visibleCards.length;
			const card = visibleCards[activeLightboxPos];
			const isOk = card.dataset.status === "ok";
			lbBadge.className = "status-badge " + (isOk ? "badge-ok" : "badge-fail");
			lbBadge.textContent = isOk ? "Success" : "Failed";
			lbLocale.textContent = card.dataset.locale;
			lbRoute.textContent = card.dataset.route;
			lbImg.src = card.dataset.src;
			lbImg.alt = card.dataset.route + " (" + card.dataset.locale + ")";
			lbOpen.href = card.dataset.src;
			const errEl = card.querySelector(".card-errors");
			if (errEl) {
				lbErrors.textContent = errEl.textContent;
				lbErrors.style.display = "";
			} else {
				lbErrors.textContent = "";
				lbErrors.style.display = "none";
			}
			lightbox.classList.add("open");
		}

		function closeLightbox() {
			lightbox.classList.remove("open");
			activeLightboxPos = -1;
		}

		grid.addEventListener("click", (e) => {
			const trigger = e.target.closest("[data-open-lightbox]");
			if (!trigger) return;
			const card = trigger.closest(".result-card");
			const pos = visibleCards.indexOf(card);
			if (pos !== -1) renderLightbox(pos);
		});

		document.getElementById("lbClose").addEventListener("click", closeLightbox);
		document.getElementById("lbPrev").addEventListener("click", () => renderLightbox(activeLightboxPos - 1));
		document.getElementById("lbNext").addEventListener("click", () => renderLightbox(activeLightboxPos + 1));
		lightbox.addEventListener("click", (e) => {
			if (e.target === lightbox) closeLightbox();
		});
		window.addEventListener("keydown", (e) => {
			if (!lightbox.classList.contains("open")) return;
			if (e.key === "Escape") closeLightbox();
			else if (e.key === "ArrowLeft") renderLightbox(activeLightboxPos - 1);
			else if (e.key === "ArrowRight") renderLightbox(activeLightboxPos + 1);
		});

		try {
			applyTheme(localStorage.getItem(STORAGE_THEME) || detectDefaultTheme());
			applyView(localStorage.getItem(STORAGE_VIEW) || "grid");
			applyHeight(localStorage.getItem(STORAGE_HEIGHT) || "220px");
		} catch {
			applyTheme(detectDefaultTheme());
			applyView("grid");
			applyHeight("220px");
		}
		updateFilters();
	</script>
</body>
</html>`;

		fs.writeFileSync(path.join(screenshotsDir, "index.html"), html, "utf8");
		console.log(`[gallery] Generated ${path.join(screenshotsDir, "index.html")} (${passed} OK / ${failed} FAIL)`);
	};
}

export function slugifyRoute(urlPath) {
	const clean = urlPath.replace(/^\//, "").replace(/[^a-zA-Z0-9_-]+/g, "_") || "home";
	return clean.replace(/^_+|_+$/g, "") || "home";
}
