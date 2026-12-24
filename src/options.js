'use strict';
const note =
  'For Test, add your site’s address in Plandalf under Settings > Advanced > Test domains and connect a Stripe test account. Without both the checkout is live even when you choose Test.';
const timerHelp = 'Deadline timers need your shop’s own Plandalf host.';
const names = {
  buy: 'Plandalf Buy button',
  inline: 'Plandalf inline Checkout',
  timer: 'Plandalf Deadline timer',
};
const descriptions = {
  buy: 'Open a Checkout from a button.',
  inline: 'Place a Checkout in the page.',
  timer: 'Show how much time remains.',
};
const link = {
  key: 'link',
  title: 'Checkout link',
  initial: '',
  help: 'Paste a Checkout link or enter its slug. Clear to remove.',
};
const timer = {
  key: 'timer',
  title: 'Timer slug',
  initial: '',
  help: timerHelp,
};
const modes = {
  live: 'Live',
  test: 'Test',
};
const modeField = {
  key: 'mode',
  title: 'Mode',
  initial: '',
  choices: {
    '': 'Site default',
    ...modes,
  },
  help: note,
};
const controls = {
  buy: [
    link,
    {
      key: 'label',
      title: 'Button text',
      initial: 'Buy now',
    },
    {
      key: 'frame',
      title: 'Opens as',
      initial: 'modal',
      choices: {
        modal: 'Centred box',
        slideout: 'Panel from the side',
        bottom: 'Sheet from the bottom',
        fullscreen: 'Full screen',
      },
    },
    {
      key: 'size',
      title: 'Checkout size',
      initial: 'standard',
      choices: {
        standard: 'Standard',
        compact: 'Compact',
        wide: 'Wide',
        fullscreen: 'Full screen',
      },
    },
    timer,
    {
      key: 'align',
      title: 'Alignment',
      initial: 'left',
      choices: {
        left: 'Left',
        center: 'Centre',
        right: 'Right',
      },
    },
    {
      key: 'css',
      title: 'CSS class',
      initial: 'plandalf-buy',
      help: 'The starter style is used until you enter your own class.',
    },
    modeField,
  ],
  inline: [link, modeField],
  timer: [
    timer,
    {
      key: 'frame',
      title: 'Shows as',
      initial: 'inline',
      choices: {
        inline: 'In the page',
        bar: 'Floating bar',
        banner: 'Strip at the top of the page',
      },
    },
  ],
};
function settings(shop) {
  const host =
    shop && shop.host !== null && shop.host !== undefined
      ? shop.host
      : 'admin.plandalf.dev';
  const mode =
    shop && shop.mode !== null && shop.mode !== undefined ? shop.mode : 'live';
  const everywhere =
    shop && shop.everywhere !== null && shop.everywhere !== undefined
      ? shop.everywhere
      : false;
  if (
    typeof host !== 'string' ||
    host.length > 253 ||
    !/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+plandalf\.dev$/i.test(host)
  ) {
    throw Error(
      'Invalid Plandalf host. Enter a subdomain like shop.plandalf.dev.'
    );
  }
  if (mode !== 'live' && mode !== 'test') {
    throw Error('Invalid Mode. Choose Live or Test.');
  }
  if (typeof everywhere !== 'boolean') {
    throw Error('Invalid Load on every page. Choose true or false.');
  }
  return {
    host,
    mode,
    everywhere,
  };
}
function read(kind, params, path = '') {
  const values = {};
  for (const { key, initial } of controls[kind]) {
    const item = params && params[path ? path + '.' + key : key];
    const value = item === null || item === undefined ? initial : item;
    values[key] = typeof value === 'string' ? value : '';
  }
  return values;
}
function slug(value, isLink) {
  let s = value.replace(/&nbsp;/g, ' ').trim();
  if (isLink && /^https?:\/\/[^/\s?#]+\/[^\s]*$/i.test(s)) {
    try {
      if (s.includes('\\') || /\/(?:\.{1,2}|%2e(?:%2e)?)(?:\/|$)/i.test(s)) {
        return '';
      }
      const url = new URL(s);
      if (url.username || url.password) {
        return '';
      }
      s = url.pathname.split('/').filter(Boolean).pop() || '';
    } catch (unusedError) {
      return '';
    }
  }
  return /^[a-z0-9_-]+$/i.test(s) ? s : '';
}
function validate(kind, input) {
  const data = read(kind, input);
  const errors = {};
  if (
    kind === 'buy' &&
    (!input || input.label === null || input.label === undefined)
  ) {
    data.label = '';
  }
  const primary = kind === 'timer' ? 'timer' : 'link';
  if (!data[primary].trim()) {
    return {
      data: null,
      errors,
    };
  }
  for (const { key, title, choices } of controls[kind]) {
    if (choices && !Object.prototype.hasOwnProperty.call(choices, data[key])) {
      errors[key] =
        'Invalid ' +
        title +
        '. Choose ' +
        Object.values(choices).join(', ') +
        '.';
    }
    if (key === 'label' && !data.label.trim()) {
      errors.label = 'Missing Button text. Enter Buy now or another label.';
    }
    if (key === 'link' || (key === 'timer' && data.timer.trim())) {
      data[key] = slug(data[key], key === 'link');
      if (!data[key]) {
        errors[key] =
          key === 'link'
            ? 'Invalid Checkout link. Paste a Checkout link or enter a slug like course.'
            : 'Invalid Timer slug. Enter a slug like spring.';
      }
    }
  }
  if (data.timer !== undefined) {
    data.timer = data.timer.trim();
  }
  return {
    data,
    errors,
  };
}
function checkElement(file, kind, input) {
  const { data, errors } = validate(kind, input || {});
  if (!data || Object.keys(errors).length) {
    throw Error(
      file +
        ': ' +
        (Object.values(errors)[0] ||
          (kind === 'timer' ? 'Missing Timer slug' : 'Missing Checkout link'))
    );
  }
  return data;
}
function policy(config) {
  const origin = 'https://' + settings(config).host;
  const stripe = ['https://js.stripe.com', 'https://*.js.stripe.com'];
  const paypal = 'https://*.paypal.com';
  const assets = 'https://*.paypalobjects.com';
  const fonts = 'https://fonts.googleapis.com';
  const staticFonts = 'https://fonts.gstatic.com';
  return {
    'script-src-elem': [origin, ...stripe, paypal, assets],
    'frame-src': [origin, ...stripe, 'https://hooks.stripe.com', paypal],
    'connect-src': [
      origin,
      'https://countdown.plandalf.dev',
      'https://api.stripe.com',
      paypal,
      fonts,
      staticFonts,
    ],
    'style-src-elem': ['\'unsafe-inline\'', fonts],
    'style-src-attr': ['\'unsafe-inline\''],
    'font-src': ['data:', staticFonts],
    'img-src': [
      'data:',
      origin,
      'https://plandalf.dev',
      'https://*.r2.cloudflarestorage.com',
      assets,
    ],
  };
}

exports.note = note;
exports.timerHelp = timerHelp;
exports.names = names;
exports.descriptions = descriptions;
exports.modes = modes;
exports.controls = controls;
exports.settings = settings;
exports.read = read;
exports.validate = validate;
exports.checkElement = checkElement;
exports.policy = policy;
