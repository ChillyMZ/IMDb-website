# ChillyMZ design system

The source of truth for how the ChillyMZ ratings site looks and moves. Read it before changing any interface. The live values are in `app/live/brand.css` (loaded last, it wins over the older theme files).

## Direction

An editorial book site, not a tech dashboard. Warm paper background, ink text, a serif for titles, the system sans for interface text, and one accent colour (the teal of the Jace Halloway cover title). Calm and readable first. Gold is reserved for Early Access and the Founder frame, so it keeps meaning something.

95% of visitors are on phones, mostly inside the Instagram and TikTok in-app browsers. Design for a 390px wide screen first, then widen.

## Colour tokens

| Token | Value | Use |
|---|---|---|
| `--bg` | `#f6f2ea` | Page background (warm paper) |
| `--surface` | `#fffdf8` | Cards, panels, dialogs |
| `--surface-2` | `#efe9dd` | Hover, pressed and quiet fills |
| `--line` / `--line-strong` | `#e4ddd0` / `#cfc6b6` | Borders and dividers |
| `--paper` / `--ink` | `#1c1a17` | Strongest text, headings |
| `--text` | `#2a2723` | Body text |
| `--muted` | `#6e675d` | Secondary text |
| `--accent` / `--accent-dark` | `#2f6f78` / `#245860` | Actions, links, the avatar fill |
| `--on-accent` | `#ffffff` | Text on the accent |

Early Access gold: `#f7d774` to `#b8861c` gradients on dark `#14110b` to `#2a2418` surfaces. Only for the crown, the pass dialog, the Founder frame and Early Access badges.

### Dark mode

Follows the phone's setting until the reader taps the sun/moon button in the header; their choice is saved on the device (`cmz-theme`). Set on `<html data-theme>` before paint, so there's no flash.

| Token | Dark value |
|---|---|
| `--bg` | `#151311` |
| `--surface` / `--surface-2` | `#1e1b18` / `#28241f` |
| `--line` / `--line-strong` | `#34302a` / `#4a443c` |
| `--paper` / `--text` / `--muted` | `#f3ede2` / `#e6dfd3` / `#aaa294` |
| Accent text and links | `#7cc0c8` (fills stay `#2f6f78` with white text) |

- Hard-coded colours in brand.css get dark twins in `app/live/dark-generated.css`. After changing brand.css, run `python3 scripts/gen-dark-css.py app/live/brand.css > app/live/dark-generated.css`. Hand fixes go in `app/live/dark.css`.
- Score bands, Early Access gold and the frames look the same in both themes.
- Check every UI change in both themes.

### Score bands (fixed, never restyle)

Every chapter score uses these colours, everywhere: grids, chips, sliders and share cards.

| Score | Colour | Text | Label |
|---|---|---|---|
| 9.7 to 10 | `#00E5FF` | `#00343b` | Cinema |
| 9 to 9.6 | `#006400` | `#ffffff` | Great |
| 8 to 8.9 | `#90EE90` | `#142314` | Good |
| 7 to 7.9 | `#FFD700` | `#292200` | Mid |
| 5 to 6.9 | `#FF0000` | `#1a0000` | Bad |
| Below 5 | `#800080` | `#ffffff` | Garbage |

## Type

- Titles (`h1`, `h2`, wordmark, dialog titles): `Newsreader`, weight 500, letter-spacing `-0.01em`. `h1` 34px / 1.15, `h2` 24px / 1.25.
- Interface and body: the system sans stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, ...`).
- Eyebrows and kickers: 12px, uppercase, letter-spacing `.08em`, weight 700, muted.
- Body text never below 14px; inputs at 16px so iPhone doesn't zoom.

## Shape and surfaces

- Buttons: 3px radius, 1px `--line-strong` border, transparent fill. The primary button is the accent fill with white text. One primary per screen or dialog.
- Cards and panels: 4px radius, `--surface` fill, 1px `--line` border, no heavy shadows.
- Pills, chips and badges: fully rounded (`999px`).
- Dialogs: `--surface`, the close button top right, one clear next step at the bottom.

## Profile look (one component everywhere)

Use `app/live/avatar.tsx` for every profile picture: header, profile, top readers, community, comments.

- Initial on the accent fill.
- The frame the reader chose, or their highest unlocked one. Hexagon frames: Bronze, Silver and Gold in three tiers each, then Diamond and Platinum. The Founder frame (gold wings, sapphire) is Early Access only. Frames need XP; the pass never unlocks the XP frames.
- Equipped badge: small gold circle, bottom-left. Streak flame: bottom-right.
- Never add badge icons to the header: it overflows on phones.

## Layout

- Home page order: search, Top rated, Top readers, the book catalogue (suggestions in a side column on wide screens), then everything else.
- 16px side gutters on phones. No horizontal page scroll; horizontal rows scroll inside themselves.
- Breakpoints in use: 480, 600, 700 and 800px.

## Motion

- Small and quick: 150 to 250ms, ease-out for enters, ease-in for exits. Celebrations (purchase complete, level up) may run up to about 1.2s.
- Animate `transform` and `opacity` only.
- Respect `prefers-reduced-motion`: turn off loops and big movement.
- Motion should confirm an action (saved, unlocked, levelled up), not decorate a static page.

### React Bits

[React Bits](https://reactbits.dev) is the approved source for one-off animated components (count-ups, text reveals, small effects). Rules:

- Copy in only the single component you need; don't add the whole library.
- Prefer the CSS or Motion versions. No WebGL or canvas backgrounds: most visitors are on phones in in-app browsers.
- Restyle it with the tokens above and honour reduced motion.
- Licence: MIT plus Commons Clause. Fine to use on this site; don't resell the components.

## Writing

- Plain, direct, warm. Say what happens next: "Save 7.0 & next chapter", not "Submit".
- Free things are honest: "No card needed. Nothing is charged. No ads, ever."
- No AI-sounding filler or exclamation stacks.

## Don'ts

- No ads, ever, and no dark patterns.
- No new accent colours. Gold stays reserved for Early Access.
- No more than one primary button in a view.
- Don't restyle the score bands.
- Don't ship a UI change without checking it at 390px wide.
