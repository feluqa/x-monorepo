---
title: "Markdown and diagrams"
description: "Load local Markdown, sanitization, and diagram modules only when a manual needs them."
---

## Local browser modules

Manuals are Markdown files discovered before the development server or
production build starts. The browser loads Marked and DOMPurify from
`src/js/ecmas/` when a Markdown page opens. Mermaid is loaded only when that
page contains a Mermaid code block.

```mermaid
flowchart LR
  Config[JSON configuration] --> Router[Browser router]
  Manuals[Markdown files] --> Discovery[Manual discovery]
  Discovery --> Catalog[Generated catalog]
  Catalog --> Router
```
