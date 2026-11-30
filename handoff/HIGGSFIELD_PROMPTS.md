# Higgsfield prompt pack — Touchstone (run these yourself)

Palette: graphite #121417, panel #1B1F24, bone #ECE8DD, brass #C9A24B, pass green #3CCB9A.
Rules for all shots: no text, no logos, no real brands, no people, no watermark. Background must be flat graphite #121417 so it blends into the page.
Disclose AI-generated assets in your README and Devpost text.

## Shot 01 — Hero loop (video, 1920x1080, 8–10 s, seamless loop, 24 fps)
Prompt: "Slow cinematic orbit around a stack of three hexagonal brushed-brass plates floating above a dark graphite void, a small glowing mint-green hexagon seal on the top plate, four small bone-white cubes drifting around in a thin ring, soft rim light, subtle volumetric haze, shallow depth of field, product-render look, premium, calm, precise."
Negative: "text, letters, logos, people, hands, neon pink, purple gradients, glitch, lens flare overload, cartoon."
Loop tip: ask for "start and end on the same camera angle", or crossfade the last 0.5 s over the first in an editor.
Poster frame: export frame 0 as PNG, 1920x1080 → hero-poster.png.

## Shot 02 — Still, hero key art (image, 16:9)
Same subject as Shot 01, locked front-three-quarter angle, sharp, high detail. Use as the poster and Devpost thumbnail.

## Shot 03 — Passport coin turntable (video, 1080x1080, 6 s, loop)
Prompt: "A thick engraved hexagonal brass coin rotating slowly 360 degrees on a flat graphite background, the face shows an abstract hex pattern and a check mark glyph, no letters, soft studio light, crisp reflections."
Then run remove_background / export with transparency (WebM VP9 alpha or PNG sequence) → passport-coin.webm.

## Shot 04 — Gauntlet texture (image, 2400x1200, tileable)
Prompt: "Dark graphite machined metal plate with fine hexagonal perforations and faint brass inlay lines, top-down, very low contrast, seamless texture."
Use at 6–8 % opacity behind the Gauntlet board.

## Shot 05 — Footer / CTA band (image, 21:9)
Prompt: "Wide macro shot of brass hexagonal plates fading into graphite darkness, warm light from the left, empty space on the right for text."

## Export and file rules
- Video: H.264 MP4 ≤ 2.5 MB plus WebM; `muted loop playsinline autoplay`, `poster` set, `preload="metadata"`.
- Images: WebP/AVIF, ≤ 250 KB each.
- Name files exactly: hero-loop.mp4, hero-poster.webp, passport-coin.webm, gauntlet-texture.webp, cta-band.webp.
