# 💖 Cinematic Proposal — HTML + CSS + Vanilla JS

A fully self-contained, premium romantic proposal website built with only HTML, CSS and Vanilla JavaScript.

This project is mobile-first, responsive, and optimized for smooth 60 FPS-like animations without external frameworks. It includes:

- Animated gradient background, floating hearts, sparkles, and animated blobs.
- Beautiful full-screen loader with heartbeat animation.
- Center glassmorphism proposal card with typing effect.
- Engagement ring & jewelry box animation.
- "YES" and impossible-to-click "NO" button behavior (works on desktop & mobile).
- Heart explosion, realistic confetti, rose-petal effects.
- Cinematic page transition into a celebratory second page.
- Realistic fireworks implemented with canvas.
- Heart cursor & trail, floating emojis, CSS teddy bear, and many subtle premium touches.
- Ambient music synthesized via WebAudio (starts when user taps/clicks play).
- All code is self-contained—no external images, fonts, or libraries.

## Files

- `index.html` — Main HTML file.
- `style.css` — Complete styling and animations.
- `script.js` — All JavaScript for animations, interactions, and audio.
- `README.md` — This file.

## Usage

1. Unzip or place the files in a folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Safari, Firefox).
   - For music playback, press the ♫ button or click "YES" (user interaction required to start WebAudio).
3. Tap/click the YES button to celebrate and transition to the second page.
4. Try to click NO — it's intentionally designed to escape your pointer on both desktop and mobile.

## Notes & Tips

- The ambient music is generated via the WebAudio API (no external audio files). Browsers require a user gesture to start audio; this is handled via the music button or the YES click.
- The NO button performs immediate evasive moves on `mouseenter`/`mousemove` and `touchstart` to feel "impossible to click."
- This page is designed for sharing as a cute cinematic experience—feel free to tweak colors, phrases, and particle counts to your taste.

## Accessibility

- Key ARIA attributes are set on dialog elements; however, this is a highly visual, animated page. Consider additional accessibility improvements (focus controls, reduced-motion preferences) if deploying widely.

Enjoy — and congrats in advance 🥹❤️🌸