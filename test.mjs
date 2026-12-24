import assert from "node:assert/strict";
import test from "node:test";
import hook from "./src/index.js";
import { settings, policy, checkElement } from "./src/options.js";
import expected from "./policy.json" with { type: "json" };
import { render, page } from "./src/render.js";
test("configuration", () => {
  for (const host of [
    "a.plandalf.dev/",
    "plandalf.dev",
    "-a.plandalf.dev",
    'x"',
    "evil.com",
  ])
    assert.throws(() => settings({ host }));
  assert.equal(settings(null).host, "admin.plandalf.dev");
  const list = policy({ host: "shop.plandalf.dev" });
  for (const [key, value] of Object.entries(expected))
    assert.deepEqual(list[key], value);
  for (const link of [
    undefined,
    "bad link",
    "https://x/",
    '"><img>',
    "../",
    "https://x/../a",
  ])
    assert.throws(
      () => hook.check("shop.ts", { elements: { inline: { link } } }),
      /shop.ts: .*Checkout link/,
    );
  assert.throws(() => checkElement("x", "timer", { timer: '"' }));
  assert.throws(() => checkElement("x", "buy", { link: "ok" }), /Button text/);
});
test("markup and request isolation", () => {
  const d = {
    link: " &nbsp;https://x/a/checkout/?q=1 ",
    label: "<img>",
    css: '" onclick="',
    timer: "spring",
    align: "center",
  };
  const html = render("buy", d, { mode: "test" });
  for (const s of [
    "&lt;img&gt;",
    "&quot;",
    'apply-promo="spring"',
    'present="checkout"',
    'mode="test"',
    "text-align:center",
  ])
    assert.ok(html.includes(s));
  assert.doesNotMatch(html, /background|<img>| onclick="/);
  for (const key of ["timer", "frame", "size", "mode", "align"])
    assert.throws(() => render("buy", { ...d, [key]: '"' }));
  const p = page(null);
  assert.equal(p("script"), "");
  assert.match(p("inline", { link: "ok" }), /mount="ok"/);
  assert.match(p("timer", { timer: "ok", frame: "bar" }), /frame="bar"/);
  assert.match(p("script", null, '"'), /async nonce="&quot;"/);
  assert.equal(p("script"), "");
  assert.equal(page({})("script"), "");
  assert.match(page({ everywhere: true })("script"), /admin.plandalf.dev/);
});
test("Sails hook", () => {
  const h = hook({config:{plandalf:{host:"bad"}}});
  h.initialize(e=>assert.match(e.message,/config\/plandalf.js: Invalid Plandalf host/));
  const res={locals:{}};
  hook({config:{}}).routes.before["/*"]({},res,()=>{});
  assert.throws(()=>res.locals.plandalfBuy({link:"!",label:"Buy"}),/Checkout link/);
  assert.match(res.locals.plandalfInline({link:"course"}),/mount="course"/);
  assert.ok(res.locals.plandalfScript());
  assert.equal(res.locals.plandalfScript(),"");
});
