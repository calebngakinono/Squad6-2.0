/* global __dirname */
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");
const config = getDefaultConfig(__dirname);
config.watchFolders = [path.resolve(__dirname, "../..")];
const adapters = new Set(["@/features/chat/unread", "@/features/photos/api", "@/features/photos/avatars"]);
config.resolver.resolveRequest = (context, name, platform) => {
  if (adapters.has(name) || (name === "./actions" && context.originModulePath.endsWith("exercise-card.tsx"))) {
    return { type: "sourceFile", filePath: path.join(__dirname, "adapters.js") };
  }
  return context.resolveRequest(context, name, platform);
};
module.exports = config;
