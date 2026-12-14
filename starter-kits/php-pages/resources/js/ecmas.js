let markdownModulesPromise;
let mermaidModulePromise;

function loadMarkdownModules() {
  markdownModulesPromise ??= Promise.all([
    import('./ecmas/marked.mjs'),
    import('./ecmas/dompurify.mjs'),
  ]);

  return markdownModulesPromise;
}

// Step 1: parse local Markdown and sanitize its HTML before it reaches the page.
export async function renderMarkdown(source) {
  const [markedModule, purifierModule] = await loadMarkdownModules();
  const rendered = await markedModule.marked.parse(source);
  const template = document.createElement('template');

  template.innerHTML = purifierModule.default.sanitize(rendered, {
    USE_PROFILES: { html: true },
  });
  assignHeadingIds(template.content);
  return template.content;
}

function assignHeadingIds(root) {
  const usedIds = new Set();

  for (const heading of root.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    const baseId = heading.textContent
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
    let id = baseId || 'section';
    let suffix = 2;

    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }

    usedIds.add(id);
    heading.id = id;
  }
}

// Step 2: load Mermaid only when the current page contains a diagram.
export async function renderMermaidDiagrams(root) {
  const codeBlocks = [...root.querySelectorAll('pre > code.language-mermaid')];
  if (codeBlocks.length === 0) return;

  mermaidModulePromise ??= import('./ecmas/mermaid.esm.min.mjs');
  const mermaid = (await mermaidModulePromise).default;
  const diagrams = codeBlocks.map((codeBlock) => {
    const diagram = document.createElement('div');
    diagram.className = 'mermaid';
    diagram.textContent = codeBlock.textContent ?? '';
    codeBlock.parentElement?.replaceWith(diagram);
    return diagram;
  });

  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
  });
  await mermaid.run({ nodes: diagrams });
}
