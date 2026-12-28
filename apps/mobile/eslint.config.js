const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  { ignores: ["dist/*", ".expo/*"] },
  {
    // One place sets the entrance spring (components/enter.tsx), complete, so nothing shakes.
    files: ["src/**/*.tsx"],
    ignores: ["src/components/enter.tsx"],
    rules: {
      "no-restricted-properties": [
        "error",
        { property: "springify", message: "Use landing() from @/components/enter: a spring with a value left out shakes." },
      ],
    },
  },
]);
