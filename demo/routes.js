const { state, edit, csp } = require('../editor.mjs');
function editor(req, res) {
  const [status, html] = edit(
    req.param('slug'),
    req.get('authorization'),
    req.get('origin'),
    req.method === 'POST' ? req.body : null
  );
  if (status === 401)
    res.set('WWW-Authenticate', 'Basic realm="Aperture School"');
  if (status === 200) Object.assign(sails.config.plandalf, state.shop);
  return res.set('Cache-Control', 'no-store').status(status).send(html);
}
module.exports.routes = {
  'GET /editor/:slug?': editor,
  'POST /editor/:slug?': { fn: editor, csrf: false },
  'GET /:slug': function (req, res) {
    const slug = req.params.slug;
    if (!Object.hasOwn(state.pages, slug)) return res.notFound();
    if (!process.env.NO_CSP) res.set('Content-Security-Policy', csp());
    return res.view('course', {
      p: state.pages[slug],
      layout: 'layouts/course',
    });
  },
};
