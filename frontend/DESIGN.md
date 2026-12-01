# DESIGN.md — Disaster-Aware Travel Planner

> Atlassian Design System, adapted for this app, then revamped twice.
> The **Airy revamp** section at the end is the current design and wins
> wherever it disagrees with anything above it. Token-first, light theme.
> Source: Atlassian `DESIGN.md`, version alpha, revision 0.0.7.
> Read this before drawing or building any screen. If a choice is not in here,
> it is a decision to make, not a default to invent on the spot.

## What changed from Atlassian (the adaptations)

These are the only deliberate departures from the Atlassian file. Everything
else follows it as written.

1. **Font: Atlassian Sans is proprietary and not available to us.** Product
   text uses the **system font** (SF Pro on iOS, Roboto on Android) at the
   same sizes and weights. Atlassian weight 653 becomes 600 semibold /
   700 bold in React Native. Charlie Display / Charlie Text are not used;
   screen titles use the system font at heading weight.
2. **Body text is bigger.** Atlassian body is 14px (web). Mobile body is
   **17pt** per Apple HIG and our research. The whole type scale is
   remapped to points below.
3. **Touch targets are bigger.** Atlassian minimum is 32px. Mobile minimum
   here is **48x48dp** (Apple 44pt, Material 48dp).
4. **Brand stays Atlassian blue `#1868DB`** for primary actions, links and
   selected state. It is one token; swapping it later (for example to pine)
   means changing `brand` in one place, not re-deciding the system.
5. **Light theme only for now.** Dark mode tokens come later; do not invent
   dark colours per screen.
6. **Dropped, not needed in v1:** chart tokens (no charts), code tokens
   (no code UI), discovery role (no beta features), Rovo tokens, avatar
   groups, tables.

## Colours

Neutrals carry 80-90% of the canvas. Colour carries meaning, never decoration.

### Neutrals and surfaces

| Token | Hex | Use |
| --- | --- | --- |
| `surface` | `#FFFFFF` | Page and card fill |
| `surface-sunken` | `#F8F8F8` | Well inside a page (grouped panel), never the page background |
| `text` | `#292A2E` | All paragraph and body copy |
| `text-subtle` | `#505258` | Labels, metadata, never long prose |
| `text-subtlest` | `#6B6E76` | Placeholders, hints |
| `border` | `#0B120E24` | Hairline dividers |
| `border-bold` | `#7D818A` | Stronger divider |
| `border-input` | `#8C8F97` | Field outline |
| `border-focused` | `#4688EC` | 2px focus ring |
| `link` | `#1868DB` | Text links |

### Semantic roles — what they mean in this app

Each role has the same four anchors: `text-<role>`, `icon-<role>`,
`border-<role>`, filled `background-<role>-bold`. Use the role that matches
the meaning, never an accent ramp as a substitute.

| Role | App meaning | Background | Text | Icon | Border |
| --- | --- | --- | --- | --- | --- |
| `brand` | Primary action, link, selected state | `#1868DB` bold | `#FFFFFF` on bold | `#1868DB` | `#1868DB` |
| `danger` | **Red alert: high alert, road blocked, trip unsafe.** Destructive actions | `#FFECEB` | `#AE2E24`, bolder `#5D1F1A` | `#C9372C` | `#E2483D` |
| `warning` | **Yellow alert: watch, may change.** Pre-action caution | `#FFF5DB` | `#9E4C00`, bolder `#693200` | `#E06C00` | `#E06C00` |
| `success` | Safe, confirmed, done | `#EFFFD6` | `#4C6B1F`, bolder `#37471F` | `#6A9A23` | `#6A9A23` |
| `information` | Neutral notice, extra context | `#E9F2FE` | `#1558BC`, bolder `#123263` | `#357DE8` | `#357DE8` |

Rules:

- On bold filled backgrounds text is `text-inverse` (`#FFFFFF`).
  **Exception:** `background-warning-bold` (`#FBC828`) is light yellow, so
  text on it is dark `#292A2E` (`text-warning-inverse`).
- For inline alert messages (tinted background + icon + title + body),
  keep **body copy in neutral `text`**. Do not tint paragraphs yellow on a
  yellow panel or red on a red panel.
- **Never use colour alone to mean something.** Every alert pairs colour
  with a word and an icon (and position): "High alert" + warning icon +
  red panel, never a red panel on its own. About 1 in 12 men cannot tell
  red from green.
- Accent ramps (`background-accent-*`) are decoration only: tags, file-type
  chips, avatar chips. Never use `background-accent-red-*` for an error;
  that is `background-danger-*`.

## Typography

System font everywhere. One family, different weights. Sentence case for
every user-visible string: titles, headings, buttons, tabs, labels,
lozenges. No Title Case, no ALL CAPS, no letter-spaced uppercase eyebrows.

| Role | Size / weight / line height | Use |
| --- | --- | --- |
| Screen title | 28pt, 700, 34 | Screen title, e.g. "Your trip to Hunza" |
| Section title | 22pt, 600, 28 | "Today, day 2", "What changed" |
| Heading | 20pt, 600, 25 | Card titles, alert titles |
| Body | 17pt, 400, 25 | Itinerary descriptions, alert explanations |
| Secondary | 15pt, 400, 20 | Times, places, secondary info |
| Caption | 12pt, 400, 16 | "Updated 2 hours ago", field labels |
| Button label | 17pt, 600, 22 | Button text |
| Metric | 28pt, 700, 32 | Big numbers: cost total, days |

Rules:

- Body text never goes below 17pt to "fit more in". Captions at 12pt are
  the floor, for metadata only.
- Paragraphs and list items are always in `text`. Never use `text-subtle`
  for body copy to "differentiate it from headings"; size and weight
  already do that.
- Left-align body text. Never centre long text, never justify it.
- Weights come from the tokens only: 400 regular, 500 medium (text beside
  icons, buttons), 600 semibold / 700 bold (headings, lozenges). Never
  hand-author a weight.
- Leave room for translated strings to grow about 30% longer without
  breaking layout or truncating mid-word.

## Layout and spacing

8px-base grid. Every distance on the canvas lands on a token step. No
off-grid values like 13 or 10.

| Token | dp | Use |
| --- | --- | --- |
| `space-050` | 4 | Tight gaps: icon to label |
| `space-100` | 8 | Inside a card, between related items |
| `space-150` | 12 | Label to field |
| `space-200` | 16 | Screen margin, card padding, between cards |
| `space-300` | 24 | Between sections |
| `space-400` | 32 | Between major sections |
| `space-500` | 40 | Large gaps only |

Rules:

- Screen margin is 16dp on phones. Text never touches the edge.
- Spacing between groups is larger than spacing inside a group. A heading
  sits close to its own content and far from the next section.
- One column on a phone. Stack vertically, most important first.
- Respect safe areas (notch, home indicator) with `SafeAreaView`; never
  hard-code top padding to guess the notch.
- Start with too much white space, then remove some. Generous space feels
  calm, which is exactly what a disaster-aware app needs.

## Shapes

Choose radius by what the thing is, not by taste.

| Token | px | Component class |
| --- | --- | --- |
| `radius-xsmall` | 2 | Badges, checkboxes |
| `radius-small` | 4 | Lozenges, tags, tooltips, compact buttons |
| `radius-medium` | 6 | Buttons, inputs, selects, nav items |
| `radius-large` | 8 | Cards, in-page containers, dropdowns |
| `radius-xlarge` | 12 | Modal dialogs, large containers |
| `radius-full` | pill | Avatars, pills, user-related UI |

- Focus ring: 2px `border-focused` (`#4688EC`), offset 2px from the
  component, ring radius = component radius + 2px. Never remove focus
  outlines without replacing them with this ring.
- Borders: 1px default hairline, 2px for selected state (paired with
  `border-selected` colour), 2px for focus. Never use a thick coloured
  left border as the sole callout emphasis; use a semantic surface plus a
  role icon instead.

## Elevation and depth

Four planes. Raising is an intentional choice, not decoration.

| Plane | Surface | Shadow | Use |
| --- | --- | --- | --- |
| Default | `surface` | none | Flat canvas. Cards here use borders, not shadows |
| Raised | `surface-raised` | `shadow-raised` | Movable cards only. At most one raised region per screen |
| Overlay | `surface-overlay` | `shadow-overlay` | Modals, dialogs, dropdowns, toasts |
| Sunken | `surface-sunken` | none | Well grouping content inside a page. Never the page background |

- Page canvas is always `surface` (`#FFFFFF`). "Grey page, white cards"
  is a drift pattern; the Atlassian pattern is "white page, bordered
  cards, optional sunken wells inside".
- Pair every raised surface with its shadow, every overlay with its
  shadow. Never hand-author a box shadow.
- Prefer borders and whitespace for grouping before reaching for
  elevation.

## Components

Recipes for the components this app actually uses. Token bindings first,
behaviour second.

### Button

- **Primary:** `background-brand-bold` (`#1868DB`), `text-inverse`.
  One primary action per section. If you want two, one of them is
  `default`.
- **Default:** `background-neutral-subtle`, `text-subtle`, 1px `border`.
- **Subtle:** transparent background, `text-subtle`. Reach for this (or a
  styled link) before inventing a "text-only" button.
- **Warning:** `background-warning-bold` (`#FBC828`), dark text
  `#292A2E`. Only for warning actions.
- **Danger:** `background-danger-bold` (`#C9372C`), `text-inverse`. Only
  for destructive actions.
- Minimum height 48dp, minimum width 48dp, `radius-medium` (6px),
  `space-100` padding inside, `space-150` horizontal padding.
- Sentence case, imperative verbs: "See safer plan", "Keep my plan",
  "Save trip". Never "Submit", "OK", "Click here".
- Never hand-author hover/pressed fills; every appearance has matching
  `*-hovered` / `*-pressed` tokens.

### Alert banner (SectionMessage)

The most important component in this app. Anatomy: role icon, title,
supporting text, one or two link-style actions.

- **Yellow Watch:** `background-warning` (`#FFF5DB`) + `icon-warning` +
  title in `text`, body in `text`. Title example: "Watch: heavy rain
  expected in Hunza". Body: what, where, when, in plain words.
- **Red High alert:** `background-danger` (`#FFECEB`) + `icon-danger` +
  title in `text`, body in `text`. Title example: "High alert: landslide
  risk on the Hunza road". Body: the reason, what exactly changes, and
  the next action.
- Never omit the icon. Never tint body text in the role colour.
- Never use the error variant for a validation problem; that belongs in
  a form error message beside the field.
- On a red alert the primary action ("See safer plan") must beat the
  explanation in the hierarchy. The action sits at the top, full-width.

### Lozenge (status chip)

Semantic status only: "Watch", "High alert", "Safe", "Changed".

- Semantic background (`background-warning`, `background-danger`,
  `background-success`) + matching `border-<role>` + `text-<role>-bolder`.
- Always a visible 1px border. Never a fill-only pill.
- Sentence case, `body-small` (12pt) at 400, or 500 for emphasis.

### Tag (decorative chip)

Decorative classification only: interest tags (nature, adventure,
culture, food, trekking), destination labels.

- Transparent background + accent border + accent icon. Never a filled
  pill with a semantic-looking background. Never use a tag for a status;
  that is a lozenge.

### TextField (trip setup)

- Always a visible label above the field (`text-subtle`, `body-small`).
  Placeholder-as-label is banned; placeholders are hints, not labels.
- `background-input` (`#FFFFFF`), 1px `border-input`, `radius-medium`,
  17pt body text, placeholder in `text-subtlest`.
- Focused: 2px `border-focused`. Invalid: `border-danger` plus a
  `form-error-message` in `text-danger` beside the field.
- Helper text in `text-subtlest`, `body-small`.

### Card

- Itinerary day card, destination card, hotel card: `surface` fill,
  1px `border`, `radius-large` (8px), `space-200` (16dp) padding.
- `surface-raised` + shadow only when the card is movable (drag to
  reorder a day). Otherwise bordered, never shadowed.
- Never nest a card inside a card.

### Modal / Dialog (repair proposal review)

- Centred overlay on a blanket (`#050C1F75`), `surface-overlay` +
  `shadow-overlay`, `radius-xlarge` (12px).
- Header, body, footer as separate regions. Header: "Review safer plan",
  22pt semibold. Body: what changes, old vs new, cost difference.
  Footer: primary "Accept safer plan", default "Keep my plan".
- `Esc` / backdrop dismiss returns to the itinerary; the user is never
  stuck in a modal.

### Empty state

Sentence-case heading + explanatory body + explicit next-step CTA.
Never "No data" or "Nothing here yet" alone. Example: "No trips yet" /
"Plan your first trip to the north." / Button "Plan a trip".

## Screen map

How the nine screens use this system.

| Screen | Components | Key tokens |
| --- | --- | --- |
| Trip setup | TextField, tags (interests), primary button | `border-input`, `text-subtle` labels |
| View itinerary | Cards (day, destination), lozenges (status), metric (cost) | `surface`, `border`, `radius-large` |
| Yellow alert | SectionMessage warning + 1-2 actions | `background-warning`, `icon-warning` |
| Red alert | SectionMessage danger + repair options | `background-danger`, `icon-danger` |
| Review repair proposal | Modal, old vs new cards, cost metric | `surface-overlay`, `background-success` for what improves |
| Edge cases | Empty state, error SectionMessage, offline notice | `background-information` for neutral notices |

## Voice and tone

Active, short, plain, human. Explain what is happening and what the user
can do.

- Imperative verbs on buttons: "Save", "See safer plan", "Keep my plan".
- Errors are reason + fix: "We can't reach the advisory service. Check
  your connection and try again." Never "Oops, something went wrong."
- Descriptive link text: "Learn how advisories are checked", never
  "Learn more" or "Click here".
- Sentences short, about 15 words. Plain words over jargon; define a
  term on first use if it must appear.
- No apologies on the user's behalf ("we're sorry", "unfortunately")
  unless the system genuinely caused the problem, and then briefly.
- Not playful in moments of friction (errors, destructive confirmations).
  Save warmth for empty states and success moments.

## Accessibility

WCAG 2.2 AA is the floor.

- Contrast: normal text 4.5:1, large text 3:1, icons and borders 3:1.
  Semantic tokens already satisfy AA; never override a token text colour
  with an off-token hex.
- Never rely on colour alone. Status always pairs colour with an icon, a
  word, and a position.
- Visible focus ring on every focusable element (see Shapes).
- Text must scale to 200% without breaking layout. In React Native leave
  `allowFontScaling` true and use `minHeight`, never fixed heights, on
  text containers.
- Every icon-only control has an accessible name. Decorative icons are
  hidden from assistive tech.
- Dynamic changes (a new alert, a repair result) are announced to screen
  readers via a polite region; assertive only for genuinely urgent
  failures.
- One heading per screen; never skip heading levels.

## Motion

Motion clarifies what changed, why, and what to do next. Never decoration.

- Interactions 50-150ms, transitions 150-400ms, exit faster than
  entrance. Ease-out for entrances, ease-in for exits.
- Animate `transform` and `opacity` only, never layout properties.
- Respect `prefers-reduced-motion`: disable non-essential motion, replace
  with instant state changes. The app must be fully usable with all
  motion off.
- No bounce or elastic easing in product UI. No auto-playing decorative
  loops.

## Do's and Don'ts (the ones that bite)

| Do | Don't |
| --- | --- |
| Hex anchored to a token (`text` → `#292A2E`) | One-off hex with no token mapping |
| Padding / margin / gap on a `space-*` step | `padding: 13` or any off-grid value |
| Radius from `radius-*` by component class | `border-radius: 10` not aligned to a token |
| `surface` page, bordered cards on top | Grey page with white cards |
| Semantic tokens for status (`*-danger-*`, `*-warning-*`) | Accent ramp used as a status |
| Alert: semantic background + neutral text + role icon | Yellow prose on a yellow panel |
| Sentence case everywhere | Title Case, ALL CAPS, letter-spaced eyebrows |
| Body copy in `text` | Body copy in `text-subtle` |
| One primary action per section | Two competing primary buttons |
| Status as a lozenge with a visible border | Tag used for status, fill-only pill |
| Real content in every mock and screenshot | Placeholder or invented copy |
| 48x48 touch targets | 32px targets copied from the web system |

## Airy revamp (the current design, user-approved)

This is the design the app ships today. It replaces the earlier Ink
pass, which made near-black the default surface for controls and was
rejected by the user as heavy and dated. The base Atlassian system
below still supplies the semantic roles, the type discipline, the
spacing grid and the accessibility floor. This section records where
the app deliberately departs from it and why.

### The reference rule

The user pointed at the travel-app references this design is measured
against. Comparing those screens to the previous build named the
problem, and it was not "wrong colours": it was **tone and
structure**.

| Reference does | This app now does |
| --- | --- |
| Pure white page | `canvas` is `#FFFFFF`, not beige |
| Cool neutral greys | Cool greys (`#F4F4F6`, `#EDEDF0`). A warm grey next to blue looks dingy |
| Accent is **solid** on the one active thing | Picked chips and priority cards are solid brand with white text |
| Almost no shadow; space separates blocks | `elevation.card` is 0.04 opacity. Separation is whitespace first |
| 20pt screen margins | `home.screenMargin` is 20 |
| Pill field, wide photo card | Pill field, 200pt photo card |
| Big tight headline, small everything else | `display` 32/700 tracking -1, body 17, captions 12 |

The most damaging specific mistake in the previous pass was using a
pale `brandSoft` tint to mean "selected". On a white page a pale tint
reads as **disabled**, not as chosen. Solid brand means selected; a
quiet grey means at rest; there is no third state.

### The one rule

**No black or near-black surfaces, with one deliberate exception.**
Every painted surface is white, cool grey, or brand. The exception is
the bottom tab bar, which the user asked to keep: the dark floating
pill with its travelling disc is the one custom piece of motion in the
app, and it sits on top of the content rather than inside it.

### Colours

| Token | Hex | Use |
| --- | --- | --- |
| `canvas` | `#FFFFFF` | Page. Pure white |
| `surface` | `#FFFFFF` | Cards, sheets, bars |
| `muted` | `#F4F4F6` | Search bars, quiet chips, icon discs |
| `field` | `#F4F4F6` | Input wells |
| `text` | `#111114` | Body and titles, cool near-black |
| `textSubtle` | `#63636E` | Secondary copy |
| `textMuted` | `#7A7A86` | Labels, placeholders. Darkened until it cleared 3:1 on a field |
| `brand` | `#1868DB` | The one action colour, used solid |
| `blanket` | `#0A1018` | Photo wash only, never a surface |

### Shape and depth

- **Pills** for every button, chip and tab indicator.
- `radius.surface` (18) for cards and sheets; `radius.control` (12) for inputs.
- **Shadow is whisper-quiet.** Cards lift at 0.04 opacity. If a layout
  needs a border or a shadow to tell two blocks apart, the spacing is
  wrong, not the shadow.
- One saturated shadow, under the primary button.

### Type

`display` 32/700 tracking -1 leads Home. `question` 28/700 leads a
wizard step. `sectionTitle` 19/700, `heading` 17/600, body 17/400,
secondary 14, caption 12. The gap between display and caption is
deliberate: reference apps get their polish from a large leading
element followed by small supporting text, not from evenly sized
everything.

### Components

- **Home has one action, and it is not a circle.** My trips, Alerts
  and Settings are in the tab bar, so Home does not repeat them. An
  earlier revision put four shortcut circles under the greeting and an
  account and settings icon in the header; both were removed as
  duplicates of the tab bar. Planning a trip lives in the section row
  as a quiet "Plan a new trip" link, which keeps it in sight without
  adding another block to the page.
- **NextTripCard:** a 200pt photo card. Safety lozenge in the corner,
  name and dates on a wash at the bottom. The photo is the card.
- **Primary button:** brand pill, white label, brand shadow, pressed
  darkens and compresses.
- **Bottom sheet** for the city picker; transform-only rise.
- **Bottom tab bar:** the original dark pill with the travelling disc,
  restored at the user's request.

### Motion

Press feedback is a 0.97 scale plus a colour change; list rows and
segments stagger by 40ms. Transform only, never opacity, because an
element at opacity 0 is hidden from screen readers and from automated
tests. Reduced motion turns all of it off.

### Copy changed by the revamp

Build-order copy is gone from the codebase: `"This screen is next."`,
`"The real plan screen is next."` and `"Picks the 3 cheapest places
for now."` were replaced with copy about the user's trip.

## Open questions

- **Dark mode:** tokens not decided yet. Ink chrome is not dark mode: it
  is a dark surface inside a light theme, with light-theme text tokens on
  it. A real dark theme still needs its own token set; do not derive one
  from the ink values per screen.
- **Display font for titles:** system font for now. A display font is a
  later decision, not a per-screen experiment.
- **Urdu:** if Urdu ships, strings grow and layout must mirror
  (right-to-left). Treat every string as translatable from day one; never
  concatenate sentence fragments.
