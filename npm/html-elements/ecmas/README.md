ECMAScript module libs

ECMAScript module (ESM) builds of three libraries commonly paired together for client-side Markdown rendering. The .mjs extension tells browsers and Node.js to treat the file as a native ES module, so you can import it directly with import inside <script type="module">.


# What each one does

- marked.mjs (Marked): A Markdown parser and compiler that turns Markdown text into HTML. It does not sanitize raw HTML by default, so you usually pair it with a sanitizer.
- dompurify.mjs (DOMPurify): A DOM-based HTML, MathML, and SVG sanitizer designed to strip XSS vectors before injecting markup into the page.
- mermaid.mjs (Mermaid): A diagramming library that renders text definitions (flowcharts, sequence diagrams, Gantt charts) into SVG in the browser. Official ESM builds are typically named mermaid.esm.mjs or mermaid.esm.min.mjs.
