# @edoc-space/plugin-changelog

[English](./README.md) | [Русский](./README_RU.md)

Changelog and release notes component for E-Doc MDX pages.

Use it when a page needs to render release notes from a Markdown or JSON source.

## Installation

Install the plugin into the E-Doc local plugin overlay, not into the core application package:

```bash
cd local/plugins
yarn add @edoc-space/plugin-changelog
```

Or with npm:

```bash
cd local/plugins
npm install @edoc-space/plugin-changelog
```

## Usage

Put the changelog source into `local/storage/edoc/static`, for example:

```text
local/storage/edoc/static/changelog.md
```

Then import the component from an `.mdx` page:

```mdx
import { Changelog } from '@edoc-space/plugin-changelog'

<Changelog source="/storage/edoc/static/changelog.md" />
```

The package imports its CSS from the entrypoint. E-Doc resolves the package from `local/plugins/node_modules`.

## Props

```ts
type ChangelogProps = {
  title?: string;
  source?: string;
  entries?: ChangelogItem[];
  repositoryUrl?: string;
  categoryLabels?: Record<string, string>;
};
```

## Supported Source Formats

Markdown changelog:

```markdown
# Changelog

## 0.1.0 - 2026-07-01

### Added

- Initial public package.
```

JSON payload with an `entries` array:

```json
{
  "entries": [
    {
      "title": "First release",
      "version": "0.1.0",
      "date": "2026-07-01",
      "changes": [
        { "category": "added", "text": "Initial public package." }
      ]
    }
  ]
}
```

## Local Development

This repository uses the same package shape as the published npm package:

```bash
yarn install
yarn typecheck
yarn build
npm pack --dry-run
```

Before publishing, make sure the dry-run output contains only `dist`, `README.md`, `README_RU.md`, `LICENSE`, and package metadata.
