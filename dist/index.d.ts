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
export declare function Changelog({ title, source, entries, repositoryUrl, categoryLabels, }: ChangelogProps): React.JSX.Element;
export declare function ReleaseNotes(props: ChangelogProps): React.JSX.Element;
//# sourceMappingURL=index.d.ts.map