function parseCsvList(raw) {
	if (!raw) return null;
	const items = String(raw)
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	return items.length > 0 ? items : null;
}

export function getRequestedLocales() {
	return parseCsvList(process.env.E2E_LOCALES);
}

export function getRequestedViewports() {
	return parseCsvList(process.env.E2E_VIEWPORTS);
}

export function isPartialRun() {
	if (process.env.E2E_MERGE === "1" || process.env.E2E_MERGE === "true") return true;
	if (getRequestedLocales()) return true;
	if (getRequestedViewports()) return true;
	return false;
}

export function filterLocales(allLocales) {
	const requested = getRequestedLocales();
	if (!requested) return allLocales;
	const valid = new Set(allLocales);
	const unknown = requested.filter((loc) => !valid.has(loc));
	if (unknown.length > 0) {
		throw new Error(`Unknown E2E_LOCALES value(s): ${unknown.join(", ")}. Available: ${allLocales.join(", ")}`);
	}
	return allLocales.filter((loc) => requested.includes(loc));
}

export function filterViewports(allViewports) {
	const requested = getRequestedViewports();
	if (!requested) return allViewports;
	const valid = new Set(allViewports.map((vp) => vp.key));
	const unknown = requested.filter((key) => !valid.has(key));
	if (unknown.length > 0) {
		throw new Error(`Unknown E2E_VIEWPORTS value(s): ${unknown.join(", ")}. Available: ${[...valid].join(", ")}`);
	}
	return allViewports.filter((vp) => requested.includes(vp.key));
}

export function dedupeResults(rawItems) {
	const map = new Map();
	for (const item of rawItems) {
		const key = `${item.pattern}\0${item.route}\0${item.viewport || ""}\0${item.locale}`;
		map.set(key, item);
	}
	return [...map.values()];
}
