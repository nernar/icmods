export default {
	useTabs: true,
	tabWidth: 4,
	printWidth: 120,
	semi: true,
	singleQuote: false,
	trailingComma: "all",
	bracketSpacing: true,
	arrowParens: "always",
	endOfLine: "lf",
	vueIndentScriptAndStyle: false,
	plugins: ["prettier-plugin-tailwindcss"],
	overrides: [
		{
			files: ["*.yml", "*.yaml", "*.md"],
			options: {
				useTabs: false,
				tabWidth: 4,
			},
		},
	],
};
