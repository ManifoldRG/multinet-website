/* ============================================================
   MultiNet 2.0 Preview - hero replay reel

   Same controls as the early preview's reel: pick a model, then
   pick what it saw. Clips are MP4s rendered in the early
   preview's reel style (static/videos/r2_reels/<model>-<rep>.mp4,
   with a <model>-<rep>.jpg poster).
   ============================================================ */
(function () {
  "use strict";

  var script = document.currentScript;
  // Bump when the clips are re-rendered, so browsers don't keep the old ones.
  var CLIPS_VERSION = "t1";
  var ROOT = script.src.replace(/static\/js\/v2_r2_reel\.js.*$/, "");
  var MODELS = [
    { id: "gpt-6-astra", name: "GPT-6 Astra", brand: "#10A37F", logo: "openai.svg" },
    { id: "claude-opus-5-5", name: "Claude Opus 5.5", brand: "#9C4A2F", logo: "claude.svg" },
    { id: "kimi-k3", name: "Kimi K3", brand: "#1f1f1f", logo: "kimi.svg" }
  ];
  var REPS = [
    { id: "coords", label: "Coordinates" },
    { id: "ascii", label: "ASCII" },
    { id: "json", label: "JSON" },
    { id: "2d", label: "2D image" },
    { id: "3d", label: "3D view + map" }
  ];
  var DEFAULT_REP = "2d";

  function init() {
    var models = document.getElementById("r2-reel-models");
    var reps = document.getElementById("r2-reel-representations");
    var video = document.getElementById("r2-reel-video");
    if (!models || !reps || !video) return;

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
      button.textContent = rep.label;
      button.addEventListener("click", function () { selectRep(rep.id); });
      reps.appendChild(button);
      return button;
    });

    var modelIndex = 0;
    var repIndex = 0;
    function selectModel(id) {
      modelIndex = MODELS.findIndex(function (m) { return m.id === id; });
      modelButtons.forEach(function (b, i) { b.classList.toggle("active", i === modelIndex); });
      reps.style.setProperty("--brand", MODELS[modelIndex].brand);
      show();
    }
    function selectRep(id) {
      repIndex = REPS.findIndex(function (r) { return r.id === id; });
      repButtons.forEach(function (b, i) { b.classList.toggle("active", i === repIndex); });
      show();
    }
    function show() {
      var model = MODELS[modelIndex];
      var rep = REPS[repIndex];
      var base = ROOT + "static/videos/r2_reels/" + model.id + "-" + rep.id;
      video.poster = base + ".jpg?v=" + CLIPS_VERSION;
      video.src = base + ".mp4?v=" + CLIPS_VERSION;
      video.setAttribute("aria-label", model.name + " playing a maze from the " + rep.label + " representation");
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }

    modelIndex = 0;
    repIndex = REPS.findIndex(function (r) { return r.id === DEFAULT_REP; });
    modelButtons[0].classList.add("active");
    repButtons[repIndex].classList.add("active");
    reps.style.setProperty("--brand", MODELS[0].brand);
    show();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
