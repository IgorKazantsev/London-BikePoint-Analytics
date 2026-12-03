(function () {
  function mount(frame, stamp, interactive) {

  const tiles = document.createElement("div");
  tiles.className = "map-tiles";
  const canvas = document.createElement("canvas");
  const tip = document.createElement("div");
  tip.className = "map-tip";
  const credit = document.createElement("p");
  credit.className = "map-credit";
  credit.textContent = "© OpenStreetMap";
  frame.append(tiles, canvas, tip, credit);

  const state = { lat: 51.5072, lon: -0.1276, zoom: 11 };
  let all = [];
  let stations = [];
  let hits = [];
  let dragging = null;
  let sortKey = "bikes";
  let sortDir = 1;

  const bandEl = document.getElementById("filter-band");
  const areaEl = document.getElementById("filter-area");
  const queryEl = document.getElementById("filter-query");
  const countEl = document.getElementById("station-count");
  const table = document.getElementById("station-table");
  const legend = document.getElementById("band-legend");

  function areaOf(station) {
    const cut = station.name.lastIndexOf(",");
    return cut < 0 ? "" : station.name.slice(cut + 1).trim();
  }

  function inBand(bikes, band) {
    if (band === "0") return bikes <= 1;
    if (band === "2") return bikes >= 2 && bikes <= 3;
    if (band === "4") return bikes >= 4 && bikes <= 6;
    if (band === "7") return bikes >= 7;
    return true;
  }

  function visible() {
    const band = bandEl ? bandEl.value : "all";
    const area = areaEl ? areaEl.value : "all";
    const query = queryEl ? queryEl.value.trim().toLowerCase() : "";
    return all.filter(function (station) {
      if (!inBand(station.bikes, band)) return false;
      if (area !== "all" && areaOf(station) !== area) return false;
      if (!query) return true;
      return station.name.toLowerCase().indexOf(query) !== -1;
    });
  }

  function sorted(rows) {
    const copy = rows.slice();
    copy.sort(function (a, b) {
      const av = sortKey === "area" ? areaOf(a) : a[sortKey];
      const bv = sortKey === "area" ? areaOf(b) : b[sortKey];
      if (av < bv) return -sortDir;
      if (av > bv) return sortDir;
      return a.name < b.name ? -1 : 1;
    });
    return copy;
  }

  function renderTable(rows) {
    if (!table) return;
    const body = table.querySelector("tbody");
    body.replaceChildren();
    sorted(rows).forEach(function (station) {
      const row = document.createElement("tr");
      [station.name, areaOf(station), station.bikes, station.empty, station.docks].forEach(function (value) {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      body.appendChild(row);
    });
    table.querySelectorAll("th").forEach(function (th) {
      const key = th.querySelector("button").dataset.sort;
      th.setAttribute("aria-sort", key === sortKey ? (sortDir > 0 ? "ascending" : "descending") : "none");
    });
    if (countEl) {
      countEl.textContent = rows.length === all.length
        ? all.length + " stations"
        : rows.length + " of " + all.length + " stations";
    }
  }

  function paintLegend() {
    if (!legend || !bandEl) return;
    legend.querySelectorAll("button").forEach(function (button) {
      button.setAttribute("aria-pressed", button.dataset.band === bandEl.value ? "true" : "false");
    });
  }

  function apply() {
    stations = visible();
    renderTable(stations);
    paintLegend();
    draw();
  }

  function color(bikes) {
    if (bikes <= 1) return "#d40019";
    if (bikes <= 3) return "#ff7f44";
    if (bikes <= 6) return "#fcc700";
    return "#00682f";
  }

  function project(lat, lon, zoom) {
    const scale = 256 * 2 ** zoom;
    const x = ((lon + 180) / 360) * scale;
    const sin = Math.sin((lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
    return { x: x, y: y };
  }

  function draw() {
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const center = project(state.lat, state.lon, state.zoom);
    const originX = center.x - width / 2;
    const originY = center.y - height / 2;
    const max = 2 ** state.zoom;
    const x0 = Math.floor(originX / 256);
    const y0 = Math.floor(originY / 256);
    const x1 = Math.floor((originX + width) / 256);
    const y1 = Math.floor((originY + height) / 256);

    const needed = new Set();
    for (let tx = x0; tx <= x1; tx += 1) {
      for (let ty = y0; ty <= y1; ty += 1) {
        if (ty < 0 || ty >= max) continue;
        const wrapped = ((tx % max) + max) % max;
        const key = state.zoom + "/" + wrapped + "/" + ty;
        needed.add(key);
        let img = tiles.querySelector('[data-key="' + key + '"]');
        if (!img) {
          img = document.createElement("img");
          img.dataset.key = key;
          img.alt = "";
          img.src = "https://tile.openstreetmap.org/" + key + ".png";
          tiles.appendChild(img);
        }
        img.style.left = (tx * 256 - originX) + "px";
        img.style.top = (ty * 256 - originY) + "px";
      }
    }
    Array.from(tiles.children).forEach(function (img) {
      if (!needed.has(img.dataset.key)) img.remove();
    });

    hits = [];
    stations.forEach(function (station) {
      const point = project(station.lat, station.lon, state.zoom);
      const x = point.x - originX;
      const y = point.y - originY;
      const radius = 3.2 + Math.min(station.bikes, 36) / 7;
      if (x < -20 || y < -20 || x > width + 20 || y > height + 20) return;
      ctx.beginPath();
      ctx.fillStyle = color(station.bikes);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      hits.push({ x: x, y: y, r: radius + 3, station: station });
    });
  }

  function showTip(event, station) {
    tip.style.display = "block";
    tip.replaceChildren();
    const name = document.createElement("strong");
    name.textContent = station.name;
    tip.append(name, document.createElement("br"));
    tip.append(document.createTextNode(station.bikes + " bikes · " + station.empty + " empty docks"));
    const bounds = frame.getBoundingClientRect();
    tip.style.left = Math.min(event.clientX - bounds.left + 12, frame.clientWidth - 180) + "px";
    tip.style.top = Math.max(8, event.clientY - bounds.top - 48) + "px";
  }

  if (interactive) frame.addEventListener("pointerdown", function (event) {
    dragging = { x: event.clientX, y: event.clientY, lat: state.lat, lon: state.lon };
    frame.setPointerCapture(event.pointerId);
  });

  if (interactive) frame.addEventListener("pointermove", function (event) {
    if (dragging) {
      const scale = 256 * 2 ** state.zoom;
      const dx = event.clientX - dragging.x;
      const dy = event.clientY - dragging.y;
      state.lon = dragging.lon - (dx / scale) * 360;
      const start = project(dragging.lat, dragging.lon, state.zoom);
      const nextY = start.y - dy;
      const merc = Math.PI * (1 - (2 * nextY) / scale);
      state.lat = Math.max(-85, Math.min(85, (180 / Math.PI) * Math.atan(Math.sinh(merc))));
      draw();
      tip.style.display = "none";
      return;
    }
    const bounds = frame.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const found = hits.find(function (hit) {
      const dx = hit.x - x;
      const dy = hit.y - y;
      return dx * dx + dy * dy <= hit.r * hit.r;
    });
    if (found) showTip(event, found.station);
    else tip.style.display = "none";
  });

  if (interactive) frame.addEventListener("pointerup", function () { dragging = null; });
  if (interactive) frame.addEventListener("pointerleave", function () {
    if (!dragging) tip.style.display = "none";
  });

  if (interactive) frame.addEventListener("wheel", function (event) {
    event.preventDefault();
    const next = state.zoom + (event.deltaY < 0 ? 1 : -1);
    state.zoom = Math.max(10, Math.min(14, next));
    draw();
  }, { passive: false });

  window.addEventListener("resize", draw);

  if (bandEl) bandEl.addEventListener("change", apply);
  if (areaEl) areaEl.addEventListener("change", apply);
  if (queryEl) queryEl.addEventListener("input", apply);
  if (legend) legend.addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button || !bandEl) return;
    bandEl.value = button.dataset.band;
    apply();
  });
  if (table) table.querySelector("thead").addEventListener("click", function (event) {
    const button = event.target.closest("button");
    if (!button) return;
    const key = button.dataset.sort;
    sortDir = sortKey === key ? -sortDir : (key === "name" || key === "area" ? 1 : -1);
    sortKey = key;
    renderTable(stations);
  });

  fetch("/assets/data/bikepoints.json")
    .then(function (response) { return response.json(); })
    .then(function (payload) {
      all = payload.stations || [];
      if (areaEl) {
        const areas = Array.from(new Set(all.map(areaOf).filter(Boolean))).sort(function (a, b) {
          return a.localeCompare(b);
        });
        areas.forEach(function (area) {
          const option = document.createElement("option");
          option.value = area;
          option.textContent = area;
          areaEl.appendChild(option);
        });
      }
      if (stamp) {
        stamp.textContent = payload.count + " stations from the TfL BikePoint API at " + payload.fetchedAt + ".";
      }
      apply();
    })
    .catch(function () {
      if (stamp) stamp.textContent = "The station snapshot could not be loaded.";
    });
  }

  const full = document.getElementById("availability-map");
  if (full) mount(full, document.getElementById("snapshot-stamp"), true);
})();
