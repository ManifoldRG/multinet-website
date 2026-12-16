/* Marks the section being read in the on-page table of contents.
   The links are plain anchors in index.html and work without this.
   Styles: static/css/mn-toc.css */
(function () {
  "use strict";

  var links = [].slice.call(document.querySelectorAll(".mn-toc a"));
  var entries = links.map(function (a) {
    return { link: a, section: document.getElementById(a.hash.slice(1)) };
  }).filter(function (e) { return e.section; });
  if (!entries.length) return;

  // A clicked entry stays marked until the reader scrolls on. Sections near
  // the end of the page may not be able to reach the top of a tall window,
  // and would otherwise hand the mark to a neighbour.
  var clicked = null;
  var queued = false;

  function current() {
    if (clicked) return clicked;
    var root = document.documentElement;
    if (window.scrollY > 0 && window.scrollY + window.innerHeight >= root.scrollHeight - 2) {
      return entries[entries.length - 1];
    }
    var line = window.innerHeight * 0.3;
    var found = entries[0];
    entries.forEach(function (e) {
      if (e.section.getBoundingClientRect().top <= line) found = e;
    });
    return found;
  }

  function update() {
    queued = false;
    var now = current();
    entries.forEach(function (e) {
      if (e === now) e.link.setAttribute("aria-current", "location");
      else e.link.removeAttribute("aria-current");
    });
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  entries.forEach(function (e) {
    e.link.addEventListener("click", function () { clicked = e; queue(); });
  });
  ["wheel", "touchmove", "keydown", "mousedown"].forEach(function (type) {
    window.addEventListener(type, function () { clicked = null; }, { passive: true });
  });
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  update();
})();
