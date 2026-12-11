# Company A visual module in the shared extension

**Status:** Implemented against the **proposed** `apiVersion: 1` contract. ADR 0001 is still **Proposed** until Company A records acceptance on issue #10. This is the real module, not a mock.

Company A's design lab stays in its own repository. This package is the runtime: `modules/a-visual`, registered from `extension/src/modules.ts` into the one Preact toolbar.

## What was brought across

| Module | Setting keys | What it changes |
|---|---|---|
| `a.text-size` | `scale` (1–2) | Sets `--iic-font-scale` and zooms `main` / `article` only. The reading view uses the token as a font size, so it is not zoomed again. |
| `a.contrast` | `mode` (`default`, `high`, `dark`, `inverted`) | Sets `--iic-fg`, `--iic-bg`, `--iic-link` and `--iic-contrast-mode`. Rules are scoped to the reading, never `body *`, so the toolbar is not inverted. |
| `a.focus` | `enhanced` | A stronger `:focus-visible` outline on the page. It does not write `--iic-focus-ring`. |
| `a.images` | `showNotes` | Outlines images and shows the description the page already has. Missing or weak alternative text is reported. Nothing is invented. |
| `a.lens` | `enabled` | An overlay owned by the module, not a second toolbar. |
| `a.tts` | `rate`, `highlight`, `voiceURI` | Reads the active content root (the reading view, when reading mode is on) or the current selection. |

There is no second launcher and no React toolbar in this repository. Preferences stay in the core's `iic.prefs` object. Company A code does not call `chrome.storage`.

## Still unresolved

- Font family remains Company B's control (`b.text-spacing`).
- Function presets (Focus, Easier reading, Larger and clearer, Dark and clear) are specified in `docs/design/presets.md` and are not built in this change.
- The voice menu lists "Device default" plus any voices `speechSynthesis.getVoices()` has already returned when the module is created. Voices that arrive later are not added.
- Contrast and text size change the reading. They do not restyle the site banner or the toolbar.

## Known limits

- Read aloud uses the browser's Web Speech API. It is not a screen reader, and it does not run where the browser has no speech engine. It can talk over NVDA, JAWS or Narrator. Stop stays enabled, so keyboard focus is not dropped.
- Text lens follows the pointer and keyboard focus, hides on Escape, and does not announce every hover. It does not follow the pointer around the page; the enlarged text stays in a fixed box.
- Image description notes are visual. When notes are on, the panel also says how many images still need a description from the author. The plugin does not invent that text.
- A cross-origin image or a picture with no alternative text cannot be described by the plugin. The image tool says so.
- Zoom is on the reading column. Pages that do not use `main`, `article` or `role="main"` will not zoom until reading mode opens a view that reads `--iic-font-scale`.
