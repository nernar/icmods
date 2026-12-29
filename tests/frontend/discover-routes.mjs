import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { routeMocks } from "./route-mocks.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pagesDir = path.resolve(__dirname, "../../apps/frontend/src/pages");
const nuxtConfigPath = path.resolve(__dirname, "../../apps/frontend/nuxt.config.ts");

function discoverExtendedSearchTypes() {
	const source = fs.readFileSync(nuxtConfigPath, "utf8");
	const extendBlock = source.match(/"pages:extend"\s*\([^)]*\)\s*\{([\s\S]*?)\n\s*\},/);
	if (!extendBlock) return [];
	const typesMatch = extendBlock[1].match(/const\s+types\s*=\s*\[([^\]]+)\]/);
	if (!typesMatch) return [];
	return Array.from(typesMatch[1].matchAll(/["']([^"']+)["']/g), (m) => m[1]);
}

function walkFiles(dir) {
	const results = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) results.push(...walkFiles(fullPath));
		else if (entry.isFile() && entry.name.endsWith(".vue")) results.push(fullPath);
	}
	return results;
}

function toPattern(relFile) {
	let route = relFile.replace(/\\/g, "/").replace(/\.vue$/, "");
	if (route === "index") return "/";
	route = route.replace(/\/index$/, "");
	return "/" + route;
}

function isWrapperOnly(fullPath, siblingDir) {
	if (!fs.existsSync(siblingDir) || !fs.statSync(siblingDir).isDirectory()) return false;
	if (fs.existsSync(path.join(siblingDir, "index.vue"))) return true;
	const content = fs.readFileSync(fullPath, "utf8");
	if (!/<NuxtPage\b/.test(content)) return false;
	const rel = path.relative(pagesDir, fullPath).replace(/\\/g, "/");
	// organization/[id].vue hosts both the org overview and nested settings routes via routeHasSettings.
	if (rel === "organization/[id].vue") return false;
	return true;
}

function resolveSegment(segment, routePattern) {
	const dynamic = segment.match(/^\[(?:\.{3})?([^\]]+)\]$/);
	if (!dynamic) return segment;
	const name = dynamic[1];
	const value = routeMocks.overrides?.[routePattern]?.params?.[name] ?? routeMocks.params[name];
	if (value == null) {
		throw new Error(
			`[frontend/discover-routes] Missing mock param "${name}" for "${routePattern}". Add it to tests/frontend/route-mocks.mjs.`,
		);
	}
	return String(value);
}

export function discoverRoutes() {
	const seen = new Set();
	const routes = [];

	for (const fullPath of walkFiles(pagesDir).sort()) {
		const siblingDir = fullPath.replace(/\.vue$/, "");
		if (isWrapperOnly(fullPath, siblingDir)) continue;

		const relFile = path.relative(pagesDir, fullPath).replace(/\\/g, "/");
		if (relFile === "search/[searchProjectType].vue") {
			for (const extType of discoverExtendedSearchTypes()) {
				const urlPath = `/${extType}`;
				if (seen.has(urlPath)) continue;
				seen.add(urlPath);
				routes.push({
					pattern: urlPath,
					urlPath,
					file: relFile,
					persona: "guest",
					allowErrors: routeMocks.overrides?.[urlPath]?.allowErrors || [],
				});
			}
			continue;
		}
		const pattern = toPattern(relFile);
		const override = routeMocks.overrides?.[pattern] || {};
		if (override.skip) continue;

		const segments = pattern === "/" ? [] : pattern.slice(1).split("/");
		const resolvedPath =
			segments.length === 0
				? "/"
				: "/" + segments.map((seg) => resolveSegment(seg, pattern)).join("/");
		const query = override.query ? "?" + new URLSearchParams(override.query).toString() : "";
		const urlPath = resolvedPath + query;
		if (seen.has(urlPath)) continue;
		seen.add(urlPath);

		let persona = override.persona;
		if (!persona) {
			for (const rule of routeMocks.personas) {
				if (rule.match.test(pattern)) {
					persona = rule.persona;
					break;
				}
			}
		}

		routes.push({
			pattern,
			urlPath,
			file: relFile,
			persona: persona || "guest",
			allowErrors: override.allowErrors || [],
		});
	}

	return routes;
}
