import { fixupPluginRules } from "@eslint/compat";
import { createConfigForNuxt } from "@nuxt/eslint-config/flat";
import prettierConfig from "eslint-config-prettier";
import turboPlugin from "eslint-plugin-turbo";
import unusedImports from "eslint-plugin-unused-imports";
import { DEFAULT_IGNORES, UNUSED_IMPORTS_RULES } from "./base.mjs";

export function createNuxtConfig({ ignores = [], rules = {} } = {}) {
	return createConfigForNuxt({
		features: {
			stylistic: false,
		},
	}).append([
		{
			ignores: [...DEFAULT_IGNORES, "src/generated/**", "src/locales/**", ...ignores],
		},
		{
			name: "icmods/nuxt",
			plugins: {
				turbo: fixupPluginRules(turboPlugin),
				"unused-imports": unusedImports,
			},
			rules: {
				"no-console": "off",
				"no-bitwise": "off",
				"no-undef": "off",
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
		prettierConfig,
	]);
}
