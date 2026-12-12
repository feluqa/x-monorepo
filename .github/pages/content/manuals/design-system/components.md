---
title: "Components and accessibility"
description: "Use these patterns when building product UI. Existing application components"
---
Use these patterns when building product UI. Existing application components
remain responsible for behavior and use their local theme integration.

| Component | Guidance |
| --- | --- |
| Button | Put one primary action in each action group. Label it with a clear verb. Keep the label legible when disabled or busy. |
| Text field | Use a persistent label. Connect hints and validation messages through `aria-describedby`. Set `aria-invalid` on invalid inputs. |
| Status | Pair the semantic color with a visible label such as “Pending” or “Payment failed”. |
| Table | Keep headers associated with cells. Give row actions accessible names and keep keyboard focus visible in scrollable regions. |
| Notification | Say what happened and what the user can do next. Announce new updates politely unless they require immediate attention. |
| Dialog | Move focus into the dialog when it opens. Restore focus to the trigger when it closes. |

Aim for WCAG AA contrast in the actual placement. Use 4.5:1 for normal text,
3:1 for large text, and 3:1 for required control boundaries and focus indicators.
Use the control-border token for inputs and the softer border token for
decorative separators. Confirm contrast when overriding a token.

Make controls usable by keyboard. Provide a visible focus outline, a touch
target of at least 44 by 44 CSS pixels for primary actions, and equivalent
feedback without motion when reduced motion is enabled. Keep layout and
error messages readable at 200% zoom.
