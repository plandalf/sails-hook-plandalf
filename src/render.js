'use strict';
const { settings, checkElement } = require('./options.js');
function escape(value) {
  return String(value)
    .split('&')
    .join('&amp;')
    .split('<')
    .join('&lt;')
    .split('>')
    .join('&gt;')
    .split('"')
    .join('&quot;')
    .split('\'')
    .join('&#39;');
}
function render(kind, input, config) {
  const shop = settings(config);
  const d = checkElement(kind, kind, input);
  if (kind === 'timer') {
    return `<div data-plandalf-promo="${d.timer}" data-plandalf-frame="${d.frame}"></div>`;
  }
  const mode = d.mode || shop.mode;
  if (kind === 'inline') {
    return `<div data-plandalf-mount="${d.link}" data-plandalf-mode="${mode}" style="margin:1em 0;isolation:isolate;width:100%"></div>`;
  }
  const css = d.css.trim() || 'plandalf-buy';
  const style =
    css === 'plandalf-buy'
      ? ';background:#12645e;color:#fff;font:inherit;font-weight:600;border:0;border-radius:4px;padding:.7em 1.2em'
      : '';
  const apply = d.timer ? ` data-plandalf-apply-promo="${d.timer}"` : '';
  return `<div style="margin:1em 0;text-align:${d.align}"><button type="button" class="${escape(css)}" style="float:none;width:auto${style}" data-plandalf-present="${d.link}" data-plandalf-mode="${mode}" data-plandalf-frame="${d.frame}" data-plandalf-size="${d.size}"${apply}>${escape(d.label)}</button></div>`;
}
function page(config) {
  let used = false;
  let sent = false;
  return (kind, input, nonce) => {
    if (kind === 'script') {
      const { host, everywhere } = settings(config);
      if (sent || (!used && !everywhere)) {
        return '';
      }
      sent = true;
      return `<script async${nonce ? ' nonce="' + escape(nonce) + '"' : ''} src="https://${host}/js/plandalf-sdk.js"></script>`;
    }
    if (input === null || input === undefined) {
      return '';
    }
    const html = render(kind, input, config);
    used = true;
    return html;
  };
}

exports.escape = escape;
exports.render = render;
exports.page = page;
