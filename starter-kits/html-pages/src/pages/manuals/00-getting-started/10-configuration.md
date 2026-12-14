---
title: "Configuration"
description: "Keep site identity and navigation data outside the JavaScript modules."
---

## Configuration by concern

`config/identity.json` describes the application. `config/navigation.json`
contains the header links. `config/router.json` chooses the routing mode and
maps static pages. `config/manuals.json` controls manual discovery and route
generation. `config/theme.json` sets the initial theme behavior and labels.

The app reads these files from `src/main.js`; the router and theme modules
receive their configuration as values. Changing labels or route entries does
not require editing navigation logic.
