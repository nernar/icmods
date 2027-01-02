export function createIcmodsBridgeInitScript(seed) {
	return `(() => {
		const SEED = ${JSON.stringify(seed)};
		const state = {
			profiles: structuredClone(SEED.profiles),
			projectsByProfile: structuredClone(SEED.projectsByProfile),
			configsByKey: structuredClone(SEED.configsByKey),
			settings: structuredClone(SEED.settings),
			auth: structuredClone(SEED.auth),
			logs: structuredClone(SEED.logs),
		};

		window.__E2E_UNKNOWN_BRIDGE_CMDS__ = [];
		window.__E2E_CACHE_LOCALE_CALLS__ = [];
		window.__ICMODS_RECEIVER__ = window.__ICMODS_RECEIVER__ || {};

		function respondOk(receiverId, data) {
			queueMicrotask(() => window.__ICMODS_RECEIVER__.invoke?.(receiverId, data));
		}

		function respondErr(receiverId, message) {
			queueMicrotask(() => window.__ICMODS_RECEIVER__.reject?.(receiverId, message));
		}

		function matchTranslation(projectId, locale) {
			if (!locale) return null;
			const list = (SEED.projectTranslations && SEED.projectTranslations[projectId]) || [];
			const lower = String(locale).toLowerCase();
			const lang = lower.split("-")[0];
			return (
				list.find((t) => String(t.locale).toLowerCase() === lower) ||
				list.find((t) => String(t.locale).toLowerCase().startsWith(lang)) ||
				null
			);
		}

		function localizeProject(project, locale) {
			if (!project) return null;
			const list = (SEED.projectTranslations && SEED.projectTranslations[project.id]) || [];
			const primaryLocale = project.primary_locale || "en-US";
			const availableLocales = [
				primaryLocale,
				...list.map((t) => t.locale).filter((l) => l && l !== primaryLocale),
			];
			const localized = {
				...project,
				primary_locale: primaryLocale,
				resolved_locale: primaryLocale,
				available_locales: availableLocales,
			};
			if (!locale || String(locale).toLowerCase() === primaryLocale.toLowerCase()) {
				return localized;
			}
			const matched = matchTranslation(project.id, locale);
			if (!matched) return localized;
			if (matched.description && matched.description.trim()) {
				localized.description = matched.description;
			}
			if (matched.body && matched.body.trim()) {
				localized.body = matched.body;
			}
			if (matched.gallery && typeof matched.gallery === "object" && Array.isArray(localized.gallery)) {
				localized.gallery = localized.gallery.map((item) => {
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
			localized.resolved_locale = matched.locale;
			return localized;
		}

		function localizeSearchHit(hit, locale) {
			const project = SEED.projects.find((p) => p.id === hit.project_id);
			const primaryLocale = (project && project.primary_locale) || "en-US";
			if (!locale || String(locale).toLowerCase() === primaryLocale.toLowerCase()) {
				return hit;
			}
			const matched = matchTranslation(hit.project_id, locale);
			if (!matched || !matched.description || !matched.description.trim()) {
				return hit;
			}
			return { ...hit, description: matched.description };
		}

		function resolveCache(cmd, args) {
			const findProject = (id) =>
				localizeProject(SEED.projects.find((p) => p.id === id || p.slug === id) || null, args.locale);
			const findVersion = (id) => SEED.versions.find((v) => v.id === id || v.version_number === id) || null;
			const findUser = (id) => SEED.users[id] || SEED.users.e2e_user || null;
			const localizeHits = (locale) => SEED.searchHits.map((hit) => localizeSearchHit(hit, locale));

			if (
				cmd === "plugin:cache|get_project" ||
				cmd === "plugin:cache|get_project_many" ||
				cmd === "plugin:cache|get_user_projects" ||
				cmd === "plugin:cache|get_organization_projects" ||
				cmd === "plugin:cache|get_search_results" ||
				cmd === "plugin:cache|get_search_results_many"
			) {
				window.__E2E_CACHE_LOCALE_CALLS__.push({ cmd, locale: args.locale ?? null });
			}

			switch (cmd) {
				case "plugin:cache|get_project":
					return findProject(args.id);
				case "plugin:cache|get_project_many":
					return (args.ids || []).map(findProject).filter(Boolean);
				case "plugin:cache|get_version":
					return findVersion(args.id);
				case "plugin:cache|get_version_many":
					return (args.ids || []).map(findVersion).filter(Boolean);
				case "plugin:cache|get_user":
					return findUser(args.id);
				case "plugin:cache|get_user_many":
					return (args.ids || []).map(findUser).filter(Boolean);
				case "plugin:cache|get_team":
				case "plugin:cache|get_organization_members":
					return SEED.teamMembers;
				case "plugin:cache|get_team_many":
					return (args.ids || []).map(() => SEED.teamMembers);
				case "plugin:cache|get_organization":
				case "plugin:cache|get_project_organization":
					return SEED.organization;
				case "plugin:cache|get_organization_many":
					return [SEED.organization];
				case "plugin:cache|get_thread":
					return SEED.threads[args.id] || SEED.threads.E2ETHR01;
				case "plugin:cache|get_user_projects":
				case "plugin:cache|get_organization_projects":
					return SEED.projects.map((p) => localizeProject(p, args.locale));
				case "plugin:cache|get_user_collections":
					return [SEED.collection];
				case "plugin:cache|get_collection":
					return SEED.collection;
				case "plugin:cache|get_search_results": {
					const hits = localizeHits(args.locale);
					return { path: args.id || "", result: { hits, offset: 0, limit: 20, total_hits: hits.length } };
				}
				case "plugin:cache|get_search_results_many":
					return (args.ids || []).map((id) => {
						const hits = localizeHits(args.locale);
						return { path: id, result: { hits, offset: 0, limit: 20, total_hits: hits.length } };
					});
				case "plugin:cache|purge_cache_types":
					return null;
				default:
					return undefined;
			}
		}

		function dispatch(cmd, args) {
			if (cmd.startsWith("plugin:cache|")) return resolveCache(cmd, args);

			switch (cmd) {
				case "initialize_state":
				case "restart_app":
				case "show_window":
					return null;
				case "is_dev":
					return false;

				case "plugin:tags|tags_get_categories":
					return SEED.tags.categories;
				case "plugin:tags|tags_get_loaders":
					return SEED.tags.loaders;
				case "plugin:tags|tags_get_game_versions":
					return SEED.tags.gameVersions;
				case "plugin:tags|tags_get_donation_platforms":
					return SEED.tags.donationPlatforms;
				case "plugin:tags|tags_get_report_types":
					return SEED.tags.reportTypes;

				case "plugin:auth|get":
					return state.auth;
				case "plugin:auth|login":
				case "plugin:auth|save":
					state.auth = args || state.auth;
					return state.auth;
				case "plugin:auth|logout":
					state.auth = null;
					return null;

				case "plugin:settings|settings_get":
					return state.settings;
				case "plugin:settings|settings_set":
					state.settings = { ...state.settings, ...(args.settings || args) };
					return state.settings;
				case "plugin:settings|cancel_directory_change":
					return null;

				case "plugin:modpack|list":
					return state.profiles;
				case "plugin:modpack|get":
					return state.profiles.find((p) => p.path === args.path || p.name === args.path) || state.profiles[0] || null;
				case "plugin:modpack|get_many":
					return state.profiles;
				case "plugin:modpack|get_projects":
					return state.projectsByProfile[args.path] || state.projectsByProfile["example-pack"] || {};
				case "plugin:modpack|get_full_path":
				case "plugin:modpack|get_project_full_path":
					return "/mock/packs/" + (args.path || "example-pack");
				case "plugin:modpack|check_installed":
					return false;
				case "plugin:modpack|get_export_candidates":
					return [];
				case "plugin:modpack|create":
				case "plugin:modpack|duplicate":
				case "plugin:modpack|edit":
				case "plugin:modpack|edit_icon":
				case "plugin:modpack|install":
				case "plugin:modpack|install_from_path":
				case "plugin:modpack|install_from_version":
				case "plugin:modpack|add_project_from_path":
				case "plugin:modpack|add_project_from_version":
				case "plugin:modpack|remove":
				case "plugin:modpack|remove_project":
				case "plugin:modpack|toggle_disable_project":
				case "plugin:modpack|update_all":
				case "plugin:modpack|update_project":
				case "plugin:modpack|update_remote_managed_version":
				case "plugin:modpack|repair_remote_managed":
				case "plugin:modpack|export_as_archive":
				case "plugin:modpack|launch":
				case "plugin:modpack|interrupt":
					return null;

				case "plugin:project|get_config": {
					const key = (args.profilePath || "") + ":" + (args.projectPath || "");
					return state.configsByKey[key] || { enabled: true, debugMode: false };
				}
				case "plugin:project|get_config_proto":
					return { debugMode: { type: "boolean", default: false, name: "Debug mode" } };
				case "plugin:project|has_config_proto":
					return true;
				case "plugin:project|get_config_info":
					return { name: "Example Mod", version: "1.0.0", description: "Mock config info" };
				case "plugin:project|save_config": {
					const key = (args.profilePath || "") + ":" + (args.projectPath || "");
					state.configsByKey[key] = args.config || {};
					return null;
				}
				case "plugin:project|reset_config": {
					const key = (args.profilePath || "") + ":" + (args.projectPath || "");
					delete state.configsByKey[key];
					return { enabled: true, debugMode: false };
				}

				case "plugin:logs|logs_get_logs":
				case "plugin:logs|logs_get_logs_by_filename":
					return state.logs;
				case "plugin:logs|logs_get_output_by_filename":
					return "[06:00:00] [main/INFO] Horizon E2E mock log output\\n";
				case "plugin:logs|logs_get_latest_log_cursor":
					return { filename: "latest.log", cursor: 1 };
				case "plugin:logs|logs_delete_logs":
				case "plugin:logs|logs_delete_logs_by_filename":
					return null;

				case "plugin:process|process_get_all":
				case "plugin:process|process_get_by_profile_path":
					return [];
				case "plugin:process|process_kill":
					return null;

				case "plugin:ads|init_ads_window":
				case "plugin:ads|show_ads_window":
				case "plugin:ads|hide_ads_window":
				case "plugin:intents|open_url":
				case "plugin:intents|open_folder":
				case "plugin:intents|highlight_in_folder":
				case "plugin:intents|show_launcher_logs_folder":
				case "plugin:intents|select_file":
				case "plugin:intents|select_folder":
					return null;

				case "plugin:utils|get_version":
					return "0.9.2-e2e";
				case "plugin:utils|get_game_version":
					return "1.16.201-arm64";
				case "plugin:utils|get_os":
					return "android";
				case "plugin:utils|get_os_version":
					return "14";
				case "plugin:utils|get_opening_command":
					return null;
				case "plugin:utils|progress_bars_list":
					return {};
				case "plugin:utils|check_updates":
				case "plugin:utils|set_fullscreen":
				case "plugin:utils|set_ui_scale":
					return null;

				default:
					return undefined;
			}
		}

		window.__ICMODS_BRIDGE__ = {
			execute(cmd, argsJson) {
				if (cmd === "plugin:utils|path_to_url") {
					const args = JSON.parse(argsJson || "{}");
					return JSON.stringify({ data: args.path ? "http://127.0.0.1:4100/assets/placeholder.svg" : null });
				}
				window.__E2E_UNKNOWN_BRIDGE_CMDS__.push("execute:" + cmd);
				return JSON.stringify({ error: "Unmocked bridge execute: " + cmd });
			},
			invoke(cmd, argsJson, receiverId) {
				let args = {};
				try {
					args = JSON.parse(argsJson || "{}");
				} catch {
					respondErr(receiverId, "Invalid JSON args for " + cmd);
					return;
				}
				const result = dispatch(cmd, args);
				if (result === undefined) {
					window.__E2E_UNKNOWN_BRIDGE_CMDS__.push("invoke:" + cmd);
					respondErr(receiverId, "Unmocked bridge invoke: " + cmd);
					return;
				}
				respondOk(receiverId, result);
			},
			emit() {
				return null;
			},
		};
	})();`;
}
