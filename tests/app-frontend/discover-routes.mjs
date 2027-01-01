import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeMocks } from "./route-mocks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const routesFile = path.resolve(__dirname, "../../apps/app-frontend/src/routes.js");

function stripCommentsKeepingStrings(source) {
	let out = "";
	let i = 0;
	while (i < source.length) {
		const ch = source[i];
		const next = source[i + 1];
		if (ch === "'" || ch === '"' || ch === "`") {
			const quote = ch;
			out += ch;
			i++;
			while (i < source.length) {
				out += source[i];
				if (source[i] === "\\") {
					i++;
					if (i < source.length) out += source[i];
				} else if (source[i] === quote) {
					i++;
					break;
				}
				i++;
			}
			continue;
		}
		if (ch === "/" && next === "/") {
			while (i < source.length && source[i] !== "\n") i++;
			continue;
		}
		if (ch === "/" && next === "*") {
			i += 2;
			while (i < source.length && !(source[i] === "*" && source[i + 1] === "/")) i++;
			i += 2;
			continue;
		}
		out += ch;
		i++;
	}
	return out;
}

function findMatchingBracket(source, openIdx, openChar, closeChar) {
	let depth = 0;
	let i = openIdx;
	while (i < source.length) {
		const ch = source[i];
		if (ch === "'" || ch === '"' || ch === "`") {
			const quote = ch;
			i++;
			while (i < source.length) {
				if (source[i] === "\\") {
					i += 2;
					continue;
				}
				if (source[i] === quote) {
					i++;
					break;
				}
				i++;
			}
			continue;
		}
		if (ch === openChar) depth++;
		else if (ch === closeChar) {
			depth--;
			if (depth === 0) return i;
		}
		i++;
	}
	return -1;
}

function splitTopLevelObjects(arrayBody) {
	const items = [];
	let i = 0;
	while (i < arrayBody.length) {
		const braceIdx = arrayBody.indexOf("{", i);
		if (braceIdx === -1) break;
		const closeIdx = findMatchingBracket(arrayBody, braceIdx, "{", "}");
		if (closeIdx === -1) break;
		items.push(arrayBody.slice(braceIdx + 1, closeIdx));
		i = closeIdx + 1;
	}
	return items;
}

function extractTopLevelProp(objBody, propName) {
	let depth = 0;
	let i = 0;
	while (i < objBody.length) {
		const ch = objBody[i];
		if (ch === "'" || ch === '"' || ch === "`") {
			const quote = ch;
			i++;
			while (i < objBody.length) {
				if (objBody[i] === "\\") {
					i += 2;
					continue;
				}
				if (objBody[i] === quote) {
					i++;
					break;
				}
				i++;
			}
			continue;
		}
		if (ch === "{" || ch === "[" || ch === "(") depth++;
		else if (ch === "}" || ch === "]" || ch === ")") depth--;
		else if (depth === 0 && objBody.slice(i, i + propName.length) === propName) {
			const prev = objBody[i - 1] || " ";
			const after = objBody[i + propName.length] || " ";
			if (!/[a-zA-Z0-9_$]/.test(prev) && /[\s:]/.test(after)) {
				const colonIdx = objBody.indexOf(":", i + propName.length);
				if (colonIdx !== -1) return colonIdx + 1;
			}
		}
		i++;
	}
	return -1;
}

function readStringLiteral(source, startIdx) {
	let i = startIdx;
	while (i < source.length && /\s/.test(source[i])) i++;
	const quote = source[i];
	if (quote !== "'" && quote !== '"') return null;
	i++;
	let value = "";
	while (i < source.length && source[i] !== quote) {
		if (source[i] === "\\") {
			i++;
			value += source[i] || "";
		} else {
			value += source[i];
		}
		i++;
	}
	return value;
}

function joinPaths(parentPath, childPath) {
	if (childPath.startsWith("/")) return childPath;
	const base = parentPath.replace(/\/+$/, "");
	if (!childPath) return base || "/";
	return `${base}/${childPath}`;
}

function parseRouteArray(arrayBody, parentPath, out) {
	for (const objBody of splitTopLevelObjects(arrayBody)) {
		const pathValIdx = extractTopLevelProp(objBody, "path");
		if (pathValIdx === -1) continue;
		const rawPath = readStringLiteral(objBody, pathValIdx);
		if (rawPath == null) continue;

		const fullPattern = joinPaths(parentPath, rawPath);
		const redirectIdx = extractTopLevelProp(objBody, "redirect");
		const childrenIdx = extractTopLevelProp(objBody, "children");

		if (childrenIdx !== -1) {
			const openArr = objBody.indexOf("[", childrenIdx);
			if (openArr !== -1) {
				const closeArr = findMatchingBracket(objBody, openArr, "[", "]");
				if (closeArr !== -1) {
					parseRouteArray(objBody.slice(openArr + 1, closeArr), fullPattern, out);
					continue;
				}
			}
		}

		if (redirectIdx !== -1) continue;
		out.push(fullPattern || "/");
	}
}

export function discoverRoutes() {
	const stripped = stripCommentsKeepingStrings(fs.readFileSync(routesFile, "utf8"));
	const routesKey = stripped.search(/\broutes\s*:\s*\[/);
	if (routesKey === -1) {
		throw new Error(
			"[app-frontend/discover-routes] Could not locate `routes: [` in apps/app-frontend/src/routes.js",
		);
	}
	const openArr = stripped.indexOf("[", routesKey);
	const closeArr = findMatchingBracket(stripped, openArr, "[", "]");
	const rawPatterns = [];
	parseRouteArray(stripped.slice(openArr + 1, closeArr), "", rawPatterns);

	const seen = new Set();
	const routes = [];
	for (const pattern of rawPatterns) {
		const override = routeMocks.overrides?.[pattern] || {};
		if (override.skip) continue;

		const segments = pattern === "/" ? [] : pattern.slice(1).split("/");
		const resolvedPath =
			segments.length === 0
				? "/"
				: "/" +
					segments
						.map((seg) => {
							const dynamic = seg.match(/^:([^(?]+)\??$/);
							if (!dynamic) return seg;
							const name = dynamic[1];
							const val = override.params?.[name] ?? routeMocks.params[name];
							if (val == null) {
								throw new Error(
									`[app-frontend/discover-routes] Missing mock param "${name}" for "${pattern}". Add it to tests/app-frontend/route-mocks.mjs.`,
								);
							}
							return String(val);
						})
						.join("/");
		const query = override.query ? "?" + new URLSearchParams(override.query).toString() : "";
		const urlPath = resolvedPath + query;
		if (seen.has(urlPath)) continue;
		seen.add(urlPath);

		routes.push({
			pattern,
			urlPath,
			allowErrors: override.allowErrors || [],
		});
	}

	return routes;
}
