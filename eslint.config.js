const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
	{
		// Vue app has its own toolchain/config; vue-app-bundle is build output.
		ignores: ['src/vue-app/**', 'src/FileCabinet/SuiteScripts/fcvc/vue-app-bundle/**'],
	},
	js.configs.recommended,
	{
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'commonjs',
			globals: {
				...globals.node,
			},
		},
	},
	{
		files: ['__tests__/**/*.js'],
		languageOptions: {
			sourceType: 'module',
			globals: {
				...globals.node,
				...globals.jest,
			},
		},
	},
	{
		files: ['src/FileCabinet/**/*.js'],
		languageOptions: {
			// SuiteScript AMD modules — sandboxed NetSuite runtime, not Node.
			sourceType: 'script',
			globals: {
				define: 'readonly',
			},
		},
	},
];
