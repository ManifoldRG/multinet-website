(function () {
  var interfaces = ["COORD", "ASCII", "JSON", "2D", "3D"];
  var models = [
    { name: "GPT-6 Astra", color: "#10A37F", results: [[15, 1.14, 193], [15, 1.12, 119], [15, 1.03, 121], [12, 1.40, 677], [15, 1.10, 377]] },
    { name: "Claude Opus 5.5", color: "#B36D50", results: [[15, 1.09, 1816], [15, 1.08, 1260], [15, 1.06, 1677], [11, 1.60, 3259], [15, 1.44, 5592]] },
    { name: "Kimi K3", color: "#7654EF", results: [[13, 1.19, 9764], [14, 1.09, 10016], [15, 1.09, 8400], [0, null, 12438], [0, null, 12145]] }
  ];
  var squareGrid = function (filled, total, color) {
    return '<span class="r2-squares" style="--square-color:' + color + '" role="img" aria-label="' + filled + ' of ' + total + ' solved">' +
      Array.from({ length: total }, function (_, i) { return '<i' + (i < filled ? ' class="is-filled"' : '') + '></i>'; }).join("") +
    '</span>';
  };
  var header = interfaces.map(function (name, i) {
    var total = models.reduce(function (sum, model) { return sum + model.results[i][0]; }, 0);
    return '<th scope="col" style="--model:#2463a8"><span class="r2-interface">' + name + '</span><span class="r2-total">' + total + ' / 45</span>' + squareGrid(total, 45, "#2463a8") + '</th>';
  }).join("");
  var rows = models.map(function (model) {
    var solved = model.results.reduce(function (sum, result) { return sum + result[0]; }, 0);
    var cells = model.results.map(function (result) {
      var ratio = result[1];
      var tokens = result[2];
      return '<td class="r2-result" style="--model:' + model.color + '">' +
        '<span class="r2-solved">' + result[0] + '<small> / 15</small></span>' +
        '<div class="r2-metric"><span>Efficiency w.r.t. BFS</span><b>' + (ratio ? ratio.toFixed(2) + '×' : '—') + '</b><span class="r2-meter"><i style="width:' + (ratio ? ratio / 1.6 * 100 : 0) + '%"></i></span></div>' +
        '<div class="r2-metric"><span>Tokens / step</span><b>' + tokens.toLocaleString("en-US") + '</b><span class="r2-meter"><i style="width:' + tokens / 12438 * 100 + '%"></i></span></div>' +
      '</td>';
    }).join("");
    return '<tr><th scope="row" class="r2-model" style="--model:' + model.color + '"><span class="r2-model-name"><i></i>' + model.name + '</span><span class="r2-model-total">' + solved + ' / 75</span>' + squareGrid(solved, 75, model.color) + '</th>' + cells + '</tr>';
  }).join("");
  document.getElementById("r2-results-table").innerHTML = '<table class="r2-grid" aria-label="R2 results by model and interface"><thead><tr><th></th>' + header + '</tr></thead><tbody>' + rows + '</tbody></table>';
})();
