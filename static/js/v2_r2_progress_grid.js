/* ============================================================
   MultiNet 2.0 Preview - how far did the models get?

   The early preview's every-episode grid (.r1-eg in
   r1-components.css), one representation at a time: rows are
   models, columns are the 15 mazes ranked by the length of their
   shortest solution, colour is progress, a star is a solve. The
   mechanism strips underneath say which of the four added
   mechanisms each maze has.

   Data: static/data/v2_r2_progress.json
   ============================================================ */
(function () {
  "use strict";

  var INTERFACES = [
    { key: "Coords", label: "Coordinates",
      note: "From coordinates, GPT-6 Astra and Claude Opus 5.5 solve all 15 mazes. Kimi K3 solves 13, " +
            "missing two of the 75-move mazes with portals, rotating and frozen tiles." },
    { key: "ASCII", label: "ASCII",
      note: "From ASCII, only one episode goes unsolved: Kimi K3 on the portals + death + frozen maze, " +
            "after getting two thirds of the way." },
    { key: "JSON", label: "JSON",
      note: "From JSON, all three models solve all 15 mazes." },
    { key: "2D", label: "2D image",
      note: "From a 2D image of the same mazes, Claude Opus 5.5 solves 11 and GPT-6 Astra 12, and every maze " +
            "they miss has rotating or frozen tiles. Kimi K3 solves none, though it gets more than halfway on three." },
    { key: "3D", label: "3D view + map",
      note: "From a 3D first-person view with a starting map, GPT-6 Astra and Claude Opus 5.5 solve every maze - " +
            "more than from the 2D overhead image. Kimi K3 solves none, and never gets more than 28% of the way." }
  ];
  var DEFAULT = "2D";

  // The early preview's blues, re-cut for this release's range: failed
  // episodes here run from 5% to 71% progress, so the bins sit higher.
  var BINS = [
    { max: 0.10, label: "<10%",   fill: "#e8f0fb" },
    { max: 0.25, label: "10-25%", fill: "#bbd6f2" },
    { max: 0.50, label: "25-50%", fill: "#6ba3e0" },
    { max: 1.00, label: "50%+",   fill: "#2e6fbf" }
  ];
  var SOLVED = { label: "solved", fill: "#17427a" };

  var MECHS = [
    { key: "portals",  name: "Portals",  fill: "#7c4dff" },
    { key: "death",    name: "Death",    fill: "#d6457f" },
    { key: "frozen",   name: "Frozen",   fill: "#4aa3df" },
    { key: "rotating", name: "Rotating", fill: "#e8a33d" }
  ];

  function binFor(v) {
    for (var i = 0; i < BINS.length; i++) if (v < BINS[i].max) return BINS[i];
    return BINS[BINS.length - 1];
  }

  function mechsOf(maze) {
    return MECHS.filter(function (m) { return maze.id.indexOf("_" + m.key) !== -1; });
  }

  function plain(maze) {
    return mechsOf(maze).map(function (m) { return m.name.toLowerCase(); }).join(" + ");
  }

  function renderGrid(data, iface, el) {
    var n = data.mazes.length;
    var cols = "repeat(" + n + ", minmax(0, 1fr))";

    var rows = data.models.map(function (model, mi) {
      var cells = data.mazes.map(function (maze, i) {
        var r = data.interfaces[iface][mi][i];
        var fill = r.solved ? SOLVED.fill : binFor(r.progress).fill;
        var title = plain(maze) + " · shortest solution " + maze.bfs + " moves · " +
          (r.solved ? "solved in " + r.steps + " moves" : Math.round(r.progress * 100) + "% of the way, " + r.steps + " moves");
        return '<span class="r1-eg__cell' + (r.solved ? " is-solved" : "") + '" style="--f:' + fill +
          '" title="' + title + '">' + (r.solved ? "&#9733;" : "") + "</span>";
      }).join("");
      return '<div class="r1-eg__label">' + model + "</div>" +
             '<div class="r1-eg__row" style="grid-template-columns:' + cols + '">' + cells + "</div>";
    }).join("");

    var strips = MECHS.map(function (m) {
      var segs = data.mazes.map(function (maze) {
        var has = maze.id.indexOf("_" + m.key) !== -1;
        return '<span class="r1-eg__seg" style="--f:' + (has ? m.fill : "#f1f5f9") +
          '" title="' + (has ? m.name : "No " + m.name.toLowerCase()) + '"></span>';
      }).join("");
      return '<div class="r1-eg__label r1-eg__label--strip">' + m.name.toLowerCase() + "</div>" +
             '<div class="r1-eg__strip" style="grid-template-columns:' + cols + '">' + segs + "</div>";
    }).join("");

    var ticks = data.mazes.map(function (maze, i) {
      return '<span class="r1-eg__tick" style="--at:' + ((i + 0.5) / n * 100) + '%"><b>' + maze.bfs + "</b></span>";
    }).join("");

    el.innerHTML =
      '<div class="r1-eg">' +
        rows + strips +
        '<div class="r1-eg__label"></div>' +
        '<div class="r1-eg__axis">' + ticks +
          '<span class="r1-eg__axistitle">moves in the shortest solution</span>' +
        "</div>" +
      "</div>";
  }

  function key() {
    return '<div class="r1-eg__key">' +
      '<span class="r1-eg__kgroup">progress ' +
        BINS.map(function (b) {
          return '<span class="r1-eg__k"><i style="background:' + b.fill + '"></i>' + b.label + "</span>";
        }).join("") +
        '<span class="r1-eg__k"><i class="r1-eg__kstar">&#9733;</i>solve</span>' +
      "</span>" +
      '<span class="r1-eg__kgroup">' +
        MECHS.map(function (m) {
          return '<span class="r1-eg__k"><i style="background:' + m.fill + '"></i>' + m.name + "</span>";
        }).join("") +
      "</span>" +
    "</div>" +
    '<p class="r2-progress-footer">Every maze also has a red and a blue key-door and a switch-gate.</p>';
  }

  function render(data, root) {
    var buttons = INTERFACES.map(function (it) {
      return '<button type="button" class="r1-metric-button' + (it.key === DEFAULT ? " active" : "") +
        '" data-iface="' + it.key + '" aria-pressed="' + (it.key === DEFAULT) + '">' + it.label + "</button>";
    }).join("");

    root.innerHTML =
      '<div class="r1-metric-buttons r2-eg__buttons" role="group" aria-label="Representation">' + buttons + "</div>" +
      '<p class="r2-eg__note" id="r2-eg-note"></p>' +
      '<div id="r2-eg-panel"></div>' + key();

    var panel = root.querySelector("#r2-eg-panel");
    var note = root.querySelector("#r2-eg-note");

    function show(k) {
      var it = INTERFACES.filter(function (x) { return x.key === k; })[0];
      root.querySelectorAll(".r1-metric-button").forEach(function (b) {
        var on = b.dataset.iface === k;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on);
      });
      note.textContent = it.note;
      renderGrid(data, k, panel);
    }

    root.querySelectorAll(".r1-metric-button").forEach(function (b) {
      b.addEventListener("click", function () { show(b.dataset.iface); });
    });
    show(DEFAULT);
  }

  function init() {
    var root = document.getElementById("r2-progress-grid");
    if (!root) return;
    fetch("static/data/v2_r2_progress.json?v=r3")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) { render(data, root); })
      .catch(function (err) {
        root.innerHTML = '<div class="notification is-danger">Could not load the grid: ' + err.message + "</div>";
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
