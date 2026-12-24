# sails-hook-plandalf

Setup guide with screenshots: https://plandalf.com/docs/frameworks/sails

In a new Sails Web App, download the [v1.0.0 package](https://github.com/plandalf/sails-hook-plandalf/releases/download/v1.0.0/sails-hook-plandalf-1.0.0.tgz) into the app root from [the repository](https://github.com/plandalf/sails-hook-plandalf). Run `npm install ./sails-hook-plandalf-1.0.0.tgz`. Sails discovers the hook on lift.

Create server-only `config/plandalf.js` and replace YOUR-ORG with your shop name.

```js
module.exports.plandalf = {host: 'YOUR-ORG.plandalf.dev', mode: 'test', everywhere: false};
```

In `views/pages/homepage.ejs` add a button before the opening div with v-cloak, replacing course with your Checkout slug.

```ejs
<%- plandalfBuy({link:'course', label:'Join now'}) %>
```

In `views/layouts/layout.ejs` immediately before the closing body tag add

```ejs
<%- plandalfScript() %>
```

Restart Sails and visit / signed out. Put the script helper after all elements in every layout. It accepts an optional nonce string. Use <%- only for trusted helper output. Keep visitor text in escaped <%= expressions.

Use `<%- plandalfInline({link:'course'}) %>` or `<%- plandalfTimer({timer:'spring'}) %>` in any EJS view. Pass null to omit an element. Invalid settings stop lift. For fixed content put an elements object with buy, inline or timer options in config/plandalf.js for validation at lift.

Sellers need a Plandalf account. Free for your first $2k in sales.
## Loading and settings

The browser loads https://HOST/js/plandalf-sdk.js asynchronously once on pages with an element. Load on every page also loads it on plain pages. There is no server request to Plandalf and no API key. The default host is admin.plandalf.dev. Use your shop’s own subdomain of plandalf.dev for Deadline timers. [Content security policy](https://plandalf.com/docs/help/troubleshooting#csp).

Mode defaults to Live. For Test, add your site’s address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.

Use a Checkout link or its final slug for link. Use a Timer slug for timer. For a Buy button set label (Button text), frame (modal, slideout, bottom or fullscreen), size (standard, compact, wide or fullscreen), align (left, center or right), optional timer and css (CSS class). The starter style is used until you enter your own class. For a Deadline timer choose frame inline, bar or banner. Omit mode to use the site default, or choose live or test for a Checkout.

To remove, delete helper calls, config/plandalf.js, run `npm uninstall sails-hook-plandalf`, restart and purge cached HTML. Run `npm test` in the package checkout.

MIT. Tested on Sails 1.5.18 with Node 24.15.0.
