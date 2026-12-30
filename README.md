# MeiUI

Open-source animated React components for [shadcn](https://ui.shadcn.com), built with Motion.

See them live, and copy the exact install command, at https://meiui.jshmlnd.dev.

## Install

```bash
npx shadcn@latest add https://meiui.jshmlnd.dev/r/<name>.json
```

For shadcn projects on Tailwind v4 that use the Radix base (`npx shadcn@latest init --base radix`).

## Components

- `search-dock`: Search bar with a command-style modal.
- `stat-card`: Gradient stat card with count-up value and a fanning stack.
- `pricing-card`: Pricing card with a monthly/yearly toggle and animated price.
- `notification-stack`: Animated stack of dismissible notification cards.
- `cookie-consent`: Cookie consent card that morphs into a pill.
- `payment-confirm`: Payment confirmation card with pending, sent and failed states, in three looks: plain, a rainbow wave, or a credits top-up with a green burst.
- `github-star-button`: Star button with a pop, ring burst and rolling digit counter.
- `celebrate-button`: Button that bursts into confetti and a check mark on click.
- `file-dropzone`: Drag-and-drop upload zone with validation and a selected-files list.
- `invite-form`: Invite card with email validation, an animated role menu and an access tooltip.
- `faq-accordion`: Single-open accordion of rounded cards with a plus/minus toggle and animated height.
- `color-picker`: Color picker with saturation area, hue and opacity sliders, format switching, recent colors and swatches.
- `media-calendar`: Month calendar with artwork thumbnails that morph into a detail card with replace and remove actions.
- `gooey-pill`: Pill nav with one stretchy blob that overshoots on a spring.
- `notify-button`: Subscribe toggle with a ringing bell, popping badge and rolling label.
- `command-status`: Terminal command pill with a live timer and a drawn check or cross.
- `code-input`: One-time-code field of digit boxes with blinking caret, pop-in digits and invalid shake.
- `scrub-slider`: Drag-to-scrub value pill with spring fill and a change bubble.
- `slide-to-confirm`: Drag-to-confirm thumb with pending and success states.
- `task-checkbox`: Todo, done and cancelled task checkbox with a drawn check and strike-through.
- `swipe-list`: Rows that swipe left to reveal Archive and Delete actions, with keyboard support.
- `logo-marquee`: An endless row of logos from image files, icon libraries or SVG components.
- `dither-wave`: Flowing waves drawn in a retro ordered dither, behind your content.
- `ascii-waves`: A background of waves made of ASCII characters.
- `shader-gradient`: Smooth, flowing gradients: pools of color that drift and melt into each other.
- `shader-ray`: Smooth, flowing rays of colored light that fan out from the top edge.
- `button`: Fourteen buttons in one: plain styles, actions with progress, toggles, a stepper, sign in / sign up and a menu.
- `dropdown`: Five animated dropdowns in one: a select, a form field, a split button, an activity card and a gooey select.
- `navigation-menu`: Site or app navigation as a collapsible sidebar, a responsive navbar, a mega menu or a magnifying dock, with optional icons and submenus.
- `footer`: A page footer in five layouts: link columns, a single row, centered, with a newsletter form, or over a giant wordmark.
- `toast`: Animated toasts you call from anywhere: one that asks to accept or decline, one that follows a promise, one that counts down, and one that stays until closed.
- `floating-label-input`: Text field or dropdown whose label springs up out of the way, with an error line that slides open.
- `animated-checkbox`: Form checkbox that squishes when pressed, fills with a spring and draws its check mark, with a partly selected state.
- `gooey-autofill`: Text field whose own suggestions drip out of it like liquid, in place of the browser's autofill popup.
- `neurolink`: Background of drifting nodes that link up, pass signals along and connect to the pointer.
- `vertical-accordion`: Books on a shelf that turn to show their cover.
- `dithering`: A slowly flowing gradient drawn in retro dithered dots, with six color variants or your own colors. Text in the middle is optional.
- `vortex`: Hero section with its text beside a turning vortex of dithered dots, in seven color variants.
- `cta-button`: Call-to-action button with a light running around its edge and an arrow badge that floods it on hover, in seven themes.
- `feature-cards`: Grid of feature cards that rises into view and reacts to the pointer, in four styles and seven themes.
- `scrollbar`: Animated scrollbar that replaces the browser's own, in a box or on the whole page, in four styles and seven themes.
- `tooltip`: Animated tooltips in five variations: plain, rich, keyboard shortcut, cursor and gooey.
- `toggle-group`: A row of options to pick one or several from, in five animated variations: pill, gooey, underline, keycaps and expanding icons.
- `search`: An animated search field in five variations: plain, morphing, gooey, typewriter and a panel of suggestions.
- `rich-text-editor`: A text editor with animated tools in four variations: toolbar, bubble, dock and slash menu.
- `loading-skeleton`: Animated placeholders in six layouts and four animations that adapt to the room they get and dissolve into your content.
- `pagination`: Page numbers in five animated variations: pill, gooey, underline, dots and a rolling counter, that shorten themselves to fit.
- `counter`: A number that animates into view and whenever it changes, in five variations: roll, count, flip, blur and gooey.
- `peek`: Hover a link to peek at what is behind it, in five variations. One card glides from link to link.
- `voxel-wave`: A land of tiny cubes with glowing waves rolling through it, in six color variants and three patterns.
- `light-streak`: Streaks of grainy light gliding along curved lines, in six color variants and three patterns.
- `browser`: A browser window around your own pages, with working tabs, an address that types itself and four variants.
- `terminal`: A terminal that types your commands, works on them and prints the answers, in four variants from a plain window to an old glowing screen.
- `application`: The window of a desktop app that springs out of its icon and folds back into it, with working views in four layouts.
- `id-card`: A 3D badge that drops in on its lanyard and swings when you pull it, with your own photo, name and color, in four looks.
- `visa-card`: A 3D bank card with your own bank, name and color, to drag around and turn over, in metal, plastic, glass or holographic foil.
- `badge`: A small label that pops in and springs to a new width when its text changes, in five variations: solid, soft, outline, dot and shine.
- `alert`: A message in the page whose icon is drawn as it arrives, for four kinds of news and in five variations: soft, solid, outline, bar and glow.
- `progress-bar`: Shows how far along something is, springing to each new value, in five variations: light, stripes, steps, gooey and a ring.
- `spinner`: Shows that something is going on, in six variations: ring, dots, bars, gooey, orbit and grid.
- `switch`: An on/off switch whose knob stretches as it crosses, in five variations: plain, flooding, gooey, icon and outline.
- `drawer`: A panel that comes in from any edge of the window and can be pulled shut, in five variations: plain, floating, elastic, swinging and glass.
- `image-viewer`: Small pictures that grow out of the page into a full-screen viewer to swipe, zoom and pull shut, laid out in four ways: grid, cover, strip and stack.
- `table`: A table whose rows travel to their new places when it is sorted, in five variations: plain, striped, grid, cards and a gliding highlight.
- `context-menu`: A menu on right-click, or on press and hold, in five variations: springy, gooey, cascading, radial and glass.
- `morph-text`: Text that turns from one word into the next, in four variations: traveling letters, blur, scramble and flip.
- `sliding-text`: A place in a line of text where one word slides away and the next takes over, in five variations: roll, letters, wheel, box and side.
- `gooey-text`: Large text that behaves like a liquid, in four variations: it melts, pools, drips and swells.
- `aurora`: Northern lights hanging in folds over a night sky, in seven color variants, four patterns, three looks and four animations.
- `nebula`: Clouds of glowing gas between the stars, in seven color variants, four patterns, three looks and four animations.
- `caustics`: Sunlight dancing on the floor of a pool, in seven color variants, four patterns, three looks and four animations.
- `marble`: Polished stone with veins of metal, in seven color variants, four patterns, three looks and four animations.
- `ridgeline`: Ridges fading into the mist under a low sun, in seven color variants, four patterns, three looks and four animations.
- `light-beam`: A beam of light that lands on a dark floor and spreads into the mist, in seven color variants, four patterns, three looks and four animations.
- `planet-rings`: A ringed planet with the sun behind it, in seven color variants, four patterns, three looks and four animations.
- `vinyl`: A record in the dark with one lamp shining across its grooves, in seven color variants, four patterns, three looks and four animations.
- `galaxy`: A spiral galaxy with a glowing core and dark dust along its arms, in seven color variants, four patterns, three looks and four animations.
- `glass-grid`: A wall of thick glass tiles with a line of light moving behind it, in seven color variants, four patterns, three looks and four animations.
- `carousel`: Slides that move with your finger all the way and carry on after a flick, in five variations: coverflow, deck, wheel, tunnel and parallax.
- `image-compare`: Two pictures on top of each other with an edge to pull across them, in five variations: bend, line, lens, blinds and pixels.
- `live-island`: A small dark pill for what is going on right now, such as a timer, a song or a delivery, which opens into a panel, in five variations: pill, gooey, notch, ring and stack.
- `wheel-picker`: Columns to spin with a finger, the mouse wheel or the keys, for a time, a date or a size, in five variations: drum, flat, lens, tape and gooey.
- `reaction-picker`: A button that offers a few emoji and takes the chosen one in as it flies over, in five variations: bar, arc, gooey, balloons and chips.
- `folder`: A folder that lets its photos and papers out when you press it, in five variations: folder, envelope, glass, box and sleeve.
- `scratch-card`: Something hidden below a cover that you rub, wipe, peel or tear off, in five variations: foil, frost, ink, peel and tear.
- `rating`: A rating to give by a press, a pull or the keys, or only to show, in five variations: stars, face, gooey, bars and coins.
- `decode-text`: A line that deciphers itself, whenever its words change or it is pointed at, in five variations: cipher, rain, redact, glitch and pixel.
- `text-link`: A link whose words answer when it is pointed at or focused, in five variations: roll, draw, flood, arrow and strip.
- `mei-icons`: Icons as components, with a size and a color.
- `mei-logos`: Logos as components, in any color or in their brand's own.
- `window-light`: Low sun through a window, landing on a dark wall, in seven color variants, four patterns, three looks and four animations.
- `ripple`: Rings on dark still water that bend the reflection of one lamp, in seven color variants, four patterns, three looks and four animations.
- `curtain`: A heavy stage curtain under one spotlight, in eight color variants, four patterns, three looks and four animations.
- `brushed-metal`: Brushed metal with light that breaks along its fine lines, in seven color variants, four patterns, three looks and four animations.
- `neon`: Bent neon tubes that light up the wall behind them, in seven color variants, four patterns, three looks and four animations.
- `wet-asphalt`: City lights on a wet road of real asphalt at night, in seven color variants, four patterns, three looks and four animations.
- `guilloche`: A fine engraving, as on the face of a watch, that shimmers under a lamp, in seven color variants, four patterns, three looks and four animations.
- `strands`: A sweep of fine glossy strands with one band of light, in seven color variants, four patterns, three looks and four animations.
- `colonnade`: A long hall with low sun falling between its columns, in seven color variants, four patterns, three looks and four animations.
- `agate`: A slice of banded stone with a light behind it, in seven color variants, four patterns, three looks and four animations.
- `projector`: The beam of a film projector in a dark, hazy room, in seven color variants, four patterns, three looks and four animations.
- `dither-butterfly`: Butterflies drawn in dithered dots that fly past, in seven color variants, four patterns, three looks and four animations.
- `walnut`: Polished dark wood whose grain lights up under a lamp, in seven color variants, four patterns, three looks and four animations.
- `laser`: A flat sheet of laser light that cuts through smoke, in seven color variants, four patterns, three looks and four animations.
- `fiber-optics`: A spray of fine glass fibers with glowing tips, in seven color variants, four patterns, three looks and four animations.
- `plasma`: Electric arcs that crackle through the dark, in seven color variants, four patterns, three looks and four animations.
- `silicon`: The fine circuits of a chip that change color under a lamp, in seven color variants, four patterns, three looks and four animations.
- `mirror-ball`: A mirror ball that throws spots of light on the wall, in seven color variants, four patterns, three looks and four animations.
- `dither-cloud`: Banks of clouds drawn in dithered dots, lit by a low sun, in seven color variants, four patterns, three looks and four animations.
- `dither-knot`: A thick knot that turns in the dark, shaded in dithered dots, in eight color variants, four patterns, three looks and four animations.
- `dither-drape`: Heavy cloth in deep folds, shaded in dithered dots, in eight color variants, four patterns, three looks and four animations.
- `dither-ribbon`: Wide ribbons that twist through the dark, shaded in dithered dots, in eight color variants, four patterns, three looks and four animations.
- `ascii-helix`: DNA made of characters, with its strands joined by the letters A, T, C and G, in eight color variants, four patterns, three looks and four animations.
- `ascii-tree`: A tree made of characters that sways and loses its petals, in eight color variants, four patterns, three looks and four animations.
- `ascii-city`: A city at night made of characters, with lit windows that mirror in the water, in seven color variants, four patterns, three looks and four animations.
- `hold-button`: A button for what can't be undone, which only acts when it is held long enough, in five variations: fill, ring, press, count and scan.
- `flip-button`: A button or link that turns to show its other side, such as a price, in five variations: cube, coin, blinds, peel and door.
- `vanish-button`: A delete button that destroys itself and leaves an undo that runs out, in four variations: dust, shred, crumple and suck.
- `submit-button`: A button that turns into its own progress and then into the answer, sent or failed, in four variations: ring, bar, gooey and steps.
- `undo-bar`: A bar that lets people take back what they just did while its time runs out, in four variations: ring, fuse, gooey and drain.
- `save-bar`: A bar that comes up while something is unsaved and shakes when someone tries to leave, in four variations: bar, island, gooey and stack.
- `poll`: One question whose results grow out of your vote, in four variations: bars, split, jars and dots.
- `pull-to-refresh`: A list to pull down for the news, with something that answers to every pixel, in four variations: drop, string, coil and dial.
- `password-field`: A field for a new password that shows how good it is while you type, in four variations: bars, lock, gooey and outline.
- `tag-input`: A field that turns the words you type into tags, in four variations: chips, gooey, stack and labels.
- `time-picker`: A time of day, chosen by its place in the day instead of by typing, in four variations: clock, sun, tape and gooey.
- `radio-cards`: One out of a few, each on a card with room to say what it is, in four variations: hop, gooey, hand and open.
- `amount-input`: A sum of money in large digits that move as you type, in four variations: pop, keypad, coins and gooey.

## License

MIT
