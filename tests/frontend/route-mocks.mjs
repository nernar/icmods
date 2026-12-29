export const routeMocks = {
	params: {
		type: "mod",
		id: "example-mod",
		version: "1.0.0",
		projectType: "mod",
	},
	overrides: {
		"/admin/billing/[id]": {
			params: { id: "E2EADM01" },
			persona: "admin",
		},
		"/auth/authorize": {
			persona: "user",
			query: {
				client_id: "E2EAPP01",
				redirect_uri: "http://localhost:3000/",
				scope: "USER_READ",
				state: "e2e-state",
			},
		},
		"/auth/app": {
			persona: "user",
			query: { token: "E2EFLOW1" },
		},
		"/auth/verify-email": {
			persona: "guest",
			query: { code: "e2e-verify-code" },
		},
		"/auth/welcome": {
			persona: "user",
			query: { authToken: "mra_e2e_user", redirect: "/" },
		},
		"/collection/[id]": { params: { id: "E2ECOL01" } },
		"/collection/[id]/[projectType]": { params: { id: "E2ECOL01", projectType: "mods" } },
		"/dashboard/report/[id]": { params: { id: "E2ERPT01" }, persona: "user" },
		"/moderation/report/[id]": { params: { id: "E2ERPT01" }, persona: "admin" },
		"/organization/[id]": { params: { id: "example-org" }, persona: "admin" },
		"/organization/[id]/[projectType]": { params: { id: "example-org", projectType: "mods" } },
		"/organization/[id]/settings": { params: { id: "example-org" }, persona: "admin" },
		"/organization/[id]/settings/analytics": { params: { id: "example-org" }, persona: "admin" },
		"/organization/[id]/settings/members": { params: { id: "example-org" }, persona: "admin" },
		"/organization/[id]/settings/projects": { params: { id: "example-org" }, persona: "admin" },
		"/report": {
			persona: "user",
			query: { item: "project", itemID: "E2EPRJ01" },
		},
		"/user/[id]": { params: { id: "e2e_user" } },
		"/user/[id]/[projectType]": { params: { id: "e2e_user", projectType: "mods" } },
	},
	personas: [
		{ match: /^\/admin(\/|$)/, persona: "admin" },
		{ match: /^\/moderation(\/|$)/, persona: "admin" },
		{ match: /\/moderation$/, persona: "admin" },
		{ match: /^\/dashboard(\/|$)/, persona: "admin" },
		{ match: /^\/settings(\/|$)/, persona: "admin" },
		{ match: /\/settings(\/|$)/, persona: "admin" },
		{ match: /\/version\/[^/]+\/edit$/, persona: "admin" },
		{ match: /^\/auth\/(sign-in|sign-up|reset-password)/, persona: "guest" },
	],
	tokens: {
		guest: "",
		user: "mra_e2e_user",
		admin: "mra_e2e_admin",
	},
};
