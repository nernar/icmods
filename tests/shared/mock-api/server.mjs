import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	analyticsSeries,
	billingCustomer,
	billingSubscription,
	collection,
	moderationWebhooks,
	newsItems,
	notifications,
	oauthApp,
	organization,
	payoutBalance,
	payoutMethods,
	projects,
	projectTranslations,
	projectV3,
	publicUsers,
	reports,
	reviewTeamMembers,
	searchHit,
	statistics,
	tags,
	teamMembers,
	threads,
	users,
	versions,
} from "../data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.E2E_API_PORT || 4100);
const mode = process.argv.includes("--record") ? "record" : process.env.E2E_API_MODE || "replay";
const recordedDir = path.resolve(__dirname, "../fixtures/recorded");
const unmockedHits = [];

const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="320" height="180" fill="#232834"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#8b97ad" font-family="sans-serif" font-size="14">E2E Placeholder</text></svg>`;

const state = {
	collections: [collection],
	pats: [
		{
			id: "E2EPAT01",
			name: "E2E Token",
			scopes: 1,
			created: "2025-06-15T10:00:00.000Z",
			last_used: null,
			expires: "2027-06-15T10:00:00.000Z",
		},
	],
	sessions: [
		{
			id: "E2ESES01",
			user_id: "E2EADM01",
			os: "Windows",
			platform: "Chrome",
			city: "Local",
			country: "XX",
			ip: "127.0.0.1",
			created: "2026-12-28T10:00:00.000Z",
			last_used: "2026-12-28T12:00:00.000Z",
			last_login: "2026-12-28T12:00:00.000Z",
			current: true,
		},
	],
	webhooks: [...moderationWebhooks],
	threads: structuredClone(threads),
	translations: structuredClone(projectTranslations),
};

function computeSourceHash(project) {
	return crypto
		.createHash("sha256")
		.update(`${project.description || ""}\0${project.body || ""}`)
		.digest("hex");
}

function resolveProjectPayload(project, query, req) {
	const list = state.translations[project.id] || [];
	const primaryLocale = project.primary_locale || "en-US";
	const sourceHash = computeSourceHash(project);
	const availableLocales = [primaryLocale, ...list.map((t) => t.locale).filter((l) => l !== primaryLocale)];
	const requested =
		query.get("locale") ||
		String(req.headers["accept-language"] || "")
			.split(",")[0]
			.split(";")[0]
			.trim();
	const payload = {
		...project,
		primary_locale: primaryLocale,
		resolved_locale: primaryLocale,
		available_locales: availableLocales,
		translation_outdated: false,
	};
	if (requested && requested.toLowerCase() !== primaryLocale.toLowerCase()) {
		const matched = list.find(
			(t) =>
				t.locale.toLowerCase() === requested.toLowerCase() ||
				t.locale.toLowerCase().startsWith(requested.toLowerCase().split("-")[0]),
		);
		if (matched) {
			if (matched.description && matched.description.trim()) payload.description = matched.description;
			if (matched.body && matched.body.trim()) payload.body = matched.body;
			if (matched.gallery && typeof matched.gallery === "object" && Array.isArray(payload.gallery)) {
				payload.gallery = payload.gallery.map((item) => {
					const trItem = matched.gallery[item.raw_url] || matched.gallery[item.url];
					if (!trItem) return item;
					return {
						...item,
						title: trItem.title && trItem.title.trim() ? trItem.title : item.title,
						description:
							trItem.description && trItem.description.trim() ? trItem.description : item.description,
					};
				});
			}
			payload.resolved_locale = matched.locale;
			payload.translation_outdated = Boolean(
				matched.based_on_source_hash && matched.based_on_source_hash !== sourceHash,
			);
		}
	}
	return payload;
}

function sendJson(res, status, body) {
	res.writeHead(status, {
		"Content-Type": "application/json; charset=utf-8",
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Headers": "*",
		"Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
		"Access-Control-Allow-Credentials": "true",
	});
	if (status === 204) {
		res.end();
		return;
	}
	res.end(JSON.stringify(body));
}

function parseJsonArrayParam(raw) {
	if (!raw) return [];
	try {
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function getAuthUser(req) {
	const auth = req.headers.authorization || "";
	if (auth.startsWith("mra_e2e_admin")) return users.admin;
	if (auth.startsWith("mra_e2e_user")) return users.user;
	return null;
}

function findProject(idOrSlug) {
	return projects.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || null;
}

function findVersion(idOrNumber) {
	return versions.find((v) => v.id === idOrNumber || v.version_number === idOrNumber) || versions[0];
}

function readBody(req) {
	return new Promise((resolve) => {
		const chunks = [];
		req.on("data", (c) => chunks.push(c));
		req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
	});
}

function scrubSecrets(data) {
	if (Array.isArray(data)) return data.map(scrubSecrets);
	if (data && typeof data === "object") {
		const out = {};
		for (const [k, v] of Object.entries(data)) {
			if (["email", "token", "session", "secret", "payout_address"].includes(k)) {
				out[k] = v ? "[scrubbed]" : v;
			} else {
				out[k] = scrubSecrets(v);
			}
		}
		return out;
	}
	return data;
}

async function tryRecordGet(req, urlObj) {
	const target = `https://api.inner-core.org${urlObj.pathname}${urlObj.search}`;
	const headers = {};
	if (req.headers.authorization) headers.Authorization = req.headers.authorization;
	const resp = await fetch(target, { headers });
	if (!resp.ok) return null;
	const data = await resp.json();
	const safeName = `${urlObj.pathname.replace(/^\/+/, "").replace(/[^a-zA-Z0-9_-]+/g, "_")}.json`;
	fs.mkdirSync(recordedDir, { recursive: true });
	fs.writeFileSync(path.join(recordedDir, safeName), JSON.stringify(scrubSecrets(data), null, 2), "utf8");
	return { status: resp.status, body: data };
}

function handleMock(method, pathname, query, bodyText, req) {
	const authUser = getAuthUser(req);

	if (pathname === "/__e2e/unmocked" && method === "GET") return { status: 200, body: unmockedHits };
	if (pathname === "/__e2e/reset" && method === "POST") {
		unmockedHits.length = 0;
		return { status: 200, body: { ok: true } };
	}

	if (pathname === "/appCriticalAnnouncement.json") return { status: 200, body: null };
	if (pathname === "/icmods/news.json" || pathname === "/news.json")
		return { status: 200, body: { articles: newsItems } };
	if (pathname === "/1/log" && method === "POST") {
		return { status: 200, body: { success: true, id: "e2e-log", url: "https://mclo.gs/e2e-log" } };
	}

	// Never let tests rotate a real session token.
	if (pathname === "/v2/session/refresh" && method === "POST") {
		return { status: 401, body: { error: "unauthorized", description: "Blocked by E2E mock server." } };
	}

	if (method === "GET" && pathname === "/v2/tag/category") return { status: 200, body: tags.categories };
	if (method === "GET" && pathname === "/v2/tag/loader") return { status: 200, body: tags.loaders };
	if (method === "GET" && pathname === "/v2/tag/game_version") return { status: 200, body: tags.gameVersions };
	if (method === "GET" && pathname === "/v2/tag/game_version/latest")
		return { status: 200, body: tags.gameVersions[0] };
	if (method === "GET" && pathname === "/v2/tag/donation_platform")
		return { status: 200, body: tags.donationPlatforms };
	if (method === "GET" && pathname === "/v2/tag/report_type") return { status: 200, body: tags.reportTypes };
	if (method === "GET" && pathname === "/v2/tag/project_type") return { status: 200, body: tags.projectTypes };
	if (method === "GET" && pathname === "/v2/tag/license") return { status: 200, body: tags.licenses };
	if (method === "GET" && pathname === "/v2/tag/link_platform") return { status: 200, body: tags.linkPlatforms };
	if (method === "GET" && pathname.startsWith("/v2/tag/license/")) {
		const id = decodeURIComponent(pathname.slice("/v2/tag/license/".length));
		return { status: 200, body: { title: id, body: "Mock license text for E2E." } };
	}
	if (method === "GET" && pathname === "/v3/tag/link_platform") return { status: 200, body: tags.linkPlatforms };
	if (method === "GET" && pathname === "/v3/tag/loader_field") return { status: 200, body: [] };

	if (method === "GET" && pathname === "/v2/statistics") return { status: 200, body: statistics };
	if (method === "GET" && pathname === "/v2/search") {
		const hits = projects.map((p) => searchHit(resolveProjectPayload(p, query, req)));
		return { status: 200, body: { hits, offset: 0, limit: 20, total_hits: hits.length } };
	}

	if (method === "GET" && pathname === "/v2/projects") {
		const ids = parseJsonArrayParam(query.get("ids"));
		const matched = ids.length ? projects.filter((p) => ids.includes(p.id) || ids.includes(p.slug)) : projects;
		return { status: 200, body: matched.map((p) => resolveProjectPayload(p, query, req)) };
	}
	if (method === "GET" && pathname === "/v2/projects_random") {
		return { status: 200, body: projects.map((p) => resolveProjectPayload(p, query, req)) };
	}

	const projMatch = pathname.match(/^\/v2\/project\/([^/]+)$/);
	if (projMatch) {
		const project = findProject(decodeURIComponent(projMatch[1]));
		if (method === "GET")
			return project
				? { status: 200, body: resolveProjectPayload(project, query, req) }
				: { status: 404, body: { error: "not_found", description: "Project not found" } };
		if (method === "PATCH") {
			if (project && bodyText) {
				try {
					const patch = JSON.parse(bodyText);
					if (patch.primary_locale) project.primary_locale = patch.primary_locale;
					if ("ai_usage" in patch) project.ai_usage = patch.ai_usage;
					if ("ai_usage_locked" in patch) project.ai_usage_locked = Boolean(patch.ai_usage_locked);
				} catch {}
			}
			return { status: 204, body: null };
		}
		if (method === "DELETE") return { status: 204, body: null };
	}
	const trListMatch = pathname.match(/^\/v2\/project\/([^/]+)\/translations$/);
	if (trListMatch && method === "GET") {
		const project = findProject(decodeURIComponent(trListMatch[1]));
		if (!project) return { status: 404, body: { error: "not_found", description: "Project not found" } };
		return {
			status: 200,
			body: {
				primary_locale: project.primary_locale || "en-US",
				source_hash: computeSourceHash(project),
				source_description: project.description,
				source_body: project.body,
				source_gallery: (project.gallery || []).map((g) => ({
					url: g.url,
					raw_url: g.raw_url,
					title: g.title ?? null,
					description: g.description ?? null,
				})),
				translations: state.translations[project.id] || [],
			},
		};
	}
	const trItemMatch = pathname.match(/^\/v2\/project\/([^/]+)\/translations\/([^/]+)$/);
	if (trItemMatch) {
		const project = findProject(decodeURIComponent(trItemMatch[1]));
		const locale = decodeURIComponent(trItemMatch[2]);
		if (!project) return { status: 404, body: { error: "not_found", description: "Project not found" } };
		const list = (state.translations[project.id] ||= []);
		if (method === "PUT") {
			const payload = bodyText ? JSON.parse(bodyText) : {};
			const cleanGallery = {};
			if (payload.gallery && typeof payload.gallery === "object") {
				for (const [k, v] of Object.entries(payload.gallery)) {
					const key = String(k).trim();
					if (!key || !v || typeof v !== "object") continue;
					const t = v.title && String(v.title).trim() ? String(v.title).trim() : null;
					const d = v.description && String(v.description).trim() ? String(v.description).trim() : null;
					if (t || d) cleanGallery[key] = { title: t, description: d };
				}
			}
			const entry = {
				locale,
				description:
					payload.description && String(payload.description).trim()
						? String(payload.description).trim()
						: null,
				body: payload.body && String(payload.body).trim() ? String(payload.body) : null,
				gallery: cleanGallery,
				based_on_source_hash: computeSourceHash(project),
				source_snapshot_description: project.description,
				source_snapshot_body: project.body,
				updated_at: new Date().toISOString(),
				updated_by: authUser?.id || "E2EADM01",
			};
			const idx = list.findIndex((t) => t.locale === locale);
			if (idx !== -1) list.splice(idx, 1, entry);
			else list.push(entry);
			return { status: 200, body: entry };
		}
		if (method === "DELETE") {
			state.translations[project.id] = list.filter((t) => t.locale !== locale);
			return { status: 204, body: null };
		}
	}
	if (method === "GET" && /^\/v2\/project\/[^/]+\/check$/.test(pathname))
		return { status: 200, body: { id: "E2EPRJ01" } };
	if (method === "GET" && /^\/v2\/project\/[^/]+\/version$/.test(pathname)) return { status: 200, body: versions };
	if (method === "GET" && /^\/v2\/project\/[^/]+\/version\/[^/]+$/.test(pathname))
		return { status: 200, body: versions[0] };
	if (method === "GET" && /^\/v2\/project\/[^/]+\/dependencies$/.test(pathname))
		return { status: 200, body: { projects: [], versions: [] } };
	if (method === "GET" && /^\/v[23]\/project\/[^/]+\/members$/.test(pathname))
		return { status: 200, body: teamMembers };
	if (method === "GET" && /^\/v3\/project\/[^/]+\/organization$/.test(pathname))
		return { status: 200, body: organization };
	if ((method === "POST" || method === "DELETE") && /^\/v2\/project\/[^/]+\/follow$/.test(pathname))
		return { status: 204, body: null };

	if (method === "GET" && pathname === "/v2/versions") {
		const ids = parseJsonArrayParam(query.get("ids"));
		return { status: 200, body: ids.length ? versions.filter((v) => ids.includes(v.id)) : versions };
	}
	const verMatch = pathname.match(/^\/v2\/version\/([^/]+)$/);
	if (verMatch) {
		if (method === "GET") return { status: 200, body: findVersion(decodeURIComponent(verMatch[1])) };
		if (method === "PATCH" || method === "DELETE") return { status: 204, body: null };
	}

	if (method === "GET" && pathname === "/v2/user") {
		return authUser
			? { status: 200, body: authUser }
			: { status: 401, body: { error: "unauthorized", description: "Not signed in" } };
	}
	if (method === "GET" && pathname === "/v2/users") {
		const ids = parseJsonArrayParam(query.get("ids"));
		const list = ids.map((id) => publicUsers[id]).filter(Boolean);
		return { status: 200, body: list.length ? list : [publicUsers.e2e_user, publicUsers.e2e_admin] };
	}
	const userMatch = pathname.match(/^\/v[23]\/user\/([^/]+)$/);
	if (userMatch && method === "GET") {
		const key = decodeURIComponent(userMatch[1]);
		return { status: 200, body: publicUsers[key] || publicUsers.e2e_user };
	}
	if (method === "GET" && /^\/v2\/user\/[^/]+\/projects$/.test(pathname))
		return { status: 200, body: projects.map((p) => resolveProjectPayload(p, query, req)) };
	if (method === "GET" && /^\/v2\/user\/[^/]+\/follows$/.test(pathname))
		return { status: 200, body: [resolveProjectPayload(projects[0], query, req)] };
	if (method === "GET" && /^\/v2\/user\/[^/]+\/notifications$/.test(pathname))
		return { status: 200, body: notifications };
	if (method === "GET" && /^\/v3\/user\/[^/]+\/collections$/.test(pathname))
		return { status: 200, body: state.collections };
	if (method === "GET" && /^\/v3\/user\/[^/]+\/organizations$/.test(pathname))
		return { status: 200, body: [organization] };
	if (method === "GET" && /^\/v3\/user\/[^/]+\/oauth_apps$/.test(pathname)) return { status: 200, body: [oauthApp] };

	if (method === "GET" && /^\/v[23]\/teams$/.test(pathname))
		return { status: 200, body: [teamMembers, reviewTeamMembers] };
	if (method === "GET" && /^\/v[23]\/team\/[^/]+\/members$/.test(pathname)) return { status: 200, body: teamMembers };
	if (method === "DELETE" && /^\/v[23]\/team\/[^/]+\/members\/[^/]+$/.test(pathname))
		return { status: 204, body: null };

	if (method === "GET" && pathname === "/v3/organizations") return { status: 200, body: [organization] };
	if (method === "GET" && /^\/v3\/organization\/[^/]+$/.test(pathname)) return { status: 200, body: organization };
	if (method === "GET" && /^\/v3\/organization\/[^/]+\/projects$/.test(pathname))
		return { status: 200, body: projects.map((p) => projectV3(resolveProjectPayload(p, query, req))) };
	if (method === "GET" && /^\/v3\/organization\/[^/]+\/members$/.test(pathname))
		return { status: 200, body: teamMembers };

	if (method === "GET" && pathname === "/v3/collections") return { status: 200, body: state.collections };
	if (method === "POST" && pathname === "/v3/collection") {
		const payload = bodyText ? JSON.parse(bodyText) : {};
		const created = { ...collection, id: `E2ECOL${state.collections.length + 1}`, ...payload };
		state.collections.push(created);
		return { status: 200, body: created };
	}
	if (method === "GET" && /^\/v3\/collection\/[^/]+$/.test(pathname))
		return { status: 200, body: state.collections[0] };

	const threadMatch = pathname.match(/^\/v2\/thread\/([^/]+)$/);
	if (threadMatch) {
		const id = decodeURIComponent(threadMatch[1]);
		if (method === "GET") return { status: 200, body: state.threads[id] || state.threads.E2ETHR01 };
		if (method === "POST") {
			const payload = bodyText ? JSON.parse(bodyText) : {};
			const target = state.threads[id] || state.threads.E2ETHR01;
			target.messages.push({
				id: `E2EMSG${target.messages.length + 1}`,
				author_id: authUser?.id || "E2EUSR01",
				body: payload.body || { type: "text", body: "Mock reply" },
				created: new Date().toISOString(),
			});
			return { status: 200, body: target };
		}
	}
	if (method === "GET" && pathname === "/v2/threads") return { status: 200, body: Object.values(state.threads) };
	if (method === "DELETE" && /^\/v2\/message\/[^/]+$/.test(pathname)) return { status: 204, body: null };

	if (method === "GET" && (pathname === "/v2/report" || pathname === "/v2/reports"))
		return { status: 200, body: reports };
	if (method === "GET" && /^\/v2\/report\/[^/]+$/.test(pathname)) return { status: 200, body: reports[0] };
	if (method === "POST" && pathname === "/v2/report") return { status: 200, body: reports[0] };

	if (method === "GET" && pathname === "/v2/notifications") return { status: 200, body: notifications };
	if ((method === "PATCH" || method === "DELETE") && pathname === "/v2/notifications")
		return { status: 204, body: null };

	if (method === "GET" && pathname === "/v2/pat") return { status: 200, body: state.pats };
	if (method === "POST" && pathname === "/v2/pat") {
		const created = {
			...state.pats[0],
			id: `E2EPAT${state.pats.length + 1}`,
			...(bodyText ? JSON.parse(bodyText) : {}),
		};
		state.pats.push(created);
		return { status: 200, body: created };
	}
	if (method === "GET" && (pathname === "/v2/sessions" || pathname === "/v2/session/list"))
		return { status: 200, body: state.sessions };
	if (method === "DELETE" && /^\/v2\/session\/[^/]+$/.test(pathname)) return { status: 204, body: null };

	if (method === "GET" && pathname === "/v3/payout") return { status: 200, body: [] };
	if (method === "GET" && pathname === "/v3/payout/balance") return { status: 200, body: payoutBalance };
	if (method === "GET" && pathname === "/v3/payout/methods") return { status: 200, body: payoutMethods };
	if (method === "POST" && pathname === "/analytics/view") return { status: 204, body: null };
	if (method === "GET" && pathname.startsWith("/v3/analytics/")) {
		return { status: 200, body: pathname.includes("country") ? {} : analyticsSeries };
	}

	if (method === "GET" && pathname === "/_internal/moderation/projects")
		return { status: 200, body: [projectV3(resolveProjectPayload(projects[1], query, req))] };
	if (method === "GET" && pathname === "/_internal/moderation/recent_projects") {
		const sort = query.get("sort") || "created";
		const pType = query.get("project_type") || "all";
		const offset = Number(query.get("offset") || 0);
		const limit = Number(query.get("limit") || 10);
		let list = [
			...projects.map((p) => projectV3(resolveProjectPayload(p, query, req))),
			projectV3({
				...projects[0],
				id: "E2EPRJ03",
				slug: "energy-pipes",
				title: "Energy Pipes",
				description: "Mock third project for moderation overview grid.",
				downloads: 540,
				followers: 18,
				versions: ["E2EVER01"],
			}),
			projectV3({
				...projects[1],
				id: "E2EPRJ04",
				slug: "sky-pack",
				project_type: "modpack",
				title: "Sky Pack",
				description: "Mock fourth modpack for moderation overview.",
				status: "approved",
				downloads: 210,
				followers: 9,
				versions: ["E2EVER01"],
			}),
		];
		if (sort === "latest_version") list = list.filter((p) => Array.isArray(p.versions) && p.versions.length > 0);
		if (pType !== "all") list = list.filter((p) => p.project_types.includes(pType));
		return { status: 200, body: { hits: list.slice(offset, offset + limit), total: list.length, offset, limit } };
	}
	if (method === "GET" && pathname === "/_internal/moderation/recent_users") {
		const offset = Number(query.get("offset") || 0);
		const limit = Number(query.get("limit") || 10);
		const hasProjects = query.get("has_projects");
		const hasComments = query.get("has_comments");
		let list = [
			{
				id: users.admin.id,
				username: users.admin.username,
				avatar_url: users.admin.avatar_url,
				role: users.admin.role,
				created: users.admin.created,
				projects_count: 2,
				comments_count: 1,
			},
			{
				id: users.user.id,
				username: users.user.username,
				avatar_url: users.user.avatar_url,
				role: users.user.role,
				created: users.user.created,
				projects_count: 1,
				comments_count: 2,
			},
			{
				id: users.horizoneer.id,
				username: users.horizoneer.username,
				avatar_url: users.horizoneer.avatar_url,
				role: "moderator",
				created: users.horizoneer.created,
				projects_count: 0,
				comments_count: 4,
			},
			{
				id: "E2EUSR04",
				username: "e2e_builder",
				avatar_url: null,
				role: "developer",
				created: "2026-12-01T10:00:00.000Z",
				projects_count: 3,
				comments_count: 0,
			},
		];
		if (hasProjects === "true") list = list.filter((u) => u.projects_count > 0);
		if (hasProjects === "false") list = list.filter((u) => u.projects_count === 0);
		if (hasComments === "true") list = list.filter((u) => u.comments_count > 0);
		if (hasComments === "false") list = list.filter((u) => u.comments_count === 0);
		return { status: 200, body: { hits: list.slice(offset, offset + limit), total: list.length, offset, limit } };
	}
	if (method === "GET" && pathname === "/_internal/moderation/recent_messages") {
		const offset = Number(query.get("offset") || 0);
		const limit = Number(query.get("limit") || 10);
		const userId = query.get("user_id");
		const messageType = query.get("message_type");
		let list = [
			{
				id: "E2EMSG01",
				thread_id: "E2ETHR01",
				thread_kind: "comment",
				project_id: projects[0].id,
				project_slug: projects[0].slug,
				project_title: projects[0].title,
				project_type: projects[0].project_type,
				author_id: users.user.id,
				author_username: users.user.username,
				author_avatar_url: users.user.avatar_url,
				body: "Looks great in E2E!",
				private: false,
				hide_identity: false,
				created: "2026-12-28T11:00:00.000Z",
			},
			{
				id: "E2EMSG02",
				thread_id: "E2ETHR02",
				thread_kind: "moderation",
				project_id: projects[1].id,
				project_slug: projects[1].slug,
				project_title: projects[1].title,
				project_type: projects[1].project_type,
				author_id: users.admin.id,
				author_username: users.admin.username,
				author_avatar_url: users.admin.avatar_url,
				body: "Please add a short changelog for the initial upload.",
				private: false,
				hide_identity: false,
				created: "2026-12-28T10:30:00.000Z",
			},
			{
				id: "E2EMSG03",
				thread_id: "E2ETHR01",
				thread_kind: "comment",
				project_id: projects[0].id,
				project_slug: projects[0].slug,
				project_title: projects[0].title,
				project_type: projects[0].project_type,
				author_id: users.horizoneer.id,
				author_username: users.horizoneer.username,
				author_avatar_url: users.horizoneer.avatar_url,
				body: "Works cleanly on 1.16.201-arm64.",
				private: false,
				hide_identity: false,
				created: "2026-12-28T09:15:00.000Z",
			},
			{
				id: "E2EMSG04",
				thread_id: "E2ETHR02",
				thread_kind: "moderation",
				project_id: projects[1].id,
				project_slug: projects[1].slug,
				project_title: projects[1].title,
				project_type: projects[1].project_type,
				author_id: users.admin.id,
				author_username: users.admin.username,
				author_avatar_url: users.admin.avatar_url,
				body: "Checked license metadata, looks ready after changelog.",
				private: true,
				hide_identity: false,
				created: "2026-12-28T08:45:00.000Z",
			},
		];
		if (userId) list = list.filter((m) => m.author_id === userId || m.author_username === userId);
		if (messageType === "comment") list = list.filter((m) => m.thread_kind === "comment");
		if (messageType === "moderation") list = list.filter((m) => m.thread_kind === "moderation");
		if (messageType === "private") list = list.filter((m) => m.private === true);
		return { status: 200, body: { hits: list.slice(offset, offset + limit), total: list.length, offset, limit } };
	}
	if (method === "GET" && pathname === "/_internal/moderation/review_history") {
		const offset = Number(query.get("offset") || 0);
		const limit = Number(query.get("limit") || 10);
		const list = [
			{
				id: "E2EREV01",
				project_id: projects[0].id,
				project_slug: projects[0].slug,
				project_title: projects[0].title,
				project_type: projects[0].project_type,
				author_id: users.admin.id,
				author_username: users.admin.username,
				author_avatar_url: users.admin.avatar_url,
				old_status: "processing",
				new_status: "approved",
				hide_identity: false,
				created: "2026-12-27T15:00:00.000Z",
			},
		];
		return { status: 200, body: { hits: list.slice(offset, offset + limit), total: list.length, offset, limit } };
	}
	if (method === "GET" && pathname === "/_internal/moderation/reports_history") {
		const offset = Number(query.get("offset") || 0);
		const limit = Number(query.get("limit") || 20);
		const reportType = query.get("report_type");
		let closed = [
			...reports.map((r) => ({ ...r, id: `${r.id}C`, closed: true })),
			...reports.map((r) => ({
				...r,
				id: `${r.id}S`,
				report_type: "copyright",
				body: "Resolved copyright claim.",
				closed: true,
			})),
		];
		if (reportType && reportType !== "all") closed = closed.filter((r) => r.report_type === reportType);
		return {
			status: 200,
			body: { hits: closed.slice(offset, offset + limit), total: closed.length, offset, limit },
		};
	}
	if (method === "GET" && pathname === "/_internal/moderation/webhooks") return { status: 200, body: state.webhooks };
	if (method === "POST" && pathname === "/_internal/moderation/webhooks") {
		const created = {
			...state.webhooks[0],
			id: `E2EWHK${state.webhooks.length + 1}`,
			...(bodyText ? JSON.parse(bodyText) : {}),
		};
		state.webhooks.push(created);
		return { status: 200, body: created };
	}

	if (method === "GET" && pathname === "/_internal/oauth/authorize") {
		return { status: 200, body: { flow_id: "E2EOAUTHFLOW", oauth_client_id: oauthApp.id, requested_scopes: 1 } };
	}
	if (method === "GET" && pathname.startsWith("/_internal/oauth/app/")) return { status: 200, body: oauthApp };
	if (method === "GET" && pathname === "/_internal/oauth/apps") {
		const ids = (query.get("ids") || "").split(",").filter(Boolean);
		return { status: 200, body: ids.length ? [oauthApp].filter((a) => ids.includes(a.id)) : [] };
	}
	if (method === "GET" && pathname === "/_internal/oauth/authorizations") return { status: 200, body: [] };
	if (method === "POST" && (pathname === "/_internal/oauth/accept" || pathname === "/_internal/oauth/reject")) {
		return { status: 200, body: "http://localhost:3000/" };
	}
	if (method === "POST" && (pathname === "/v2/auth/email/verify" || pathname === "/v2/auth/app/approve")) {
		return { status: 204, body: null };
	}

	if (method === "GET" && pathname === "/_internal/billing/customer") return { status: 200, body: billingCustomer };
	if (method === "GET" && pathname === "/_internal/billing/subscriptions")
		return { status: 200, body: [billingSubscription] };
	if (
		method === "GET" &&
		(pathname === "/_internal/billing/payments" ||
			pathname === "/_internal/billing/payment_methods" ||
			pathname === "/_internal/billing/products")
	) {
		return { status: 200, body: [] };
	}
	if (method === "GET" && /^\/_internal\/billing\/subscription\/[^/]+$/.test(pathname))
		return { status: 200, body: billingSubscription };

	return null;
}

const server = http.createServer(async (req, res) => {
	const method = (req.method || "GET").toUpperCase();
	if (method === "OPTIONS") {
		sendJson(res, 204, {});
		return;
	}

	const urlObj = new URL(req.url || "/", `http://127.0.0.1:${port}`);
	const { pathname, searchParams } = urlObj;

	if (pathname === "/assets/placeholder.svg") {
		res.writeHead(200, { "Content-Type": "image/svg+xml" });
		res.end(PLACEHOLDER_SVG);
		return;
	}

	const bodyText = ["POST", "PATCH", "PUT"].includes(method) ? await readBody(req) : "";
	let result = handleMock(method, pathname, searchParams, bodyText, req);

	if (!result && mode === "record" && method === "GET") {
		try {
			result = await tryRecordGet(req, urlObj);
		} catch (err) {
			console.warn(`[mock-api] record failed for ${pathname}:`, err.message);
		}
	}

	if (!result) {
		const hit = `${method} ${pathname}${urlObj.search}`;
		if (!unmockedHits.includes(hit)) unmockedHits.push(hit);
		console.warn(`[mock-api] UNMOCKED ${hit}`);
		sendJson(res, 404, { error: "e2e_unmocked", description: `Unmocked endpoint: ${hit}` });
		return;
	}

	sendJson(res, result.status, result.body);
});

server.listen(port, "127.0.0.1", () => {
	console.log(`[mock-api] Listening on http://127.0.0.1:${port} (mode=${mode})`);
});
