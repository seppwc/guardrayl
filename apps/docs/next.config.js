// The path the site is served under, such as /guardrayl on GitHub Pages without a custom domain. Empty for guardrayl.dev, which serves it from the root.
const basePath = process.env.DOCS_BASE_PATH ?? "";

const remarkPackageManagerTabs = require("./package-managers/remark-package-manager-tabs");

const withNextra = require("nextra")({
  theme: "nextra-theme-docs",
  themeConfig: "./theme.config.tsx",
  mdxOptions: { remarkPlugins: [remarkPackageManagerTabs] },
});

module.exports = withNextra({
  output: "export",
  images: {
    unoptimized: true,
  },
  basePath,
  assetPrefix: basePath,
  webpack(config, { dev }) {
    if (dev) {
      config.watchOptions = {
        ...config.watchOptions,
        ignored: ["**/node_modules/**", "**/.git/**", "**/.next/**", "**/out/**"],
      };
    }
    return config;
  },
});
