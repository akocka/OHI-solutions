/* Public client site: draws the published model that /api/site put in the page. */
(function () {
  'use strict';
  var el = document.getElementById('ohi-site'); if (!el || !window.OHIRender) return;
  var d; try { d = JSON.parse(el.textContent); } catch (e) { return; }
  var base = d.base || '';
  window.OHIRender.render(d.model, {
    siteId: d.id, siteSlug: d.slug, page: d.page, post: d.post, notFound: d.nf, keepTitle: true,
    href: function (kind, slug) { return kind === 'home' ? (base || '/') : base + (kind === 'post' ? '/blog/' : '/') + encodeURIComponent(slug || ''); }
  });
})();
