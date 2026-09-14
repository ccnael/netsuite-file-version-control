const SuiteCloudJestUnitTestRunner = require('@oracle/suitecloud-unit-testing/services/SuiteCloudJestUnitTestRunner');

module.exports = {
	defaultProjectFolder: "src",
	commands: {
		"project:deploy": {
			beforeExecuting: async args => {
				// SuiteCloudJestConfiguration (loaded by jest.config.js) hardcodes
				// Jest's `roots` to process.cwd() with no override — unlike
				// rootDir, it never checks args.projectFolder or process.argv.
				// Inside the VS Code extension host, process.cwd() is not this
				// project's folder (it's the host's own cwd, and args.projectFolder
				// isn't reliably populated there either), so Jest ends up crawling
				// the wrong directory tree entirely. __dirname is this file's own
				// location — the project root, unconditionally correct — so switch
				// into it before Jest loads its config; switch back afterward so we
				// don't leave the host process's cwd permanently changed.
				const originalCwd = process.cwd();
				process.chdir(__dirname);
				try {
					await SuiteCloudJestUnitTestRunner.run({
						projects: [__dirname],
					});
				} finally {
					process.chdir(originalCwd);
				}
				return args;
			},
		},
	}
};
