(function () {
  "use strict";

  var SITE = window.SITE || {};
  var LEVELS = ["Mynediad", "Sylfaen", "Canolradd", "Uwch"];

  var TYPE_CY = {
    "Course": "Cwrs",
    "App": "Ap",
    "Practice drills": "Ymarfer",
    "Dictionary or tool": "Geiriadur neu declyn",
    "Reader or book": "Llyfr",
    "Magazine or news": "Cylchgrawn neu newyddion",
    "Podcast or radio": "Podlediad neu radio",
    "TV or video": "Teledu neu fideo",
    "Using Welsh": "Defnyddio'r Gymraeg",
    "Community online": "Cymuned ar-lein",
    "Dialect or reference": "Tafodiaith neu gyfeirlyfr",
    "Literature and poetry": "Llenyddiaeth a barddoniaeth",
    "Own tool": "Ein hoffer ni"
  };
  // Colour family for each kind of resource (see styles.css).
  var KIND = {
    "Course": "course", "App": "app", "Practice drills": "app",
    "Dictionary or tool": "dict", "Reader or book": "read", "Magazine or news": "read",
    "Podcast or radio": "listen", "TV or video": "listen",
    "Using Welsh": "talk", "Community online": "talk",
    "Dialect or reference": "ref", "Literature and poetry": "lit", "Own tool": "own"
  };
  var COST_CY = {
    "Free": "Am ddim",
    "Free for some": "Am ddim i rai",
    "Freemium": "Rhannol am ddim",
    "Paid": "Â thâl"
  };
  var DIALECT_CY = {
    "Gogledd": "Gogledd",
    "De": "De",
    "Gogledd + De (choice)": "Gogledd neu'r De",
    "Standard": "Safonol",
    "Mixed": "Cymysg",
    "Regional": "Rhanbarthol",
    "Local": "Lleol",
    "Not stated": "Heb nodi"
  };
  var DIALECT_EN = {
    "Gogledd": "North", "De": "South", "Gogledd + De (choice)": "North or South",
    "Standard": "Standard", "Mixed": "Mixed", "Regional": "Regional",
    "Local": "Local", "Not stated": "Not stated"
  };
  var COST_EN = { "Free": "Free", "Free for some": "Free for some", "Freemium": "Partly free", "Paid": "Paid" };

  // "Lefel: Mynediad–Sylfaen", built from the parsed levels so every card uses the four Welsh names.
  function levelLabel(text) {
    var l = levelsOf(text);
    if (l.length === LEVELS.length) return "Pob lefel · All levels";
    if (l.length === 1) return LEVELS[l[0]];
    return LEVELS[l[0]] + "–" + LEVELS[l[l.length - 1]];
  }
  function labelled(cy, en, value, valueEn, extra) {
    return '<span class="tag' + (extra || "") + '"><span class="tl">' + cy + ':</span> ' + esc(value) +
      (valueEn && valueEn !== value ? ' <span class="en">· ' + esc(valueEn) + '</span>' : "") + "</span>";
  }

  var MONTHS = ["Ionawr", "Chwefror", "Mawrth", "Ebrill", "Mai", "Mehefin",
    "Gorffennaf", "Awst", "Medi", "Hydref", "Tachwedd", "Rhagfyr"];
  var HINTS = {
    "": "Dewisa un i weld yr adnoddau sy'n addas i ti. · Pick one to see what suits you.",
    gog: "Yn dangos adnoddau'r Gogledd ac adnoddau cyffredinol. · Showing northern and general resources.",
    de: "Yn dangos adnoddau'r De ac adnoddau cyffredinol. · Showing southern and general resources.",
    both: "Yn dangos pob adnodd. · Showing every resource."
  };

  var entries = [];
  var dialect = "";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    return Number(p[2]) + " " + MONTHS[Number(p[1]) - 1] + " " + p[0];
  }

  // Which course levels (0–3) an entry suits, worked out from its level text.
  function levelsOf(text) {
    var t = (text || "").toLowerCase();
    if (/all levels|mixed levels|beginner to advanced/.test(t)) return [0, 1, 2, 3];
    var found = LEVELS.map(function (l, i) { return t.indexOf(l.toLowerCase()) >= 0 ? i : -1; })
      .filter(function (i) { return i >= 0; });
    if (!found.length) return [0, 1, 2, 3];
    var lo = Math.min.apply(null, found);
    var hi = / to /.test(t) ? Math.max.apply(null, found) : (/beyond/.test(t) ? 3 : lo);
    var out = [];
    for (var i = lo; i <= hi; i++) out.push(i);
    return out;
  }

  function fitsDialect(e) {
    if (dialect === "gog") return e.dialect !== "De";
    if (dialect === "de") return e.dialect !== "Gogledd";
    return true;
  }

  function readPref() {
    try { return localStorage.getItem("tafodiaith") || ""; } catch (err) { return ""; }
  }
  function savePref(v) {
    try { localStorage.setItem("tafodiaith", v); } catch (err) { /* private mode: ignore */ }
  }

  function setDialect(v) {
    dialect = v;
    document.getElementById("family-link").addEventListener("click", function () {
      document.getElementById("f-for").value = "family";
      render();
    });
    document.querySelectorAll(".choice button").forEach(function (b) {
      b.setAttribute("aria-checked", b.dataset.dialect === v ? "true" : "false");
    });
    document.getElementById("dialect-hint").textContent = HINTS[v] || HINTS[""];
    render();
  }

  // Welsh note first (in simple Welsh) once a fluent speaker has checked it;
  // until then the English note shows on its own.
  function noteHtml(e) {
    if (e.noteCy && e.noteCyChecked) {
      return '<p class="note" lang="cy">' + esc(e.noteCy) + "</p>" +
        '<p class="note note-en en" lang="en">' + esc(e.note) + "</p>";
    }
    return '<p class="note" lang="en">' + esc(e.note) + "</p>";
  }

  function reportLink(e) {
    if (!SITE.formReportUrl) return "";
    var href = SITE.formReportUrl.replace("RESOURCE", encodeURIComponent(e.name));
    return '<p class="report"><a href="' + esc(href) + '" target="_blank" rel="noopener">Rhoi gwybod am broblem <span class="en">· Report a problem</span></a></p>';
  }

  var FOR_LABEL = { family: "Teulu · Family", work: "Gwaith · Work", young: "Pobl ifanc · 16–25s" };
  var FOR_WORDS = {
    family: "teulu family plant children parents rhieni",
    work: "gwaith work workplace gweithle employer",
    young: "pobl ifanc young people 16-25 16–25"
  };

  function card(e) {
    var title = e.url
      ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.name) + "</a>"
      : esc(e.name);
    var tags = [
      '<span class="tag type">' + esc(TYPE_CY[e.type] || e.type) + "</span>",
      e.alsoType ? '<span class="tag type">' + esc(TYPE_CY[e.alsoType] || e.alsoType) + "</span>" : "",
      labelled("Lefel", "Level", levelLabel(e.level)),
      labelled("Tafodiaith", "Dialect", DIALECT_CY[e.dialect] || e.dialect, DIALECT_EN[e.dialect]),
      labelled("Cost", "Cost", COST_CY[e.cost] || e.cost, COST_EN[e.cost], e.cost === "Free" ? " free" : "")
    ];
    if (e.type === "Own tool") tags.unshift('<span class="tag ours">Rhan o\'r wefan hon · Part of this site</span>');
    (e.for || []).forEach(function (f) { if (FOR_LABEL[f]) tags.push('<span class="tag for">' + FOR_LABEL[f] + '</span>'); });
    if (e.beta) tags.push('<span class="tag warn">Fersiwn prawf · Beta</span>');
    if (e.status === "Needs check") tags.push('<span class="tag warn">Angen gwirio · Needs check</span>');
    if (e.status === "Frozen") tags.push('<span class="tag warn">Wedi\'i rewi · Not updated</span>');
    if (e.status === "Archive") tags.push('<span class="tag" title="Cyfres wedi gorffen: gwerth gwrando o hyd, ond dim penodau newydd · Finished series: still worth a look, but nothing new is being added">Archif · Archive</span>');
    var meta = e.checked ? "Gwiriwyd · Checked: " + fmtDate(e.checked) : "Heb ei wirio eto · Not yet checked";
    return '<li class="card k-' + (KIND[e.type] || "other") + '">' +
      "<h3>" + title + "</h3>" +
      '<div class="tags">' + tags.join("") + "</div>" +
      noteHtml(e) +
      (e.url ? "" : '<span class="nolink">Dolen i ddod · Link coming</span>') +
      '<p class="meta">' + esc(e.format) + " · " + meta + "</p>" +
      (e.buy ? '<p class="buy"><a href="' + esc(e.buy) + '" target="_blank" rel="noopener">Prynu\'r llyfr <span class="en">· Buy the book</span></a></p>' : "") +
      reportLink(e) + "</li>";
  }

  function render() {
    var q = document.getElementById("q").value.trim().toLowerCase();
    var type = document.getElementById("f-type").value;
    var level = document.getElementById("f-level").value;
    var cost = document.getElementById("f-cost").value;
    var forWho = document.getElementById("f-for").value;

    var shown = entries.filter(function (e) {
      if (!fitsDialect(e)) return false;
      if (type && e.type !== type && e.alsoType !== type) return false;
      if (cost && e.cost !== cost) return false;
      if (forWho && (e.for || []).indexOf(forWho) < 0) return false;
      if (level !== "" && e._levels.indexOf(Number(level)) < 0) return false;
      if (q && e._text.indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) {
      return (a.status === "Needs check") - (b.status === "Needs check");
    });

    document.getElementById("list").innerHTML = shown.map(card).join("");
    document.getElementById("count").textContent = shown.length
      ? shown.length + " adnodd · " + shown.length + (shown.length === 1 ? " resource" : " resources")
      : "Dim byd yn cyfateb. Rho gynnig ar lai o hidlwyr. · Nothing matches. Try fewer filters.";
  }

  function renderTools() {
    var mine = entries.filter(function (e) { return e.type === "Own tool" && e.url; });
    document.getElementById("tools").innerHTML = mine.map(function (e) {
      return '<li class="tool">' +
        '<span class="badge">Rhan o\'r wefan hon · Part of this site</span>' +
        "<h3>" + esc(e.name) + "</h3>" +
        '<p class="cy">' + esc(e.blurb || "") + "</p>" +
        '<p class="en">' + esc(e.blurbEn || e.note) + "</p>" +
        '<div class="row"><a class="go" href="' + esc(e.url) + '" target="_blank" rel="noopener">Agor · Open</a>' +
        (e.beta ? '<span class="beta">Fersiwn prawf · Beta</span>' : "") + "</div></li>";
    }).join("");
  }

  function fillSelect(id, values, labels) {
    var sel = document.getElementById(id);
    values.forEach(function (v) {
      var o = document.createElement("option");
      o.value = v;
      o.textContent = labels[v] || v;
      sel.appendChild(o);
    });
  }

  function init(data) {
    entries = data.entries.map(function (e) {
      e._levels = levelsOf(e.level);
      e._text = [e.name, e.note, e.noteCyChecked ? e.noteCy : "", e.type, TYPE_CY[e.type], e.alsoType || "", TYPE_CY[e.alsoType] || "", e.format, (e.for || []).map(function (f) { return FOR_WORDS[f] || ""; }).join(" ")].join(" ").toLowerCase();
      return e;
    });
    renderTools();
    var types = [];
    entries.forEach(function (e) { if (types.indexOf(e.type) < 0) types.push(e.type); });
    fillSelect("f-type", types, TYPE_CY);
    fillSelect("f-cost", ["Free", "Free for some", "Freemium", "Paid"], COST_CY);

    ["q", "f-type", "f-level", "f-cost", "f-for"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", render);
    });
    document.querySelectorAll(".choice button").forEach(function (b) {
      b.addEventListener("click", function () { savePref(b.dataset.dialect); setDialect(b.dataset.dialect); });
    });

    document.getElementById("updated").textContent =
      "Diweddarwyd y cyfeiriadur · Directory updated: " + fmtDate(data.updated);
    setDialect(readPref() || "both");
  }

  if (SITE.name) {
    document.getElementById("site-title").textContent = SITE.name;
    document.getElementById("site-title-en").textContent = SITE.strapline + " · " + SITE.straplineEn;
  }

  fetch("data/directory.json")
    .then(function (r) { return r.json(); })
    .then(init)
    .catch(function () {
      document.getElementById("count").textContent =
        "Methwyd llwytho'r cyfeiriadur. · The directory couldn't be loaded.";
    });
})();

// Show the colour key open on wider screens; on phones it starts folded.
(function () {
  var k = document.getElementById("colour-key");
  if (k && window.matchMedia && window.matchMedia("(min-width: 700px)").matches) k.open = true;
})();

// Point the suggestion links at the form, and show them only when a form is set.
(function () {
  var S = window.SITE || {};
  if (!S.formUrl) return;
  [].forEach.call(document.querySelectorAll(".form-link"), function (a) {
    a.href = S.formUrl; a.target = "_blank"; a.rel = "noopener";
  });
  [].forEach.call(document.querySelectorAll(".feedback-link"), function (a) {
    a.href = S.formFeedbackUrl || S.formUrl; a.target = "_blank"; a.rel = "noopener";
  });
  [].forEach.call(document.querySelectorAll(".suggest, .form-only"), function (el) { el.hidden = false; });
})();
