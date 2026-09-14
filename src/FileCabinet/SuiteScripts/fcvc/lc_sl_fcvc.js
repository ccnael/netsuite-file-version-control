/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 */

/**
 * FCVC console — serves the Vue frontend (tree view + version history)
 * by loading the built vue-app-bundle and rewriting its asset URLs to
 * the File Cabinet URLs of the deployed JS/CSS files.
 */
define(['N/file'],

  (file) => {
    const BUNDLE_PATH = '/SuiteScripts/fcvc/vue-app-bundle';

    /**
     * Defines the Suitelet script trigger point.
     * @param {Object} scriptContext
     * @param {ServerRequest} scriptContext.request - Incoming request
     * @param {ServerResponse} scriptContext.response - Suitelet response
     * @since 2015.2
     */
    const onRequest = (scriptContext) => {
      const htmlFile = file.load({ id: `${BUNDLE_PATH}/index.html` });
      const jsFile = file.load({ id: `${BUNDLE_PATH}/index.js` });
      const cssFile = file.load({ id: `${BUNDLE_PATH}/style.css` });

      const html = htmlFile.getContents()
        .replace('./index.js', jsFile.url)
        .replace('./style.css', cssFile.url);

      scriptContext.response.write(html);
    }

    return {
      onRequest
    }

  });
