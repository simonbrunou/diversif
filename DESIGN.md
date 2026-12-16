---
name: Diversif
description: Jardin, an illustrated journal for introducing foods to a baby.
colors:
  garden: 'hsl(160.7 54.9% 20%)'
  cream: 'hsl(45 100% 98.4%)'
  surface: 'hsl(0 0% 100%)'
  surface-2: 'hsl(88 40.5% 92.7%)'
  ink: 'hsl(164.3 50% 16.5%)'
  ink-soft: 'hsl(160.9 11.8% 36.5%)'
  border: 'hsl(126 15.2% 87.1%)'
  tile-peach: 'hsl(27 100% 87%)'
  tile-peach-foreground: 'hsl(23 88% 22%)'
  tile-butter: 'hsl(47 100% 84%)'
  tile-butter-foreground: 'hsl(38 88% 23%)'
  tile-mint: 'hsl(142 35% 84%)'
  tile-mint-foreground: 'hsl(142 41% 21%)'
  tile-sky: 'hsl(213 100% 89%)'
  tile-sky-foreground: 'hsl(218 62% 26%)'
  tile-lilac: 'hsl(257 100% 92%)'
  tile-lilac-foreground: 'hsl(261 56% 27%)'
  reaction-reaction: 'hsl(23 80% 86%)'
  reaction-reaction-foreground: 'hsl(23 88% 22%)'
  severe-coral: 'hsl(14 100% 71%)'
  severe-foreground: 'hsl(14 88% 22%)'
typography:
  display:
    fontFamily: "'Fraunces Variable', Fraunces, Georgia, serif"
    fontSize: '1.875rem'
    fontWeight: 700
    lineHeight: '2.25rem'
    letterSpacing: '-0.02em'
  headline:
    fontFamily: "'Fraunces Variable', Fraunces, Georgia, serif"
    fontSize: '1.5rem'
    fontWeight: 700
    lineHeight: '2rem'
  section:
    fontFamily: "'Fraunces Variable', Fraunces, Georgia, serif"
    fontSize: '1.25rem'
    fontWeight: 700
    lineHeight: '1.75rem'
  title:
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 700
    lineHeight: '1.25'
  numeric:
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif"
    fontSize: '1.75rem'
    fontWeight: 800
    lineHeight: '1'
    fontFeature: "'tnum'"
  body:
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: '1.3125rem'
  caption:
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: '1rem'
  label:
    fontFamily: "'Inter Variable', Inter, system-ui, sans-serif"
    fontSize: '0.6875rem'
    fontWeight: 600
    letterSpacing: '0.08em'
rounded:
  sm: '0.375rem'
  md: '0.625rem'
  lg: '0.875rem'
  tile: '1.125rem'
  hero: '1.5rem'
  full: '9999px'
spacing:
  gutter: '0.75rem'
  tile-padding: '1rem'
  stack: '0.75rem'
  row-gap: '0.5rem'
components:
  button-primary:
    backgroundColor: '{colors.garden}'
    textColor: '{colors.cream}'
    rounded: '{rounded.full}'
    padding: '0.5rem 1rem'
    height: '2.75rem'
    typography: '{typography.body}'
  button-pill:
    backgroundColor: '{colors.garden}'
    textColor: '{colors.cream}'
    rounded: '{rounded.full}'
    padding: '0 1.25rem'
    height: '2.75rem'
  button-tile-mint:
    backgroundColor: '{colors.tile-mint}'
    textColor: '{colors.tile-mint-foreground}'
    rounded: '{rounded.full}'
    padding: '0.5rem 1rem'
    height: '2.75rem'
  button-outline:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.full}'
    padding: '0.5rem 1rem'
    height: '2.75rem'
  input-text:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.lg}'
    padding: '0.5rem 1rem'
    height: '2.75rem'
    typography: '{typography.body}'
  card-tile:
    backgroundColor: '{colors.tile-mint}'
    textColor: '{colors.tile-mint-foreground}'
    rounded: '{rounded.tile}'
    padding: '{spacing.tile-padding}'
  card-surface:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.tile}'
    padding: '0.5rem 0.75rem'
  chip-state:
    backgroundColor: '{colors.tile-butter}'
    textColor: '{colors.tile-butter-foreground}'
    rounded: '{rounded.full}'
    padding: '0 0.75rem'
    height: '2rem'
    typography: '{typography.body}'
  fab-log:
    backgroundColor: '{colors.garden}'
    textColor: '{colors.cream}'
    rounded: '{rounded.full}'
    height: '3rem'
    width: '3rem'
---

# Design System: Diversif

## Overview

Jardin pairs an illustrated garden with a daily journal. The apple wordmark links home. The public home page and Aujourd’hui share a landscape. Smaller drawings identify the notebook, discovery and family sections. Forms keep the first field close to the title. Reports keep decoration out of the printed page.

On Aujourd’hui, place observation reminders above the illustration and routine reminders with the summary. Group meals by Paris day. Show who recorded each meal and its texture when available. Food drawings are decorative. Keep the written name and use a category icon for other foods.

Use the same hierarchy in both themes. The light theme uses cream paper, green ink and pale green panels. The dark theme uses deep green surfaces with light ink. Both themes keep the reaction colours and their paired foregrounds.

## Colors

### Primary

Garden green (`{colors.garden}`) marks actions, selected controls and focus. The primary fill uses canvas text. Dark mode reverses the contrast with a light green fill on deep green.

### Secondary

The five tile tints are the system's structural vocabulary. Each is a compartment fill, always paired with its own dark foreground — never with grey.

- **Peach** for food categories and secondary highlights.
- **Butter** (`{colors.tile-butter}`): Régularité, milestones, reminders, and the `inconfort` reaction.
- **Mint** (`{colors.tile-mint}`): Success, the "tout va bien" reaction, and counts of what has been introduced.
- **Sky** (`{colors.tile-sky}`): Informational surfaces; the allergen snapshot.
- **Lilac** (`{colors.tile-lilac}`): Discovery and suggestion surfaces.

### Tertiary

- **Soft Peach** (`{colors.reaction-reaction}`): Reserved for a recorded `réaction`. Deliberately distinct from the plain peach tile — it sits between butter and coral on the hue wheel so it reads as "look at this" without reading as "panic".
- **Emergency Coral** (`{colors.severe-coral}`): Appears on exactly one surface in the entire product: the "appelez le 15 ou le 112" rail on a reaction's detail page.

### Neutral

Use cream for the page, white for fields and sheets, and pale green for navigation, summaries and segmented controls. Use the ink pair on these surfaces. The illustrated headers use green ink over sky, pale green or a translucent wash of butter.

### Named Rules

**The Quarantined Coral Rule.** Coral means "call emergency services". It appears on one rail, on one page, and nowhere else — not on validation errors, not on destructive buttons, not on a bad reaction. Its total absence from routine screens is what makes it legible when it finally appears.

**The Paired Foreground Rule.** Text on a tint uses that tint's own `-foreground` token. Never `ink-soft`, never `ink`, never a grey. Grey-on-pastel is the failure mode this system is built to avoid: it looks acceptable in light mode and quietly fails AA in dark.

**The One Voice Rule.** Use the primary colour consistently for controls and focus.

## Typography

**Display Font:** Fraunces Variable (with Georgia, serif)
**Body Font:** Inter Variable (with system-ui and the platform sans stack)

Use upright Fraunces for the wordmark and headings. Use Inter for controls, names, times and counters.

### Hierarchy

Every font size in `src/` is one of these steps. `bun run lint:type-ramp` fails on any other, and `scripts/type-ramp.ts` lists them. Each bullet below names the same classes as that list, and each of the eight steps from Display to Label has a `typography` key in the frontmatter at one of its sizes. No test checks that, so change them together. Badge and Large button hold only in their named files, so the frontmatter, which has no file scope, gives them no key.

- **Display** uses upright Fraunces with `font-display` and `text-xl`, `text-2xl`, `text-3xl`, `text-4xl` or `text-5xl`. Reserve the largest size for the main illustrations.
- **Headline** uses `text-2xl`. The titles on `/guide`, `/sources` and `/allergens` step up to `md:text-3xl`.
- **Section title** uses `text-xl` for sections and dialogs.
- **Title** (Inter, 700, 14/1.25, `text-sm`): Row and card titles — a food name, a reminder headline. The heading inside a card or a callout, such as a settings card's, takes this size at 600.
- **Numeric** uses Inter 800 with tabular figures and `text-numeric` for standalone counters. The dashboard summary uses bold tabular figures at body size.
- **Body** uses Inter at `text-sm` for descriptions and guidance.
- **Caption** uses Inter at `text-xs` for texture, timestamps and secondary facts.
- **Label** uses Inter at `text-2xs` for small labels, including mobile navigation.
- **Badge** uses Inter at `text-3xs` for allergen timing. Other badges use the caption size.
- **Large button** (Inter, 16, `text-base`): The label of a `Button` at its 48px `lg` size, which the login, signup and log forms use, and nowhere else (see Buttons).

### Named Rules

**The Tabular Figures Rule.** Any number that can change while the parent is looking at it carries `font-feature-settings: 'tnum'`. Proportional digits reflow their own width on increment, and a stat that jitters as it updates reads as unreliable.

**The Numerals Are Inter Rule.** Set live counters in Inter with tabular figures.

**The Unit Is Not The Number Rule.** A value with a unit splits the two — the figure at numeric scale, the unit at body scale on a shared baseline. "6 jours" set as one 28px run overflows a narrow compartment and reads as a sentence rather than a measurement.

**The One Dash Rule.** An age range is set with an en dash and no spaces — `4–6 mois`, `9–12 mois` — in both locales. This is a deliberate choice against the stricter French convention, which prefers a trait d'union or `de 4 à 6 mois` and treats the demi-cadratin for ranges as an anglicism. The product's largest body of French copy, `src/lib/content/guidance.ts`, already sets all 24 of its ranges with an en dash, so matching it keeps one convention across the catalogue, the reminders and the stage titles; diverging would mean a parent seeing both forms on the same screen. Revisit as a whole if ever, never key by key.

## Layout

Use a single scrolling document. The shared header and wide child and account pages use 92% of the viewport up to 1080px. Narrow work such as meal editing stays centred. At `md` (768px) move the tabs into the header. Pair the journal with the summary, the stages with resources, and family settings with account settings. The food list can use three columns at `lg` (1024px).

**Arbitrary values:** a size with a token or a stock Tailwind step uses it. One that has neither (a grid track of one component, a `calc()` over the safe-area inset) keeps its `[...]` value, and the line above it holds `// fallow-ignore-next-line css-token-drift -- <reason>`: inside the start tag in markup, above the string in a script, as `/* … */` above the rule in a `<style>` block. Keep `'` and `"` out of a start-tag comment: after an unpaired one, Fallow 3.41 misses every prop the template uses after it and reports those props as unused. Fallow's audit flags an arbitrary value without a suppression in any file a PR touches.

### Named Rules

**The Re-Composition Rule.** A wide viewport gets a different arrangement, not a wider one. A two-up stat pair stretched to a 768px well produces 3.4:1 letterboxes with the number stranded in the left eighth; the same pair stacked in a narrow grid column stays near-square and legible.

**The Thumb Arc Rule.** The primary action lives within reach of a thumb on a phone held one-handed. On mobile it is centred in the bottom bar with at least 8px of clear space from its neighbours; the parent's other arm is holding a baby.

**The Min-Width-Zero Rule.** Any flex child that contains text carries `min-w-0`. Without it a flex item refuses to shrink below its content width, and the overflow surfaces at 200% zoom as content escaping its own compartment.

## Elevation & Depth

Depth is tonal first, shadow second. A compartment separates from the canvas because it is filled with a different tint, not because it casts a shadow. Shadows are ambient and soft — warm-hued, large-blur, negative-spread — and they exist to lift a surface a millimetre off the cream, never to outline it.

### Shadow Vocabulary

- **`shadow-sm`** (`0 1px 2px hsl(28 30% 20% / 0.06)`): Barely-there separation for dense chrome.
- **`shadow-card`** for controls with a raised state.
- **`shadow-soft`** for subtle separation on a plain background.
- **`shadow-lifted`** (`0 18px 36px -10px hsl(28 50% 30% / 0.22)`): Sheets and modals above the page.
- **`shadow-glow`** (`0 0 0 4px hsl(47 100% 84%), 0 8px 20px -4px hsl(40 90% 50% / 0.4)`): Celebration only.

Dark mode uses neutral shadows at higher opacity.

### Named Rules

**The Single Channel Rule.** Declare elevation once: tonal fill, a hairline, or a shadow — never a 1px border under a wide soft shadow. That combination is the ghost card: on a canvas-coloured fill the border does all the work and the shadow is wasted. If a surface needs to separate, give it a background that differs from its parent.

## Shapes

Use rounded corners on fields, panels and sheets. Use fully rounded buttons, chips and avatars.

Borders are rare. Where one exists it is a warm hairline doing a job a fill cannot — an input stroke, a divider inside a tint — and it is 1px. There are no coloured left-borders, no zero-blur block shadows, and no clipped or angled silhouettes.

### Named Rules

**The Closed Scale Rule.** Six radii and `full`. If a surface seems to need a seventh, it either belongs to an existing step or the composition is wrong.

## Components

### Buttons

The primary button uses a round pill with canvas text on the primary fill. Keep the foreground pair on tinted variants. Use a hairline for outline buttons. Labels may wrap. The default and pill sizes have a minimum height of 44px, small 40px and large 48px. The large size uses the 16px label. Icon buttons keep a 44px hit area.

### Chips

- **Style:** Fully round, 32px tall, 12px horizontal padding, tint fill with paired foreground. State-bearing chips carry a label plus a smaller state suffix.
- **State:** The fill _is_ the state. Two states that mean materially different things must not share a tint — the reaction tint and the re-offer tint were once 1.02:1 apart, which made a recorded reaction indistinguishable from a routine nudge.
- **Target size:** 32px with 8px separation. This is a deliberate deviation from the 44px floor, justified only for secondary inline chips and only because a 44px chip row pushed the parent's actual data below the fold; it still clears WCAG 2.5.8's 24px minimum.

### Cards / Containers

- **Corner Style:** `{rounded.tile}` (18px) for compartments; `{rounded.hero}` (24px) for page-scale surfaces and modals.
- Use white or pale green for content groups. Reserve tinted fills for specific meanings.
- **Shadow Strategy:** `shadow-soft`, and only where the fill alone does not separate. See The Single Channel Rule.
- **Border:** Transparent on tinted compartments. A hairline only where no fill difference exists.
- **Internal Padding:** 16px for compartments, 12px for rows.

### Inputs / Fields

- Use 44px text inputs with the surface fill, a 1px input border, `{rounded.lg}` corners and 16px horizontal padding.
- Focus adds a primary border and ring.
- **Placeholder:** Soft ink.
- **Disabled:** 50% opacity with a not-allowed cursor.

### Navigation

On phones the fixed bottom bar keeps the log action between the four tabs. The disc and label share a button. At widths up to 21rem the disc shrinks from 48px to 44px and the tabs use two rows. Reserve room for the bottom safe area and the final row of content. At tablet widths the header uses a compact plus button. At desktop widths the label returns. On Aujourd’hui the larger screens put the action inside the illustration instead.

Use the localized tab destinations and `aria-current` for the active page. On the account overview, use the first child for navigation when available. Leave the log button off the pediatrician report. Keep a direct link home on child creation and account detail screens.

### Focus

Use the primary colour for visible keyboard focus. Preserve an offset around controls so focus remains distinct from selection. Provide focus feedback inside clipped lists.

### Browser surfaces

- Text selection uses the primary fill and canvas text.
- Native control accents use the primary colour.
- **Scrollbars:** the warm hairline on a transparent track.
- **Underline offset:** 0.15em, because the default runs the rule through
  descenders on the hover-underlined links.

## Do's and Don'ts

### Do:

- **Do** pair every tint with its own `-foreground` token. On a pastel, grey text is a dark-mode AA failure waiting to happen.
- **Do** give live numbers tabular figures and Inter 800, and split any unit off the figure.
- **Do** declare elevation once per surface — fill, hairline, or shadow.
- Use the primary colour for actions and focus.
- **Do** put `min-w-0` on any flex child holding text, and verify the result at a 195px viewport (200% zoom).
- **Do** re-compose the grid at `lg` rather than widening the mobile stack.
- **Do** keep primary actions inside the thumb arc with ≥8px of clearance from neighbours.
- **Do** let a long label wrap. A wrapped heading is better than an ellipsis, and an ellipsis is better than an overflow.
- **Do** set a measurement — a texture, a count suffix, a unit — as data: caption or body scale, sentence case, no tracking. The Label treatment belongs to compartment labels and eyebrows; applied to a fact it shouts, and `PETITS MORCEAUX` wraps mid-phrase in a 390px row.
- **Do** give a toggle `aria-pressed`. A filter chip that only changes colour tells a screen-reader user nothing about which filter is on.
- **Do** give every empty state a way out of itself. A state that describes what will happen without offering the action is a dead end on the one screen whose whole job is the first entry.

### Don't:

- **Don't** use coral for anything but the emergency rail. Not errors, not destructive actions, not bad reactions.
- **Don't** give two materially different states the same tint.
- Keep the canvas and primary tokens paired across themes.
- **Don't** hide content in a horizontal scroller without a visible affordance — and never nest one inside a link. Scroll containers are not keyboard-focusable in Safari or Firefox, which is where this product's users are.
- **Don't** set a data label or a counter in Fraunces. The display serif is for feeling, not for facts.
- **Don't** put a 1px border under a wide soft shadow.
- **Don't** add a radius value outside the closed scale.
- **Don't** reach for bounce or elastic easing for ambient motion. Overshoot belongs to the single celebration curve; everything else decelerates exponentially.
- **Don't** put an eyebrow above a heading. Where a label is the compartment's only heading it is doing real work; stacked above a title it is decoration.
- **Don't** use an emoji or a unicode glyph where an icon belongs. Icons are drawn, from one library, at one stroke weight.

### Documented deviations

Three places knowingly depart from the rules above. Each is narrow, and each is
here so it does not get "fixed" later.

- **Allergen chips are 32px, not 44px.** Secondary inline chips only. At 44px
  they wrapped to three rows and pushed the parent's actual data below the fold
  on a 390×844 screen. 32px with 8px separation still clears WCAG 2.5.8's 24px
  floor.
- **The pediatrician summary carries a document header above its heading.** It
  is letterhead on a print-first artifact — a sheet handed across a desk has to
  say what it is and when it was edited — not a kicker decorating a screen
  title. It is the only eyebrow this system endorses; any other is a defect,
  not a precedent.
- **The print stylesheet leaves the palette.** `PrintShell` sets 11pt type,
  pure `#000` on `#fff`, and a 12px print body size. Ink on paper is a
  different medium: the pastel compartments waste toner and read worse than
  black type, and physical point sizes are not the screen ramp. The detector
  flags these as off-scale; they are print-only and deliberate. The type-ramp
  lint skips the `font-size` declarations of a print-only `@media` block
  (`@media print`, `@media only print`) for the same reason. A `print:` class
  is still held to the screen ramp.
