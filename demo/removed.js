const { pages } = require('../../pages.json');
module.exports.routes = {
  'GET /:slug': function (req, res) {
    return res.view('removed', { layout: false, p: pages[req.params.slug] });
  },
};
