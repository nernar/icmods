import { invoke } from "@/composables/bridge";

// Get a project's config
export async function get_config(path, projectPath) {
	return await invoke("plugin:project|get_config", { path, projectPath });
}

// Get a project's proto (default) config
export async function get_config_proto(path, projectPath) {
	return await invoke("plugin:project|get_config_proto", { path, projectPath });
}

// Check whether the project has an explicit config.proto.json file
export async function has_config_proto(path, projectPath) {
	return await invoke("plugin:project|has_config_proto", { path, projectPath });
}

// Get a project's config info
export async function get_config_info(path, projectPath) {
	return await invoke("plugin:project|get_config_info", { path, projectPath });
}

// Save a project's config
export async function save_config(path, projectPath, config) {
	return await invoke("plugin:project|save_config", { path, projectPath, config });
}

// Reset a project's config to config.proto.json defaults
export async function reset_config(path, projectPath) {
	return await invoke("plugin:project|reset_config", { path, projectPath });
}
