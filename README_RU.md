# @edoc-space/plugin-changelog

[English](./README.md) | [Русский](./README_RU.md)

Компонент changelog и release notes для MDX-страниц E-Doc.

Используйте его, когда странице нужно вывести историю изменений из Markdown или JSON-источника.

## Установка

Устанавливайте плагин в пользовательский слой E-Doc `local/plugins`, а не в core `package.json` приложения:

```bash
cd local/plugins
yarn add @edoc-space/plugin-changelog
```

Или через npm:

```bash
cd local/plugins
npm install @edoc-space/plugin-changelog
```

## Использование

Положите changelog-файл в `local/storage/edoc/static`, например:

```text
local/storage/edoc/static/changelog.md
```

Затем импортируйте компонент на `.mdx` странице:

```mdx
import { Changelog } from '@edoc-space/plugin-changelog'

<Changelog source="/storage/edoc/static/changelog.md" />
```

Пакет сам подключает CSS из entrypoint. E-Doc резолвит пакет из `local/plugins/node_modules`.

## Свойства

```ts
type ChangelogProps = {
  title?: string;
  source?: string;
  entries?: ChangelogItem[];
  repositoryUrl?: string;
  categoryLabels?: Record<string, string>;
};
```

## Поддерживаемые Форматы

Markdown changelog:

```markdown
# Changelog

## 0.1.0 - 2026-07-01

### Добавлено

- Первая публичная версия пакета.
```

JSON payload с массивом `entries`:

```json
{
  "entries": [
    {
      "title": "Первая версия",
      "version": "0.1.0",
      "date": "2026-07-01",
      "changes": [
        { "category": "added", "text": "Первая публичная версия пакета." }
      ]
    }
  ]
}
```

## Локальная Разработка

Репозиторий использует ту же структуру пакета, что и опубликованная npm-версия:

```bash
yarn install
yarn typecheck
yarn build
npm pack --dry-run
```

Перед публикацией проверьте, что dry-run выводит только `dist`, `README.md`, `README_RU.md`, `LICENSE` и metadata пакета.
