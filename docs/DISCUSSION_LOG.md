# Discussion Log

This log records every decision that changes what we build or how the code works. Each entry links the discussion to the code change that implements it, so any reader can trace **why** the code is the way it is.

## How to add an entry

1. Add a new entry at the **top** of the log, using the template below.
2. Reference the pull request that implements it. A pull request that implements a decision must link back to its entry.
3. Never edit or delete a past entry. If a decision is reversed, add a new entry that supersedes it.

```markdown
### DL-000 · Short title
- **Date:** YYYY-MM-DD
- **Status:** Proposed | Accepted | Implemented | Superseded by DL-___
- **Raised by:** name (team)
- **Agreed with:** names, and the other team where the shared contract is affected
- **Context:** what problem or question prompted this
- **Decision:** what was decided, in one or two sentences
- **Code change:** what changes in the code (files, modules, settings, permissions)
- **Security and privacy impact:** none, or what changes and why it is acceptable
- **Pull request:** #___
```

---

## Entries

### DL-004 · React design lab for Company A’s visual tools
- **Date:** 2026-12-03
- **Status:** Proposed
- **Raised by:** Company A design session
- **Agreed with:** Pending. Company B’s draft (D3) still says Preact or Web Components for the shared toolbar.
- **Context:** The repository had the backlog and the shared-contract notes, but no interface to design against. The team asked for a React accessibility plugin for visually impaired support.
- **Decision:** Build the Company A toolbar in React, inside a shadow root, and keep page changes and preference keys free of React. Our settings use the shared `iic.prefs` object under `a.text-size`, `a.contrast`, `a.focus`, `a.images`, `a.lens` and `a.tts`. Saving must preserve other modules such as `b.*`. If the joint toolbar stays Preact, these same keys are what it renders. Font family and text spacing stay with Company B.
- **Code change:** Design lab (`pnpm dev`) and a Manifest V3 extension build (`pnpm build`) with text and page size, contrast, focus outline, text lens, image-description notes, read aloud, presets and reset.
- **Security and privacy impact:** No new permissions beyond `storage`, `activeTab` and `scripting`. No host wildcard. Preferences stay in `chrome.storage.local` in the extension, or in `localStorage` only inside the design lab. No page content is sent off the device. Image tools report missing descriptions; they do not invent them.
- **Pull request:** —

### DL-003 · Project timeline shortened to close on 9 December 2026
- **Date:** 2026-11-25
- **Status:** Accepted
- **Raised by:** Patience (Visual Accessibility team)
- **Context:** The project now closes on 9 December 2026 instead of 18 December.
- **Decision:** Work in three short sprints (26–29 Nov, 30 Nov–3 Dec, 4–8 Dec), with a feature freeze on 6 December and a release on 8 December. Voice navigation and AI image descriptions are moved to "Could" priority.
- **Code change:** None yet. Backlog and milestones updated.
- **Security and privacy impact:** None.
- **Pull request:** Initial repository setup

### DL-002 · Security-first development policy adopted
- **Date:** 2026-11-26
- **Status:** Accepted
- **Raised by:** Patience (Visual Accessibility team)
- **Context:** The plugin runs on pages that can hold student data.
- **Decision:** Adopt the rules in [SECURITY.md](../SECURITY.md): least-privilege permissions, local-only storage, no unsafe DOM APIs, validated messaging, keyless opt-in AI, and automated security checks on every pull request.
- **Code change:** Continuous integration workflow with type checking, tests, dependency audit, CodeQL and a manifest permission check. Pull request template with a security checklist.
- **Security and privacy impact:** Positive. Establishes the security baseline.
- **Pull request:** Initial repository setup

### DL-001 · One shared extension with the Cognitive and Hearing team
- **Date:** 2026-11-25
- **Status:** Proposed (awaiting joint agreement on decisions D1–D12)
- **Raised by:** Both teams
- **Agreed with:** Pending. Tracked in the Cognitive team's [issue #10](https://github.com/CompanyB-AUD/IIC-Cog-Plugin/issues/10)
- **Context:** The brief requires one plugin with a shared toolbar and shared preferences.
- **Decision:** Build one Chrome Manifest V3 extension. Our features are a module that plugs into the shared toolbar through the agreed `apiVersion: 1` module contract. Our position on each decision is in [INTEGRATION.md](INTEGRATION.md).
- **Code change:** To follow once the shared scaffold exists.
- **Security and privacy impact:** One extension means one permission set and one preference store, which is easier to secure and audit.
- **Pull request:** —
