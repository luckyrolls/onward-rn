// Default Expo lint rules (CLAUDE.md §3). The repo had the eslint packages but no config
// file, so `npx eslint .` could not run at all.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Vendored and generated code is checked where it is written, not here.
    ignores: ['dist/*', '.expo/*', 'src/vendor/*', 'src/types/database.types.ts'],
  },
]);
