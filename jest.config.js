const SuiteCloudJestConfiguration = require("@oracle/suitecloud-unit-testing/jest-configuration/SuiteCloudJestConfiguration");
const cliConfig = require("./suitecloud.config");

module.exports = {
	...SuiteCloudJestConfiguration.build({
		projectFolder: cliConfig.defaultProjectFolder,
		projectType: SuiteCloudJestConfiguration.ProjectType.ACP,
	}),
	// The Vite app lives inside the SDF project folder; keep it out of the
	// pre-deploy test run so its node_modules never gets walked.
	modulePathIgnorePatterns: ["<rootDir>/src/vue-app"],
	testPathIgnorePatterns: ["/node_modules/", "<rootDir>/src/vue-app"],
};
