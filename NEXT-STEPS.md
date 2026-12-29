# Chain Reaction: next steps

## How to use this file

1. Start a new Claude chat.
2. Attach **`familynight-with-chain-reaction.zip`** (or a newer zip of your repository) and **this file**.
3. The pictures from Part 3 are already in the app.
4. Type: **Follow NEXT-STEPS.md. Do the next unfinished stage.**

---

## Instructions for Claude

You are continuing work on the Family Game Night app: plain HTML, CSS and JavaScript on GitHub Pages, with no build step.

- Read `README.md`, `chain.js`, `chain-engine.js`, `chain.css`, `sprites.js`, `characters.js` and `facecrop.js` first. Check what is already done and tick it off below.
- Do **one stage per chat**, in order, unless asked for more.
- The choices in this file are already made. Only ask if the code contradicts them.
- Change only Chain Reaction and the shared lines it needs. Other games must keep working.
- Every piece of text needs English and Korean (`L()` and `say()` in `chain.js`, scenes in `howto.js`).
- A missing picture must never break the game. Keep the emoji or CSS fallback.
- Keep the pattern on the TV only. It must never be sent to phones.
- Colour pads stay drawn in code, each with its shape (▲ ● ■ ★).
- Add tests for new rules in `chain-engine.js`, keep the bots in `demo.js` able to finish a match, and check TV and phone screenshots in both languages.
- Update this file and `README.md`. Deliver a zip of the changed files, the full app zip and the updated `NEXT-STEPS.md`.
- Say what was not tested (real phones, sound).

## Status
- [x] Base game: two teams, face spotlight, 3 lives, Echo / Shuffle / Liar / Mirror, Speed Up and Pick the Victim
- [x] Stage 1: Choose your character
- [x] Stage 2: New artwork
- [x] Stage 3: More suspense
- [x] Stage 4: New levels and cards
- [ ] Stage 5: The Vault finale

---

## Stage 1: Choose your character

**Done.** Notes for later stages:
- `characters.js` holds the sheet list, the figures and the phone chooser. `Characters.figure(p.ch, p.face)` draws a player; in `chain.js` use `body(p, size)`.
- Faces are placed by hand for Bomb cell 8, Bomb roles, Boom roles, Fake Artist and Spy.
- Not yet tried on real phones.

Players pick their own body from **every character in the app**. Their face photo goes in the hole. No new body art is needed.

### The sheets (all 4 across, 2 down: 104 characters)

| Tab | File | Note |
|---|---|---|
| Coyote | `images/coyote/lobby.webp` | |
| Caveman | `images/cave/lobby.webp` | |
| Hues | `images/hues/lobby.webp` | |
| Poker | `images/poker/lobby.webp` | |
| Block | `images/block/lobby.webp` | cell 2 needs `{ x: 50.5, y: 43.5, w: 35, behind: true }`, as in `block.js` |
| Maze | `images/maze/lobby.webp` | |
| Tick | `images/tick/lobby.webp` | |
| Bomb | `images/bomb/lobby.webp` | |
| Bomb roles | `images/bomb/roles.webp` | |
| Boom | `images/boom/lobby.webp` | |
| Boom roles | `images/boom/roles.webp` | |
| Fake Artist | `images/fake/bodies.png` | face positions: `HOLES` in `fake.js` |
| Spyfall | `images/spy/bodies.jpg` | solid background, face goes on top: positions in `FACE` in `spy.js` |

Bomb and Boom look alike. Keep them all.

### Build it
- New shared file `characters.js`: a list of sheets, loaded through `Sprites.add` with **unique keys** such as `all-boom`. `boom.js` already uses the keys `lobby` and `roles`.
- A character is stored as one number: `sheet * 8 + cell`. Add new sheets only at the end so saved choices stay the same.
- Draw with `Sprites.figure`. The base `.sf` styles are in `boom.css`.
- Check all 104 face holes on a contact sheet with a test face. Use fixed positions wherever detection is wrong.

### Phone screens
1. Take the face photo (as now).
2. **Choose your character:** tabs for each sheet, 8 large choices per tab, live preview with the player's face, and a **🎲 Surprise me** button.
3. Join.

- Load a sheet only when its tab is opened (all sheets together are about 7 MB).
- Remember the last choice in `chain-player`.
- Add **Change character** to the waiting screen. Lock it once the game starts.
- Two players may pick the same character.

### TV screens
Show the chosen character with its face in the lobby, team screens, spotlight (large) and winner screen. Phones use it too.

### Done when
A player can choose any of the 104, it looks the same on TV and phones, "Resize my face" still works, a saved room keeps the choice, and bots pick at random.

---

## Stage 2: New artwork

**Done.** All six pictures are in `images/chain/`. In `chain.js`, `cardArt(kind)` and `badge(twist)` cut from the sheets in the order below; add new twists and cards to `E.TWISTS` and `CARD` in that order. The sheets already hold pictures for Ghost, Trap, Korean, Blackout, Fog, Decoy, Shield and the vault key.

Use the pictures from Part 3, placed in `images/chain/`.

| File | Where it appears |
|---|---|
| `cover.webp` | game menu tile, game start page |
| `bg.jpg` | TV background while playing (darkened so text stays readable) |
| `mascot.webp` | lobby; during the spotlight and results (4 moods) |
| `moments.jpg` | top half on the winner screen, bottom half on a snapped chain |
| `cards.webp` | sabotage cards on phones and TV |
| `levels.webp` | level announcement and level name |

Load them the way `cave.js` loads its art (`Sprites.first`). Resize large files (about 1200 px wide) before adding them.

---

## Stage 3: More suspense

**Done.** Notes for later stages:
- The last link (`lastLink()` in `chain.js`) dims the TV and ends with one second of silence. The Vault can reuse `drone()`, `effect()` and the `cr-slow` class.
- Stats for the awards are in `m.stats`; `E.awards(m)` picks the winners.
- "About 8 / 12 minutes" comes from a simulation (6 players, 90% right answers, assumed pauses), not from a timed game. Correct it after playing.
- Run the rule tests with `node chain-engine.test.js`.
- Not yet tried: real phones, sound, and the awards screen at the end of a live match.

What was asked:
1. **Slow-motion last link:** screen dims, only the spotlight stays, heartbeat slows, one second of silence, then the result.
2. **Snap animation:** links fly apart and the screen shakes. On success, a spark runs along the chain.
3. **Music that builds:** a low drone made with Web Audio that rises with each link.
4. **Phone buzz** for the chosen player as the spotlight lands.
5. **Awards at the end:** Steel Nerves (most correct), Snapper (most chains broken), Lightning (fastest answers).
6. **Game length setting:** Short (2 lives), Normal (3 lives). Show the expected length in the lobby after timing both with bots.

---

## Stage 4: New levels and cards

**Done.** The Korean level was replaced by **Disguise** (a shape painted the wrong colour; answer the shape), so families who don't read Korean aren't at a disadvantage. The text below about Korean is out of date. Its badge is `images/chain/disguise.webp` (added; 🥸 shows if it is missing).

Add after Mirror, so the order is eight levels and then repeats.

| Level | Rule |
|---|---|
| Ghost | one step plays as sound only, with no light |
| Trap | a white flash means "skip the next colour"; the skipped colour is not part of the chain |
| Korean | the TV shows colour words in Korean only, in white ink |
| Blackout | each step is a colour with a shape that is not its usual one; after playback, each link asks for either the colour or the shape |

For Ghost, the TV needs sound: if sound is off, use Echo instead.

| Card | Rule |
|---|---|
| 🌫️ Fog | one step is blurred during playback |
| 👻 Decoy | one extra flash with a striped border; it must be ignored |
| 🛡️ Shield | blocks the next card played against your team |

Keep the limit of 2 cards per team and one card per turn.

---

## Stage 5: The Vault finale

- Each completed chain gives a key. The first team to 3 keys gets one shot at the Vault, after both teams finish that level.
- If both have 3, the team with fewer lives goes first.
- The Vault: a pattern 2 longer than the current level, random players, and no mistakes allowed.
- The other team secretly picks the twist on their phones.
- Success wins the game. Failure gives the other team one steal attempt with the same pattern, without seeing it again. If that fails, play continues and both teams drop to 2 keys.

---

# Part 3: Image prompts for ChatGPT

Start **one new chat**. Paste the style message first, then send the prompts one at a time. Save each picture with the exact file name into `images/chain/`. Six images in total.

## Style message (paste first)
> We are making art for a family party game called "Chain Reaction", where teams memorise a colour pattern and nervously enter it one link at a time. Style: quirky 3D vinyl-toy cartoon, oversized heads, tiny bodies, chunky shapes, huge expressions, glossy and laugh-out-loud. Setting: a wildly over-the-top game-show laboratory with a giant glowing chain, fat cables, sparking coils and four huge buttons in red, blue, green and yellow. Mascot: Sparky, a small jittery robot with a round screen face, a lightning-bolt antenna, stubby legs and arms made of chunky chain links. Palette: deep purple background, hot pink, golden yellow, orange, sky blue and mint. Family friendly. Original characters only, not resembling any real person or existing cartoon. No text, letters, numbers or watermarks unless I ask. Keep the same style and keep Sparky identical across every image.

## 1. Cover: `cover.webp` (do this one first)
> A 1200x900 landscape game cover. Sparky is in the middle, sweating and wide-eyed, holding two ends of a giant glowing chain that is about to snap, with sparks flying. Around him, excited cartoon animals in lab goggles lunge for giant red, blue, green and yellow buttons. Across the top, the words "CHAIN REACTION" in huge chunky golden 3D lettering with a hot pink outline. No other text.

## 2. Mascot moods: `mascot.webp`
> A 1024x1024 PNG sprite sheet with a FULLY TRANSPARENT background (real alpha, not a checkerboard): a perfectly even 2 by 2 grid, each cell 512x512, no grid lines or labels, nothing crossing into another cell. Sparky, full body, the same size in each cell. Top left: waiting, grinning and rubbing his hands. Top right: nervous, hands over his screen face, peeking. Bottom left: celebrating, jumping with fireworks from his antenna. Bottom right: blown apart comically, links scattered, dizzy spiral eyes, soot smudges.

## 3. Big scenes: `moments.jpg`
> A 1024x1536 portrait image made of two equal landscape scenes stacked top and bottom, each 1024x768, meeting exactly at the middle with no border or gap. TOP: Sparky and a cheering crowd of cartoon animals lifting a golden chain trophy, confetti everywhere, all four giant buttons lit. BOTTOM: the giant chain has just snapped, links flying, Sparky and the animals tumbling backwards with soot-covered surprised faces, comic and not scary.

## 4. TV background: `bg.jpg`
> A 1536x1024 landscape background: the game-show laboratory, empty of characters, with coils, pipes, cables and a huge dim chain around the edges. The centre is plain, dark and calm so text can sit on top. Low contrast, deep purple.

## 5. Sabotage cards: `cards.webp`
> A 1536x1024 sprite sheet: a perfectly even grid, 3 across and 2 down, each cell exactly 512x512, no gaps, borders or labels, each with its own bright solid background. In reading order: 1. a rocket-powered clock zooming (speed up). 2. a giant target with a nervous Sparky in the bullseye (pick the victim). 3. a thick swirl of fog with two blinking eyes (fog). 4. Sparky wearing a fake moustache disguise (decoy). 5. a huge sturdy shield with a chain link on it (shield). 6. a golden key glowing (vault key).

## 6. Level badges: `levels.webp`
> A 1536x1024 sprite sheet: a perfectly even grid, 4 across and 2 down, each cell exactly 384x512. No gaps, borders or labels, each cell with its own bright solid background and one large object in the middle. In reading order: 1. a megaphone with sound rings (Echo). 2. four coloured buttons tumbling in a whirlwind (Shuffle). 3. a sly paintbrush with a long growing nose (Liar). 4. an ornate hand mirror reflecting a chain backwards (Mirror). 5. a friendly little ghost holding a music note (Ghost). 6. a mousetrap baited with a white light bulb (Trap). 7. a Korean paper fan and lantern, with no writing (Korean). 8. a cartoon light switch in the dark with two glowing eyes (Blackout).

## Tips
- If a grid is uneven, ask: "Redo with equal cells and more margin inside each cell."
- If you get a checkerboard instead of transparency, ask: "Export with a real transparent alpha background."
- Keep the exact file names. The game finds pictures by name and cell order.
