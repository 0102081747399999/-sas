---
name: "Central POS Design System"
description: "An eye-friendly, dark-navy Arabic RTL Point of Sale and Telecom Shop management design system built for long working hours."
---

## Overview

The Central POS Design System ("سستم كاشير وإدارة سنترال") is a high-clarity, dark-mode operational interface tailored for telecom and mobile accessories shopkeepers. Built for long shifts under indoor retail lighting, it pairs deep navy surfaces with royal ocean-blue interactive accents, soft rounded geometry (`12px–16px`), and crisp Arabic RTL typography. Every screen prioritizes instant scannability, zero visual clutter, and rapid keyboard or hardware barcode scanner workflows.

## Colors

The palette anchors on Deep Navy (`#0B192C` and `#0F172A`) for the application canvas to eliminate glare, Soft Slate-Blue (`#1E293B`) for elevated cards and tables, and Royal/Ocean Blue (`#2563EB` and `#1E3A8A`) for primary actions and active navigation states. Semantic status colors (`success`, `warning`, `error`) are reserved strictly for financial direction (Cash In vs. Cash Out), stock alerts, and destructive delete confirmations.

```yaml
colors:
  navy-deep: "#0B192C"
  surface: "#0F172A"
  surface-container-low: "#131F33"
  surface-container: "#1E293B"
  surface-container-high: "#283548"
  on-surface: "#F1F5F9"
  on-surface-variant: "#CBD5E1"
  primary: "#2563EB"
  on-primary: "#FFFFFF"
  primary-container: "#1E3A8A"
  on-primary-container: "#DBEAFE"
  secondary: "#1E3A8A"
  on-secondary: "#EFF6FF"
  outline: "#475569"
  outline-variant: "#334155"
  success: "#059669"
  on-success: "#1C1C1C"
  success-container: "#064E3B"
  on-success-container: "#A7F3D0"
  warning: "#D97706"
  on-warning: "#2A2A2A"
  warning-container: "#78350F"
  on-warning-container: "#FDE68A"
  error: "#DC2626"
  on-error: "#FFFFFF"
  error-container: "#7F1D1D"
  on-error-container: "#FECACA"
```

## Typography

**Cairo** leads all headings, KPI figures, and navigation labels with geometric Arabic clarity, while **Tajawal** supports body copy, form labels, and dense table cells. **JetBrains Mono** renders barcodes, IMEI numbers, phone numbers, and tabular currency figures (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Cairo"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "Cairo"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Cairo"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Cairo"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Cairo"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Cairo"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Tajawal"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Tajawal"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Cairo"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Tajawal"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a persistent right-hand sidebar (`dir="rtl"`) paired with a fluid main workspace (`1280px+` desktop first, collapsing cleanly to a toggleable drawer on smaller viewports). A strict `8px` spacing scale governs all card padding, form grids, and table rows so multi-column dashboards stay aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 40px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through tonal layering (`navy-deep` sidebar/backdrop → `surface` main canvas → `surface-container` cards → `surface-container-high` interactive inputs and hover states) paired with subtle `1px` `outline-variant` borders. Drop shadows are omitted on cards to prevent visual muddiness on dark navy; only modal overlays use a soft dark scrim.

## Shapes

Soft, approachable geometry (`12px–16px` corners) softens dense POS tables and action panels for all-day comfort.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and immediate so cashiers never wait on animations between barcode scans. Interactive state changes complete in `120ms`, while confirmation modals enter in `180ms` with a decelerating curve.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, practical Egyptian/Arabic retail terminology ("سستم كاشير وإدارة سنترال", "إيداع / استلام", "سحب / تحويل", "بيع سريع بالباركود").
- **Directionality:** Strictly right-to-left (`dir="rtl"`, `lang="ar"`). Numerical barcodes, IMEIs, and phone numbers use `dir="ltr"` inside `tabular-nums` cells for clean alignment.
- **Empty States:** Every table, KPI, and ledger starts at `0` / empty with zero dummy data, showing a clear empty-state message and a direct `+ إضافة` action.
- **Destructive Actions:** Every delete button triggers a quick confirmation modal before removing any record.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
