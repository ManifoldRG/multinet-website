(function () {
  "use strict";

  var script = document.currentScript;
  var ROOT = script.src.replace(/static\/js\/v2_r2_reel\.js.*$/, "");
  var MODELS = [
    { id: "claude-opus-5-5", name: "Claude Opus 5.5", brand: "#9C4A2F", logo: "claude.svg" },
    { id: "gpt-6-astra", name: "GPT-6 Astra", brand: "#10a37f", logo: "openai.svg" },
    { id: "kimi-k3", name: "Kimi K3", brand: "#1f1f1f", logo: "kimi.svg" }
  ];
  var REPS = ["coords", "ascii", "json", "2d", "3d"];
  var LABELS = { coords: "Coords", ascii: "ASCII", json: "JSON", "2d": "2D", "3d": "3D" };
  var files = {
    "claude-opus-5-5": ["claude-opus-5-5-coords.gif", "claude-opus-5-5-ascii.gif", "claude-opus-5-5-json.gif", "claude-opus-5-5-2d.gif", "claude-opus-5-5-3d.gif"],
    "gpt-6-astra": ["gpt-6-astra-coords.gif", "gpt-6-astra-ascii.gif", "gpt-6-astra-json.gif", "gpt-6-astra-2d.gif", "gpt-6-astra-3d.gif"],
    "kimi-k3": ["kimi-k3-coords.gif", "kimi-k3-ascii.gif", "kimi-k3-json.gif", "kimi-k3-2d.gif", "kimi-k3-3d.gif"]
  };

  function init() {
    var models = document.getElementById("r2-reel-models");
    var reps = document.getElementById("r2-reel-representations");
    var gif = document.getElementById("r2-reel-gif");
    if (!models || !reps || !gif) return;

    var modelButtons = MODELS.map(function (model) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "r1-reel-model";
      button.style.setProperty("--brand", model.brand);
      button.style.setProperty("--logo", 'url("' + ROOT + "static/images/logos/" + model.logo + '")');
      button.innerHTML = '<span class="r1-logo" aria-hidden="true"></span><span></span>';
      button.lastChild.textContent = model.name;
      button.addEventListener("click", function () { selectModel(model.id); });
      models.appendChild(button);
      return button;
    });

    var repButtons = REPS.map(function (rep) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "r1-reel-clip";
      button.textContent = LABELS[rep];
      button.addEventListener("click", function () { selectRep(rep); });
      reps.appendChild(button);
      return button;
    });

    var modelIndex = 0;
    var repIndex = 0;
    function selectModel(id) {
      modelIndex = MODELS.findIndex(function (model) { return model.id === id; });
      modelButtons.forEach(function (button, i) { button.classList.toggle("active", i === modelIndex); });
      reps.style.setProperty("--brand", MODELS[modelIndex].brand);
      show();
    }
    function selectRep(rep) {
      repIndex = REPS.indexOf(rep);
      repButtons.forEach(function (button, i) { button.classList.toggle("active", i === repIndex); });
      show();
    }
    function show() {
      var model = MODELS[modelIndex];
      gif.src = ROOT + "static/videos/r2_reels/" + files[model.id][repIndex];
      gif.alt = model.name + " " + LABELS[REPS[repIndex]] + " observation beside its 2D top-down maze replay";
    }

    selectModel(MODELS[0].id);
    selectRep(REPS[0]);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
