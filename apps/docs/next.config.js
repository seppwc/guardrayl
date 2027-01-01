const { readFileSync } = require("node:fs");
const path = require("node:path");
const { findAnnouncedRelease } = require("./components/release-notice/announced-release");

// The path the site is served under, such as /guardrayl on GitHub Pages without a custom domain. Empty for guardrayl.dev, which serves it from the root.
const basePath = process.env.DOCS_BASE_PATH ?? "";

const remarkPackageManagerTabs = require("./package-managers/remark-package-manager-tabs");

const announcedRelease = findAnnouncedRelease(
  readFileSync(path.join(__dirname, "../../CHANGELOG.md"), "utf8"),
);

const withNextra = require("nextra")({
  theme: "nextra-theme-docs",
  themeConfig: "./theme.config.tsx",
  mdxOptions: { remarkPlugins: [remarkPackageManagerTabs] },
});

module.exports = withNextra({
  output: "export",
  env: {
    ANNOUNCED_RELEASE_VERSION: announcedRelease.version,
    ANNOUNCED_RELEASE_DATE: announcedRelease.date,
  },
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
