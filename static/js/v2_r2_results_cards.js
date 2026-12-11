/* ============================================================
   MultiNet 2.0 Preview - results cards

   One card per model, in the same style as the early preview's
   cards. The front answers "how many did it solve, and from
   which representation"; hovering (or tapping) flips the card
   to show how efficiently and at what cost it did so.

   Not a leaderboard: no ranks or medals. Cards are ordered by
   episodes solved only so the page reads the same way as the
   early preview's.

   Data: static/data/v2_r2_results.json (paper Tables 3 and 5)
   ============================================================ */
(function () {
  "use strict";

  var BRAND = {
    "GPT-6 Astra":     { colour: "#10A37F", logo: "openai.svg" },
    "Claude Opus 5.5": { colour: "#9C4A2F", logo: "claude.svg" },
    "Kimi K3":         { colour: "#000000", logo: "kimi.svg" }
  };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function dots(filled, total) {
    var out = "";
    for (var i = 0; i < total; i++) out += "<i" + (i < filled ? ' class="on"' : "") + "></i>";
    return '<span class="r2-rc__dots" aria-hidden="true">' + out + "</span>";
  }

  function money(n) {
    return "$" + (n >= 100 ? Math.round(n) : n.toFixed(0));
  }

  function tokens(n) {
    return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k" : String(n);
  }

  // The early preview's formats: progress to two places, steps to one, the
  // no-effect rate as a percentage.
  function fixed(n, places) { return Number(n).toFixed(places); }
  function pct(n) { return Math.round(n * 100) + "%"; }

  // ---- Front: what it solved, split by representation --------------------
  function front(m, data, mark) {
    var total = 0, text = 0, image = 0;
    data.interfaces.forEach(function (it) {
      var s = m.results[it.id].solved;
      total += s;
      if (it.kind === "text") text += s; else image += s;
    });
    var per = data.mazesPerInterface;
    var textTotal = per * data.interfaces.filter(function (i) { return i.kind === "text"; }).length;
    var imageTotal = per * data.interfaces.length - textTotal;

    function group(kind, label, solved, of) {
      var rows = data.interfaces.filter(function (i) { return i.kind === kind; }).map(function (it) {
        var s = m.results[it.id].solved;
        return '<div class="r2-rc__row' + (s === 0 ? " is-zero" : "") + '">' +
          '<span class="r2-rc__iface">' + esc(it.label) + "</span>" +
          dots(s, per) +
          '<span class="r2-rc__num">' + s + "<small>/" + per + "</small></span>" +
        "</div>";
      }).join("");
      return '<div class="r2-rc__group">' +
        '<div class="r2-rc__glabel"><span>' + label + "</span><b>" + solved + "/" + of + "</b></div>" +
        rows +
      "</div>";
    }

    return '<div class="r2-rc__face r2-rc__face--front">' +
      '<div class="r1-rc__head">' + mark + "<h4>" + esc(m.name) + "</h4></div>" +
      '<div class="r1-rc__hero">' +
        '<span class="r1-rc__hero-num">' + total + '<span class="den">/' + (per * data.interfaces.length) + "</span></span>" +
        '<span class="r1-rc__hero-lab">episodes solved</span>' +
      "</div>" +
      '<div class="r2-rc__body">' +
        group("text", "From text", text, textTotal) +
        group("image", "From images", image, imageTotal) +
      "</div>" +
      '<div class="r1-rc__foot r2-rc__hint"><i class="fas fa-sync-alt" aria-hidden="true"></i> ' +
        '<span class="r2-rc__hint-hover">Hover</span><span class="r2-rc__hint-tap">Tap</span> for progress, steps and tokens</div>' +
    "</div>";
  }

  // ---- Back: how efficiently, and what it cost ---------------------------
  function back(m, data, mark) {
    var stalls = 0, caps = 0, cost = 0, out = 0;
    var rows = data.interfaces.map(function (it) {
      var r = m.results[it.id];
      stalls += r.stalls; caps += r.caps; cost += r.costUsd; out += r.outputM;
      return "<tr" + (r.solved === 0 ? ' class="is-zero"' : "") + ">" +
        '<th scope="row">' + esc(it.label) + "</th>" +
        '<td class="r2-rc__prog">' + fixed(r.progress, 2) + "</td>" +
        "<td>" + fixed(r.steps, 1) + "</td>" +
        "<td>" + tokens(r.tokensPerNewTile) + "</td>" +
        "<td>" + pct(r.noEffectRate) + "</td>" +
      "</tr>";
    }).join("");

    var unsolved = stalls + caps;
    var ended = unsolved === 0 ? "No unsolved episodes" :
      unsolved + " unsolved: " + [
        stalls ? stalls + " stalled" : null,
        caps ? caps + " hit the move cap" : null
      ].filter(Boolean).join(" · ");

    return '<div class="r2-rc__face r2-rc__face--back" aria-hidden="true">' +
      '<div class="r1-rc__head">' + mark + "<h4>" + esc(m.name) + "</h4></div>" +
      '<table class="r2-rc__table">' +
        '<colgroup><col class="r2-rc__col-label"><col><col><col><col></colgroup>' +
        "<thead><tr><th></th>" +
          '<th scope="col"><button type="button" class="r1-rc__what" data-metric="progress">Progress</button></th>' +
          '<th scope="col"><button type="button" class="r1-rc__what" data-metric="steps">Steps</button></th>' +
          '<th scope="col"><button type="button" class="r1-rc__what" data-metric="tokens">Tokens / new tile</button></th>' +
          '<th scope="col"><button type="button" class="r1-rc__what" data-metric="noeffect">No-effect</button></th>' +
        "</tr></thead>" +
        "<tbody>" + rows + "</tbody>" +
      "</table>" +
      '<div class="r2-rc__totals">' + out.toFixed(out < 10 ? 2 : 1) + "M output tokens · " + money(cost) + " in total</div>" +
      '<div class="r1-rc__foot">' + ended + "</div>" +
    "</div>";
  }

  // ---- Definitions, as on the early preview's page ------------------------
  var DEFS = [
    {
      key: "solved",
      title: "Episodes solved",
      body: "Each model played the same 15 mazes in each of the five representations, so 75 episodes in all. " +
            "An episode is solved when the agent reaches the goal before either limit ends it: the move cap, " +
            "or the stall watchdog, which ends an episode after 30 moves in a row that reach no new state " +
            "(position, inventory, doors, gates or switches).",
      formula: 'Move cap = 3 &times; moves in the shortest solution',
      k: "Dots",
      v: "15 mazes",
      note: "One dot per maze, filled if the model solved it in that representation."
    },
    {
      key: "progress",
      title: "Average progress",
      body: "How much of the maze the model got through before the episode ended, averaged over the 15 " +
            "mazes in that representation. The distance is counted in the actions still needed to solve " +
            "the maze, so it tracks the mechanism states as well: picking up the right key or opening a " +
            "door counts as progress even if the model hasn't moved.",
      formula: 'Progress = 1 &minus; <span class="frac"><span class="top">actions still needed at the end</span>' +
               '<span class="bot">actions needed at the start</span></span>',
      k: "Reads as",
      v: "1.00 = solved",
      note: "Every text representation is at 0.93 or above. From images, Kimi K3 gets 0.28 of the way in 2D and 0.14 in 3D."
    },
    {
      key: "steps",
      title: "Average steps before the episode ended",
      body: "Moves made before the episode ended, averaged over the 15 mazes. An episode ends when the model " +
            "reaches the goal, hits the move cap, or makes 30 moves in a row that change nothing about its " +
            "position, inventory or the mechanisms - the stall watchdog.",
      formula: 'Steps = <span class="frac"><span class="top">moves taken across all episodes</span>' +
               '<span class="bot">episodes</span></span>',
      k: "Cap",
      v: "3&times; shortest",
      note: "Each maze's move cap is three times its shortest solution."
    },
    {
      key: "tokens",
      title: "Tokens per new tile reached",
      body: "Output tokens, including reasoning, spent for each tile the model reached for the first time - " +
            "what one unit of exploration cost. Pooled over the 15 episodes in that representation.",
      formula: 'Cost = <span class="frac"><span class="top">output tokens generated</span>' +
               '<span class="bot">new tiles reached</span></span>',
      k: "Range",
      v: "193 to 46k",
      note: "GPT-6 Astra in ASCII to Kimi K3 in 3D - over two hundredfold for the same mazes."
    },
    {
      key: "noeffect",
      title: "Actions that changed nothing",
      body: "The share of actions that didn&rsquo;t change the environment state: walking into a wall, " +
            "picking up nothing, toggling nothing, or declaring the maze done when it isn&rsquo;t.",
      formula: 'No-effect rate = <span class="frac"><span class="top">actions leaving the state unchanged</span>' +
               '<span class="bot">actions taken</span></span>',
      k: "Highest",
      v: "14%",
      note: "Kimi K3 from the 2D image. Every other model and representation stays at 6% or below."
    }
  ];

  function defsPanel() {
    var items = DEFS.map(function (d) {
      return '<div class="r1-mdef" id="r2-mdef-' + d.key + '">' +
        '<h4 class="r1-mdef__title">' + d.title + "</h4>" +
        '<p class="r1-mdef__body">' + d.body + "</p>" +
        '<div class="r1-formula">' + d.formula + "</div>" +
        '<div class="r1-mdef__scale">' +
          '<span class="r1-mdef__scale-k">' + d.k + "</span>" +
          '<span class="r1-mdef__scale-v">' + d.v + "</span>" +
          '<p class="r1-mdef__scale-n">' + d.note + "</p>" +
        "</div>" +
      "</div>";
    }).join("");
    return '<details class="r1-mdefs" id="r2-metric-defs">' +
      '<summary><span class="r1-mdefs__btn">Show the formulae</span></summary>' +
      '<div class="r1-mdefs__grid">' + items + "</div>" +
    "</details>";
  }

  function render(data, container) {
    var models = data.models.slice().sort(function (a, b) {
      function sum(m) { return data.interfaces.reduce(function (t, i) { return t + m.results[i.id].solved; }, 0); }
      return sum(b) - sum(a);
    });

    var cards = models.map(function (m) {
      var b = BRAND[m.name] || { colour: "#64748b", logo: null };
      var mark = b.logo
        ? '<span class="r1-rc__logo" style="--logo:url(\'' +
            new URL("static/images/logos/" + b.logo, document.baseURI).href + '\')"></span>'
        : "";
      return '<div class="r2-rc" style="--c:' + b.colour + '" tabindex="0" role="button" aria-pressed="false" ' +
          'aria-label="' + esc(m.name) + ' results - press to flip for progress, steps and tokens">' +
        '<div class="r2-rc__inner">' + front(m, data, mark) + back(m, data, mark) + "</div>" +
      "</div>";
    }).join("");

    container.innerHTML = '<div class="r2-results">' + cards + "</div>" + defsPanel();
    wire(container);
  }

  function wire(container) {
    container.querySelectorAll(".r2-rc").forEach(function (card) {
      function flip(on) {
        card.classList.toggle("is-flipped", on);
        card.setAttribute("aria-pressed", on ? "true" : "false");
        card.querySelector(".r2-rc__face--front").setAttribute("aria-hidden", on ? "true" : "false");
        card.querySelector(".r2-rc__face--back").setAttribute("aria-hidden", on ? "false" : "true");
      }
      // Hover flips on devices that hover; tap or keyboard toggles everywhere.
      card.addEventListener("click", function (e) {
        if (e.target.closest(".r1-rc__what")) return;
        flip(!card.classList.contains("is-flipped"));
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(!card.classList.contains("is-flipped")); }
      });
      card.addEventListener("mouseleave", function () { flip(false); });
    });

    // A metric name on the back opens the formulae and lights its entry.
    container.addEventListener("click", function (e) {
      var btn = e.target.closest(".r1-rc__what");
      if (!btn) return;
      var panel = document.getElementById("r2-metric-defs");
      var target = document.getElementById("r2-mdef-" + btn.dataset.metric);
      if (!panel || !target) return;
      panel.open = true;
      target.scrollIntoView({ block: "nearest", behavior: "smooth" });
      container.querySelectorAll(".r1-mdef.is-lit").forEach(function (el) { el.classList.remove("is-lit"); });
      void target.offsetWidth;
      target.classList.add("is-lit");
    });
  }

  function init() {
    var container = document.getElementById("r2-results-container");
    if (!container) return;
    fetch("static/data/v2_r2_results.json?v=c2")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) { render(data, container); })
      .catch(function (err) {
        container.innerHTML = '<div class="notification is-danger">Could not load the results: ' + esc(err.message) + "</div>";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
