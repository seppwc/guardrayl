<picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../assets/guardrayl-logo-dark.svg" />
    <img src="../../assets/guardrayl-logo.svg" alt="Guardrayl" width="320" />
  </picture>

The documentation site, at [guardrayl.dev](https://guardrayl.dev). `.github/workflows/docs.yml` deploys it to GitHub Pages after a change on `main`.

## Release notice

The site announces a major or minor release for 5 days. It reads the version and date from `CHANGELOG.md`, so a release needs no change here. Patches are not announced. To change how long it shows, edit `DAYS_TO_ANNOUNCE` in `components/release-notice/announced-release.js`.

## Terminal examples

Write commands for npm in a `bash` block. The build shows them for npm, Yarn, and pnpm, in tabs:

````md
```bash
npm install -D typescript
npx tsc --noEmit
```
````

The build fails for an npm command that it cannot convert. Add a rule for it to `CONVERSIONS` in `package-managers/convert-npm-commands.js`.
