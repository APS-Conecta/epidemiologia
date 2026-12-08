import { recommendedJavascript } from '@nextcloud/eslint-config'

// Nextcloud's ESLint config as shipped (rule 13 of «Estándares de código»): its code style, Vue 3, and JavaScript in
// .vue files. The theme check is the shared style check (ci.yml's job style).
export default [
	...recommendedJavascript,
	{
		// aps-common's vendored copy: make aps-sync writes it from the aps-common checkout beside this repo.
		ignores: ['src/aps/'],
	},
	{
		// scripts/ runs in Node, as the preset's config and test files do: it takes the preset's Node globals, and what
		// it prints on the console is its report, as the preset allows in test files.
		files: ['scripts/**/*.mjs'],
		languageOptions: recommendedJavascript.find((config) => config.name === 'nextcloud/node/setup').languageOptions,
		rules: {
			'no-console': 'off',
		},
	},
	{
		files: ['src/**/*.vue'],
		rules: {
			// Procedencia's one word names the fragment it renders: no HTML element can take that name.
			'vue/multi-word-component-names': ['error', { ignores: ['Procedencia'] }],
		},
	},
]
