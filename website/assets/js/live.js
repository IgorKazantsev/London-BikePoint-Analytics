(function () {
  var root = document.querySelector(".live");
  if (!root) return;

  var sources = root.querySelectorAll(".src-grid span");
  var stage = root.querySelector(".src-stage");
  var wires = root.querySelector(".converge");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function drawWires() {
    if (!stage || !wires) return;
    var width = stage.clientWidth;
    var height = stage.clientHeight;
    if (!width || !height) return;
    var box = stage.getBoundingClientRect();
    var hubX = width / 2;
    var hubY = height - 2;
    var ns = "http://www.w3.org/2000/svg";
    wires.setAttribute("viewBox", "0 0 " + width + " " + height);
    wires.replaceChildren();
    var maxBottom = 0;
    sources.forEach(function (source) {
      var bottom = source.getBoundingClientRect().bottom;
      if (bottom > maxBottom) maxBottom = bottom;
    });
    var lane = 0;
    sources.forEach(function (source) {
      var rect = source.getBoundingClientRect();
      if (maxBottom - rect.bottom > 8) return;
      var x = rect.left + rect.width / 2 - box.left;
      var y = rect.bottom - box.top;
      var path = "M " + x.toFixed(1) + " " + y.toFixed(1) + " C " + x.toFixed(1) + " " + (y + 22).toFixed(1) + ", " + hubX.toFixed(1) + " " + (hubY - 14).toFixed(1) + ", " + hubX.toFixed(1) + " " + hubY.toFixed(1);
      var line = document.createElementNS(ns, "path");
      line.setAttribute("d", path);
      line.setAttribute("fill", "none");
      line.setAttribute("stroke", "rgba(212,196,164,0.45)");
      line.setAttribute("stroke-width", "1");
      wires.appendChild(line);
      if (reduced) return;
      var dot = document.createElementNS(ns, "circle");
      dot.setAttribute("r", "2.6");
      dot.setAttribute("fill", "#d4c4a4");
      var motion = document.createElementNS(ns, "animateMotion");
      motion.setAttribute("dur", "2.4s");
      motion.setAttribute("repeatCount", "indefinite");
      motion.setAttribute("begin", (lane * 0.28) + "s");
      motion.setAttribute("path", path);
      dot.appendChild(motion);
      wires.appendChild(dot);
      lane += 1;
    });
    var hub = document.createElementNS(ns, "circle");
    hub.setAttribute("cx", hubX);
    hub.setAttribute("cy", hubY);
    hub.setAttribute("r", "3");
    hub.setAttribute("fill", "#d4c4a4");
    wires.appendChild(hub);
  }

  drawWires();
  window.addEventListener("resize", drawWires);
  var step = 0;

  function paint(index) {
    sources.forEach(function (source, i) {
      source.classList.toggle("on", i === index % sources.length);
    });
  }

  paint(0);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  window.setInterval(function () {
    step += 1;
    paint(step);
  }, 2600);
})();
