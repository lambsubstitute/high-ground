# High Ground: design

A Christmas 2026 present for Dave. A nod to an old DOS game he and the user remember, Ganja Farmer (1998): a van, a field and an invasion from the sky. Only the idea is shared. The title, story, characters, art and music are new.

## Pillars
- **Mellow, not mean.** The cannon fires smoke rings. Anyone hit gets the giggles, drifts down, sits and eats crisps. No blood, no real police force or army.
- **One finger.** Point and hold to fire, let go to cool down. A phone and a computer play the same.
- **Looks modern.** Painted skies, a new scene and weather for each level, glow, smoke and soft light, all drawn in code.
- **Dave is the hero.** His looks, name and message are in `js/content.js`.

## How it plays
- Ten plants, five each side of the van. Lose all ten and the level is lost; it can be replayed straight away.
- Holding fire heats the cannon. At full heat it jams for 1.3 seconds.
- Hits charge the **Hotbox** (24 hits): a fog that mellows everyone on screen. Button, E or right click.
- Hits in quick succession build a multiplier up to x5.
- Crates give three rings at once, bigger rings, no overheating or watered plants.
- End of level bonus: 250 for each plant left, plus 20 for each per cent of accuracy (up to 2,000). Hitting a visitor, canister or crate counts. A shot that sends several rings counts once, and shots still in the air at the end are ignored.
- After each level a talking plant offers three upgrades; pick one. Plants all grow back.
- Eight levels. Bosses: a police balloon called The Buzzkill (level 4) and a UFO (level 8). After the ending, "Go again, harder" adds more of everything.

| Visitor | What it does | Hits |
|---|---|---|
| Trooper | Lands, walks to a plant, pulls it up | 1 |
| Riot trooper | The same, behind a shield | 3 |
| Drone | Steals a whole plant. Hit it to get the plant back | 1 |
| Bomber | Drops weedkiller, which can be shot | 5 |
| Helicopter | Drops three troopers | 7 |

## Screens
The world is 640 to 1500 units wide to suit the screen, and falling speed is set in seconds, so an upright phone is no harder than a monitor. On an upright phone the soil is deeper, to keep the Hotbox button off the plants.

## Guesses to confirm
- Dave's looks (`FRIEND.look`): brown hair, beard, dark glasses and Santa hat are made up.
- The ending message. It is signed from Beef and Jen (confirmed 25 Dec 2026).
