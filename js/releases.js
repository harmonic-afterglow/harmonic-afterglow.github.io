/* Release info from GitHub, so the site follows each release without editing.

   The release shown at the top is the newest published release with Afterglow's files that
   GitHub doesn't mark as a pre-release; if every release is a pre-release, simply the newest.
   Its version, date, notes link, sizes, checksums and download links all come from that
   release's own files. A pre-release newer than it (the release workflow marks a tag with a
   hyphen, such as v0.4.0-beta.1, as one) is offered in the "Try the next version" box, which
   otherwise stays hidden.

   The version, date, sizes and links written in the HTML are the fallback: if GitHub can't
   be reached (offline, rate limit, a page opened from disk) the page still says something
   true as of the last edit, and the download links go to the release GitHub marks as latest. */
(function () {
  'use strict';

  var API = 'https://api.github.com/repos/harmonic-afterglow/afterglow/releases?per_page=20';
  var CACHE = 'afterglow-releases';
  var MAX_AGE = 15 * 60 * 1000;   // the API allows 60 unauthenticated calls an hour per visitor

  function load() {
    try {
      var hit = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
      if (hit && Date.now() - hit.at < MAX_AGE) return Promise.resolve(hit.data);
    } catch (e) { /* storage blocked: just fetch */ }
    return fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        try { sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { /* fine */ }
        return data;
      });
  }

  function version(tag) { return tag.replace(/^v/, ''); }
  function day(iso) {
    return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function asset(release, name) {
    return (release.assets || []).filter(function (a) { return a.name === name; })[0];
  }
  // GitHub publishes each file's SHA-256 with the release, as "sha256:<hex>"
  function sha(file) {
    return file && /^sha256:[0-9a-f]{64}$/.test(file.digest || '') ? file.digest.slice(7) : null;
  }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  // published releases with at least one Afterglow build, newest first; drafts and releases
  // whose files are still uploading are passed over
  function usable(releases) {
    return (Array.isArray(releases) ? releases : []).filter(function (r) {
      return !r.draft && r.published_at && (r.assets || []).some(function (a) {
        return /^afterglow-/.test(a.name);
      });
    }).sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
  }
  function mb(bytes) { return Math.round(bytes / 1e6) + ' MB'; }

  function show(releases) {
    var all = usable(releases);
    var rel = all.filter(function (r) { return !r.prerelease; })[0] || all[0];
    if (!rel) return;

    each('[data-rel="version"]', function (el) { el.textContent = version(rel.tag_name); });
    each('[data-rel="date"]', function (el) { el.textContent = day(rel.published_at); });
    each('[data-rel="notes"]', function (el) { el.href = rel.html_url; });
    // the hand-written highlights describe one release; past it, point at the notes instead
    each('[data-rel-notes]', function (el) {
      if (el.getAttribute('data-rel-notes') !== rel.tag_name) el.hidden = true;
    });
    // each link goes to this release's own file; a file it doesn't have, it doesn't offer
    each('[data-asset]', function (a) {
      var file = asset(rel, a.getAttribute('data-asset'));
      if (file) a.href = file.browser_download_url;
      else (a.parentNode.tagName === 'LI' ? a.parentNode : a).hidden = true;
    });
    each('[data-size]', function (el) {
      var sizes = el.getAttribute('data-size').split(' ').map(function (n) {
        var a = asset(rel, n); return a ? Math.round(a.size / 1e6) : null;
      }).filter(function (n) { return n !== null; });
      if (!sizes.length) return;
      var lo = Math.min.apply(null, sizes), hi = Math.max.apply(null, sizes);
      el.textContent = lo === hi ? lo + ' MB' : lo + '-' + hi + ' MB';
    });

    each('[data-sha]', function (el) {
      var hex = sha(asset(rel, el.getAttribute('data-sha')));
      if (hex) el.textContent = hex;
      // shown only with the version it belongs to
      el.parentNode.hidden = el.parentNode.previousElementSibling.hidden = !hex;
    });
    each('.os .sums', function (d) { d.hidden = !d.querySelector('dd:not([hidden])'); });

    // a pre-release newer than the release above gets its own box
    var box = document.querySelector('.prerelease');
    var pre = all.filter(function (r) {
      return r.prerelease && new Date(r.published_at) > new Date(rel.published_at);
    })[0];
    if (!box || !pre) return;
    box.querySelector('[data-pre="version"]').textContent = 'Version ' + version(pre.tag_name);
    box.querySelector('[data-pre="date"]').textContent = day(pre.published_at);
    box.querySelector('[data-pre="notes"]').href = pre.html_url;
    var any = false;
    each('.prerelease [data-pre-asset]', function (a) {
      var file = asset(pre, a.getAttribute('data-pre-asset'));
      if (file) { a.href = file.browser_download_url; a.title = mb(file.size); any = true; }
      else a.hidden = true;                    // not every test build has every platform
    });
    each('.prerelease [data-pre-sha]', function (el) {
      var hex = sha(asset(pre, el.getAttribute('data-pre-sha')));
      el.textContent = hex || '';
      el.parentNode.hidden = el.parentNode.previousElementSibling.hidden = !hex;
    });
    // a platform with no file in this build disappears whole; one with nothing else to offer needs no arrow
    each('.prerelease .split', function (g) {
      var items = g.querySelectorAll('.split-menu [data-pre-asset]:not([hidden])').length;
      g.hidden = !g.querySelector('[data-pre-asset]:not([hidden])');
      g.querySelector('.split-more').hidden = items < 1;
    });
    if (any) box.hidden = false;
  }

  // a split button's arrow opens and closes its menu; a click elsewhere or Escape closes it
  document.addEventListener('click', function (e) {
    var more = e.target.closest && e.target.closest('.split-more');
    each('.split.open', function (g) {
      if (!more || g !== more.parentNode) { g.classList.remove('open'); g.querySelector('.split-more').setAttribute('aria-expanded', 'false'); }
    });
    if (more) {
      var open = more.parentNode.classList.toggle('open');
      more.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') each('.split.open', function (g) { g.classList.remove('open'); });
  });

  load().then(show).catch(function () { /* keep the written-in values */ });
}());
