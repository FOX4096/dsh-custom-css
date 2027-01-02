# dsh-custom-css

**English** | [中文](./README.md)

<div align="center">
  <img src="https://cdn.jsdelivr.net/gh/FOX4096/dsh-custom-css@main/assets/icon.svg" width="88" height="88" alt="dsh-custom-css icon: dark gradient rounded square with white braces and three declaration lines"><br /><br />
  <b style="font-size: 1.15em;">No CSS? Restyle DSH anyway. Know CSS? Go even further.</b><br />
  <b>One-click themes · No-code wallpaper · Official component gallery · Live CSS editor · Optional MCP for AI edits</b><br /><br />
  <a href="https://github.com/FOX4096/dsh-custom-css/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/FOX4096/dsh-custom-css/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://www.npmjs.com/package/dsh-custom-css"><img alt="npm version" src="https://img.shields.io/npm/v/dsh-custom-css?color=3156af"></a>
  <a href="https://github.com/FOX4096/dsh-custom-css/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/FOX4096/dsh-custom-css?color=3156af"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-yellow.svg"></a>
</div>

**dsh-custom-css** turns DSH Web GUI into a personal interface workshop: switch a theme, set a wallpaper without writing CSS, preview official components — and when you want to go deeper, edit CSS in **Settings → General**, backed by real `.css` files on your disk and applied the moment you save.

![Demo: PRTS Terminal → Acrylic → Aurora Nexus → live CSS editor](./media/demo.gif)

### What it looks like

| PRTS Terminal (default on fresh installs · dark) | Acrylic (light) | Aurora Nexus (light) |
| --- | --- | --- |
| ![PRTS Terminal theme](./media/screenshots/prts-terminal.png) | ![Acrylic theme](./media/screenshots/acrylic.png) | ![Aurora Nexus theme](./media/screenshots/aurora-nexus.png) |

| Live CSS editor (Settings → General) | Plugin page: wallpaper / wallpaper settings / official component gallery |
| --- | --- |
| ![Live CSS editor](./media/screenshots/editor.png) | ![Plugin page](./media/screenshots/plugin-detail.png) |

| Wallpaper settings: rotation / scrim / blur / corner clock | Official component gallery: 21 specimens with search and group jumps |
| --- | --- |
| ![Wallpaper settings](./media/screenshots/wallpaper-settings.png) | ![Official component gallery](./media/screenshots/component-gallery.png) |

| Let AI restyle it: describe the look or pick an example, copy the prompt to your AI (terminal green / warm and easy / frosted sidebar / round buttons / bigger text) |
| --- |
| ![Let AI restyle it](./media/screenshots/ai-prompt.png) |

> Screenshots and the demo come from this repository’s dev instance (isolated `DSH_HOME`, DSH 0.4.0-rc.1 + plugin 0.14.1) — real UI, no compositing.

Tried it? [Tell me how it went](https://github.com/FOX4096/dsh-custom-css/issues/new/choose) — bugs, ideas, or just a sentence about what worked and what didn't.

## Why you will like it

- **Edit once, restyle everywhere.** Stylesheets live in `~/.dsh/custom-css/` as plain `.css` files. No rebuild, no restart — saving is applying.
- **A DevTools-grade editor inside Settings.** Line numbers, syntax highlighting, completion, a rule/declaration panel, property dictionary, formatting checks, find & replace, undo/redo, and version history — plus a one-click expanded editing mode.
- **A theme without writing CSS.** Pick a local image as your wallpaper and tune transparency, brightness, rotation, blur, and a corner clock from the plugin page.
- **Official component gallery.** 21 static specimens (Button, Input, Switch, Tag, Tooltip, tool cards, Markdown, JsonTree and more) rendered with the current skin; search and jump between groups to audit a theme at a glance.
- **Three curated themes included.** PRTS Terminal (the default on a fresh install), Acrylic, and Aurora Nexus — ready to import and switch between from the file dropdown.
- **AI-friendly by design.** An optional MCP server named `custom-css` exposes 9 tools so agents can list, read, write, activate, and toggle stylesheets and update wallpaper/settings records. It activates automatically when DSH provides `mcpManager`.

## Install

```bash
# 1) Install into your profile
dsh plugin --profile web add dsh-custom-css

# 2) Make it load: add the package name to profiles/web/package.json → dsh.profile.bundles
#    "dsh": { "profile": { "bundles": [ ..., "dsh-custom-css" ] } }

# 3) Restart the DSH GUI process (reopening a session is not enough)
```

Both steps matter: installing without listing it in `bundles` makes nothing appear; listing it without installing makes startup fail. On a fresh install with no stylesheets yet, the **PRTS Terminal** theme is created and activated as the default sheet; existing `custom.css` files and legacy browser storage are left untouched.

Then open **Settings → General**, scroll below **Appearance**, and look for **Custom CSS**.

## Themes

| Theme | Mood | Best for |
| --- | --- | --- |
| **PRTS Terminal** (`prts-terminal.css`, default on fresh installs) | Arknights-inspired terminal / archive-paper light and dark palettes, full token coverage | A crisp, technical, instantly recognizable UI |
| **Acrylic** (`acrylic.css`) | Drifting gradient wallpaper, translucent glass panels, soft depth | An airy, atmospheric desktop feel |
| **Aurora Nexus** (`aurora-nexus.css`) | Editorial typography, prismatic glass, restrained motion | A calm, refined light/dark theme |

All three ship with the repository and the npm package. See [`examples/README.md`](./examples/README.en.md) for details (Chinese guide: [`examples/README.md`](./examples/README.md)).

## Command-triggered AI skills

After installing, run these in a DSH session (requires the DSH `skills` service; on older hosts copy the packaged `skills/` into `~/.dsh/skills/`):

- `/dsh-css-from-web restyle DSH after shadcn/ui colors and radii` — a component library name or any page URL;
- `/dsh-css-from-image` — paste a screenshot or reference image;
- `/dsh-css-theme make the UI a warm, easy-on-the-eyes theme` — write or adjust from a description.

The skill tells the AI to use its own web/vision tools for the real reference and write original CSS with DSH `--dsw-*` tokens, following the shared [complete AI CSS workflow](./skills/_shared/workflow.md) (start-mode table, 0→8 gates, verification matrix, L0–L3 evidence levels). The plugin AI card also offers Create theme / Verify CSS modes. The plugin itself never fetches a page. See [Skills](./docs/skills.md) (Chinese).

## Documentation

The full documentation is currently written in Chinese — start with [`docs/index.md`](./docs/index.md). Handy entry points:

- [Installation](./docs/install.md) · [Getting started](./docs/getting-started.md) · [Known issues](./docs/known-issues.md)
- [Editor](./docs/editor.md) · [Element picker](./docs/picker.md) · [Rule panel](./docs/rule-panel.md)
- [Wallpaper](./docs/wallpaper.md) · [Authoring API](./docs/authoring-api.md) · [i18n](./docs/i18n.md)
- [Compatibility](./docs/compat.md) · [Host API](./docs/api-host.md) · [Development](./docs/development.md)
- [Complete AI CSS workflow](./skills/_shared/workflow.md) · [AI CSS prompt for MCP](./docs/ai-css-prompt.md) — write + read-only verify prompts, verification matrix, evidence levels and DSH pitfalls

## Feedback

Found a bug, have an idea, or just tried it and want to say how it felt? Open an issue and pick a template: [Bug report](https://github.com/FOX4096/dsh-custom-css/issues/new?template=bug_report.yml) · [Feature request](https://github.com/FOX4096/dsh-custom-css/issues/new?template=feature_request.yml) · [Usage feedback](https://github.com/FOX4096/dsh-custom-css/issues/new?template=usage_feedback.yml) — a one-line note is fine, even if it is not a bug. You can also vote 「好用 / 不推荐」 on the [dshfind page](https://dshfind.com/zh/plugins/FOX4096/dsh-custom-css). Every issue is read; fixes that land are listed in CHANGELOG, and if something is out of scope for now I will say why.

## Compatibility & license

- **DSH**: verified on DSH 0.4.0-rc.1 in a real instance; the compatibility contract has been asserted across 63 DSH releases (see the Chinese README compatibility section for the matrix).
- **Runtime**: Node.js ≥ 20, pnpm ≥ 10. No build step — `lib/*.js` is the product.
- **License**: MIT.

Changes are listed in [`CHANGELOG.md`](./CHANGELOG.md).
