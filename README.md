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
- `menu-buttons`: The row of menus at the top of an app, such as File, Edit and View, in five variations: gliding, gooey, cascading, glass, or folded into one button.
- `title-bar`: The bar at the top of an app window, with a title that rolls to the next one and Windows or Mac buttons, in four variations: flat, a search box, floating islands and glass.
- `activity-bar`: The column of icons at the edge of an app that switches between its views, with badges and names, in five variations: line, fill, gooey, magnify and expand.
- `file-tree`: Files and folders to open and look through with the mouse or keyboard, with icons per file type and change marks, in four variations: default, lines, cascade and gooey.
- `editor-tab`: Tabs of files over Microsoft's Monaco Editor, the one in VS Code, to edit, drag around, save and close, in four variations: default, notch, pill and gooey.
- `text-input`: One line of text with a label, a hint or an error, and a button that empties it, in five variations: ring, line, flood, a gliding caret and a spotlight.
- `tabs`: Tabs whose panel slides the way you went and springs to its new height, in five variations: pill, underline, gooey, folder and vertical.
- `message-prompt-box`: Chat messages whose words fade in as an answer comes, and the box to write the next one with files and a stop button, in five variations: default, gooey, minimal, glow and glass.
- `ai-model-picker`: A button that shows the chosen AI model and opens the others, grouped by maker and searchable, in four variations: list, gooey, cards and a drum to turn.
- `status-bar`: The thin bar along the bottom of an app, whose labels roll over when they change, in five variations: default, wave, gooey, islands and glass.
- `confirm-dialog`: Asks before something happens, waits while it does and says so when it fails, in five variations: default, gooey, hold, flip and glass.
- `multi-line-text-field`: Room for more than one line, which grows as you type and counts your letters, in five variations: ring, line, a drawn outline, ruled paper and a spotlight.
- `resizable-split-panels`: Panels with dividers to pull with the mouse, a finger or the arrow keys, in five variations: default, grip, gooey, elastic and cards.
- `list`: Sections that open and close on their own, so any number can be open at once, in five variations: default, cards, rail, gooey and fold.
- `tool-call-card`: One tool an AI called in a chat: how it is going, a question when it needs your OK, and what went in and came out once you open it, in five variations: default, inline, gooey, glow and steps.
- `markdown`: Markdown as components, safe for text you did not write and shown while an AI answer still comes in, in five variations: default, article, fold, cards and terminal.
- `code-rendering`: Code with colors, line numbers, marked lines and a copy button, in five variations: default, cascade, typed out, focus and glass.
- `node-graph`: Nodes joined by lines that people can edit: drag, join, rename, add, delete, undo, move around and zoom, in five variations: default, flow, gooey, step and blueprint.
- `command-palette`: A window that finds and runs any command, with groups, lists inside lists and a hotkey, in five variations: default, gooey, cascade, spotlight and glass.
- `breadcrumbs`: The way to where you are, with menus to the places beside it and a middle that folds away, in five variations: default, arrows, gooey, fold and glass.
- `diff-viewer`: Old and new code side by side or in one column, with buttons to accept or reject each change, in five variations: default, cascade, slider, focus and glass.
- `terminal-panel`: Terminal tabs with a prompt, colors, a history and a dot for what is still running, in five variations: default, type, crt, gooey and glass.
- `problems-panel`: Errors and warnings by file, with filters and a button that fixes them, in five variations: default, tree, cards, gooey and glass.
- `source-control`: Changed files to stage and commit, with branches, a message and a button that syncs, in five variations: default, cards, gooey, launch and glass.
- `keyboard-shortcuts`: A list of shortcuts to search and to record anew, with a warning when two are the same, in five variations: default, keycaps, gooey, cards and glass.
- `inspector`: A panel of numbers to pull, colors, sliders and switches for whatever is selected, in five variations: default, cards, tabs, gooey and glass.
- `chat-thread`: A conversation with an AI that follows new words, with copy, retry, edit and votes, in five variations: default, gooey, minimal, glow and glass.
- `thinking`: What an AI thinks before it answers, live and then folded into one line with the time it took, in five variations: default, peek, steps, gooey and glass.
- `agent-plan`: The steps an AI is working through, with what is done, failed or next, in five variations: default, rail, gooey, focus and glass.
- `permission-request`: A card that asks before an AI does something: once, always or not at all, in five variations: default, gooey, stamp, glow and glass.
- `sources`: The sources of an answer, with numbers in the text that show each one, in five variations: default, stack, list, gooey and glass.
- `context-meter`: How much of a model's memory, a budget or a plan is used, and what uses it, in five variations: default, bar, cells, liquid and gauge.
- `voice-input`: A button that records your voice and moves with it, in five variations: default, line, gooey, rings and glass.
- `kanban-board`: Columns of cards to drag with a pointer, a finger or the keyboard, in five variations: default, lanes, gooey, compact and glass.
- `date-picker`: A calendar for one day or a range, with times, limits and full keyboard control, in five variations: default, gooey, flip, months and glass.
- `charts`: Lines, bars, areas and donuts with a tooltip, a legend that hides series and a table, in five variations: default, soft, glow, sketch and glass.
- `activity-timeline`: Who did what and when, by day, with more to open and older entries to load, in five variations: default, cards, sides, gooey and compact.
- `calendar-schedule`: A day, week or month of events to drag, stretch and add, in five variations: default, solid, gooey, flip and glass.
- `filter-builder`: Rules that find what you look for, with fields for text, numbers, dates and choices, in five variations: default, chips, sentence, gooey and glass.
- `settings-panel`: Settings by section, with a bar that comes up to save or undo what changed, in five variations: default, page, cards, gooey and glass.
- `account-switcher`: Shows who is signed in, and changes to another account or workspace, in five variations: default, gooey, stack, flip and glass.
- `avatar-group`: People on top of each other with their status, and a list of those who don't fit, in five variations: default, spread, wave, gooey and rings.
- `onboarding-tour`: Points at parts of a page one after the other, and says what they are for, in five variations: default, gooey, pulse, outline and glass.
- `empty-state`: What shows where there is nothing yet, with a moving picture and a way to begin, in five variations: default, stack, gooey, orbit and grid.
- `data-grid`: A table with columns to sort, stretch and hide, rows to find and pick, and cells to edit from the keyboard, in five variations: default, striped, cards, gooey and glass.
- `json-viewer`: Data as a tree to fold, search and copy from, which lights up what has changed, in five variations: default, columns, raw, gooey and glass.
- `gantt-chart`: Tasks as bars on a calendar to pull and stretch, with lines to what has to be done first, in five variations: default, milestones, compact, gooey and glass.
- `pivot-table`: Raw rows added up by any two fields, which can be picked and swapped on the spot, in five variations: default, heatmap, bars, bubbles and glass.
- `response-compare`: Two to four answers next to each other, to pick the better one without knowing who wrote it, in five variations: default, stacked, swipe, gooey and glass.
- `prompt-library`: Prompts to search, star and fill in, each of which opens into a small form, in five variations: default, list, palette, gooey and glass.
- `agent-runs`: AI agents that work at the same time, each with its steps, its time and a way to stop it, in five variations: default, cards, compact, gooey and glass.
- `memory-manager`: What an AI remembers about somebody, to read, change, pin and forget, in five variations: default, chips, cards, gooey and glass.
- `image-generator-panel`: A prompt with shapes and styles, and pictures that clear up out of a mist as they arrive, in five variations: default, filmstrip, focus, gooey and glass.
- `block-editor`: A page made of blocks: type / for headings, lists, tasks, quotes and code, and pull blocks to move them, in five variations: default, outlined, document, gooey and glass.
- `spreadsheet`: Cells with formulas, a selection that glides, a corner to fill from and copy and paste with other sheets, in five variations: default, minimal, dark, gooey and glass.
- `file-manager`: Files and folders as a grid, a list or columns, to pull into folders, rename and delete, in five variations: default, cards, compact, gooey and glass.
- `upload-queue`: Files on their way in a corner of the page, with how far they are and a second try for what failed, in five variations: default, stack, bar, gooey and glass.
- `version-history`: Older versions of something to look at, play through and bring back, in five variations: default, slider, list, gooey and glass.
- `find-and-replace`: A field that finds words in a text, jumps from hit to hit and replaces one or all of them, in five variations: default, popover, sidebar, gooey and glass.
- `image-cropper`: A frame to pull over a picture, with shapes that it springs into, in five variations: default, circle, corners, gooey and glass.
- `media-timeline`: Tracks with clips to move and trim, a line that plays along and ends that snap together, in five variations: default, compact, waveform, gooey and glass.
- `comment-thread`: Pins on a picture or a page, each with a small conversation to answer and to settle, in five variations: default, sidebar, bubble, gooey and glass.
- `live-cursors`: The pointers of everyone else on the page, with their names and what they write, in five variations: default, bubble, spotlight, gooey and glass.
- `notification-center`: A bell with a number that opens a list to read, filter and push away, in five variations: default, panel, grouped, gooey and glass.
- `share-dialog`: A window to invite people, say what each can do and copy the link, in five variations: default, popover, sheet, gooey and glass.
- `mention-menu`: A text field that offers people while you type @, and keeps their names in one piece, in five variations: default, cards, compact, gooey and glass.
- `video-call-grid`: The tiles of a call, which make room for each other and for whoever speaks, with its buttons, in five variations: default, speaker, floating, gooey and glass.
- `app-sidebar`: The pages of an app in groups, with a mark that slides to the open one and a bar that folds to its icons, in five variations: default, icons, floating, gooey and glass.
- `multi-step-wizard`: A long form in short pages that slide, which goes on once a page is right, in five variations: default, sidebar, progress, gooey and glass.
- `api-key-manager`: Keys for an API to make, copy once and take back, in five variations: default, cards, compact, gooey and glass.
- `usage-meter`: How much of a plan is used, with bars that turn yellow and red before something runs out, in five variations: default, rings, stacked, gooey and glass.
- `incident-status-page`: Whether everything works, how it was in the last weeks and what went wrong, in five variations: default, list, map, gooey and glass.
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
- `mei-icons`: Icons as components, with a size and a color.
- `mei-logos`: Logos as components, in any color or in their brand's own.
- `window-light`: Low sun through a window, landing on a dark wall, in seven color variants, four patterns, three looks and four animations.
- `ripple`: Rings on dark still water that bend the reflection of one lamp, in seven color variants, four patterns, three looks and four animations.
- `curtain`: A heavy stage curtain under one spotlight, in seven color variants, four patterns, three looks and four animations.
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
- `magnet`: Iron filings that line up around the poles of a magnet, in seven color variants, four patterns, three looks and four animations.
- `silicon`: The fine circuits of a chip that change color under a lamp, in seven color variants, four patterns, three looks and four animations.
- `mirror-ball`: A mirror ball that throws spots of light on the wall, in seven color variants, four patterns, three looks and four animations.
- `dither-cloud`: Banks of clouds drawn in dithered dots, lit by a low sun, in seven color variants, four patterns, three looks and four animations.
- `dither-knot`: A thick knot that turns in the dark, shaded in dithered dots, in seven color variants, four patterns, three looks and four animations.
- `dither-drape`: Heavy cloth in deep folds, shaded in dithered dots, in seven color variants, four patterns, three looks and four animations.
- `dither-ribbon`: Wide ribbons that twist through the dark, shaded in dithered dots, in seven color variants, four patterns, three looks and four animations.
- `ascii-helix`: DNA made of characters, with its strands joined by the letters A, T, C and G, in seven color variants, four patterns, three looks and four animations.
- `ascii-tree`: A tree made of characters that sways and loses its petals, in seven color variants, four patterns, three looks and four animations.
- `ascii-city`: A city at night made of characters, with lit windows that mirror in the water, in seven color variants, four patterns, three looks and four animations.

## License

MIT
