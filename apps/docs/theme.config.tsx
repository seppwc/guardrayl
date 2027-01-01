import React from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { DocsThemeConfig, useConfig } from "nextra-theme-docs";
import { Logo } from "./components/logo";
import { ReleaseNotice } from "./components/release-notice/release-notice";

const DEFAULT_DESCRIPTION =
  "Guardrayl is a TypeScript Node.js backend framework built for AI to write.";

const config: DocsThemeConfig = {
  logo: <Logo className="guardrayl-nav-logo" />,
  logoLink: "/",
  banner: {
    // The browser remembers under this key that a reader dismissed the notice.
    key: `release-${process.env.ANNOUNCED_RELEASE_VERSION}`,
    text: ReleaseNotice,
  },
  project: {
    link: "https://github.com/seppwc/guardrayl",
  },
  chat: {
    icon: null,
  },
  sidebar: {
    autoCollapse: true,
    toggleButton: true,
  },
  docsRepositoryBase: "https://github.com/seppwc/guardrayl/tree/main/apps/docs",
  footer: {
    text: (
      <span>
        MIT {new Date().getFullYear()} ©{" "}
        <a href="https://github.com/seppwc/guardrayl" target="_blank">
          Guardrayl
        </a>
        {" · "}
        <Link href="/branding">Branding</Link>
      </span>
    ),
  },
  useNextSeoProps() {
    const { asPath } = useRouter();
    if (asPath === "/" || asPath === "/docs" || asPath === "/docs/") {
      return {
        titleTemplate: "%s",
      };
    }
    return {
      titleTemplate: "%s - Guardrayl",
    };
  },
  head() {
    const { frontMatter } = useConfig();
    const { basePath } = useRouter();
    const description = frontMatter.description || DEFAULT_DESCRIPTION;

    return (
      <>
        <meta name="msapplication-TileColor" content="#FF2BE6" />
        <meta httpEquiv="Content-Language" content="en" />
        {!frontMatter.description && (
          <meta name="description" content={description} />
        )}
        <meta name="twitter:card" content="summary" />
        <meta property="og:description" content={description} />
        <meta name="apple-mobile-web-app-title" content="Guardrayl" />
        <link
          rel="icon"
          type="image/svg+xml"
          href={`${basePath}/favicon.svg`}
        />
      </>
    );
  },
  primaryHue: { light: 313, dark: 307 },
  primarySaturation: { light: 79, dark: 100 },
};

export default config;
