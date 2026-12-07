(function () {
  var interfaces = ["Coords", "ASCII", "JSON", "2D", "3D"];
  var colors = ["#7b6bb5", "#e0a100", "#d46a9a", "#4d8f6e"];
  var models = { "Claude Opus 5.5": "#9C4A2F", "GPT-6 Astra": "#10A37F", "Kimi K3": "#6950EF" };
  var root = document.getElementById("r2-progress-grid");
  var progressColor = function (value) {
    var a = value < 0.5 ? [232, 241, 251] : [91, 147, 224];
    var b = value < 0.5 ? [91, 147, 224] : [13, 54, 107];
    var t = value < 0.5 ? value * 2 : (value - 0.5) * 2;
    return "rgb(" + a.map(function (channel, i) { return Math.round(channel + (b[i] - channel) * t); }).join(",") + ")";
  };

  function renderGrid(data, iface) {
    var rows = data.models.map(function (model, mi) {
      var cells = data.mazes.map(function (maze, i) {
        var result = data.interfaces[iface][mi][i];
        return '<span class="r1-eg__cell' + (result.solved ? ' is-solved' : '') + '" style="--f:' + progressColor(result.progress) + '" title="' + result.steps + ' steps">' +
          (result.solved ? '&#9733;' : '') + '</span>';
      }).join("");
      return '<span class="r1-eg__label" style="color:' + models[model] + '">' + model + '</span><div class="r1-eg__row">' + cells + '</div>';
    }).join("");
    var mechanisms = data.mazes.map(function (maze) {
      var label = maze.label.replace(/ \((\d+)\)/, " [$1]").replace(/\+/g, "+<wbr>");
      return '<span class="r1-eg__seg r2-mechanism-cell" style="--f:' + colors[maze.mechanisms - 1] + '">' + label + '</span>';
    }).join("");
    document.getElementById("r2-progress-panel").innerHTML = '<div class="r1-eg">' + rows +
      '<span class="r1-eg__label r1-eg__label--strip">Mechanisms · BFS</span><div class="r1-eg__strip r2-mechanisms">' + mechanisms + '</div></div>';
  }

  function render(data) {
    var tabs = interfaces.map(function (iface, i) {
      return '<button type="button" class="r2-tab" role="tab" id="r2-tab-' + i + '" aria-controls="r2-progress-panel" aria-selected="' + (i === 0) + '">' + iface + '</button>';
    }).join("");
    var legend = '<div class="r1-eg__key"><span class="r1-eg__kgroup"><span>Progress</span><span>0%</span><i class="r2-progress-scale"></i><span>100%</span><span class="r1-eg__k"><i class="r1-eg__kstar">&#9733;</i> solved</span></span>' +
      '<span class="r1-eg__kgroup"><span>Additional mechanism types</span>' + colors.map(function (color, i) {
        return '<span class="r1-eg__k"><i class="r2-mechanism-swatch" style="--f:' + color + '"></i>' + (i + 1) + '</span>';
      }).join("") + '</span></div>';
    var footer = '<p class="r2-progress-footer">All mazes include key-door (KD) and switch-gate (SG) mechanisms.</p>';
    root.innerHTML = '<div class="r2-tabs" role="tablist" aria-label="Observation interface">' + tabs + '</div>' +
      '<div id="r2-progress-panel" class="r2-progress-panel" role="tabpanel" aria-labelledby="r2-tab-0"></div>' + legend + footer;
    var buttons = root.querySelectorAll(".r2-tab");
    buttons.forEach(function (button, i) {
      button.addEventListener("click", function () {
        buttons.forEach(function (tab, index) {
          tab.setAttribute("aria-selected", index === i);
        });
        document.getElementById("r2-progress-panel").setAttribute("aria-labelledby", button.id);
        renderGrid(data, interfaces[i]);
      });
    });
    renderGrid(data, interfaces[0]);
  }

  fetch("static/data/v2_r2_progress.json?v=r3").then(function (response) { return response.json(); }).then(render);
})();
