# Aurelia — Wedding Invitation & Video Scene Editor

A responsive **Wedding Invitation & Video Scene Editor** inspired by a carved floral stone archway, sweeping flower beds, glowing courtyard pavilion, and luminous iridescent blue butterflies at twilight.

Customize every theme color, font, overlay, scene transition, particle layer, wedding detail, event schedule, photo gallery, RSVP section, and background soundtrack—preview changes live across **Windows Desktop (16:9)**, **iPad (4:3)**, and **Mobile (9:16)** frames—and export a **project JSON config**, **video clip (`.mp4`/`.webm`)**, or **standalone single-file HTML invitation**.

## Features

### Studio Shell & Live Device Preview
- **Split-panel desktop studio** with a collapsible inspector panel and mobile/tablet **Canvas Preview / Customize** switcher
- **Realistic device frames**: Windows Desktop (`16:9`), iPad (`4:3`), and Mobile (`9:16`) with smart `Fit` / `75%` / `100%` zoom
- **Fullscreen Preview mode** with device switcher and `Esc` to exit
- **50-step Undo / Redo** with keyboard shortcuts (`Cmd/Ctrl + Z`, `Cmd/Ctrl + Shift + Z` / `Y`), **two-step Reset**, and **automatic `localStorage` persistence**
- **Shareable standalone view** via `?standalone=1` or `#invite=...` URL hash (hides all editor chrome)

### 6-Tab Inspector Panel
1. **Theme & Colors**
   - 5 one-click preset themes:
     - *Deep Royal Indigo & Warm Gold* (default)
     - *Royal Sunset & Amber*
     - *Emerald Palace & Champagne*
     - *Crimson & Antique Gold*
     - *Starry Midnight & Rose Gold*
   - 9 granular CSS-variable color pickers with live **WCAG contrast ratio warnings** and one-click readability auto-fix
   - Heading & body typography selectors (`Cormorant Garamond`, `Great Vibes`, `Playfair Display`, `Cinzel`, `Plus Jakarta Sans`, `Inter`, `DM Sans`, `Lora`, `Noto Serif Devanagari`, `Noto Serif Gujarati`) + font scale slider
   - 4 card styles: *Frosted Glass*, *Soft Dark Gradient*, *Minimal Bordered*, *Solid Elevated*
   - Backdrop overlays: brightness, contrast, saturation, vignette/scrim opacity, and scroll-linked depth blur
2. **Background & Motion**
   - Swap between the generated royal archway backdrop, `/intro.mp4` video layer (with automatic fallback), custom uploaded image/video, or layered SVG architectural archway
   - Separate responsive `object-cover` focal-point X/Y controls for desktop/tablet and portrait mobile
   - GPU-accelerated HTML5 canvas particle layers: iridescent blue butterflies (count, speed, glow), floating petals, twinkling sparkles, and ambient pavilion glow
   - Video-style playback bar: play/pause, restart, timeline scrubber (`10s–30s`), auto-loop, and transitions (*Fade*, *Zoom Through Archway*, *Slide*)
3. **Text & Couple**
   - Multilingual/script support (English, Hindi, Gujarati, Sanskrit, Marathi, Punjabi, Tamil, Bengali, Urdu) with quick greeting presets
   - Blessings line, host/family line, groom & bride names, monogram (with auto-initials), date/location, optional couple story, and live countdown timer
4. **Events**
   - Repeatable events manager with quick-add presets (*Haldi*, *Mehndi*, *Sangeet*, *Baraat*, *Pheras*, *Reception*, *Custom*)
   - Move up/down, duplicate, delete, dress code color badges, full venue address, and one-tap Google Maps links
5. **Media & Audio**
   - Photo gallery manager (multi-file upload with compression or URL) + accessible keyboard-navigable lightbox
   - Toggleable RSVP form with deadline, phone (`tel:`), WhatsApp (`wa.me`), and email quick-action links
   - Background instrumental audio upload/URL with mute/unmute toggle and volume slider
6. **Export**
   - **Save / Load Project JSON** (typed validation & safe normalization)
   - **Client-side Video Export** via offscreen `<canvas>` + `MediaRecorder` (`16:9` `1280×720`, `9:16` `720×1280`, `4:3` `960×720`, preferring `.mp4` with `.webm` fallback)
   - **Standalone Single-File HTML Export** (self-contained, responsive, XSS-escaped invitation with offline SVG archway fallback)
   - **Copy Share Link** (`#invite=` hash) and live standalone preview launcher

## Tech Stack
- **React 18** + **TypeScript 5** + **Vite 6**
- **Vanilla CSS** with custom properties, CSS container queries (`@container`), fluid `clamp()` typography, and `prefers-reduced-motion` support
- **HTML5 Canvas** particle engine & video renderer + `MediaRecorder` API
- **lucide-react** icons

## Getting Started

```bash
# Install dependencies
npm install

# Start the local dev server
npm run dev

# Type-check and build for production
npx tsc --noEmit && npm run build

# Preview the production build locally
npm run preview
```

### Using Your Own `intro.mp4`
Place your video file at `public/intro.mp4` and select **`intro.mp4` Video Layer** under the **Scene** tab (or upload any video/image directly inside the editor).

## Keyboard Shortcuts
| Shortcut | Action |
| --- | --- |
| `Cmd/Ctrl + Z` | Undo |
| `Cmd/Ctrl + Shift + Z` or `Cmd/Ctrl + Y` | Redo |
| `Space` | Play / Pause timeline preview |
| `Esc` | Exit fullscreen preview or close gallery lightbox |

## Project Structure

```text
├── public/assets/              # Generated royal archway (16:9 & 9:16) and gallery artwork
├── src/
│   ├── components/
│   │   ├── inspector/          # 6-tab customization inspector & controls
│   │   ├── invitation/         # Responsive wedding invitation view, countdown, events, gallery, RSVP, audio
│   │   ├── scene/              # Backdrop layers, SVG archway fallback, particle canvas, timeline bar
│   │   └── studio/             # Studio shell, device frames, fullscreen preview
│   ├── data/presets.ts         # 5 preset themes, fonts, language options & default schema state
│   ├── state/                  # Undo/redo + debounced localStorage store hook
│   ├── styles/                 # Studio tokens & global base styles
│   ├── types/schema.ts         # Single typed InvitationConfig schema
│   └── utils/                  # Contrast checker, storage/hash codec, JSON IO, video & HTML exporters
├── index.html
├── tsconfig.json
└── vite.config.ts
```

## License
MIT
