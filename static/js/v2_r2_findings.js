(function () {
  "use strict";

  var tabs = [
    { label: "Moves vs shortest", title: "The same mazes take more moves from images than from text",
      copy: "On the mazes they solve, the three models need 1.03 to 1.19 times the moves of the shortest solution when the maze is given as text. From a 2D image, Claude Opus 5.5 needs 1.60 times and GPT-6 Astra 1.40 times; from the 3D view, 1.44 and 1.10. Kimi K3 solves no maze from an image.",
      view: "performance" },
    { label: "Switch activation", title: "Reaching the switch is not the same as using it",
      copy: "Every maze has a gate that opens only when its switch is toggled while standing on it. From images, GPT-6 Astra toggles the switch within one or two moves of reaching it. Claude Opus 5.5 reaches the switch in all four of its failed 2D episodes without toggling it, and tries to toggle the closed gate directly 39 times. In 3D it first walks away from the switch on all 11 routes that use it, and once takes 148 moves to toggle it. Kimi K3 never activates a switch from an image.",
      view: "switch" },
    { label: "Kimi K3 from images", title: "Kimi K3 gets stuck in loops, in different ways in 2D and 3D",
      copy: "Kimi K3 solves 42 of 45 mazes from text and none from images. In 2D it opens the red door on five mazes, but walks into walls 178 times and loops through corridors and portals. In 3D it never picks up a key, opens a door or reaches a switch, and shuttles back and forth along the same corridors. The loops usually follow an earlier mistake rather than causing the failure.",
      view: "recurrent" },
    { label: "Route choice", title: "From text, models do not always take the shortest route",
      copy: "In mazes with portals, the shortest solution can skip part of the key-door chain, and models sometimes take the long way instead. On the portals + death + frozen maze the shortest solution skips both doors and takes 81 moves; from ASCII, Claude Opus 5.5 opens one door anyway and takes 93, and GPT-6 Astra opens both and takes 143. On the portals + frozen maze, all three models finish in 95 moves from JSON, but GPT-6 Astra takes 168 and Kimi K3 233 from coordinates.",
      view: "mechanisms" }
  ];
  var heatCols = ["Shuttling", "Turn-backs", "Wall bumps", "Key / door", "Switch / gate", "Death landings", "Frozen tiles", "Portal loops", "Rotator rides"];

  function tabsFor(items, chosen, select) {
    var box = document.getElementById("r2-finding-subtabs");
    box.replaceChildren();
    box.hidden = items.length < 2;
    items.forEach(function (item, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "r1-metric-button" + (i === chosen ? " active" : "");
      b.textContent = item.label;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === chosen);
      b.addEventListener("click", function () { select(i); });
      box.appendChild(b);
    });
  }

  function heatmap(headers, rows) {
    var cols = headers.length;
    return '<div class="r2-heatmap-scroll"><div class="r2-heatmap" style="--heat-cols:' + cols + ';--heat-min-width:' + (116 + cols * 54 + 64) + 'px"><div class="r2-heatmap-head"><span></span>' + headers.map(function (h) { return '<span>' + h + '</span>'; }).join("") + "</div>" + rows.join("") + "</div></div>";
  }

  function legend(items) {
    return '<div class="r2-finding-legend">' + items.map(function (x) { return '<span><i class="r2-finding-swatch" style="background:' + x[0] + '"></i>' + x[1] + "</span>"; }).join("") + "</div>";
  }

  function switchLegend() {
    return '<div class="r2-finding-legend r2-symbol-legend"><span><b>●</b>Activated</span><span><b>○</b>Reached, not activated</span><span><b>×</b>Not reached</span></div>';
  }

  function colorMix(value, max, color) {
    return value === 0 ? "#f7f9fc" : "color-mix(in srgb, " + color + " " + (18 + Math.min(1, Math.abs(value) / max) * 72) + "%, white)";
  }

  function renderPerformance(data, modelIndex) {
    var model = data.performance.models[modelIndex];
    var colors = ["#edf5fb", "#c7dff0", "#75acd0", "#2463a8"];
    var headers = data.performance.interfaces.map(function (x) { return { NL: "Coordinates", "2D": "2D image", "3D": "3D view + map" }[x] || x; });
    var rows = model.cells.map(function (cells) {
      var tiles = cells.map(function (c) {
        var bucket = c.ratio < 1.2 ? 0 : c.ratio < 1.5 ? 1 : c.ratio < 2 ? 2 : 3;
        var color = c.success ? colors[bucket] : "#e8ebef";
        var outcome = c.end === "truncated" ? "step-cap" : c.end;
        var value = c.success ? c.ratio.toFixed(2) + "×" : outcome;
        return '<span class="r2-heat-cell" tabindex="0" style="background:' + color + ';color:' + (bucket === 3 && c.success ? "white" : "#273449") + '" title="' + c.mazeLabel + " · " + headers[data.performance.interfaces.indexOf(c.interface)] + " · " + c.steps + " steps / " + c.bfs + " BFS steps · " + outcome + '">' + value + "</span>";
      }).join("");
      return '<div class="r2-heatmap-row"><span class="r2-heat-row-label">' + cells[0].mazeLabel + "</span>" + tiles + "</div>";
    });
    return '<div class="r2-finding-model-name" style="--model:' + model.color + '">' + model.label + "</div>" + heatmap(headers, rows) + legend([[colors[0], "≤1.2× shortest"], [colors[1], "1.2–1.5×"], [colors[2], "1.5–2×"], [colors[3], ">2×"], ["#e8ebef", "Unsolved"]]);
  }

  function renderSwitch(data, mode) {
    var maps = data.switch[mode], ids = ["gpt-6-astra", "claude-opus-5-5", "kimi-k3"], names = ["GPT-6 Astra", "Claude Opus 5.5", "Kimi K3"], colors = ["#F85E9C", "#6E92F7", "#28AC51"];
    var ticks = [0, 5, 10, 15, 20, 25, 30];
    var axis = '<div class="r2-delay-axis"><span>Actions before gate activation</span><div class="r2-delay-ruler">' + ticks.map(function (n) { return '<i style="left:' + (n / 30 * 74) + '%">' + n + '</i>'; }).join("") + '<i class="r2-delay-overflow" style="left:79%">&gt;30</i></div></div>';
    var rows = ids.map(function (id, i) {
      var points = maps[id].map(function (v, j) {
        var maze = data.performance.mazes[j].label;
        var at = typeof v === "number" ? (v <= 30 ? v / 30 * 74 : 79) : v === "fail" ? 88 : 97;
        var marker = typeof v === "number" ? "●" : v === "fail" ? "○" : "×";
        var detail = typeof v === "number" ? v + " actions to activate" : v === "fail" ? "reached switch, no activation" : "switch not reached";
        var result = data.performance.models.filter(function (m) { return m.id === id; })[0].cells[j].filter(function (c) { return c.interface === mode; })[0];
        return '<span class="r2-delay-dot" tabindex="0" style="left:' + at + '%;top:' + (3 + j * 8) + 'px;--dot:' + colors[i] + '" title="' + names[i] + ' · ' + maze + ' · ' + detail + ' · ' + result.steps + ' episode steps / ' + result.bfs + ' BFS steps">' + marker + '</span>';
      }).join("");
      return '<article class="r2-delay-model" style="--model:' + colors[i] + '"><div class="r2-delay-heading"><strong>' + names[i] + '</strong></div><div class="r2-delay-track">' + points + '</div></article>';
    });
    return '<div class="r2-delay-chart">' + axis + rows.join("") + switchLegend() + '</div>';
  }

  function renderRecurrent(data, mode) {
    var sourceRows = data.recurrent[mode], values = heatCols.map(function (label, col) {
      var total = sourceRows.reduce(function (sum, row) { return sum + (row.values[col] || 0); }, 0);
      var details = sourceRows.map(function (row) { return row.values[col] ? row.label + ": " + row.values[col] : ""; }).filter(Boolean);
      if (col === 4) {
        var kimi = data.performance.models.filter(function (m) { return m.id === "kimi-k3"; })[0];
        var interfaceIndex = data.performance.interfaces.indexOf(mode);
        details = details.map(function (s) {
          var label = s.split(":")[0];
          var mazeIndex = data.performance.mazes.findIndex(function (m) { return m.label.indexOf(label + " ") === 0; });
          var result = kimi.cells[mazeIndex][interfaceIndex];
          return s + " events · " + result.steps + " steps / " + result.bfs + " BFS";
        });
      }
      return { label: label, total: total, details: details.join(" · ") };
    }).sort(function (a, b) { return b.total - a.total; });
    var max = Math.max.apply(null, values.map(function (x) { return x.total; }));
    var bars = values.map(function (x) {
      return '<div class="r2-loop-row" title="' + x.label + " · " + x.total + " recurrent events · " + (x.details || "No recurrent events") + '"><span>' + x.label + '</span><div><i style="width:' + (max ? x.total / max * 100 : 0) + '%"></i></div><b>' + x.total + '</b></div>';
    });
    var axis = [0, 1, 2, 3, 4].map(function (i) { return '<i style="left:' + (i * 25) + '%">' + Math.round(max * i / 4) + '</i>'; }).join("");
    return '<div class="r2-loop-chart">' + bars.join("") + '<div class="r2-loop-axis"><span></span><div>' + axis + '</div><span>events</span></div></div>';
  }

  function renderMechanisms(data, modelIndex) {
    var model = data.mechanisms.models[modelIndex];
    var rows = model.mazes.map(function (m) {
      var tiles = m.values.map(function (n, i) {
        var color = n > 0 ? colorMix(n, 50, "#367fb3") : n < 0 ? colorMix(n, 50, "#cf725c") : "#f7f9fc";
        var steps = "";
        if (data.mechanisms.columns[i].id === "switch_gate") {
          var perfModel = data.performance.models.filter(function (p) { return p.id === model.id; })[0];
          var perfMaze = perfModel.cells.filter(function (cs) { return cs[0].mazeLabel.indexOf(m.label + " ") === 0; })[0];
          steps = " · actual episode steps (Coords/ASCII/JSON): " + perfMaze.slice(0, 3).map(function (c) { return c.steps; }).join("/");
        }
        return '<span class="r2-heat-cell" tabindex="0" style="background:' + color + ';color:#273449" title="' + model.label + " · " + m.label + " · " + data.mechanisms.columns[i].label + " · " + (n > 0 ? "+" : "") + n.toFixed(1) + " actions relative to BFS · " + m.solved + '/3 solved' + steps + '">' + (n > 0 ? "+" : "") + n.toFixed(1) + "</span>";
      }).join("");
      return '<div class="r2-heatmap-row"><span class="r2-heat-row-label">' + m.label + "</span>" + tiles + "</div>";
    });
    return '<div class="r2-finding-model-name" style="--model:' + model.color + '">' + model.label + "</div>" + heatmap(data.mechanisms.columns.map(function (c) { return c.label; }), rows) + legend([["#b9d9ef", "More moves than the shortest solution"], ["#f5d5cc", "Fewer moves than the shortest solution"], ["#f8fafc", "No difference"]]);
  }

  function init(data) {
    var tabsEl = document.getElementById("r2-finding-tabs"), title = document.getElementById("r2-finding-title"), copy = document.getElementById("r2-finding-copy"), chart = document.getElementById("r2-finding-chart");
    function select(index) {
      var finding = tabs[index];
      Array.prototype.forEach.call(tabsEl.children, function (b, i) { b.classList.toggle("is-active", i === index); b.setAttribute("aria-selected", i === index); });
      title.textContent = finding.title;
      copy.textContent = finding.copy;
      if (finding.view === "performance") {
        var drawPerformance = function (i) { tabsFor(data.performance.models, i, drawPerformance); chart.innerHTML = renderPerformance(data, i); };
        drawPerformance(0);
      } else if (finding.view === "switch") {
        var modes = ["2D", "3D"];
        var drawSwitch = function (i) { tabsFor(modes.map(function (x) { return { label: x }; }), i, drawSwitch); chart.innerHTML = renderSwitch(data, modes[i]); };
        drawSwitch(0);
      } else if (finding.view === "recurrent") {
        var arms = ["2D", "3D"];
        var drawRecurrent = function (i) { tabsFor(arms.map(function (x) { return { label: x }; }), i, drawRecurrent); chart.innerHTML = renderRecurrent(data, arms[i]); };
        drawRecurrent(0);
      } else {
        var drawMechanisms = function (i) { tabsFor(data.mechanisms.models, i, drawMechanisms); chart.innerHTML = renderMechanisms(data, i); };
        drawMechanisms(0);
      }
    }
    tabs.forEach(function (finding, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "r1-tab" + (i === 0 ? " is-active" : "");
      b.textContent = finding.label;
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0);
      b.addEventListener("click", function () { select(i); });
      tabsEl.appendChild(b);
    });
    select(0);
  }

  // One palette across the page: the brand colours the results cards and the
  // reel use.
  var BRAND = { "Claude Opus 5.5": "#9C4A2F", "GPT-6 Astra": "#10A37F", "Kimi K3": "#1f1f1f" };
  function brand(data) {
    Object.keys(data).forEach(function (k) {
      var models = data[k] && data[k].models;
      if (Array.isArray(models)) models.forEach(function (m) { if (m && BRAND[m.label]) m.color = BRAND[m.label]; });
    });
    return data;
  }
  fetch("static/data/r2_findings.json?v=f8").then(function (r) { return r.json(); }).then(brand).then(init);
})();
