# Examples

[中文](./README.md) | **English**

Three ready-to-import stylesheets live here:

| File | What it is for | What it shows |
| --- | --- | --- |
| [`showcase.css`](./showcase.css) | Learning to write custom CSS | A small, safe set of changes using only design tokens (about 60 lines). |
| [`acrylic.css`](./acrylic.css) | A ready-made glass skin | Gradient wallpaper + translucent glass panels + background blur; includes official component-preview compatibility (solid Tag text, dark selected tabs, sticky gallery toolbar with 80% fill + 20px blur). |
| [`prts-terminal.css`](./prts-terminal.css) | Arknights-inspired terminal styling | The default theme on a fresh install: full alias/specific token coverage, light archive-paper & dark terminal palettes, component-level fixes, official Input single-frame and tag/badge handling. |

## Usage

1. Open **Settings → General → Custom CSS**.
2. Use **More actions → Import** and choose a stylesheet (it becomes a new sheet under `~/.dsh/custom-css/`).
3. Switch between sheets from the file dropdown. On a fresh install PRTS Terminal is seeded automatically; existing sheets are never overwritten.

See the Chinese [`examples/README.md`](./README.md) for tuning notes (Acrylic alpha values, writing glass safely, and the design constraints enforced by the skin audit).
