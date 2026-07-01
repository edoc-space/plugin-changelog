import React from 'react';
import './style.css';

export type ChangelogChange = {
  text: string;
  category?: string;
  href?: string;
};

export type ChangelogItem = {
  title: string;
  date?: string;
  version?: string;
  description?: string;
  changes?: Array<string | ChangelogChange>;
};

export type ChangelogProps = {
  title?: string;
  source?: string;
  entries?: ChangelogItem[];
  repositoryUrl?: string;
  categoryLabels?: Record<string, string>;
};

type LoadState = {
  loading: boolean;
  error: string | null;
  entries: ChangelogItem[];
};

type NormalizedChangelogItem = Omit<ChangelogItem, 'changes'> & {
  changes: ChangelogChange[];
};

const defaultCategoryLabels: Record<string, string> = {
  added: 'Добавлено',
  changed: 'Изменено',
  fixed: 'Исправлено',
  removed: 'Удалено',
  deprecated: 'Устарело',
  security: 'Безопасность',
  other: 'Прочее',
};

export function Changelog({
  title = 'Changelog',
  source,
  entries = [],
  repositoryUrl,
  categoryLabels = {},
}: ChangelogProps) {
  const [state, setState] = React.useState<LoadState>({
    loading: false,
    error: null,
    entries: [],
  });

  React.useEffect(() => {
    if (!source || entries.length > 0) {
      setState({ loading: false, error: null, entries: [] });
      return undefined;
    }

    const controller = new AbortController();
    setState((current) => ({ ...current, loading: true, error: null }));

    fetch(source, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Changelog source returned ${response.status}`);
        }

        return response.text();
      })
      .then((contents) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          loading: false,
          error: null,
          entries: parseSource(contents, source),
        });
      })
      .catch((exception: unknown) => {
        if (controller.signal.aborted) {
          return;
        }

        setState({
          loading: false,
          error: exception instanceof Error ? exception.message : 'Не удалось загрузить changelog.',
          entries: [],
        });
      });

    return () => controller.abort();
  }, [source, entries.length]);

  const effectiveEntries = (entries.length > 0 ? entries : state.entries).map(normalizeEntryForRender);

  return (
    <section className="edoc-changelog">
      <header className="edoc-changelog__header">
        <div>
          <p className="edoc-plugin-eyebrow">Changelog</p>
          <h2>{title}</h2>
        </div>
        {source ? <a href={source}>Источник</a> : null}
      </header>

      {state.loading ? <p className="edoc-changelog__empty">Загружаем changelog...</p> : null}
      {state.error ? <p className="edoc-changelog__error">{state.error}</p> : null}

      <div className="edoc-changelog__entries">
        {!state.loading && effectiveEntries.length > 0 ? effectiveEntries.map((entry) => (
          <ReleaseEntry
            entry={entry}
            repositoryUrl={repositoryUrl}
            categoryLabels={{ ...defaultCategoryLabels, ...categoryLabels }}
            key={`${entry.version ?? entry.date}:${entry.title}`}
          />
        )) : null}

        {!state.loading && effectiveEntries.length === 0 && !state.error ? (
          <p className="edoc-changelog__empty">Добавьте entries или подключите источник changelog.</p>
        ) : null}
      </div>
    </section>
  );
}

export function ReleaseNotes(props: ChangelogProps) {
  return <Changelog {...props} />;
}

function ReleaseEntry({
  entry,
  repositoryUrl,
  categoryLabels,
}: {
  entry: NormalizedChangelogItem;
  repositoryUrl?: string;
  categoryLabels: Record<string, string>;
}) {
  const groupedChanges = groupChanges(entry.changes);

  return (
    <article className="edoc-changelog__entry">
      <div className="edoc-changelog__meta">
        {entry.version ? <span>{entry.version}</span> : null}
        {entry.date ? <time>{entry.date}</time> : null}
      </div>
      <h3>{entry.title}</h3>
      {entry.description ? <p>{entry.description}</p> : null}

      {groupedChanges.length > 0 ? (
        <div className="edoc-changelog__groups">
          {groupedChanges.map((group) => (
            <section className="edoc-changelog__group" key={group.category}>
              <h4>{categoryLabels[group.category] ?? humanizeCategory(group.category)}</h4>
              <ul>
                {group.changes.map((change) => (
                  <li key={`${group.category}:${change.text}`}>
                    {change.href ? (
                      <a href={change.href}>{change.text}</a>
                    ) : (
                      <LinkedText text={change.text} repositoryUrl={repositoryUrl} />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function parseSource(contents: string, source: string): ChangelogItem[] {
  if (source.endsWith('.json')) {
    return parseJson(contents);
  }

  return parseMarkdown(contents);
}

function parseJson(contents: string): ChangelogItem[] {
  const payload: unknown = JSON.parse(contents);
  const entries = Array.isArray(payload)
    ? payload
    : isRecord(payload) && Array.isArray(payload.entries)
      ? payload.entries
      : [];

  return entries.map(normalizeEntry).filter((entry): entry is ChangelogItem => entry !== null);
}

function normalizeEntry(value: unknown): ChangelogItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const title = stringValue(value.title);
  if (!title) {
    return null;
  }

  return {
    title,
    date: stringValue(value.date),
    version: stringValue(value.version),
    description: stringValue(value.description),
    changes: changeList(value.changes),
  };
}

function parseMarkdown(contents: string): ChangelogItem[] {
  const entries: NormalizedChangelogItem[] = [];
  let current: NormalizedChangelogItem | null = null;
  let currentCategory = 'other';
  let description: string[] = [];

  for (const rawLine of contents.split(/\r?\n/)) {
    const line = rawLine.trim();
    const releaseHeading = line.match(/^##\s+(.+)$/);

    if (releaseHeading) {
      if (current) {
        current.description = description.join(' ').trim() || current.description;
        entries.push(current);
      }

      current = { ...headingToEntry(releaseHeading[1]), changes: [] };
      currentCategory = 'other';
      description = [];
      continue;
    }

    const categoryHeading = line.match(/^###\s+(.+)$/);
    if (categoryHeading) {
      currentCategory = normalizeCategory(categoryHeading[1]);
      continue;
    }

    if (!current || line === '' || line.startsWith('#')) {
      continue;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    if (bullet) {
      current.changes.push({
        text: bullet[1].trim(),
        category: currentCategory,
      });
      continue;
    }

    description.push(line);
  }

  if (current) {
    current.description = description.join(' ').trim() || current.description;
    entries.push(current);
  }

  return entries;
}

function headingToEntry(heading: string): ChangelogItem {
  const normalized = heading.replace(/^\[([^\]]+)]/, '$1').trim();
  const dashed = normalized.match(/^(.+?)\s+-\s+(\d{4}-\d{2}-\d{2})$/);
  const bracketed = normalized.match(/^(.+?)\s+\((\d{4}-\d{2}-\d{2})\)$/);
  const match = dashed ?? bracketed;

  if (!match) {
    return { title: normalized };
  }

  const version = match[1].trim();

  return {
    title: version,
    version,
    date: match[2],
  };
}

function normalizeEntryForRender(entry: ChangelogItem): NormalizedChangelogItem {
  return {
    ...entry,
    changes: (entry.changes ?? []).map(normalizeChange).filter((change): change is ChangelogChange => change !== null),
  };
}

function normalizeChange(change: string | ChangelogChange): ChangelogChange | null {
  if (typeof change === 'string') {
    return change.trim() === '' ? null : { text: change.trim(), category: 'other' };
  }

  if (!change.text || change.text.trim() === '') {
    return null;
  }

  return {
    text: change.text.trim(),
    category: normalizeCategory(change.category ?? 'other'),
    href: change.href,
  };
}

function groupChanges(changes: ChangelogChange[]) {
  const groups = new Map<string, ChangelogChange[]>();

  for (const change of changes) {
    const category = normalizeCategory(change.category ?? 'other');
    groups.set(category, [...(groups.get(category) ?? []), change]);
  }

  return Array.from(groups.entries()).map(([category, changes]) => ({ category, changes }));
}

function LinkedText({ text, repositoryUrl }: { text: string; repositoryUrl?: string }) {
  const parts = linkParts(text, repositoryUrl);

  return (
    <>
      {parts.map((part, index) => (
        part.href ? (
          <a href={part.href} key={`${part.text}:${index}`}>{part.text}</a>
        ) : (
          <React.Fragment key={`${part.text}:${index}`}>{part.text}</React.Fragment>
        )
      ))}
    </>
  );
}

function linkParts(text: string, repositoryUrl?: string): Array<{ text: string; href?: string }> {
  const parts: Array<{ text: string; href?: string }> = [];
  const pattern = /(https?:\/\/[^\s)]+)|#(\d+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index) });
    }

    if (match[1]) {
      parts.push({ text: match[1], href: match[1] });
    } else if (match[2] && repositoryUrl) {
      parts.push({ text: `#${match[2]}`, href: `${repositoryUrl.replace(/\/$/, '')}/issues/${match[2]}` });
    } else {
      parts.push({ text: match[0] });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex) });
  }

  return parts;
}

function normalizeCategory(value: string): string {
  const normalized = value.trim().toLocaleLowerCase('ru-RU');

  return ({
    add: 'added',
    added: 'added',
    добавлено: 'added',
    feat: 'added',
    feature: 'added',
    changed: 'changed',
    change: 'changed',
    изменено: 'changed',
    fixed: 'fixed',
    fix: 'fixed',
    исправлено: 'fixed',
    removed: 'removed',
    remove: 'removed',
    удалено: 'removed',
    deprecated: 'deprecated',
    устарело: 'deprecated',
    security: 'security',
    безопасность: 'security',
  }[normalized] ?? (normalized || 'other'));
}

function humanizeCategory(value: string): string {
  return value
    .replace(/[-_]+/g, ' ')
    .replace(/^./, (char) => char.toLocaleUpperCase('ru-RU'));
}

function changeList(value: unknown): Array<string | ChangelogChange> | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const changes = value
    .map((item): string | ChangelogChange | null => {
      if (typeof item === 'string') {
        return item;
      }

      if (!isRecord(item)) {
        return null;
      }

      const text = stringValue(item.text) ?? stringValue(item.label);
      if (!text) {
        return null;
      }

      return {
        text,
        category: stringValue(item.category),
        href: stringValue(item.href),
      };
    })
    .filter((item): item is string | ChangelogChange => item !== null);

  return changes.length > 0 ? changes : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}
