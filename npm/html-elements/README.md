# @feluqa/html-elements

Browser-native elements and small DOM helpers for Feluqa applications. The
package has no React or runtime dependencies. Importing the root or helper
entrypoints does not register elements; use `@feluqa/html-elements/register`
or the Vite integration to register `<feluqa-icon>`.

```js
import { registerElements, FeluqaHTML } from '@feluqa/html-elements/register'
registerElements()
FeluqaHTML.start(document)
```

The first runtime slice includes a fallback-capable icon custom element, safe
text localization catalog helpers, native template repetition, and semantic
CSS tokens. The Vite export currently registers the core element and enables Vite's manifest. The
asset scanning and selection pipeline, framework authoring API, and complete
shared component contracts are still in development; this package is not yet a
release candidate.
