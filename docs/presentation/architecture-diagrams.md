# Architecture diagrams for the presentation

These four diagrams describe the extension that ships in this repository: IIC Classroom Access. They match the built code. The Sprint 1 proposal in [04-architecture-and-apis.md](../sprint-1/04-architecture-and-apis.md) is a separate document and still includes an AI gateway this product does not use.

PNG copies for slides live in [diagrams/](diagrams/).

## 1. How Chrome loads it

The tools start by themselves only on the local lecture site. On any other page, the icon or Alt+Shift+A loads them into that one tab.

```mermaid
flowchart LR
  subgraph manual [Any page the student chooses]
    icon[Toolbar icon]
    keys["Alt+Shift+A"]
    sw[Service worker]
    inject[Inject into this tab]
    icon --> sw
    keys --> sw
    sw --> inject
  end

  subgraph auto [Lecture site on port 4173]
    loader[Content-script loader]
  end

  boot["content.ts boots once"]
  panel[Classroom access panel]

  inject --> boot
  loader --> boot
  boot --> panel
```

Source: [extension/manifest.config.ts](../../extension/manifest.config.ts), [extension/src/background.ts](../../extension/src/background.ts), [extension/src/toggle.ts](../../extension/src/toggle.ts), [extension/src/content-on-demand.ts](../../extension/src/content-on-demand.ts), [extension/src/content.ts](../../extension/src/content.ts).

If the tools are already in the tab, the icon and the shortcut only open or close the panel. Permissions are `storage`, `activeTab`, and `scripting`. There is no popup, no `<all_urls>` host permission, and no remote code. The on-demand file only imports `content.ts`. A second load is ignored by the `__iicBooted` guard. Pages Chrome blocks, such as `chrome://` and the Web Store, leave a badge on the icon instead of opening the panel.

## 2. One tab, one shell

Each tab runs one shell: preferences, styles, the module registry, and the shared toolbar. A setting is saved in this tab and applied here. The service worker does not store preferences.

```mermaid
flowchart TB
  student[Student]
  toolbar["Shared toolbar #iic-toolbar-host"]
  prefs["PrefsStore validates the value"]
  storage[("chrome.storage.local key iic.prefs")]
  registry["Module registry applyAll"]
  styles["Style service @layer iic"]
  page[Lecture page]

  student -->|moves a control| toolbar
  toolbar -->|setValue| prefs
  prefs -->|write| storage
  storage -->|change event| prefs
  prefs -->|subscribe| registry
  registry -->|apply| styles
  styles -->|style tag in head| page
```

Boot order in [extension/src/content.ts](../../extension/src/content.ts): load `iic.prefs`, create `StyleService` and `ModuleRegistry`, register every module, build `SharedToolbar`, then `registry.start()` which calls `init` and `apply`. Later changes, including saves from another tab, arrive through `prefs.subscribe` and call `applyAll`. `teardown` runs when the site is turned off. Modules close over the context they received in `init`. `apply` and `teardown` do not receive a new context.

## 3. Sixteen modules, one list

Company A and Company B ship as sixteen modules on one list. They share the toolbar and one preference document. Reading help stays on the device.

```mermaid
flowchart LR
  subgraph companyA [Company A]
    textSize[Text size]
    contrast[Contrast]
    focusOutline[Focus outline]
    imageNotes[Image notes]
    textLens[Text lens]
    tts[Read aloud]
  end

  subgraph companyB [Company B]
    readingMode[Reading mode]
    chunking[Chunking]
    focusModes[Focus modes]
    textSpacing[Text spacing]
    motion[Reduce motion]
    alerts[Visual alerts]
    pageCheck[Page check]
    progress[Reading progress]
    steps[Steps]
    readingRuler[Reading ruler]
  end

  modules[One MODULES list]
  shared["One toolbar and one iic.prefs"]

  companyA --> modules
  companyB --> modules
  modules --> shared
```

Registration order is the six `a.*` modules, then the ten `b.*` modules, in [extension/src/modules.ts](../../extension/src/modules.ts). Each module is a plain object with `init`, `apply`, and `teardown`. Page check does its work from an action. The toolbar reads descriptors from the registry and values from `PrefsStore`. Extraction, chunking, the barrier check, and sentence splits are deterministic. No page text is uploaded.

## 4. From the repo to the demo

Build the extension into `dist`, serve the lecture on port 4173, and load that `dist` folder in Chrome.

```mermaid
flowchart LR
  repo[IIC-Cog-Plugin]
  buildCmd[pnpm build]
  distFolder["dist/ unpacked extension"]
  chrome[Chrome Load unpacked]
  demoCmd[pnpm demo]
  site["127.0.0.1:4173 including visual.html"]

  repo --> buildCmd --> distFolder --> chrome
  repo --> demoCmd --> site
  chrome --> site
```

`pnpm demo` runs Vite with `--port 4173 --strictPort --host 127.0.0.1` ([demo-site/package.json](../../demo-site/package.json)). The manifest content script matches `http://localhost:4173/*` and `http://127.0.0.1:4173/*` only. After a rebuild, reload the extension card on `chrome://extensions`, then refresh the lecture tab. Chrome does not reload an unpacked extension by itself.

Load `dist/` from this repository. The separate Company A design lab on port 5173 is not this submission.
