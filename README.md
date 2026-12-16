# HollowSlop

[**Play HollowSlop on GitHub Pages**](https://alexelalex.github.io/HollowSlop/)

To play offline, download [index.html](https://raw.githubusercontent.com/alexelalex/HollowSlop/main/index.html) and open it in a browser. The file contains the whole game. Press a movement key to start. On a touch screen, use the buttons near the bottom corners.

Cross the aqueduct, climb the Violet Weald and defeat the Chimekeeper in the Last Belfry. The two silver bells are optional. Strike one to refill your hearts and gain another. Lit lanterns mark checkpoints for the current run. Restarting or reloading begins a fresh run.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or ← / → | Hold an arrow |
| Jump | Space or Z, hold for height | Hold Jump |
| Strike | J or X, hold to repeat | Hold Strike |
| Aim up or down | W / S or ↑ / ↓ while striking | Drag Strike up or down |
| Dash | Shift, K or C | Tap Dash |
| Mend | Stand still and hold F | Stand still and hold Mend |
| Pause | Esc or P | Pause icon |
| Sound | M | Speaker icon |

A downward strike in midair can bounce you off enemies or spikes. Dash through danger or across a gap. A landing or a successful bounce restores your air dash. To drop through a floating ledge on a keyboard, hold down and jump. Left and right mouse buttons also strike and dash.

Hits and shards refill the blue lantern. One third of its light heals a heart. Watch the owl's wings for the charge and the ground for the dive. A strike can break its wave projectiles.

## Build and test

The distributable works without Node or an internet connection. To edit it, use Node 22 or newer and run `npm ci`.

| Command | Purpose |
| --- | --- |
| `npm run build` | Bundle scripts, textures and fonts into index.html |
| `npm start` | Rebuild and open the local file in the default browser |
| `npm run dev` | Rebuild on source changes. Reload the file to see them |
| `npm test` | Check movement, combat, checkpoints and both complete routes |
| `npm run smoke` | Exercise the offline game in Chrome, check the WebGL fallback, and replay a full keyboard route in a test build |

Browser checks use Playwright with Chrome or its Chromium build. If neither is installed, run `npx playwright install chromium`.

## Publishing

The source and the offline build live on `main`. GitHub Pages serves the standalone `index.html` at the root of the `gh-pages` branch.

## How it works

- [Simulation](src/game.js) advances at 120 fixed steps per second. [World data](src/world.js) defines the platforms, lamps, shards, bells and enemy patrols.
- [Three.js stage](src/stage.js) renders textured planes with an orthographic camera, depth-dependent scrolling, animated fog and particle shaders. The same scene graph supports a 2D canvas fallback on systems that disable WebGL 2.
- The [hero](src/hero.js) and [enemies](src/creatures.js) have articulated poses driven by their movement, windups and impacts. The [score](src/audio.js) uses Web Audio oscillators, noise and filtered echoes. Sound starts after the first input.
- [Artwork notes and prompts](art/README.md) document the original painted environment assets. Three.js uses the MIT license. Cinzel and Cormorant Garamond use the SIL Open Font License. The standalone file includes those license notices.

## Design references

HollowSlop is an independent game with an original cast, map, music and art. Team Cherry's [before-and-after gallery](https://www.teamcherry.com.au/blog/hollow-knight-then-and-now) illustrates how foreground and background detail can convey depth. [Unity's development retrospective](https://web-prd.hexagon.unity.com/made-with-unity/hollow-knight) describes 2D layers and soft lighting in a 3D space. The [Hollow Knight manual](https://cdn.pidgi.net/images/5/51/Manual_EN_-_Hollow_Knight.pdf#page=5) describes jump height, downward strikes and healing. These informed the design of the original movement system.
