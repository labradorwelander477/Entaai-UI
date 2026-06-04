const path = require("path");

module.exports = function override(config) {
    config.resolve.alias = {
        ...config.resolve.alias,
        "@": path.resolve(__dirname, "src"),
    };

    const oneOf = config.module.rules.find((rule) => Array.isArray(rule.oneOf))?.oneOf || [];
    const babelLoader = oneOf.find((rule) => rule.loader && rule.loader.includes("babel-loader"));

    if (babelLoader) {
        babelLoader.include = [
            path.resolve(__dirname, "src"),
            path.resolve(__dirname, "node_modules/@mui"),
            path.resolve(__dirname, "node_modules/@emotion"),
            path.resolve(__dirname, "node_modules/react-router-dom"),
            path.resolve(__dirname, "node_modules/@remix-run"),
            path.resolve(__dirname, "node_modules/sweetalert2"),
        ];
    }
    return config;
};
