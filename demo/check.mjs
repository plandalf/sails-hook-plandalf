import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parse,
  serialize,
} from "../.sandbox/school/node_modules/parse5/dist/index.js";
const base = "http://127.0.0.1:19281";
const removed = process.argv.includes("removed");
async function get(path, options = {}, status = 200) {
  const res = await fetch(base + path, {
    signal: AbortSignal.timeout(3000),
    ...options,
  });
  assert.equal(res.status, status, path);
  const html = await res.text();
  if (!removed && !process.env.NO_CSP && !path.startsWith("/editor")) {
    const header = res.headers.get("content-security-policy");
    for (const [key, list] of Object.entries(
      JSON.parse(readFileSync("policy.json")),
    )) {
      for (const item of list)
        if (!item.includes("shop.plandalf"))
          assert.ok(
            header
              .split(";")
              .find((s) => s.trim().startsWith(key + " "))
              ?.includes(item),
            item,
          );
    }
  }
  const first = serialize(parse(html));
  assert.equal(serialize(parse(first)), first);
  return { html, res };
}
for (const engine of ["ejs"])
  for (const [slug, key] of Object.entries({
    buy: "present",
    inline: "mount",
    timer: "promo",
    plain: "",
    comment: "",
  })) {
    const { html } = await get("/" + slug + "?engine=" + engine);
    assert.ok(
      html.includes("Photography course · $249") &&
        html.includes("Aperture School"),
    );
    assert.equal(html.split("plandalf-sdk.js").length, !removed && key ? 2 : 1);
    if (!removed && key) {
      assert.ok(
        html.includes(
          "data-plandalf-" +
            key +
            '="' +
            (key === "promo"
              ? "spring"
              : "photography-course-bundle-ZJqYbR5lP36") +
            '"',
        ),
      );
      assert.ok(
        html.includes('async src="https://webflow-review-studio.plandalf.dev/'),
      );
      console.log(
        html.slice(html.indexOf("</p>") + 4, html.indexOf("</body>")).trim(),
      );
    } else assert.doesNotMatch(html, /<button|<div data-plandalf|@!component/);
    if (slug === "comment") assert.match(html, /&lt;button/);
  }
if (removed || process.env.NO_CSP) process.exit();
await Promise.all(
  Array.from({ length: 30 }, async (_, i) => {
    const { html } = await get("/buy?engine=" + (i % 2 ? "ejs" : "handlebars"));
    assert.equal(html.split("plandalf-sdk.js").length, 2);
  }),
);
assert.match(
  (await get("/editor", {}, 401)).res.headers.get("www-authenticate"),
  /Basic/,
);
const authorization =
  "Basic " +
  Buffer.from(
    "admin:" + readFileSync(".sandbox/admin.private", "utf8"),
  ).toString("base64");
assert.match(
  (await get("/editor", { headers: { authorization } })).html,
  /photography-course-bundle/,
);
for (const origin of ["https://other.example", "null"])
  await get(
    "/editor",
    {
      method: "POST",
      headers: { authorization, origin },
      body: new URLSearchParams({ title: "Bad" }),
    },
    403,
  );
async function save(values, status = 200, slug = "plain") {
  const path = "/editor/" + slug;
  const { html } = await get(path, { headers: { authorization } });
  for (const s of [
    "Plandalf settings",
    "Button text",
    "Full screen",
    "Test domains",
    "own",
    "40em",
    "Shows as",
    "Centre",
  ])
    assert.ok(html.includes(s), s);
  const body = new URLSearchParams({
    buy_size: "standard",
    buy_frame: "modal",
    buy_align: "left",
    timer_frame: "inline",

    host: "shop.plandalf.dev",
    mode: "test",
    title: "Retained",
    ...values,
  });
  const result = (
    await get(
      path,
      {
        headers: { authorization, origin: base },
        method: "POST",
        body,
      },
      status,
    )
  ).html;
  if (status === 422) {
    for (const s of ["<header", "<title", 'role="alert"', "aria-invalid"])
      assert.equal(result.split(s).length, 2, s);
    assert.ok(result.includes("Retained"));
  } else assert.ok(result.includes("Saved"));
  return result;
}
assert.match(await save({ host: "evil.com" }, 422), /Invalid Plandalf host/);
assert.match(
  await save({ buy_link: "bad link", buy_label: "Keep" }, 422),
  /Invalid Checkout link/,
);
assert.match(
  await save({ buy_link: "abc", buy_label: "" }, 422),
  /Missing Button text/,
);
await save({});
assert.equal(
  JSON.parse(readFileSync(".sandbox/pages.json")).pages.plain.buy,
  null,
);
assert.match((await get("/plain")).html, /<h1>Retained<\/h1>/);
await save({
  buy_link: "https://example.com/x",
  buy_label: "Buy",
  inline_link: "y",
  timer_timer: "z",
  mode: "live",
});
const all = (await get("/plain")).html;
for (const s of [
  'present="x"',
  'mount="y"',
  'promo="z"',
  'mode="live"',
  "shop.plandalf.dev",
])
  assert.ok(all.includes(s), s);
assert.equal(all.split("plandalf-sdk.js").length, 2);
await save({ buy_link: "", title: "Removed", everywhere: "on" });
const cleared = (await get("/plain")).html;
assert.doesNotMatch(cleared, /<button/);
assert.match(cleared, /Removed.*plandalf-sdk.js/s);
console.log("HTTP checks passed");

await save(
  { buy_link: "new", buy_label: "<bad>", buy_css: '" onclick="', title: "New" },
  200,
  "buy",
);
assert.match((await get("/buy")).html, /present="new".*&lt;bad&gt;/s);
await save({ title: "Changed", buy_link: "" }, 200, "buy");
assert.doesNotMatch((await get("/buy")).html, /<button|plandalf-sdk/);
