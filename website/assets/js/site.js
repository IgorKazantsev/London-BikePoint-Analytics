(function () {
  const toggle = document.querySelector("[data-nav-toggle]");
  const links = document.querySelector("[data-nav]");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  const site = window.SITE || {};
  document.querySelectorAll("[data-linkedin]").forEach(function (node) {
    if (site.linkedin) node.setAttribute("href", site.linkedin);
  });
  document.querySelectorAll("[data-github]").forEach(function (node) {
    if (site.github) node.setAttribute("href", site.github);
  });

  const credHost = document.querySelector("[data-credentials]");
  if (credHost && Array.isArray(site.credentials)) {
    site.credentials.forEach(function (item) {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = item.title;
      li.appendChild(title);
      const meta = document.createElement("div");
      meta.textContent = [item.issuer, item.year].filter(Boolean).join(" · ");
      li.appendChild(meta);
      if (item.href) {
        const link = document.createElement("a");
        link.href = item.href;
        link.textContent = "Verify";
        link.rel = "noopener";
        li.appendChild(document.createTextNode(" "));
        li.appendChild(link);
      }
      credHost.appendChild(li);
    });
  }

  const form = document.querySelector("[data-brief]");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const data = new FormData(form);
    const text = [
      "Brief for Igor Kazantsev, data engineering consultant",
      "",
      "Name: " + (data.get("name") || ""),
      "Company: " + (data.get("company") || ""),
      "Email: " + (data.get("email") || ""),
      "",
      "Decision that is stuck:",
      String(data.get("decision") || ""),
      "",
      "Where the data lives today:",
      String(data.get("source") || "")
    ].join("\n");

    const status = document.querySelector("[data-brief-status]");
    const preview = document.querySelector("[data-brief-copy]");
    const email = (site.email || "").trim();

    if (email) {
      window.location.href =
        "mailto:" + email +
        "?subject=" + encodeURIComponent("Data engineering brief") +
        "&body=" + encodeURIComponent(text);
      if (status) status.textContent = "Your mail draft should open now.";
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    if (preview) {
      preview.hidden = false;
      preview.textContent = text;
    }
    if (status) {
      status.textContent = "The brief is copied. Send it in a LinkedIn message — the public mailbox is not connected on this page yet.";
    }
  });
})();
