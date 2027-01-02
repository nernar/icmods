import enUi from "@icmods/ui/src/locales/en-US/index.json";
import ruUi from "@icmods/ui/src/locales/ru-RU/index.json";
import enApp from "@/locales/en-US/index.json";
import ruApp from "@/locales/ru-RU/index.json";

const STORAGE_KEY = "icmods_language";

export const AVAILABLE_LOCALES = [
	{
		tag: "en-US",
		meta: {
			displayName: "English (US)",
			category: "default",
			searchTerms: "English\nAmerican English\nUS\nАнглийский",
		},
		names: {
			"en-US": "English (United States)",
			"ru-RU": "Английский (США)",
		},
	},
	{
		tag: "ru-RU",
		meta: {
			displayName: "Русский (Россия)",
			category: "default",
			searchTerms: "Россия\nРусский\nРусский язык\nРоссийский\nРФ\nРоссийская Федерация\nRussian\nRussia",
		},
		names: {
			"en-US": "Russian (Russia)",
			"ru-RU": "Русский (Россия)",
		},
	},
];

function normalizeMessages(raw) {
	const result = {};
	for (const [key, entry] of Object.entries(raw || {})) {
		if (typeof entry === "string") {
			result[key] = entry;
		} else if (entry && typeof entry === "object") {
			const value = entry.message ?? entry.defaultMessage;
			if (typeof value === "string") {
				result[key] = value;
			}
		}
	}
	return result;
}

const MESSAGES = {
	"en-US": {
		...normalizeMessages(enUi),
		...normalizeMessages(enApp),
	},
	"ru-RU": {
		...normalizeMessages(ruUi),
		...normalizeMessages(ruApp),
	},
};

export function resolveSystemLocale() {
	const candidates =
		typeof navigator !== "undefined"
			? navigator.languages?.length
				? navigator.languages
				: [navigator.language]
			: [];

	for (const lang of candidates) {
		if (!lang) continue;
		const lower = lang.toLowerCase();
		if (lower.startsWith("ru")) return "ru-RU";
		if (lower.startsWith("en")) return "en-US";
	}
	return "en-US";
}

export function getSavedLocalePref() {
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (saved === "auto" || saved in MESSAGES) {
			return saved;
		}
	} catch {
		// Ignore storage errors
	}
	return "auto";
}

export function saveLocalePref(pref) {
	try {
		localStorage.setItem(STORAGE_KEY, pref);
	} catch {
		// Ignore storage errors
	}
}

export function resolveLocaleTag(pref) {
	if (!pref || pref === "auto") {
		return resolveSystemLocale();
	}
	return pref in MESSAGES ? pref : resolveSystemLocale();
}

export function getMessagesForLocale(tag) {
	return MESSAGES[tag] || MESSAGES["en-US"];
}

let activeController = null;
let activeLocaleTag = null;

export function setAppIntlController(controller) {
	activeController = controller;
	activeLocaleTag = controller?.locale || resolveLocaleTag(getSavedLocalePref());
}

export function getActiveLocaleTag() {
	return activeLocaleTag || activeController?.locale || resolveLocaleTag(getSavedLocalePref());
}

export function formatAppMessage(id, defaultMessage, values) {
	if (activeController?.formatMessage) {
		try {
			return activeController.formatMessage({ id, defaultMessage }, values);
		} catch {
			// Fall back to defaultMessage if controller cannot format yet
		}
	}
	if (!values) return defaultMessage;
	return defaultMessage.replace(/\{(\w+)\}/g, (_, key) => (key in values ? String(values[key]) : `{${key}}`));
}

export function applyAppLocale(vintl, pref) {
	const normalizedPref = pref === "auto" || pref in MESSAGES ? pref : "auto";
	const resolvedTag = resolveLocaleTag(normalizedPref);
	activeLocaleTag = resolvedTag;
	saveLocalePref(normalizedPref);

	if (vintl) {
		vintl.addMessages(resolvedTag, getMessagesForLocale(resolvedTag));
		if (vintl.locale !== resolvedTag) {
			vintl.changeLocale(resolvedTag);
		}
	}

	if (typeof document !== "undefined") {
		document.documentElement.lang = resolvedTag.split("-")[0];
	}

	return resolvedTag;
}
