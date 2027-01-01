import { fixupPluginRules } from "@eslint/compat";
import js from "@eslint/js";
import prettierConfig from "eslint-config-prettier";
import turboPlugin from "eslint-plugin-turbo";
import unusedImports from "eslint-plugin-unused-imports";
import globals from "globals";
import tseslint from "typescript-eslint";

export const DEFAULT_IGNORES = [
	"**/node_modules/**",
	"**/dist/**",
	"**/.nuxt/**",
	"**/.output/**",
	"**/generated/**",
	"**/target/**",
	"**/playwright-report/**",
	"**/test-results/**",
	"**/screenshots/**",
];

export const UNUSED_IMPORTS_RULES = {
	"no-unused-vars": "off",
	"@typescript-eslint/no-unused-vars": "off",
	"unused-imports/no-unused-imports": "error",
	"unused-imports/no-unused-vars": [
		"warn",
		{
			vars: "all",
			varsIgnorePattern: "^_",
			args: "after-used",
			argsIgnorePattern: "^_",
		},
	],
};

export function createBaseConfig({ ignores = [], rules = {} } = {}) {
	return [
		{ ignores: [...DEFAULT_IGNORES, ...ignores] },
		js.configs.recommended,
		...tseslint.configs.recommended,
		{
			name: "icmods/base",
			languageOptions: {
				ecmaVersion: "latest",
				sourceType: "module",
				globals: {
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
				...UNUSED_IMPORTS_RULES,
				...rules,
			},
		},
		prettierConfig,
	];
}
