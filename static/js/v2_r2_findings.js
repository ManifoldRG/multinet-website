(function () {
  "use strict";

  var tabs = [
    { label: "Execution efficiency",
      title: "Mazes in the image representations took more actions to solve than in the text representations",
      copy: "When they solve a maze from text, all three models average within 20% of the shortest solution. " +
            "From 2D images, Claude Opus 5.5 averages 1.60× and GPT-6 Astra 1.40×. Both solve every maze in 3D, " +
            "but Opus 5.5 averages 1.44× to Astra's 1.10×.",
      caption: "Each cell is one episode: the actions taken divided by the actions in the shortest solution. " +
               "Gray cells are unsolved episodes, labeled by how they ended. P portals, D death, R rotating, " +
               "F frozen. The number is the shortest solution. Averages in the text are total " +
               "actions divided by total shortest-solution actions.",
      view: "performance" },
    { label: "Switch activation",
      title: "In the image representations, Claude Opus 5.5 often reaches the switch without toggling it",
      copy: "A gate opens only when the model stands on its switch and toggles it. GPT-6 Astra does this within " +
            "two actions of reaching the switch. In 3D, Claude Opus 5.5 takes at least 21. In the four mazes it " +
            "fails in 2D, it reaches the switch and never toggles it.",
      caption: "Each point is one episode, placed by the number of actions between first standing on the " +
               "switch and toggling it.",
      view: "switch" },
    { label: "Kimi K3 in image representations",
      title: "Kimi K3 solves almost every maze in the text representations and none in the image representations",
      copy: "In 2D, Kimi K3 opens the red door in five mazes but walks into walls 178 times. In 3D, it never " +
            "picks up a key and goes back and forth along the same corridors.",
      caption: "Totals over Kimi K3's 15 unsuccessful episodes in each representation. Categories overlap.",
      view: "recurrent" },
    { label: "Test time compute",
      title: "Spending more output tokens does not lead to more solves",
      copy: "GPT-6 Astra uses the fewest output tokens in every representation and solves at least as many mazes " +
            "as the others. In 3D, Astra and Claude Opus 5.5 both solve all 15, but Opus 5.5 uses about 21 times " +
            "as many tokens.",
      caption: "Median output tokens per turn, on a log scale.",
      view: "tokens" }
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
        var outcome = c.end === "truncated" ? "action cap" : c.end;
        var value = c.success ? c.ratio.toFixed(2) + "×" : outcome;
        return '<span class="r2-heat-cell" tabindex="0" style="background:' + color + ';color:' + (bucket === 3 && c.success ? "white" : "#273449") + '" title="' + c.mazeLabel + " · " + headers[data.performance.interfaces.indexOf(c.interface)] + " · " + c.steps + " actions · shortest solution " + c.bfs + " · " + outcome + '">' + value + "</span>";
      }).join("");
      return '<div class="r2-heatmap-row"><span class="r2-heat-row-label">' + cells[0].mazeLabel + "</span>" + tiles + "</div>";
    });
    return '<div class="r2-finding-model-name" style="--model:' + model.color + '">' + model.label + "</div>" + heatmap(headers, rows) + legend([[colors[0], "≤1.2× shortest"], [colors[1], "1.2–1.5×"], [colors[2], "1.5–2×"], [colors[3], ">2×"], ["#e8ebef", "Unsolved"]]);
  }

  function renderSwitch(data, mode) {
    var maps = data.switch[mode], ids = ["gpt-6-astra", "claude-opus-5-5", "kimi-k3"], names = ["GPT-6 Astra", "Claude Opus 5.5", "Kimi K3"], colors = names.map(function (n) { return BRAND[n]; });
    var ticks = [0, 5, 10, 15, 20, 25, 30];
    var axis = '<div class="r2-delay-axis"><span>Actions before gate activation</span><div class="r2-delay-ruler">' + ticks.map(function (n) { return '<i style="left:' + (n / 30 * 74) + '%">' + n + '</i>'; }).join("") + '<i class="r2-delay-overflow" style="left:79%">&gt;30</i></div></div>';
    var rows = ids.map(function (id, i) {
      var points = maps[id].map(function (v, j) {
        var maze = data.performance.mazes[j].label;
        var at = typeof v === "number" ? (v <= 30 ? v / 30 * 74 : 79) : v === "fail" ? 88 : 97;
        var marker = typeof v === "number" ? "●" : v === "fail" ? "○" : "×";
        var detail = typeof v === "number" ? v + " actions to activate" : v === "fail" ? "reached switch, no activation" : "switch not reached";
        var result = data.performance.models.filter(function (m) { return m.id === id; })[0].cells[j].filter(function (c) { return c.interface === mode; })[0];
        return '<span class="r2-delay-dot" tabindex="0" style="left:' + at + '%;top:' + (3 + j * 8) + 'px;--dot:' + colors[i] + '" title="' + names[i] + ' · ' + maze + ' · ' + detail + ' · ' + result.steps + ' episode actions · shortest solution ' + result.bfs + '">' + marker + '</span>';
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
          return s + " events · " + result.steps + " actions, shortest solution " + result.bfs;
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
          steps = " · actual episode actions (Coords/ASCII/JSON): " + perfMaze.slice(0, 3).map(function (c) { return c.steps; }).join("/");
        }
        return '<span class="r2-heat-cell" tabindex="0" style="background:' + color + ';color:#273449" title="' + model.label + " · " + m.label + " · " + data.mechanisms.columns[i].label + " · " + (n > 0 ? "+" : "") + n.toFixed(1) + " actions relative to the shortest solution · " + m.solved + '/3 solved' + steps + '">' + (n > 0 ? "+" : "") + n.toFixed(1) + "</span>";
      }).join("");
      return '<div class="r2-heatmap-row"><span class="r2-heat-row-label">' + m.label + "</span>" + tiles + "</div>";
    });
    return '<div class="r2-finding-model-name" style="--model:' + model.color + '">' + model.label + "</div>" + heatmap(data.mechanisms.columns.map(function (c) { return c.label; }), rows) + legend([["#b9d9ef", "More actions than the shortest solution"], ["#f5d5cc", "Fewer actions than the shortest solution"], ["#f8fafc", "No difference"]]);
  }

  function renderTokens(data, arm) {
    var series = data.tokens.interfaces[arm];
    var W = 900, H = 340, L = 64, R = 16, T = 14, B = 44;
    var maxT = Math.max.apply(null, series.map(function (x) { return x.median.length; }));
    var all = [].concat.apply([], series.map(function (x) { return x.median; })).filter(function (v) { return v > 0; });
    var lo = Math.floor(Math.log10(Math.min.apply(null, all))), hi = Math.ceil(Math.log10(Math.max.apply(null, all)));
    var x = function (t) { return L + (t - 1) / Math.max(1, maxT - 1) * (W - L - R); };
    var y = function (v) { return T + (hi - Math.log10(Math.max(v, 1))) / (hi - lo) * (H - T - B); };
    var grid = "";
    for (var e = lo; e <= hi; e++) {
      var v = Math.pow(10, e), label = v >= 1000 ? (v / 1000) + "k" : String(v);
      grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="rgba(0,0,0,0.07)"/>' +
              '<text x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + label + "</text>";
    }
    var step = maxT > 150 ? 50 : 25;
    for (var t = step; t <= maxT; t += step) grid += '<text x="' + x(t) + '" y="' + (H - B + 18) + '" text-anchor="middle">' + t + "</text>";
    grid += '<text x="' + ((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Turn within the episode</text>' +
            '<text transform="translate(14,' + ((T + H - B) / 2) + ') rotate(-90)" text-anchor="middle">Median output tokens</text>';
    var lines = series.map(function (sr) {
      var c = BRAND[sr.model] || "#666";
      var d = sr.median.map(function (v, i) { return (i ? "L" : "M") + x(i + 1).toFixed(1) + " " + y(v).toFixed(1); }).join("");
      return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="2.2" stroke-linejoin="round"><title>' + sr.model + "</title></path>";
    }).join("");
    var key = '<div class="r2-finding-legend">' + series.map(function (sr) {
      return '<span><i class="r2-finding-swatch" style="background:' + (BRAND[sr.model] || "#666") + '"></i>' + sr.model +
             " · " + sr.totalM.toFixed(2) + "M tokens · " + sr.solved + "/15 solved</span>";
    }).join("") + "</div>";
    return '<svg class="r2-token-chart" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Median output tokens per turn">' + grid + lines + "</svg>" + key;
  }

  function init(data) {
    var tabsEl = document.getElementById("r2-finding-tabs"), title = document.getElementById("r2-finding-title"), copy = document.getElementById("r2-finding-copy"), chart = document.getElementById("r2-finding-chart"), caption = document.getElementById("r2-finding-caption");
    function select(index) {
      var finding = tabs[index];
      Array.prototype.forEach.call(tabsEl.children, function (b, i) { b.classList.toggle("is-active", i === index); b.setAttribute("aria-selected", i === index); });
      title.textContent = finding.title;
      copy.textContent = finding.copy;
      if (caption) caption.textContent = finding.caption || "";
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
      } else if (finding.view === "tokens") {
        var arms3 = ["Coords", "ASCII", "JSON", "2D", "3D"], names3 = ["Coordinates", "ASCII", "JSON", "2D image", "3D view + map"];
        var drawTokens = function (i) { tabsFor(names3.map(function (x) { return { label: x }; }), i, drawTokens); chart.innerHTML = renderTokens(data, arms3[i]); };
        drawTokens(4);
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

  // One palette across the page: the brand colors the results cards and the
  // reel use.
  var BRAND = { "Claude Opus 5.5": "#9C4A2F", "GPT-6 Astra": "#10A37F", "Kimi K3": "#1f1f1f" };
  function brand(data) {
    Object.keys(data).forEach(function (k) {
      var models = data[k] && data[k].models;
      if (Array.isArray(models)) models.forEach(function (m) { if (m && BRAND[m.label]) m.color = BRAND[m.label]; });
    });
    return data;
  }
  fetch("static/data/r2_findings.json?v=f9").then(function (r) { return r.json(); }).then(brand).then(init);
})();
