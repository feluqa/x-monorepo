const NAV_ITEMS = [
  ["Documentation", "docs"],
  ["Packages", "packages"],
  ["About", "about"],
  ["Contribute", "contribute"],
  ["Design system", "design-system"],
];

function renderHeader() {
        const links = NAV_ITEMS.map(([label, route]) => `<a href="${route}/" data-route="${route}">${label}</a>`).join("");
        return `<header><nav class="wrap"><a class="logo" href="./" aria-label="Feluqa home"><img class="l" src="assets/brand/logos/wordmark-color.png" alt="Feluqa"><img class="d" src="assets/brand/logos/wordmark-white.png" alt="Feluqa"></a>${links}<button data-theme-toggle type="button" aria-label="Switch theme">Theme</button></nav></header>`;
      }
      function renderFooter() {
        return `<footer id="site-footer"><div class="wrap site-footer-inner"><p>© 2026 Feluqa · <a href="https://numerimondes.com">Numerimondes</a></p><a href="https://github.com/feluqa/framework">GitHub repository</a></div></footer>`;
      }

function mountPage(root) {
  for (const button of root.querySelectorAll("[data-tab]")) {
    button.addEventListener("click", () => {
      for (const item of button.parentElement.querySelectorAll("[data-tab]")) {
        item.setAttribute("aria-selected", String(item === button));
      }
      root.querySelectorAll(".tp").forEach((panel, index) => {
        panel.hidden = index !== Number(button.dataset.tab);
      });
    });
  }
        const input = root.querySelector("[data-package-search] input");
        if (input) {
          const cards = [...root.querySelectorAll("[data-package-card]")];
          const status = root.querySelector(".package-filter-status");
          const count = root.querySelector("[data-package-count]");
          const empty = root.querySelector("[data-package-empty]");
          let layer = "all";
          const apply = () => {
            const query = input.value.trim().toLocaleLowerCase();
            let visible = 0;
            for (const card of cards) {
              const shown =
                (layer === "all" || card.dataset.packageLayer === layer) &&
                (!query || card.dataset.searchText.includes(query));
              card.closest("li").hidden = !shown;
              if (shown) visible++;
            }
            status.textContent = `Showing ${visible} package${visible === 1 ? "" : "s"}`;
            count.textContent =
              query || layer !== "all"
                ? `${visible} package${visible === 1 ? " found" : "s found"}`
                : `${cards.length} packages`;
            empty.hidden = visible !== 0;
          };
          input.addEventListener("input", apply);
          root.querySelectorAll("[data-layer-filter]").forEach((button) =>
            button.addEventListener("click", () => {
              layer = button.dataset.layerFilter;
              root.querySelectorAll("[data-layer-filter]").forEach((item) => {
                item.classList.toggle("is-active", item === button);
                item.setAttribute("aria-pressed", String(item === button));
              });
              apply();
            }),
          );
        }
        root.querySelectorAll(".design-system-view .example-form").forEach((form) => {
          const status = form.querySelector('[role="status"]');
          form.addEventListener("submit", (event) => {
            event.preventDefault();
            status.textContent = "Example complete. The preview stores no data.";
          });
          form.addEventListener("input", () => {
            status.textContent = "";
          });
        });
      }
      function theme() {
        const root = document.documentElement;
        root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
        try {
          localStorage.theme = root.dataset.theme;
        } catch (_) {}
        const button = document.querySelector("[data-theme-toggle]");
        const next = root.dataset.theme === "dark" ? "light" : "dark";
        button.textContent = next === "dark" ? "Dark theme" : "Light theme";
        button.setAttribute("aria-label", `Switch to ${next} theme`);
      }

const app = document.getElementById("app");
const base = new URL(document.baseURI);

async function read(url, markdown = false) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not load ${url.pathname} (HTTP ${response.status}).`);
  if (markdown && response.headers.get("content-type")?.includes("text/html")) {
    throw new Error(`Expected Markdown at ${url.pathname}, but the server returned HTML.`);
  }
  const text = await response.text();
  if (!text.trim()) throw new Error(`No content at ${url.pathname}.`);
  return text;
}

async function renderMarkdown(target, url, links = []) {
  const [{ marked }, { default: DOMPurify }, source] = await Promise.all([
    import("./vendor/marked.mjs"),
    import("./vendor/dompurify.mjs"),
    read(url, true),
  ]);
  target.innerHTML = DOMPurify.sanitize(marked.parse(source), {
    USE_PROFILES: { html: true },
  });
  if (!target.textContent.trim()) throw new Error(`No readable Markdown at ${url.pathname}.`);

  const guide = target.dataset.guide;
  const headingIDs = new Set();
  for (const heading of target.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const slug = heading.textContent.toLowerCase().trim().replace(/[^\p{L}\p{N}_ -]/gu, "").replace(/\s+/g, "-") || "section";
    const prefix = guide ? `${guide}-` : "";
    let id = prefix + slug;
    for (let suffix = 1; headingIDs.has(id); suffix++) id = `${prefix}${slug}-${suffix}`;
    headingIDs.add(id);
    heading.id = id;
  }

  for (const element of target.querySelectorAll("[href], [src]")) {
    const attribute = element.hasAttribute("href") ? "href" : "src";
    const value = element.getAttribute(attribute);
    if (value.startsWith("#")) {
      const fragment = guide ? `#${guide}-${value.slice(1)}` : value;
      element.setAttribute(attribute, new URL(fragment, location.href).href);
      continue;
    }
    if (value.startsWith("/")) continue;

    let destination;
    try {
      destination = new URL(value, url);
    } catch {
      continue;
    }
    if (attribute === "href") {
      const article = links.find(link => new URL(`pages/content/manual/${link.dataset.source}`, base).href === destination.href.split("#")[0]);
      if (article) destination = new URL(article.getAttribute("href") + destination.hash, base);
      if (destination.origin === base.origin && destination.pathname === new URL("index.html", base).pathname &&
          destination.hash.startsWith("#design-system")) {
        destination = new URL(`design-system/${destination.hash.slice("#design-system".length)}`, base);
      }
    }
    element.setAttribute(attribute, destination.href);
  }
}

let navigation = 0;

async function loadPage() {
  const request = ++navigation;
  const path = location.pathname.slice(base.pathname.length).replace(/^\/+|\/+$/g, "");
  const [section, topic, extra] = path === "index.html" ? [] : path.split("/");
  const page = section || "index";
  app.setAttribute("aria-busy", "true");
  try {
    if (extra || (topic && page !== "docs") || !/^[a-z-]+$/.test(page)) {
      throw new Error("Page not found.");
    }
    const template = document.createElement("template");
    template.innerHTML = await read(new URL(`pages/content/${page}.html`, base));
    const view = template.content.querySelector(".view");
    if (!view) throw new Error("The page fragment is missing.");

    if (page === "docs") {
      const links = [...view.querySelectorAll("[data-source]")];
      const selected = topic ? links.find(link => link.getAttribute("href") === `docs/${topic}/`) : links[0];
      if (!selected) throw new Error("The selected article is missing.");
      const url = new URL(`pages/content/manual/${selected.dataset.source}`, base);
      await renderMarkdown(view.querySelector("[data-doc-content]"), url, links);
      selected.setAttribute("aria-current", "page");
    }

    await Promise.all([...view.querySelectorAll("[data-guide]")].map(target =>
      renderMarkdown(target, new URL(`design-system/guides/${target.dataset.guide}.md`, base))
    ));
    if (request !== navigation) return;
    app.replaceChildren(view);
    view.classList.add("on");
    mountPage(app);

    const heading = view.querySelector("h1");
    if (page !== "index" && heading) document.title = `${heading.textContent.trim()} | Feluqa`;
    document.querySelector("nav [aria-current]")?.removeAttribute("aria-current");
    for (const link of document.querySelectorAll("nav [data-route]")) {
      if (link.dataset.route === page) link.setAttribute("aria-current", "page");
    }
    const anchor = location.hash.slice(1);
    if (anchor) document.getElementById(anchor)?.scrollIntoView();
    else window.scrollTo(0, 0);
  } catch (error) {
    if (request !== navigation) return;
    const section = document.createElement("section");
    section.className = "wrap sec";
    const heading = document.createElement("h1");
    heading.textContent = "Page unavailable";
    const detail = document.createElement("p");
    detail.textContent = error.message;
    section.append(heading, detail);
    app.replaceChildren(section);
  } finally {
    if (request === navigation) app.removeAttribute("aria-busy");
  }
}

document.getElementById("site-header").innerHTML = renderHeader();
document.getElementById("site-footer").outerHTML = renderFooter();
const themeButton = document.querySelector("[data-theme-toggle]");
themeButton.addEventListener("click", theme);
const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
themeButton.textContent = nextTheme === "dark" ? "Dark theme" : "Light theme";
themeButton.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
document.addEventListener("click", event => {
  const link = event.target.closest("a[href]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
  const next = new URL(link.href);
  if (next.origin !== base.origin || !next.pathname.startsWith(base.pathname)) return;
  const path = next.pathname.slice(base.pathname.length);
  if (!/^(?:(?:docs(?:\/[a-z-]+)?|about|packages|contribute|design-system)\/)?$/.test(path)) return;
  if (next.pathname === location.pathname && next.search === location.search) return;
  event.preventDefault();
  history.pushState(null, "", next);
  loadPage();
});
addEventListener("popstate", loadPage);
loadPage();
