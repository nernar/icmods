import { fixupPluginRules } from "@eslint/compat";
import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import turboPlugin from "eslint-plugin-turbo";
import unusedImports from "eslint-plugin-unused-imports";
import pluginVue from "eslint-plugin-vue";
import globals from "globals";
import tseslint from "typescript-eslint";
import vueParser from "vue-eslint-parser";
import { DEFAULT_IGNORES, UNUSED_IMPORTS_RULES } from "./base.mjs";

export function createVueConfig({ ignores = [], rules = {} } = {}) {
	return [
		{ ignores: [...DEFAULT_IGNORES, ...ignores] },
		js.configs.recommended,
		...tseslint.configs.recommended,
		...pluginVue.configs["flat/recommended"],
		{
			name: "icmods/vue",
			files: ["**/*.{js,mjs,cjs,ts,mts,cts,vue}"],
			languageOptions: {
				ecmaVersion: "latest",
				sourceType: "module",
				globals: {
					...globals.browser,
					...globals.node,
				},
			},
			plugins: {
				turbo: fixupPluginRules(turboPlugin),
				"unused-imports": unusedImports,
			},
			rules: {
				"no-console": "off",
				"no-bitwise": "off",
				"turbo/no-undeclared-env-vars": "error",
				"@typescript-eslint/no-explicit-any": "warn",
				"vue/multi-word-component-names": "off",
				"vue/no-multiple-template-root": "off",
				"vue/no-v-html": "off",
				"vue/html-self-closing": "off",
				...UNUSED_IMPORTS_RULES,
				...rules,
			},
		},
		{
			name: "icmods/vue-parser",
			files: ["**/*.vue"],
			languageOptions: {
				parser: vueParser,
				parserOptions: {
					parser: tseslint.parser,
					extraFileExtensions: [".vue"],
					ecmaVersion: "latest",
					sourceType: "module",
				},
			},
		},
		prettierConfig,
	];
}
