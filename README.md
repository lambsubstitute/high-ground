# High Ground

A browser game for Dave, Christmas 2026. Stand on the roof of a camper van and defend ten plants from the Fun Police, who arrive by parachute. Hits do not hurt anyone: they mellow out, sit down and eat crisps.

- Preview: `python3 -m http.server 8823 -d high-ground` from the folder above, then http://localhost:8823/
- Tests: `npm test`. Difficulty table: `node tests/bot.js`
- Before every commit that goes live: `npm run stamp`
- Names, message, hero's looks, levels and jokes: `js/content.js`
- `?mute=1` starts silent (it also exposes a test hook and turns off auto-pause); `?level=5` jumps to a level.

Files: `js/sim.js` rules only, `js/draw.js` all the art, `js/audio.js` music and effects, `js/main.js` screens and controls.
