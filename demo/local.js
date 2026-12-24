module.exports = {
  explicitHost: '127.0.0.1',
  port: 19281,
  hooks: { grunt: false, apianalytics: false },
  datastores: { default: { adapter: 'sails-disk' } },
  models: { migrate: 'safe' },
  bootstrap: async function () {},
  log: { level: 'warn' },
};
