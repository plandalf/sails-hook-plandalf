'use strict';
const { settings, checkElement } = require('./options.js');

function check(file, config) {
  try {
    settings(config);
  } catch (e) {
    throw Error(file + ': ' + e.message);
  }
  for (const [kind, input] of Object.entries(
    (config && config.elements) || {}
  )) {
    checkElement(file, kind, input);
  }
  return config;
}

const { page } = require('./render.js');
function hook(sails) {
  return {
    defaults: {
      plandalf: { host: 'admin.plandalf.dev', mode: 'live', everywhere: false },
    },
    initialize(done) {
      try {
        check('config/plandalf.js', sails.config.plandalf);
      } catch (error) {
        return done(error);
      }
      return done();
    },
    routes: {
      before: {
        '/*': function helpers(req, res, next) {
          const draw = page(sails.config.plandalf);
          res.locals.plandalfBuy = (input) => draw('buy', input);
          res.locals.plandalfInline = (input) => draw('inline', input);
          res.locals.plandalfTimer = (input) => draw('timer', input);
          res.locals.plandalfScript = (nonce) => draw('script', null, nonce);
          return next();
        },
      },
    },
  };
}
module.exports = Object.assign(hook, require('./options.js'), {
  check,
  escape: require('./render.js').escape,
});
