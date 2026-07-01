import e from "react";
import { Fragment as t, jsx as n, jsxs as r } from "react/jsx-runtime";
//#region src/index.tsx
var i = {
	added: "Добавлено",
	changed: "Изменено",
	fixed: "Исправлено",
	removed: "Удалено",
	deprecated: "Устарело",
	security: "Безопасность",
	other: "Прочее"
};
function a({ title: t = "Changelog", source: a, entries: o = [], repositoryUrl: l, categoryLabels: u = {} }) {
	let [d, f] = e.useState({
		loading: !1,
		error: null,
		entries: []
	});
	e.useEffect(() => {
		if (!a || o.length > 0) {
			f({
				loading: !1,
				error: null,
				entries: []
			});
			return;
		}
		let e = new AbortController();
		return f((e) => ({
			...e,
			loading: !0,
			error: null
		})), fetch(a, { signal: e.signal }).then((e) => {
			if (!e.ok) throw Error(`Changelog source returned ${e.status}`);
			return e.text();
		}).then((t) => {
			e.signal.aborted || f({
				loading: !1,
				error: null,
				entries: c(t, a)
			});
		}).catch((t) => {
			e.signal.aborted || f({
				loading: !1,
				error: t instanceof Error ? t.message : "Не удалось загрузить changelog.",
				entries: []
			});
		}), () => e.abort();
	}, [a, o.length]);
	let m = (o.length > 0 ? o : d.entries).map(p);
	return /* @__PURE__ */ r("section", {
		className: "edoc-changelog",
		children: [
			/* @__PURE__ */ r("header", {
				className: "edoc-changelog__header",
				children: [/* @__PURE__ */ r("div", { children: [/* @__PURE__ */ n("p", {
					className: "edoc-plugin-eyebrow",
					children: "Changelog"
				}), /* @__PURE__ */ n("h2", { children: t })] }), a ? /* @__PURE__ */ n("a", {
					href: a,
					children: "Источник"
				}) : null]
			}),
			d.loading ? /* @__PURE__ */ n("p", {
				className: "edoc-changelog__empty",
				children: "Загружаем changelog..."
			}) : null,
			d.error ? /* @__PURE__ */ n("p", {
				className: "edoc-changelog__error",
				children: d.error
			}) : null,
			/* @__PURE__ */ r("div", {
				className: "edoc-changelog__entries",
				children: [!d.loading && m.length > 0 ? m.map((e) => /* @__PURE__ */ n(s, {
					entry: e,
					repositoryUrl: l,
					categoryLabels: {
						...i,
						...u
					}
				}, `${e.version ?? e.date}:${e.title}`)) : null, !d.loading && m.length === 0 && !d.error ? /* @__PURE__ */ n("p", {
					className: "edoc-changelog__empty",
					children: "Добавьте entries или подключите источник changelog."
				}) : null]
			})
		]
	});
}
function o(e) {
	return /* @__PURE__ */ n(a, { ...e });
}
function s({ entry: e, repositoryUrl: t, categoryLabels: i }) {
	let a = h(e.changes);
	return /* @__PURE__ */ r("article", {
		className: "edoc-changelog__entry",
		children: [
			/* @__PURE__ */ r("div", {
				className: "edoc-changelog__meta",
				children: [e.version ? /* @__PURE__ */ n("span", { children: e.version }) : null, e.date ? /* @__PURE__ */ n("time", { children: e.date }) : null]
			}),
			/* @__PURE__ */ n("h3", { children: e.title }),
			e.description ? /* @__PURE__ */ n("p", { children: e.description }) : null,
			a.length > 0 ? /* @__PURE__ */ n("div", {
				className: "edoc-changelog__groups",
				children: a.map((e) => /* @__PURE__ */ r("section", {
					className: "edoc-changelog__group",
					children: [/* @__PURE__ */ n("h4", { children: i[e.category] ?? y(e.category) }), /* @__PURE__ */ n("ul", { children: e.changes.map((r) => /* @__PURE__ */ n("li", { children: r.href ? /* @__PURE__ */ n("a", {
						href: r.href,
						children: r.text
					}) : /* @__PURE__ */ n(g, {
						text: r.text,
						repositoryUrl: t
					}) }, `${e.category}:${r.text}`)) })]
				}, e.category))
			}) : null
		]
	});
}
function c(e, t) {
	return t.endsWith(".json") ? l(e) : d(e);
}
function l(e) {
	let t = JSON.parse(e);
	return (Array.isArray(t) ? t : x(t) && Array.isArray(t.entries) ? t.entries : []).map(u).filter((e) => e !== null);
}
function u(e) {
	if (!x(e)) return null;
	let t = S(e.title);
	return t ? {
		title: t,
		date: S(e.date),
		version: S(e.version),
		description: S(e.description),
		changes: b(e.changes)
	} : null;
}
function d(e) {
	let t = [], n = null, r = "other", i = [];
	for (let a of e.split(/\r?\n/)) {
		let e = a.trim(), o = e.match(/^##\s+(.+)$/);
		if (o) {
			n && (n.description = i.join(" ").trim() || n.description, t.push(n)), n = {
				...f(o[1]),
				changes: []
			}, r = "other", i = [];
			continue;
		}
		let s = e.match(/^###\s+(.+)$/);
		if (s) {
			r = v(s[1]);
			continue;
		}
		if (!n || e === "" || e.startsWith("#")) continue;
		let c = e.match(/^[-*]\s+(.+)$/);
		if (c) {
			n.changes.push({
				text: c[1].trim(),
				category: r
			});
			continue;
		}
		i.push(e);
	}
	return n && (n.description = i.join(" ").trim() || n.description, t.push(n)), t;
}
function f(e) {
	let t = e.replace(/^\[([^\]]+)]/, "$1").trim(), n = t.match(/^(.+?)\s+-\s+(\d{4}-\d{2}-\d{2})$/), r = t.match(/^(.+?)\s+\((\d{4}-\d{2}-\d{2})\)$/), i = n ?? r;
	if (!i) return { title: t };
	let a = i[1].trim();
	return {
		title: a,
		version: a,
		date: i[2]
	};
}
function p(e) {
	return {
		...e,
		changes: (e.changes ?? []).map(m).filter((e) => e !== null)
	};
}
function m(e) {
	return typeof e == "string" ? e.trim() === "" ? null : {
		text: e.trim(),
		category: "other"
	} : !e.text || e.text.trim() === "" ? null : {
		text: e.text.trim(),
		category: v(e.category ?? "other"),
		href: e.href
	};
}
function h(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) {
		let e = v(n.category ?? "other");
		t.set(e, [...t.get(e) ?? [], n]);
	}
	return Array.from(t.entries()).map(([e, t]) => ({
		category: e,
		changes: t
	}));
}
function g({ text: r, repositoryUrl: i }) {
	return /* @__PURE__ */ n(t, { children: _(r, i).map((t, r) => t.href ? /* @__PURE__ */ n("a", {
		href: t.href,
		children: t.text
	}, `${t.text}:${r}`) : /* @__PURE__ */ n(e.Fragment, { children: t.text }, `${t.text}:${r}`)) });
}
function _(e, t) {
	let n = [], r = /(https?:\/\/[^\s)]+)|#(\d+)/g, i = 0, a;
	for (; (a = r.exec(e)) !== null;) a.index > i && n.push({ text: e.slice(i, a.index) }), a[1] ? n.push({
		text: a[1],
		href: a[1]
	}) : a[2] && t ? n.push({
		text: `#${a[2]}`,
		href: `${t.replace(/\/$/, "")}/issues/${a[2]}`
	}) : n.push({ text: a[0] }), i = a.index + a[0].length;
	return i < e.length && n.push({ text: e.slice(i) }), n;
}
function v(e) {
	let t = e.trim().toLocaleLowerCase("ru-RU");
	return {
		add: "added",
		added: "added",
		добавлено: "added",
		feat: "added",
		feature: "added",
		changed: "changed",
		change: "changed",
		изменено: "changed",
		fixed: "fixed",
		fix: "fixed",
		исправлено: "fixed",
		removed: "removed",
		remove: "removed",
		удалено: "removed",
		deprecated: "deprecated",
		устарело: "deprecated",
		security: "security",
		безопасность: "security"
	}[t] ?? (t || "other");
}
function y(e) {
	return e.replace(/[-_]+/g, " ").replace(/^./, (e) => e.toLocaleUpperCase("ru-RU"));
}
function b(e) {
	if (!Array.isArray(e)) return;
	let t = e.map((e) => {
		if (typeof e == "string") return e;
		if (!x(e)) return null;
		let t = S(e.text) ?? S(e.label);
		return t ? {
			text: t,
			category: S(e.category),
			href: S(e.href)
		} : null;
	}).filter((e) => e !== null);
	return t.length > 0 ? t : void 0;
}
function x(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
function S(e) {
	return typeof e == "string" && e.trim() !== "" ? e.trim() : void 0;
}
//#endregion
export { a as Changelog, o as ReleaseNotes };
