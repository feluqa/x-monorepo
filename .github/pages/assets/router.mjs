const NAV_ITEMS = [
  ["Documentation", "docs"],
  ["Packages", "packages"],
  ["About", "about"],
  ["Contribute", "contribute"],
  ["Design system", "design-system"],
];

function renderHeader() {
        const links = NAV_ITEMS.map(([label, route]) => `<a href="#${route}" data-route="${route}">${label}</a>`).join("");
        return `<header><nav class="wrap"><a class="logo" href="#home" aria-label="Feluqa home"><img class="l" src="assets/brand/logos/wordmark-color.png" alt="Feluqa"><img class="d" src="assets/brand/logos/wordmark-white.png" alt="Feluqa"></a>${links}<button data-theme-toggle type="button" aria-label="Switch theme">Theme</button></nav></header>`;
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
const siteTitle = document.title;
const siteRoot = new URL("../../", import.meta.url);
const docsRoot = new URL(document.body.dataset.docsRoot, siteRoot);
const guidesRoot = new URL("design-system/guides/", siteRoot);
const contentRoot = new URL("pages/content/", siteRoot);
const segment = /^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9]+)*$/i;

let pending;
let mountedRoute;

async function read(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Page request failed (${response.status}).`);
  return response.text();
}

async function renderMarkdown(target, url, route, signal) {
  const [{ marked }, { default: DOMPurify }, source] = await Promise.all([
    import("./vendor/marked.mjs"),
    import("./vendor/dompurify.mjs"),
    read(url, signal),
  ]);
  target.innerHTML = DOMPurify.sanitize(marked.parse(source), {
    USE_PROFILES: { html: true },
  });

  const headingIDs = new Set();
  for (const heading of target.querySelectorAll("h1, h2, h3, h4, h5, h6")) {
    const slug = heading.textContent.toLowerCase().trim().replace(/[^\p{L}\p{N}_ -]/gu, "").replace(/\s+/g, "-") || "section";
    let id = slug;
    for (let suffix = 1; headingIDs.has(id); suffix++) id = `${slug}-${suffix}`;
    headingIDs.add(id);
    heading.id = route === "design-system" ? `${target.parentElement.id}-${id}` : id;
  }

  for (const element of target.querySelectorAll("[href], [src]")) {
    const attribute = element.hasAttribute("href") ? "href" : "src";
    const value = element.getAttribute(attribute);
    if (value.startsWith("#")) {
      const prefix = route === "design-system" ? `${target.parentElement.id}-` : "";
      element.setAttribute(attribute, `#${route}#${prefix}${value.slice(1)}`);
      continue;
    }
    if (value.startsWith("/")) continue;

    const destination = new URL(value, url);
    if (attribute === "href" && destination.origin === docsRoot.origin &&
        destination.pathname.startsWith(docsRoot.pathname) && destination.pathname.endsWith(".md")) {
      const topic = destination.pathname.slice(docsRoot.pathname.length, -3);
      element.setAttribute(attribute, `#docs/${topic}${destination.hash}`);
    } else if (attribute === "href" && destination.origin === siteRoot.origin &&
        destination.pathname === new URL("index.html", siteRoot).pathname && destination.hash) {
      element.setAttribute(attribute, destination.hash);
    } else {
      element.setAttribute(attribute, destination.href);
    }
  }
}

async function loadDocumentation(view, topic, signal) {
  const links = [...view.querySelectorAll(".side a")];
  const route = topic ? `docs/${topic}` : links[0].hash.slice(1);
  const url = new URL(`${route.slice("docs/".length)}.md`, docsRoot);
  await renderMarkdown(view.querySelector("[data-doc-content]"), url, route, signal);
  for (const link of links) {
    if (link.hash === `#${route}`) link.setAttribute("aria-current", "page");
  }
}

function scrollToSection(anchor) {
  const section = anchor && document.getElementById(anchor);
  if (section) section.scrollIntoView();
  else window.scrollTo(0, 0);
}

async function route() {
  const [path = "", anchor = ""] = location.hash.slice(1).split("#");
  const [page, ...topic] = (path || "home").split("/");
  pending?.abort();
  if (mountedRoute === path) {
    app.removeAttribute("aria-busy");
    scrollToSection(decodeAnchor(anchor));
    return;
  }

  const request = new AbortController();
  pending = request;
  app.setAttribute("aria-busy", "true");
  try {
    if (!segment.test(page) || topic.some(part => !segment.test(part)) || (topic.length && page !== "docs")) {
      throw new Error("Page not found.");
    }
    const file = page === "home" ? "index" : page;
    const template = document.createElement("template");
    template.innerHTML = await read(new URL(`${file}.html`, contentRoot), request.signal);
    const view = template.content.querySelector(".view");
    if (!view) throw new Error("Page not found.");

    if (page === "docs") await loadDocumentation(view, topic.join("/"), request.signal);
    await Promise.all([...view.querySelectorAll("[data-guide]")].map(target =>
      renderMarkdown(target, new URL(`${target.dataset.guide}.md`, guidesRoot), "design-system", request.signal)
    ));
    if (request.signal.aborted) return;

    app.replaceChildren(view);
    view.classList.add("on");
    mountPage(app);
    mountedRoute = path;
    const heading = view.querySelector("h1");
    document.title = page === "home" || !heading ? siteTitle : `${heading.textContent.trim()} | Feluqa`;
    for (const link of document.querySelectorAll("nav [data-route]")) {
      if (link.dataset.route === page) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    scrollToSection(decodeAnchor(anchor));
  } catch (error) {
    if (request.signal.aborted) return;
    mountedRoute = undefined;
    const section = document.createElement("section");
    section.className = "wrap sec";
    const heading = document.createElement("h1");
    heading.textContent = "Page unavailable";
    const detail = document.createElement("p");
    detail.textContent = error.message;
    section.append(heading, detail);
    app.replaceChildren(section);
  } finally {
    if (pending === request) app.removeAttribute("aria-busy");
  }
}

function decodeAnchor(anchor) {
  try {
    return decodeURIComponent(anchor);
  } catch {
    return anchor;
  }
}

document.getElementById("site-header").innerHTML = renderHeader();
document.getElementById("site-footer").outerHTML = renderFooter();
const themeButton = document.querySelector("[data-theme-toggle]");
themeButton.addEventListener("click", theme);
const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
themeButton.textContent = nextTheme === "dark" ? "Dark theme" : "Light theme";
themeButton.setAttribute("aria-label", `Switch to ${nextTheme} theme`);
addEventListener("hashchange", route);
route();
