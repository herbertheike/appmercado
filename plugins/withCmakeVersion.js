// Fixa a versão do CMake usada no build nativo Android.
// O ninja do CMake 3.22.1 não suporta caminhos > 260 caracteres no Windows;
// o do 3.31.x (ninja 1.12) suporta.
const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = function withCmakeVersion(config, { version = '3.31.6' } = {}) {
  return withAppBuildGradle(config, (cfg) => {
    const marker = '// withCmakeVersion';
    if (!cfg.modResults.contents.includes(marker)) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /android\s*\{/,
        `android {\n    ${marker}\n    externalNativeBuild {\n        cmake {\n            version "${version}"\n        }\n    }\n`,
      );
    }
    return cfg;
  });
};
