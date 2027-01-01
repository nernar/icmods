const NOW = "2026-12-28T12:00:00.000Z";
const EARLIER = "2025-06-15T10:00:00.000Z";
const OLD_QUEUE = "2026-12-20T08:00:00.000Z";

export const users = {
	user: {
		id: "E2EUSR01",
		username: "e2e_user",
		name: "E2E User",
		email: "e2e@example.invalid",
		email_verified: true,
		bio: "E2E test user account.",
		avatar_url: null,
		created: EARLIER,
		role: "developer",
		badges: 0,
		payout_data: {
			balance: 42.5,
			payout_wallet: "paypal",
			payout_wallet_type: "email",
			payout_address: "e2e@example.invalid",
		},
		auth_providers: ["github"],
		has_password: true,
		has_totp: false,
		newsletter: false,
	},
	admin: {
		id: "E2EADM01",
		username: "e2e_admin",
		name: "E2E Admin",
		email: "admin@example.invalid",
		email_verified: true,
		bio: "E2E moderator/admin account.",
		avatar_url: null,
		created: "2019-01-10T10:00:00.000Z",
		role: "admin",
		badges: 1 << 1,
		payout_data: {
			balance: 120.0,
			payout_wallet: "paypal",
			payout_wallet_type: "email",
			payout_address: "admin@example.invalid",
		},
		auth_providers: ["github"],
		has_password: true,
		has_totp: true,
		newsletter: false,
	},
	horizoneer: {
		id: "E2EHRZ01",
		username: "e2e_horizoneer",
		name: "Horizoneer Only",
		email: null,
		bio: "User with only the unrendered horizoneer badge bit.",
		avatar_url: null,
		created: "2020-08-01T10:00:00.000Z",
		role: "developer",
		badges: 1 << 3,
	},
};

export const publicUsers = {
	e2e_user: { ...users.user, email: null, payout_data: null },
	E2EUSR01: { ...users.user, email: null, payout_data: null },
	e2e_admin: { ...users.admin, email: null, payout_data: null },
	E2EADM01: { ...users.admin, email: null, payout_data: null },
	e2e_horizoneer: users.horizoneer,
	E2EHRZ01: users.horizoneer,
};

export const versions = [
	{
		id: "E2EVER01",
		project_id: "E2EPRJ01",
		author_id: "E2EADM01",
		featured: true,
		name: "1.0.0",
		version_number: "1.0.0",
		changelog: "## Initial release\n- Added example feature\n```js\nconst ok = true;\n```",
		changelog_url: null,
		date_published: NOW,
		downloads: 1234,
		version_type: "release",
		status: "listed",
		requested_status: null,
		files: [
			{
				hashes: {
					sha1: "0000000000000000000000000000000000000001",
					sha512: "0".repeat(127) + "1",
				},
				url: "http://127.0.0.1:4100/files/example-mod-1.0.0.icmod",
				filename: "example-mod.icmod",
				primary: true,
				size: 4096,
				file_type: null,
			},
		],
		dependencies: [],
		game_versions: ["1.16.201-arm64", "1.16.201-arm32"],
		loaders: ["innercore", "coreengine"],
		environment: ["client_and_server"],
	},
];

export const projects = [
	{
		id: "E2EPRJ01",
		slug: "example-mod",
		project_type: "mod",
		team: "E2ETEM01",
		organization: "E2EORG01",
		title: "Example Mod",
		description: "A clean canonical mod used by local Playwright smoke tests.",
		body: "# Example Mod\n\nRendered via `@icmods/utils` markdown pipeline.\n\n```js\nconsole.log('icmods e2e');\n```\n\nSupports localized descriptions and gallery captions.",
		body_url: null,
		published: EARLIER,
		updated: NOW,
		approved: EARLIER,
		queued: null,
		status: "approved",
		requested_status: null,
		moderator_message: null,
		license: { id: "MIT", name: "MIT License", url: null },
		client_side: "required",
		server_side: "required",
		downloads: 1234,
		followers: 42,
		categories: ["technology", "utility"],
		additional_categories: [],
		loaders: ["innercore", "coreengine"],
		game_versions: ["1.16.201-arm64", "1.16.201-arm32"],
		versions: ["E2EVER01"],
		icon_url: null,
		issues_url: "https://example.invalid/issues",
		source_url: "https://example.invalid/source",
		wiki_url: "https://example.invalid/wiki",
		discord_url: null,
		donation_urls: [],
		gallery: [
			{
				url: "http://127.0.0.1:4100/assets/placeholder.svg?img=1",
				raw_url: "http://127.0.0.1:4100/assets/placeholder.svg?img=1",
				featured: true,
				title: "Preview",
				description: "Mock gallery image",
				created: EARLIER,
				ordering: 0,
			},
			{
				url: "http://127.0.0.1:4100/assets/placeholder.svg?img=2",
				raw_url: "http://127.0.0.1:4100/assets/placeholder.svg?img=2",
				featured: false,
				title: "Crafting UI",
				description: "Shows the recipe grid.",
				created: EARLIER,
				ordering: 1,
			},
			{
				url: "http://127.0.0.1:4100/assets/placeholder.svg?img=3",
				raw_url: "http://127.0.0.1:4100/assets/placeholder.svg?img=3",
				featured: false,
				title: null,
				description: null,
				created: EARLIER,
				ordering: 2,
			},
		],
		color: 2328562,
		thread_id: "E2ETHR01",
		comment_thread_id: "E2ETHR01",
		monetization_status: "monetized",
		ai_usage: "none",
		primary_locale: "en-US",
	},
	{
		id: "E2EPRJ02",
		slug: "review-mod",
		project_type: "mod",
		team: "E2ETEM02",
		organization: null,
		title: "Pending Review Mod",
		description: "Second project sitting in the moderation review queue.",
		body: "Pending review body.",
		body_url: null,
		published: EARLIER,
		updated: NOW,
		approved: null,
		queued: OLD_QUEUE,
		status: "processing",
		requested_status: "approved",
		moderator_message: null,
		license: { id: "MIT", name: "MIT License", url: null },
		client_side: "optional",
		server_side: "required",
		downloads: 10,
		followers: 2,
		categories: ["utility"],
		additional_categories: [],
		loaders: ["innercore"],
		game_versions: ["1.16.201-arm64"],
		versions: [],
		icon_url: null,
		issues_url: null,
		source_url: "https://example.invalid/review-source",
		wiki_url: null,
		discord_url: null,
		donation_urls: [],
		gallery: [],
		color: 3447003,
		thread_id: "E2ETHR02",
		comment_thread_id: null,
		monetization_status: "not-monetized",
		ai_usage: "none",
		primary_locale: "en-US",
	},
];

export const projectV3 = (p) => ({
	...p,
	name: p.title,
	summary: p.description,
	project_types: [p.project_type],
	team_id: p.team,
	environment: ["singleplayer", "client_and_server"],
});

export const searchHit = (p) => ({
	project_id: p.id,
	project_type: p.project_type,
	slug: p.slug,
	author: "e2e_admin",
	title: p.title,
	description: p.description,
	categories: p.categories,
	display_categories: p.categories,
	versions: p.game_versions,
	downloads: p.downloads,
	follows: p.followers,
	icon_url: p.icon_url,
	date_created: p.published,
	date_modified: p.updated,
	latest_version: p.versions[0] || null,
	license: p.license.id,
	client_side: p.client_side,
	server_side: p.server_side,
	gallery: p.gallery.map((g) => g.url),
	featured_gallery: p.gallery[0]?.url || null,
	color: p.color,
});

export const teamMembers = [
	{
		team_id: "E2ETEM01",
		user: publicUsers.e2e_admin,
		role: "Owner",
		is_owner: true,
		permissions: 1023,
		organization_permissions: 1023,
		accepted: true,
		payouts_split: 100,
		ordering: 0,
	},
	{
		team_id: "E2ETEM01",
		user: publicUsers.e2e_user,
		role: "Member",
		permissions: 12,
		organization_permissions: null,
		accepted: true,
		payouts_split: 0,
		ordering: 1,
	},
];

export const reviewTeamMembers = [
	{
		team_id: "E2ETEM02",
		user: publicUsers.e2e_admin,
		role: "Owner",
		is_owner: true,
		permissions: 1023,
		organization_permissions: 1023,
		accepted: true,
		payouts_split: 100,
		ordering: 0,
	},
];

export const organization = {
	id: "E2EORG01",
	slug: "example-org",
	name: "Example Organization",
	description: "Canonical E2E organization.",
	icon_url: null,
	members: teamMembers,
	team_id: "E2ETEM01",
	created: EARLIER,
};

export const collection = {
	id: "E2ECOL01",
	user: "E2EADM01",
	name: "Example Collection",
	description: "Canonical E2E collection.",
	icon_url: null,
	color: 2328562,
	status: "listed",
	created: EARLIER,
	updated: NOW,
	projects: ["E2EPRJ01"],
};

export const threads = {
	E2ETHR01: {
		id: "E2ETHR01",
		type: "project",
		project_id: "E2EPRJ01",
		report_id: null,
		messages: [
			{
				id: "E2EMSG01",
				author_id: "E2EUSR01",
				body: { type: "text", body: "Looks great in E2E!" },
				created: NOW,
			},
		],
		members: [publicUsers.e2e_admin, publicUsers.e2e_user],
	},
	E2ETHR02: {
		id: "E2ETHR02",
		type: "report",
		project_id: null,
		report_id: "E2ERPT01",
		messages: [
			{
				id: "E2EMSG02",
				author_id: "E2EUSR01",
				body: { type: "text", body: "Mock report thread message." },
				created: NOW,
			},
		],
		members: [publicUsers.e2e_admin, publicUsers.e2e_user],
	},
};

export const reports = [
	{
		id: "E2ERPT01",
		report_type: "spam",
		item_id: "E2EPRJ01",
		item_type: "project",
		reporter: "E2EUSR01",
		body: "Mock report body for Playwright smoke testing.",
		created: NOW,
		closed: false,
		thread_id: "E2ETHR02",
	},
];

export const notifications = [
	{
		id: "E2ENTF01",
		user_id: "E2EADM01",
		type: "project_update",
		title: "Example Mod updated",
		text: "Version 1.0.0 was released.",
		link: "/mod/example-mod/version/1.0.0",
		read: false,
		created: NOW,
		actions: [],
	},
];

export const tags = {
	categories: [
		{ icon: "<svg viewBox='0 0 24 24'></svg>", name: "technology", project_type: "mod", header: "categories" },
		{ icon: "<svg viewBox='0 0 24 24'></svg>", name: "utility", project_type: "mod", header: "categories" },
		{ icon: "<svg viewBox='0 0 24 24'></svg>", name: "adventure", project_type: "modpack", header: "categories" },
	],
	loaders: [
		{
			icon: "<svg viewBox='0 0 24 24'></svg>",
			name: "innercore",
			supported_project_types: ["mod", "modpack", "project"],
		},
		{
			icon: "<svg viewBox='0 0 24 24'></svg>",
			name: "coreengine",
			supported_project_types: ["mod", "modpack", "project"],
		},
	],
	gameVersions: [
		{ version: "1.16.201-arm64", version_type: "release", date: NOW, major: true },
		{ version: "1.16.201-arm32", version_type: "release", date: EARLIER, major: true },
	],
	donationPlatforms: [
		{ short: "github", name: "GitHub Sponsors" },
		{ short: "paypal", name: "PayPal" },
	],
	reportTypes: ["spam", "copyright", "malicious", "other"],
	projectTypes: ["mod", "modpack", "resourcepack", "shader"],
	licenses: [
		{ short: "MIT", name: "MIT License" },
		{ short: "LGPL-3.0-only", name: "GNU Lesser General Public License v3.0 only" },
		{ short: "LicenseRef-All-Rights-Reserved", name: "All Rights Reserved" },
	],
	linkPlatforms: [
		{ name: "github", donation: true },
		{ name: "paypal", donation: true },
		{ name: "issues", donation: false },
	],
};

export const oauthApp = {
	id: "E2EAPP01",
	name: "E2E OAuth App",
	description: "Local Playwright test OAuth application.",
	icon_url: null,
	created_by: "E2EADM01",
	redirect_uris: ["http://localhost:3000/"],
	created: EARLIER,
};

export const statistics = {
	projects: 42,
	versions: 128,
	authors: 19,
	files: 256,
};

export const analyticsSeries = {
	E2EPRJ01: {
		1766534400: 12,
		1766620800: 24,
		1766707200: 18,
	},
};

export const payoutBalance = {
	available: 42.5,
	pending: 10.0,
};

export const payoutMethods = [
	{
		id: "paypal",
		name: "PayPal",
		type: "paypal",
		image_url: null,
		fee: { min: 0.25, max: 10.0, percentage: 0.02 },
		interval: { standard: { min: 5, max: 1000 } },
	},
];

export const billingCustomer = {
	id: "cus_e2e",
	invoice_settings: {
		default_payment_method: null,
	},
};

export const billingSubscription = {
	id: "E2ESUB01",
	user_id: "E2EADM01",
	status: "active",
	price_id: "price_e2e",
	interval: "monthly",
	created: EARLIER,
	charges: [],
};

export const moderationWebhooks = [
	{
		id: "E2EWHK01",
		name: "E2E Telegram Hook",
		url: "https://example.invalid/webhook",
		events: ["project_submitted", "report_created"],
		enabled: true,
		created: EARLIER,
		last_status: 200,
	},
];

export const newsItems = [
	{
		title: "E2E Mock News Item",
		summary: "Local fixture news card.",
		thumbnail: "http://127.0.0.1:4100/assets/placeholder.svg",
		link: "https://inner-core.org/",
		date: NOW,
	},
];

export const projectTranslations = {
	E2EPRJ01: [
		{
			locale: "ru-RU",
			description: "Канонический мод для локальных смоук-тестов Playwright.",
			body: "# Пример мода\n\nРендерится через `@icmods/utils`.\n\n```js\nconsole.log('icmods e2e');\n```",
			gallery: {
				"http://127.0.0.1:4100/assets/placeholder.svg?img=1": {
					title: "Превью",
					description: "Демонстрационное изображение",
				},
			},
			based_on_source_hash: "outdated-mock-hash",
			source_snapshot_description: "A canonical mod used by local Playwright smoke tests.",
			source_snapshot_body:
				"# Example Mod\n\nOld summary line before update.\n\n```js\nconsole.log('icmods e2e');\n```",
			updated_at: NOW,
			updated_by: "E2EADM01",
		},
	],
};
