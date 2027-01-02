import { invoke } from "@/composables/bridge";
import { getActiveLocaleTag } from "@/helpers/locale.js";

const CACHE_PREFIX = "icmods_cache_";

function readLocalCache(key) {
	try {
		const raw = localStorage.getItem(CACHE_PREFIX + key);
		return raw ? JSON.parse(raw) : null;
	} catch {
		return null;
	}
}

function writeLocalCache(key, value) {
	if (value == null) return;
	try {
		localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(value));
	} catch {
		// Ignore storage quota errors
	}
}

function formatItemCacheKey(itemPrefix, id, locale) {
	return locale ? `${itemPrefix}:${locale}:${id}` : `${itemPrefix}:${id}`;
}

function cacheManyItems(itemPrefix, items, locale) {
	if (!Array.isArray(items)) return;
	for (const item of items) {
		if (item && item.id) {
			writeLocalCache(formatItemCacheKey(itemPrefix, item.id, locale), item);
		}
	}
}

function readManyFallback(itemPrefix, ids, locale) {
	if (!Array.isArray(ids) || ids.length === 0) return [];
	const resolved = [];
	for (const id of ids) {
		const item = readLocalCache(formatItemCacheKey(itemPrefix, id, locale));
		if (item) resolved.push(item);
	}
	return resolved;
}

async function fetchSingleWithFallback(cmd, key, args) {
	try {
		const result = await invoke(cmd, args);
		if (result != null) {
			writeLocalCache(key, result);
			return result;
		}
	} catch {
		// Fallback to localStorage cache when offline
	}
	return readLocalCache(key);
}

async function fetchManyWithFallback(cmd, itemPrefix, ids, cacheBehaviour, locale) {
	if (!Array.isArray(ids) || ids.length === 0) {
		return [];
	}
	const cacheKey = locale
		? `${itemPrefix}_many:${locale}:${JSON.stringify(ids)}`
		: `${itemPrefix}_many:${JSON.stringify(ids)}`;
	const args = locale ? { ids, cacheBehaviour, locale } : { ids, cacheBehaviour };
	try {
		const result = await invoke(cmd, args);
		if (Array.isArray(result) && result.length > 0) {
			writeLocalCache(cacheKey, result);
			cacheManyItems(itemPrefix, result, locale);
			return result;
		}
		if (Array.isArray(result)) {
			const localItems = readManyFallback(itemPrefix, ids, locale);
			return localItems.length > 0 ? localItems : result;
		}
	} catch {
		// Fallback to localStorage cache when offline
	}
	const cachedList = readLocalCache(cacheKey);
	if (Array.isArray(cachedList)) {
		return cachedList;
	}
	return readManyFallback(itemPrefix, ids, locale);
}

export async function get_project(id, cacheBehaviour) {
	const locale = getActiveLocaleTag();
	return await fetchSingleWithFallback("plugin:cache|get_project", formatItemCacheKey("project", id, locale), {
		id,
		cacheBehaviour,
		locale,
	});
}

export async function get_project_many(ids, cacheBehaviour) {
	const locale = getActiveLocaleTag();
	return await fetchManyWithFallback("plugin:cache|get_project_many", "project", ids, cacheBehaviour, locale);
}

export async function get_version(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_version", `version:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_version_many(ids, cacheBehaviour) {
	return await fetchManyWithFallback("plugin:cache|get_version_many", "version", ids, cacheBehaviour);
}

export async function get_user(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_user", `user:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_user_many(ids, cacheBehaviour) {
	return await fetchManyWithFallback("plugin:cache|get_user_many", "user", ids, cacheBehaviour);
}

export async function get_team(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_team", `team:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_team_many(ids, cacheBehaviour) {
	if (!Array.isArray(ids) || ids.length === 0) {
		return [];
	}
	const cacheKey = `team_many:${JSON.stringify(ids)}`;
	try {
		const result = await invoke("plugin:cache|get_team_many", { ids, cacheBehaviour });
		if (Array.isArray(result)) {
			writeLocalCache(cacheKey, result);
			return result;
		}
	} catch {
		// Fallback to localStorage cache when offline
	}
	return readLocalCache(cacheKey) ?? [];
}

export async function get_organization(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_organization", `organization:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_organization_many(ids, cacheBehaviour) {
	return await fetchManyWithFallback("plugin:cache|get_organization_many", "organization", ids, cacheBehaviour);
}

export async function get_project_organization(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_project_organization", `project_organization:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_thread(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_thread", `thread:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_user_projects(id, cacheBehaviour) {
	const locale = getActiveLocaleTag();
	return (
		(await fetchSingleWithFallback(
			"plugin:cache|get_user_projects",
			formatItemCacheKey("user_projects", id, locale),
			{
				id,
				cacheBehaviour,
				locale,
			},
		)) ?? []
	);
}

export async function get_user_collections(id, cacheBehaviour) {
	return (
		(await fetchSingleWithFallback("plugin:cache|get_user_collections", `user_collections:${id}`, {
			id,
			cacheBehaviour,
		})) ?? []
	);
}

export async function get_organization_projects(id, cacheBehaviour) {
	const locale = getActiveLocaleTag();
	return (
		(await fetchSingleWithFallback(
			"plugin:cache|get_organization_projects",
			formatItemCacheKey("organization_projects", id, locale),
			{
				id,
				cacheBehaviour,
				locale,
			},
		)) ?? []
	);
}

export async function get_organization_members(id, cacheBehaviour) {
	return (
		(await fetchSingleWithFallback("plugin:cache|get_organization_members", `organization_members:${id}`, {
			id,
			cacheBehaviour,
		})) ?? []
	);
}

export async function get_collection(id, cacheBehaviour) {
	return await fetchSingleWithFallback("plugin:cache|get_collection", `collection:${id}`, {
		id,
		cacheBehaviour,
	});
}

export async function get_search_results(id, cacheBehaviour) {
	const locale = getActiveLocaleTag();
	return await fetchSingleWithFallback("plugin:cache|get_search_results", formatItemCacheKey("search", id, locale), {
		id,
		cacheBehaviour,
		locale,
	});
}

export async function get_search_results_many(ids, cacheBehaviour) {
	if (!Array.isArray(ids) || ids.length === 0) {
		return [];
	}
	const locale = getActiveLocaleTag();
	const cacheKey = `search_many:${locale}:${JSON.stringify(ids)}`;
	try {
		const result = await invoke("plugin:cache|get_search_results_many", { ids, cacheBehaviour, locale });
		if (Array.isArray(result)) {
			writeLocalCache(cacheKey, result);
			return result;
		}
	} catch {
		// Fallback to localStorage cache when offline
	}
	return readLocalCache(cacheKey) ?? [];
}

export async function purge_cache_types(cacheTypes) {
	try {
		if (Array.isArray(cacheTypes)) {
			const prefixes = new Set(cacheTypes.map((t) => `${CACHE_PREFIX}${t}`));
			for (let i = localStorage.length - 1; i >= 0; i--) {
				const key = localStorage.key(i);
				if (key && [...prefixes].some((p) => key.startsWith(p))) {
					localStorage.removeItem(key);
				}
			}
		}
	} catch {
		// Ignore localStorage cleanup errors
	}
	return await invoke("plugin:cache|purge_cache_types", { cacheTypes });
}
