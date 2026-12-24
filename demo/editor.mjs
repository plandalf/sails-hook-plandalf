import { readFileSync, writeFileSync, existsSync, renameSync } from "node:fs";
import pkg from "sails-hook-plandalf";
const {controls,descriptions,escape:esc,modes,names,note,settings,validate,policy}=pkg;
const kinds = ["buy", "inline", "timer"];
const file = "../pages.json";
export const state = existsSync(file)
  ? JSON.parse(readFileSync(file))
  : initial();
function initial() {
  const link = "photography-course-bundle-ZJqYbR5lP36";
  const pages = {
    buy: { buy: { link, label: "Buy now" } },
    inline: { inline: { link } },
    timer: { timer: { timer: "spring" } },
    plain: {},
    comment: {
      comment: '<button data-plandalf-present="comment">Visitor</button>',
    },
  };
  for (const p of Object.values(pages)) p.title = "Aperture School";

  return {
    pages,
    shop: { host: "webflow-review-studio.plandalf.dev", mode: "test" },
  };
}
const { pages, shop } = state;
export function csp() {
  return (
    "default-src 'self'; " +
    Object.entries(policy(shop))
      .map(([k, v]) => [k, "'self'", ...v].join(" "))
      .join("; ")
  );
}
const auth =
  "Basic " +
  Buffer.from("admin:" + readFileSync("../admin.private", "utf8")).toString(
    "base64",
  );

export function edit(slug = "buy", authorization, origin, body) {
  if (authorization !== auth) return [401, "Sign in"];
  if (!Object.hasOwn(pages, slug)) return [404, "Page not found"];
  if (body && origin !== "http://127.0.0.1:19281")
    return [403, "Invalid origin"];
  const p = pages[slug];
  const errors = {};
  const save = !!body;
  const values = save
    ? body
    : {
        host: shop.host,
        mode: shop.mode,
        title: p.title,
        everywhere: shop.everywhere ? "on" : "",
      };
  const draft = { title: values.title };
  for (const kind of kinds) {
    const input = {};
    for (const { key, initial } of controls[kind]) {
      const name = kind + "_" + key;
      if (!save) values[name] = p[kind]?.[key] ?? initial;
      input[key] = values[name] ?? "";
    }
    const result = validate(kind, input);
    draft[kind] = result.data;
    for (const [key, msg] of Object.entries(result.errors))
      errors[kind + "_" + key] = msg;
  }
  if (save) {
    const next = {
      host: values.host ?? "",
      mode: values.mode ?? "",
      everywhere: values.everywhere === "on",
    };
    try {
      settings(next);
    } catch (e) {
      const msg = e.message;
      errors[msg.includes("host") ? "host" : "mode"] = msg;
    }
    if (!Object.keys(errors).length) {
      Object.assign(shop, next);
      Object.assign(p, draft);
    }
  }
  function field(name, label, choices, help) {
    const v = values[name] ?? "";
    const attrs =
      ' name="' + name + '"' + (errors[name] ? ' aria-invalid="true"' : "");
    const control = choices
      ? "<select" +
        attrs +
        ">" +
        Object.entries(choices)
          .map(
            ([k, t]) =>
              '<option value="' +
              esc(k) +
              '"' +
              (k === v ? " selected" : "") +
              ">" +
              esc(t) +
              "</option>",
          )
          .join("") +
        "</select>"
      : "<input" + attrs + ' value="' + esc(v) + '">';
    return (
      "<label>" +
      label +
      control +
      "</label>" +
      (errors[name]
        ? '<div role="alert">' + esc(errors[name]) + "</div>"
        : "") +
      (help ? "<small>" + esc(help) + "</small>" : "")
    );
  }
  const fields =
    '<fieldset id="settings"><legend>Plandalf settings</legend>' +
    field("host", "Plandalf host") +
    field("mode", "Mode", modes, note) +
    '<label><input type="checkbox" name="everywhere" ' +
    (values.everywhere ? "checked" : "") +
    "> Load on every page</label></fieldset>" +
    field("title", "Title") +
    kinds
      .map(
        (k) =>
          "<fieldset><legend>" +
          names[k] +
          "</legend>" +
          descriptions[k] +
          controls[k]
            .map((c) => field(k + "_" + c.key, c.title, c.choices, c.help))
            .join("") +
          "</fieldset>",
      )
      .join("");

  const saved = save && !Object.keys(errors).length;
  if (saved) {
    writeFileSync(file + ".tmp", JSON.stringify(state));
    renameSync(file + ".tmp", file);
  }
  return [
    save && !saved ? 422 : 200,
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>Edit Aperture School</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{max-width:44em;margin:2em auto;padding:0 1em;font:16px/1.5 system-ui;color:#153632}
a{color:#12645e}fieldset{min-width:0;margin:24px 0;padding:16px;border:1px solid #aecac8;border-radius:8px}
legend{font-weight:650;font-size:1.15em}label{display:block;margin-top:16px}
small{display:block;color:#536761}input:not([type=checkbox]),select{display:block;width:40em;max-width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #73918c;border-radius:4px}
[role=alert]{color:#b42318}button{background:#12645e;color:white;font:inherit;padding:10px 24px;border:0;border-radius:4px;position:sticky;bottom:12px}
</style>
<header><h1>Aperture School</h1><nav><a href="#settings">Plandalf settings</a> · <a href="/editor/buy">Buy</a> · <a href="/editor/inline">Inline</a> · <a href="/editor/timer">Timer</a> · <a href="/editor/plain">Plain</a> · <a href="/editor/comment">Comment</a></nav></header>
<h2>Edit /${slug}</h2><a href="/${slug}">View page</a> ${saved ? "Saved" : ""}
<form method="post">${fields}<button>Save</button></form></html>
`,
  ];
}
