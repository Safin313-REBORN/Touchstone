# Prompt to edit the Touchstone design (paste into Antigravity, Claude, or any coding agent)

You are editing the Touchstone design files in `design/` (six `.dc.html` boards and `canvas.json`). Keep the product, copy meaning and hackathon constraints. Do not add third-party logos, trademarks or music. All data on screen is sample data on `.example` domains.

## Tokens (change only here, at the top of each board's `<style>`)
Console boards: graphite #121417, panel #1B1F24, panel2 #232930, line #343B44, bone #ECE8DD, mute #A3ABB5, brass #C9A24B, ok #3CCB9A, bad #FF7A6B, warn #F2C94C, sky #8DB8FF.
Report: paper #F6F2E7, ink #17202A. Harbor Travel (Peer): sand #F3EBDD, navy #16324F, coral #E4572E.
Fonts: Fraunces (display), Inter Tight (UI), JetBrains Mono (code/labels).

## 3D and motion in Main.dc.html
- Hero scene: `.stage` (perspective 1500px) > `.world` (sway animation) > hex plates (`layers`), orbit ring, cubes (`cubes`). Tune speed/depth in the `renderVals()` arrays and the `@keyframes` block.
- Passport coin: `coinLayers` stack, rotating `rotateY`.
- Cards: `.tilt` with `translateZ` pop children; scroll reveals use `animation-timeline: view()` inside `@supports`.
- Replace the CSS scene with Higgsfield media at the HTML comments `SLOT hero-loop` and `SLOT passport-coin`: use `<video muted loop playsinline autoplay poster="hero-poster.webp">`, keep the CSS scene as the fallback when the video fails.

## Rules for every change
1. Respect `prefers-reduced-motion`: no animation, show the poster/static frame.
2. Keep contrast AA, 44px touch targets, visible focus rings, one `h1` per page.
3. Animate only `transform` and `opacity`; keep total hero media under 3 MB; no layout shift.
4. Keep all text real and consistent: score 92/100 hero sample, Passport "88", nine Gauntlet fixtures.
5. Do not remove the "sample data" note or the honest-limits copy ("a report is not a guarantee").
6. After edits, re-check every board at 1440px and at 390px.

## Example edit requests
- "Make the hero cubes slower and the plate stack taller."
- "Swap brass for deep teal #2FA39A across all boards, keep contrast AA."
- "Add a light theme to the console boards using the Report paper palette."
- "Turn the Report seal into a slowly rotating 3D coin like the landing page."
