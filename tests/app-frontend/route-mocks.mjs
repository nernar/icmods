export const routeMocks = {
	params: {
		id: "example-mod",
		version: "E2EVER01",
		projectType: "mod",
		type: "mod",
		projectPath: "example-mod.icmod",
	},
	overrides: {
		"/user/:id": { params: { id: "e2e_user" } },
		"/organization/:id": { params: { id: "example-org" } },
		"/collection/:id": { params: { id: "E2ECOL01" } },
		"/instance/:id": { params: { id: "example-pack" } },
		"/instance/:id/projects/:type": { params: { id: "example-pack", type: "mod" } },
		"/instance/:id/project/:projectPath": { params: { id: "example-pack", projectPath: "example-mod.icmod" } },
		"/instance/:id/project/:projectPath/config": {
			params: { id: "example-pack", projectPath: "example-mod.icmod" },
		},
	},
};
