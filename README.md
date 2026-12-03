# IIC Visual Plugin

Visual accessibility module for the **Intelligent and Inclusive Classroom (IIC)** browser plugin. It adds text-to-speech, screen-reader-friendly controls, keyboard navigation, text magnification, contrast modes and image-description support to browser-based learning at Ashesi University.

This module plugs into one shared Chrome extension and toolbar, built together with the cognitive and hearing team ([IIC-Cog-Plugin](https://github.com/CompanyB-AUD/IIC-Cog-Plugin)). ICS 525 Accessibility & Universal Design, 2026.

## Project at a glance

| | |
|---|---|
| Project closes | **Wednesday 9 December 2026** |
| Sprints | 3 short sprints, see [Timeline](docs/TIMELINE.md) |
| Backlog | [Product backlog](docs/PRODUCT_BACKLOG.md) and the GitHub Issues / Project board |
| Quality bar | [Definition of Done](docs/DEFINITION_OF_DONE.md) |
| Who does what | [Team and groups](docs/TEAM.md) |
| Working with the other team | [Integration plan](docs/INTEGRATION.md) |
| Decisions and code changes | [Discussion Log](docs/DISCUSSION_LOG.md) |
| Security rules | [Security Policy](SECURITY.md) |
| Build, run and test | [Development Guide](docs/DEVELOPMENT.md) |

## What this module does (MVP)

| Feature | Requirement | Priority |
|---|---|---|
| Text-to-speech with adjustable rate and voice | FR05 | Must |
| Screen-reader-compatible toolbar controls | FR05, FR04 | Must |
| Text enlargement | FR06 | Must |
| Contrast and colour modes | FR06 | Must |
| Visible focus indicators and keyboard access | FR04 | Must |
| Missing alt-text detection and image description display | FR07 | Must |
| Magnifier | FR06 | Should |
| AI image descriptions (opt-in) | FR07 | Could |
| Voice navigation | brief §3 | Could |

The plugin does **not** claim to make every website accessible. Where a barrier can only be fixed by the page author (for example an image with no description), the plugin says so and points the lecturer to the fix.

## Tech stack (proposed, pending agreement with the other team)

Chrome Manifest V3, TypeScript (strict), Vite, React toolbar in a Shadow DOM, `chrome.storage.local` for preferences, Web Speech API for text-to-speech, Vitest for unit tests. Playwright, axe-core and manual NVDA testing are still to be added. The React toolbar is our design of the shared controls. Page changes and the `a.*` preference keys stay independent of React so they can sit in the joint `apiVersion: 1` extension.

## Design lab

Company A’s toolbar is a React panel in a shadow root. It sits on a sample lecture so the team can try the visual tools before they are wired into the shared extension.

| Control | What it does |
|---|---|
| Text and page size | Zooms the page from 100% to 200%. The toolbar stays the same size. |
| Contrast | Default, high contrast, dark, or inverted. |
| Stronger focus outline | Makes keyboard focus easier to see. |
| Text lens | Enlarges the paragraph under the pointer or keyboard focus. |
| Image descriptions | Lists each image. A missing description is reported to the lecturer. The plugin does not invent one. |
| Read aloud | Speaks the selection, or the main lecture, with rate, voice, and sentence highlight. |
| Larger and clearer / Dark and clear | Presets. Speaking rate is left as the student set it. |
| Reset all | Restores the page and clears the saved settings. |

Open the panel with the **Access** button or **Alt+Shift+A**. Preferences stay in this browser. Font family and text spacing belong to Company B.

Settings are stored in the shared `iic.prefs` object under `a.text-size`, `a.contrast`, `a.focus`, `a.images`, `a.lens`, and `a.tts`. Saving leaves Company B’s module keys in place.

## Getting started

Requirements: Node.js LTS and pnpm.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173`. That is the design lab: a sample lecture with the Access toolbar.

```bash
pnpm test
pnpm build
```

`pnpm build` writes the Chrome extension to `dist/`. In Chrome, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select `dist`. Click the extension icon on a normal web page to inject the same toolbar. It cannot run on `chrome://` pages.

More detail is in the [Development Guide](docs/DEVELOPMENT.md).

## Security

This project follows a security-first approach: minimal permissions, no data leaving the device by default, and automated security checks on every pull request. See [SECURITY.md](SECURITY.md).
