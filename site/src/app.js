/* where is my mind — static mindmap browser.
 *
 * No framework and no build step: the whole thing is one file against the
 * JSON that site/build.py emits. Routing is history-API based, with
 * CloudFront rewriting 403/404 to /index.html so a deep link like
 * /m/core-swe loads directly.
 */
(function () {
  "use strict";

  var viewEl = document.getElementById("view");
  var qEl = document.getElementById("q");
  var toolsEl = document.getElementById("tools");
  var crumbEl = document.getElementById("crumb");
  var footEl = document.getElementById("foot");

  var index = [];
  var cache = {};       // slug -> tree
  var current = null;   // { slug, meta, tree, byId, expanded }

  /* ---------------------------------------------------------------- util */

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Render `backtick code` spans, then highlight the search term. Both
  // operate on already-escaped text so no markup can come from the data.
  function renderLabel(text, term, isLeaf) {
    var out = esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");

    // The opening clause of a LEAF ("Deadlock: ..." / "Big O — ...") is the
    // term being defined; lift it out of the body prose. Headings are
    // excluded - they're already styled as headings, and a title that
    // happens to contain a colon ("Databases: Fundamentals & Modeling")
    // would otherwise get split into two differently-coloured halves.
    if (isLeaf) {
      var m = out.match(/^([^:—]{2,64})(:|\s—)/);
      if (m) {
        out = '<span class="term">' + m[1] + "</span>" + out.slice(m[1].length);
      }
    }

    if (term) {
      var re = new RegExp("(" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
      // Only highlight outside tags, so we don't corrupt <code>/<span>.
      out = out.replace(/(<[^>]+>)|([^<]+)/g, function (_, tag, txt) {
        return tag ? tag : txt.replace(re, "<mark>$1</mark>");
      });
    }
    return out;
  }

  function nf(n) { return n.toLocaleString("en-US"); }

  /* --------------------------------------------------------------- tree */

  function annotate(node, depth, id) {
    node.__d = depth;
    node.__id = id.n++;
    current.byId[node.__id] = node;
    for (var i = 0; i < node.children.length; i++) {
      annotate(node.children[i], depth + 1, id);
    }
  }

  function matches(node, term) {
    if (!term) return true;
    if (node.name.toLowerCase().indexOf(term) !== -1) return true;
    for (var i = 0; i < node.children.length; i++) {
      if (matches(node.children[i], term)) return true;
    }
    return false;
  }

  // Ancestors of every hit, so a search reveals its results in place.
  function forceOpen(term) {
    var open = {};
    if (!term) return open;
    (function walk(node, chain) {
      if (node.name.toLowerCase().indexOf(term) !== -1) {
        for (var i = 0; i < chain.length; i++) open[chain[i]] = true;
      }
      var next = chain.concat([node.__id]);
      for (var j = 0; j < node.children.length; j++) walk(node.children[j], next);
    })(current.tree, []);
    return open;
  }

  function renderNode(node, term, forced) {
    var kids = node.children;
    var has = kids.length > 0;
    var open = has && (current.expanded[node.__id] || forced[node.__id]);

    var h = '<li class="node d' + Math.min(node.__d, 6) + '">';
    h += '<div class="row" data-id="' + node.__id + '"' +
         (has ? ' tabindex="0" role="button" aria-expanded="' + (open ? "true" : "false") + '"' : "") + ">";

    if (has) {
      h += '<span class="tw' + (open ? " open" : "") + '">' +
           '<svg viewBox="0 0 8 8"><path d="M1 0l6 4-6 4z"/></svg></span>';
    } else {
      h += '<span class="leafdot"></span>';
    }

    h += '<span class="lbl">' + renderLabel(node.name, term, !has);
    if (has) h += '<span class="count">' + kids.length + "</span>";
    h += "</span></div>";

    if (has && open) {
      var vis = [];
      for (var i = 0; i < kids.length; i++) {
        if (matches(kids[i], term)) vis.push(kids[i]);
      }
      if (vis.length) {
        h += '<ul class="kids">';
        for (var j = 0; j < vis.length; j++) h += renderNode(vis[j], term, forced);
        h += "</ul>";
      }
    }
    return h + "</li>";
  }

  function paintTree() {
    var host = document.getElementById("tree");
    if (!host || !current) return;

    var term = qEl.value.trim().toLowerCase();
    var forced = forceOpen(term);
    var roots = current.tree.children.filter(function (c) { return matches(c, term); });

    if (!roots.length) {
      host.innerHTML = '<div class="empty">no notes match <b>' + esc(qEl.value.trim()) + "</b></div>";
      return;
    }
    var h = '<ul class="kids top">';
    for (var i = 0; i < roots.length; i++) h += renderNode(roots[i], term, forced);
    host.innerHTML = h + "</ul>";
  }

  /* -------------------------------------------------------------- views */

  function setAccent(hex) {
    document.documentElement.style.setProperty("--accent", hex || "#3987e5");
  }

  function renderHome() {
    current = null;
    setAccent(null);
    crumbEl.textContent = "";
    toolsEl.innerHTML = "";
    qEl.placeholder = "filter mindmaps…";

    var totalNotes = 0, totalTopics = 0;
    index.forEach(function (e) { totalNotes += e.notes; totalTopics += e.topics; });

    var h = '<div class="wrap"><section class="hero">' +
      "<h1>where is my mind</h1>" +
      "<p>Mindmaps distilled from years of notes — each one a whole subject " +
      "collapsed into a tree you can actually read.</p>" +
      '<div class="stats">' +
        "<div><b>" + index.length + "</b>mindmaps</div>" +
        "<div><b>" + nf(totalTopics) + "</b>topics</div>" +
        "<div><b>" + nf(totalNotes) + "</b>notes</div>" +
      "</div></section>" +
      '<section class="grid">';

    index.forEach(function (e) {
      h += '<a class="card" href="/m/' + e.slug + '" data-slug="' + e.slug +
           '" style="--card-accent:' + e.accent + '">' +
           "<h2>" + esc(e.title) + "</h2>" +
           '<p class="root">' + esc(e.root) + "</p>" +
           '<div class="meta">' +
             "<span><i></i>" + e.topics + " topics</span>" +
             "<span>" + nf(e.notes) + " notes</span>" +
           "</div></a>";
    });

    viewEl.innerHTML = h + "</section></div>";
    footEl.textContent = index.length + " mindmaps · " + nf(totalNotes) + " notes";
  }

  function renderMindmap(slug) {
    var meta = null;
    for (var i = 0; i < index.length; i++) if (index[i].slug === slug) meta = index[i];
    if (!meta) { navigate("/", true); return; }

    setAccent(meta.accent);
    crumbEl.textContent = " / " + meta.title;
    qEl.placeholder = "search " + meta.title.toLowerCase() + "…";

    viewEl.innerHTML = '<div class="wrap"><div class="empty">loading…</div></div>';

    load(slug, function (tree) {
      current = { slug: slug, meta: meta, tree: tree, byId: {}, expanded: {} };
      annotate(tree, 0, { n: 0 });

      // Open the top level by default: the shape of the subject is the
      // first thing worth seeing, the leaves are not.
      tree.children.forEach(function (c) { current.expanded[c.__id] = true; });

      viewEl.innerHTML =
        '<div class="wrap">' +
          '<div class="mm-head">' +
            '<a class="back" href="/">&larr; all mindmaps</a>' +
            "<h1>" + esc(meta.title) + "</h1>" +
            '<div class="meta">' +
              "<span>" + meta.topics + " topics</span>" +
              "<span>" + nf(meta.notes) + " notes</span>" +
              "<span>" + esc(meta.root) + "</span>" +
            "</div>" +
          "</div>" +
          '<div class="toolbar">' +
            '<button class="btn" id="exp">expand all</button>' +
            '<button class="btn" id="col">collapse</button>' +
            '<button class="btn" id="top">topics only</button>' +
          "</div>" +
          '<div id="tree"></div>' +
        "</div>";

      document.getElementById("exp").onclick = function () {
        Object.keys(current.byId).forEach(function (k) {
          if (current.byId[k].children.length) current.expanded[k] = true;
        });
        paintTree();
      };
      document.getElementById("col").onclick = function () {
        current.expanded = {};
        paintTree();
      };
      document.getElementById("top").onclick = function () {
        current.expanded = {};
        current.tree.children.forEach(function (c) { current.expanded[c.__id] = true; });
        paintTree();
      };

      paintTree();
      footEl.textContent = meta.title + " · " + nf(meta.notes) + " notes";
    });
  }

  /* ------------------------------------------------------------ loading */

  function load(slug, cb) {
    if (cache[slug]) { cb(cache[slug]); return; }
    fetch("/data/" + slug + ".json")
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (t) { cache[slug] = t; cb(t); })
      .catch(function () {
        viewEl.innerHTML = '<div class="wrap"><div class="empty">' +
          "couldn’t load this mindmap — <b>try again</b></div></div>";
      });
  }

  /* ------------------------------------------------------------ routing */

  function route() {
    var m = location.pathname.match(/^\/m\/([a-z0-9-]+)\/?$/i);
    qEl.value = "";
    window.scrollTo(0, 0);
    if (m) renderMindmap(m[1]); else renderHome();
  }

  function navigate(path, replace) {
    if (replace) history.replaceState({}, "", path);
    else history.pushState({}, "", path);
    route();
  }

  document.addEventListener("click", function (ev) {
    var a = ev.target.closest && ev.target.closest("a[href^='/']");
    if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey && ev.button === 0) {
      ev.preventDefault();
      navigate(a.getAttribute("href"));
      return;
    }
    var row = ev.target.closest && ev.target.closest(".row");
    if (row && current) toggle(row);
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      var row = ev.target.closest && ev.target.closest(".row");
      if (row && current) { ev.preventDefault(); toggle(row); }
    }
    // "/" focuses search the way most doc sites do.
    if (ev.key === "/" && document.activeElement !== qEl) {
      ev.preventDefault();
      qEl.focus();
    }
    if (ev.key === "Escape" && document.activeElement === qEl) {
      qEl.value = "";
      paintTree();
      qEl.blur();
    }
  });

  function toggle(row) {
    var id = Number(row.dataset.id);
    var node = current.byId[id];
    if (!node || !node.children.length) return;
    current.expanded[id] = !current.expanded[id];
    paintTree();
  }

  window.addEventListener("popstate", route);

  // On the home page the same box filters the cards - otherwise it looks
  // like a working control that does nothing.
  function filterCards() {
    var term = qEl.value.trim().toLowerCase();
    var cards = document.querySelectorAll(".card");
    var shown = 0;
    for (var i = 0; i < cards.length; i++) {
      var hit = !term || cards[i].textContent.toLowerCase().indexOf(term) !== -1;
      cards[i].classList.toggle("hidden", !hit);
      if (hit) shown++;
    }
    var grid = document.querySelector(".grid");
    var msg = document.getElementById("noHit");
    if (!shown && grid && !msg) {
      grid.insertAdjacentHTML("afterend",
        '<div class="empty" id="noHit">no mindmap matches <b>' + esc(qEl.value.trim()) + "</b></div>");
    } else if (shown && msg) {
      msg.remove();
    } else if (!shown && msg) {
      msg.innerHTML = "no mindmap matches <b>" + esc(qEl.value.trim()) + "</b>";
    }
  }

  var t;
  qEl.addEventListener("input", function () {
    clearTimeout(t);
    t = setTimeout(function () {
      if (current) paintTree(); else filterCards();
    }, 110);
  });

  /* --------------------------------------------------------------- boot */

  var boot = document.getElementById("bootstrap");
  if (boot && boot.textContent.indexOf("__INDEX") !== 0) {
    // Inlined by build.py - render immediately, no fetch.
    try {
      index = JSON.parse(boot.textContent);
      route();
    } catch (e) {
      viewEl.innerHTML = '<div class="wrap"><div class="empty">' +
        "couldn’t read the mindmap index</div></div>";
    }
  } else {
    // Fallback for serving site/src directly during development, where the
    // placeholder hasn't been substituted.
    fetch("/data/index.json")
      .then(function (r) { return r.json(); })
      .then(function (list) { index = list; route(); })
      .catch(function () {
        viewEl.innerHTML = '<div class="wrap"><div class="empty">' +
          "couldn’t load the mindmap index</div></div>";
      });
  }
})();
