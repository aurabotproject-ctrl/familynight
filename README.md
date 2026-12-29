# Family Game Night

Mafia, Spyfall, Fake Artist, Two Rooms and a Boom, Texas Hold’em, Coyote Chaos, Hues and Clues, Caveman Poets, Chain Reaction, Bomb Squad, Tick.. Tock.. Boom!!, Block Rush, Coded Maze and Police Description, in English or Korean (pick on the first screen, or with the button in the corner). Upload everything to GitHub Pages as before. Spyfall art goes in `images/spy/`: `bodies.jpg` (one 1536x1024 sheet, 4 across and 2 down) and `loc-pirate-ship.jpg` style names.

A phone-based Mafia party game. The narrator hosts on a computer; players scan a QR code. No server or accounts needed.

## Police Description
2–12 players. One player sees a suspect on their own phone and describes the face out loud. Everyone else draws it, and the drawings build up live on the TV.

1. Host on the TV. Players scan, **draw their own face** and join.
2. Choose the drawing time (60, 90, 120 or 180 s) and how many turns each person gets as describer. **Start the case**.
3. The describer presses **Finished describing** when done. Drawing also ends when time runs out or every artist taps **I’m done**.
4. The describer picks 1st, 2nd and 3rd on their phone: 3, 2 and 1 points. With fewer than three drawings there are fewer places.
5. After everyone’s turns, the top score is the winner.

Suspect pictures go in `images/police/`, named `01` to `120` (`.webp`, `.png` or `.jpg`). Add them a few at a time; the game finds them by itself. A suspect doesn’t come back until all have been used on that TV’s browser. The prompts are in `POLICE-PROMPTS.md` and `SUSPECT-PROMPTS.txt`.

## Profile pictures
Every game with a face now asks players to **draw** it (no camera). The drawing is remembered on that phone and reused in the other games. **✏️ Redraw my face** is on the waiting screen.

## How to play animations
Open a game and press **Watch how to play** (or the yellow **❓ How to play** button once you are in a room, on the TV or a phone). It follows the English / Korean switch, and 🔇 turns on a read-aloud voice if the device has one. It only plays when someone presses the button. To change the wording, edit `howto.js`.

## Fake Artist Goes to New York
3–12 players, one colour each. No paper: each player draws on their phone and the picture builds up on the TV. Host on the TV, scan to join, draw their face. Hold the button to see the word; the Fake Artist sees only the category. Each player adds one line, twice round (**Redo line** tries again before **Done**). Vote on phones. A caught Fake can still win by guessing the word. There are over 500 words (in `words.js`), and a word doesn’t come back until all have been used on that TV’s browser. Paste your own `Category: Word` lines in the lobby. Art: see `FAKE-ARTIST-PROMPTS.md` (pictures go in `images/fake/`).

## Two Rooms and a Boom
6–20 players and two separate rooms (or two ends of the house). Put the TV where both rooms can hear it.

1. Host on the TV. Players scan, draw their face and join.
2. Choose **On phones** or **Playing cards**, 3 or 5 rounds (5 needs 11+ players), and whether to use the Doctor, Engineer (both off by default) and Spies.
3. **Deal roles**, send everyone to their room, then start the timer. The app picks a first leader for each room; a room can replace them by more than half pointing at someone else. A leader can also offer the job to someone, who can accept or refuse.
4. To share cards, show each other your phone screens (or playing cards). **Show colour only** shows just your team colour (11+ players only). A Spy's colour lies.
5. When time is up, each leader sends hostages across.
6. After the last swap, answer the Doctor and Engineer questions honestly, then **Reveal**.

With playing cards, the TV shows which cards to pull. With fewer than 6 phones joined, it runs as a timer and cheat sheet, and you set the head count yourself. **Print role cards** prints a paper set.

Based on the game by Alan Gerding and Sean McCoy (Tuesday Knight Games). This is an unofficial version for home play. The art is in `images/boom/`; `BOOM-PROMPTS.md` has the prompts if you want to replace any.

## Texas Hold’em
2–10 players. The TV is the table and the dealer; each phone is a player’s hand. **Play chips only.**

1. Host on the TV. Players scan, draw their face and join.
2. Choose starting chips, blinds, how often the blinds double, a turn timer and whether players can buy back in.
3. **Deal the cards.** Phones: hold your cards to peek (or tap **Keep cards face up**). On your turn, Fold, Check, Call, Bet, Raise or All in.
4. After a hand, press **Next hand** on the TV or on any player’s phone. Winners of a folded pot can choose to show their cards.
5. **Finish and crown a winner** shows the standings.

**🏆 Hands** and **📜 Rules** are on every phone and on the TV, at any time. A late joiner is dealt in on the next hand. If a phone drops, rejoin with the same name to get the same seat, chips and cards; the TV can also check or fold for that player under **Phone not working?**

Pictures go in `images/poker/`; see `POKER-PROMPTS.md`. The game plays fine without them, using simple placeholders. To check the rules code: the hand ranking, betting and side pots are all in `poker-engine.js`.

## Coyote Chaos
3–10 players. A stomp-stomp-clap memory game, inspired by Coyote (Exploding Kittens). This is an unofficial version for home play.

1. Host on the TV (turn the sound up). Players scan, draw their face and join.
2. Choose **Last one standing** or **Team play**, the card packs (Party, Gen Z, K-fun), blank cards, and the beat speed. **Start the game**.
3. The TV shows the cards, the playing order, who starts and everyone's lives. Players take turns in their own time. **Start the beat** adds the stomp-stomp-clap drums if you want them (60–180 BPM, starting at 120). The game waits for you.
4. Someone got it wrong? Tap their name on the TV, then **Lose a life and replay**. Three lives each.
5. Everyone got through? Press **Great Success!!!** The next player picks 1 of 3 cards on their phone and taps where it goes.
6. On phones, tap any card to see what it means. Phones also show your lives, whether you are in or out, and the playing order.

Card words are in `coyote-cards.js`. Pictures go in `images/coyote/`; see `COYOTE-PROMPTS.md`. It plays fine with emoji until you add them.

## Hues and Clues
3–10 players. A colour-guessing game, inspired by Hues and Cues (The Op). This is an unofficial version for home play.

1. Host on the TV. Players scan, draw their face and join. Their face becomes their marker.
2. Choose **Take turns** or **All at once**, and who goes first. **Start the game**.
3. The clue giver picks 1 of 4 secret colours on their phone, then says **one word** out loud (typing it shows it on the TV).
4. Everyone else taps the small board on their phone, picks a square in the zoomed view and places a marker.
5. The clue giver adds a clue of up to **two words**, or skips to scoring. A second marker each, in reverse order.
6. The TV shows the frame and the points. Press **Next turn** on the TV or any phone.

Scoring: exact square 3, inside the 3×3 frame 2, just outside 1. The clue giver gets 1 per marker inside the frame (2 with three players). 3–6 players give clues twice each, 7–10 once, and a tie for first is played off.

Pictures go in `images/hues/`; see `HUES-PROMPTS.md`. It plays fine with emoji until you add them. TVs and phones show colour differently, so treat the TV as the true colour.

## Caveman Poets
4–12 players in two teams, Glad and MAD. A talk-in-tiny-words game, inspired by Poetry for Neanderthals (Exploding Kittens). This is an unofficial version for home play.

1. Host on the TV (sound up). Players scan, draw their face and join. Tap a player to move them between Glad, MAD and Judge.
2. Choose the timer (60, 90 or 120 s), how many times each player is Poet, **1 syllable** or **2 (easy)**, and the card packs. **Start the game**.
3. The Poet presses **Start** on their phone. Only the Poet and the Judge see the card.
4. Poet: **Got the word +1**, then **Keep 1 point** or **Got the phrase +3**. **Skip** gives the other team 1.
5. Judge: press **NO!** for a rule break. The card is lost and the other team gets 1.
6. After the timer, check the cards on the TV. Tap one to change its result, then **Next turn**.

There are 550 cards (`cave-cards.js`), and one doesn’t come back until all in the chosen packs have been used on that TV’s browser. Add family cards in the lobby as `word | phrase`. Cards are English and Korean. Pictures are in `images/cave/`; `CAVE-PROMPTS.md` has the prompts if you want to replace any.

## Chain Reaction
4–12 players in two teams, Spark and Comet (2 or more each). A colour-memory game where nobody knows which step they will be asked for.

1. Host on the TV (sound up). Players scan, draw their face, choose a character and join. Tap a player to change team. There are 112 characters, from every game in the app, and 🎲 **Surprise me** picks one. **Change character** is on the waiting screen until the game starts.
2. Choose the first pattern length (3, 4 or 5) and the time to answer (6, 10, 15 s or no limit). **Start the game**.
3. The team that is up presses **We’re ready** (or **Play the pattern** on the TV). The pattern plays once.
4. A spotlight spins and lands on one player for each link. They enter that colour on their phone. No helping.
5. A wrong colour or no time: SNAP, and the team loses a life (2 or 3 each).
- **Suspense:** a drone that rises with each link, a slow-motion last link (dimmed screen, slow heartbeat, one second of silence), links flying apart on a snap, and a spark along a finished chain. The chosen player’s phone buzzes (not on iPhones).
- **Game length:** Short (2 lives, about 8 minutes) or Normal (3 lives, about 12). The times are estimates.
- **Awards** on the winner screen: Steel Nerves, Snapper and Lightning (two or more right answers needed).

6. Both teams play each level. Levels go **Echo, Shuffle** (phone buttons move), **Liar** (remember the ink colour), **Mirror** (asked backwards), **Ghost** (one step is sound only; Echo if the TV is muted), **Trap** (a white flash means skip the next colour), **Disguise** (remember the shape, not the colour it is painted; no words), **Blackout** (colours with unusual shapes; each link asks for one or the other), then round again, one colour longer each level.
7. A complete chain wins a card (a team holds up to 2). From the next level, the waiting team can play one on their phones before the pattern: **Speed Up**, **Pick the Victim**, **Fog** (one step blurred) or **Decoy** (a striped flash to ignore). A **Shield** blocks the next card played on its team, by itself.
8. The game ends after a level in which a team runs out of lives: the other team wins. If both run out, most links wins, and if links are level too, each gets one life back and plays on.

Pictures are in `images/chain/`: `cover.webp`, `mascot.webp` (2×2), `moments.jpg` (2 stacked), `bg.jpg`, `cards.webp` (3×2), `levels.webp` (4×2) and `disguise.webp` (3:4 badge). The game still works without them. The rules are in `chain-engine.js`, the screens in `chain.js`. The characters are listed in `characters.js`; add new sheets only at the end.

## Bomb Squad
2–16 players: one squad with 2 or 3, two teams (Sparks and Noodles) from 4. A talk-fast defusing game, inspired by Keep Talking and Nobody Explodes (Steel Crate Games). This is an unofficial version for home play.

1. Host on the TV (sound up). Players scan, draw their face and join. With 4 or more, tap a player to change team; each team needs 2 or more.
2. Choose **Easy, Normal or Hard** (3, 4 or 5 puzzles), the timer, bombs per team, how the manual is shared and which puzzles. **Start the game**.
3. The **Defuser** has the bomb on their phone, and the TV shows the same screen live (timer, casing, puzzle, cuts and button holds) so the others can watch. Their teammates are **Experts**: they see only the manual on their phones and **sit with their backs to the TV**. The other team watches the TV.
4. With **Take turns**, each puzzle’s manual page goes to one Expert, and their phone says when it is their turn. **Everyone sees** gives all Experts every page.
5. A wrong move is a strike and the clock speeds up. Three strikes or no time: KABOOM.
6. 1 point per puzzle. A defused bomb adds 3, plus 1 for every 30 seconds left. A level score goes to the team that saved more time.
7. **2 or 3 players** skip the teams and points. Clear as many levels as you can, taking turns as Defuser. Level 1 is 2 easy puzzles; by level 6 it is 5 hard ones, and later levels add a puzzle and shorten the timer. A KABOOM costs one of 3 lives and you retry that level with a new bomb. The TV keeps your best score.

Puzzles: wires, the big button, symbol keypads, Simon Says, memory, stripy wires and the invisible maze. The wire, button, Simon, memory and stripy-wire rules follow version 1 of the game’s manual. The symbol columns and mazes are made for this version, so use the pages in the app, not a printed manual. The rules are in `bomb-engine.js`, the screens in `bomb.js`. Pictures are in `images/bomb/`; see `BOMB-PROMPTS.md`.

## Tick.. Tock.. Boom!!
2–8 players, all on one team. A wire-cutting deduction game based on the rules of Bomb Busters (Hisashi Hayashi, Cocktail Games). This is an unofficial version for home play, with its own art, characters, missions and gadgets.

1. Host on the TV (sound up). Players scan, draw their face and join. Each person gets a costume.
2. Choose a **mission** (1–8) and how many mistakes to allow. **Start the mission**.
3. The TV is the board: the number track with yellow and red markers, the detonator spinner, the team gadgets and everyone’s wires face down. Each phone shows that player’s own wires.
4. Everyone tags one blue wire. Then take turns: tap one of your wires, pick a teammate, tap one of the backs of their wires and press **Is this a …?**
5. Right: both are cut. Wrong: the spinner moves and the wire is tagged. A red wire, or the skull, is BOOM.
6. **Solo cut**, **Show my red wires**, the **Double Sniffer** and the team gadgets appear on the phone when they can be used.
7. Win to unlock the next mission. The captain moves round each time.

**2–8 players** (the boxed game stops at 5). 2 players have two stands each; with 3, only the captain has two; with 4 or more, one each. Easy missions use more numbers for bigger groups. Mistakes allowed before BOOM: one fewer than the number of players (**Relaxed** adds one, **Sweaty** removes one). The 6–8 player settings are new, so try **Relaxed** or **Sweaty** if they feel too hard or too easy.

If a phone dies, rejoin on any phone with the same name to get the same wires back. The rules are in `tick-engine.js`, the screens in `tick.js`. The art is in `images/tick/`; see `TICK-PROMPTS.md`.

## Block Rush
2 players head to head, or 4–8 in two teams (2–4 each). 3 cannot play. Two boards, both playing at once.

With **2 players** there are no pushers: each has their own board, and a full row moves to the bottom of the other board by itself (with one square missing). The steps about pushers below are for team games.

1. Host on the TV (sound up). Players scan, draw their face and join. Each shape has its own colour and symbol.
2. In the lobby, **⇄** changes a player’s team and **🕹️** makes them the pusher. Pick the falling speed and **Start building**.
3. **Droppers** take turns. One piece falls on each team’s board; its owner moves, turns and drops it on their phone, and when it lands the next dropper gets the next piece. The TV highlights whose turn it is.
4. Full rows stay. The **pusher** moves the arrow to a glowing row and taps its colours from left to right. A mistake means a one-second wait and starting the row again.
5. The pushed row goes to the bottom of the other team’s board with one square missing.
6. A team loses when its stack reaches the top. **Play again** passes the pusher job to the next person.

The rules are in `block-engine.js`, the screens in `block.js`. The artwork is in `images/block/`; `BLOCK-PROMPTS.md` has the prompts it was made from.

## Coded Maze
2–12 players in two teams, Pixel and Glitch. A team coding race. The TV shows a 20×20 maze; each phone is an old green-screen computer.

1. Host on the TV (sound up). Players scan, draw their face, pick a team and choose who drives.
2. Choose **Quick or Full** maze, puzzle level, dark rooms, hidden traps and whether an unlocked door counts for both teams. **RUN MAZE**.
3. The **driver** moves the traveller: `forward.3`, `back.2`, `left`, `right`, `grab`, `drop`, `unlock.door`.
4. The **coders** do the rest: `scan.door5` then `switch.red,green,red` or `code.42`, `open.door5`, `shut.door5`, `turn.light3`, `web.f7`, `defuse.g5`. A team of one can type everything.
5. Hit a wall or shut door and wait 5 seconds for every square left over.
6. Traps appear for 20 seconds. Walk over one to collect it. It only works on the other team.
7. The first traveller to reach the other team's start wins. **Rematch** makes a new maze and passes the wheel to the next player.

**📖 Cheat sheet** is on every phone and the TV. Codes also work in Korean (`앞.3`, `열기.문5`). Each team's half of the maze is a mirror of the other, so the race is fair.

**Traps:** web (1 square for 5 moves), spikes (frozen 12 s), portal (back to start), ghost (invisible 60 s), banana (slide back), mirror (controls swapped 30 s), disco (spins 3 times), chicken (type `cluck` first), raccoon (steals an item), ufo (beamed back), ink (screen blacked out).

The rules are in `maze-engine.js`, the screens in `maze.js`. Art is optional: see `MAZE-PROMPTS.md`.

## Test with bots
Every game’s start page has a **🤖 Test with bots** button (or open `demo.html`). A pretend TV and pretend phones play the whole game on one screen, so you can check how it looks and plays without other people. Pick the game, number of bots, speed and language. **Pause bots** to tap the screens yourself, **One step** to move one action at a time, and tap a bot’s name to enlarge its phone. It uses its own temporary memory, so your saved rooms and photos aren’t touched, and it doesn’t use the internet connection between phones, so still try one round on real phones.

The bots press buttons at random: they don’t talk, act out or think. **📱 See on my phone** above a bot shows that bot’s screen on a real phone (scan the code; the page must be on GitHub Pages or another web address, not a file on your computer). The files are `demo.html`, `demo.js`, `demo-shim.js`, `demo-remote.js` and `demo-phone.html`.

## Put it on GitHub Pages
1. On github.com create a new **public** repository, for example `mafia-night`.
2. Click **uploading an existing file** (or *Add file > Upload files*). Unzip this download, then drag in everything *inside* the folder, including the `vendor` and `images` folders. Commit.
3. Go to **Settings > Pages**. Under *Build and deployment* choose **Deploy from a branch**, then branch `main`, folder `/ (root)`. Save.
4. After a minute or two your game is at `https://YOUR-NAME.github.io/mafia-night/`

Opening `index.html` straight from your computer will not work for joining: the QR code needs the web address.

## Play
1. Narrator opens the site on the computer connected to the TV and clicks **Host a game**. The screen never shows roles until the game ends.
2. Players scan the QR code and type a name.
3. Pick 1 Mafia (4+ players) or 2 Mafia (6+ players), then **Start game**. **First vote** sets whether voting starts after night 1 (harder for the Mafia) or night 2 (easier for them). Choosing night 2 needs one more player: 5+ for 1 Mafia, 7+ for 2.
4. Players hold the button to see their role. Click **Begin the first night** and read the cream boxes aloud.
5. Night: each role chooses on their phone while their turn is on the TV. Two Mafia must both pick the same person. The Medic can save themselves once per game.
6. Before waking everyone, hold **Narrator peek** (everyone's eyes are shut) to see what happened.
7. Morning: tell the story of what happened, then press **Reveal what happened**.
8. Day: click the voted-out player, or **Hung vote**.
9. Town wins when all Mafia are out. Mafia win when they equal or outnumber everyone else.

## Your own art
Your pictures are already in `images/`. To swap one, see `PROMPTS.md`. Upload pictures into `images/` with the exact names, as `.jpg` (`bg-host` and `loading` must be `.jpg`). Shrink large files to about 1000 px wide so phones load them quickly.

## Connection problems
Phones connect to the narrator's computer through the free public PeerJS service, so everyone needs internet.
- Put everyone on the same Wi-Fi. Some guest, school or office networks block phone-to-computer connections; a phone hotspot is a good fallback.
- Keep the narrator's tab open and the computer awake.
- A phone that drops reconnects by itself. If someone has to switch browser or phone, click **Let back in** next to their name, then have them join with the same name.
- If the computer's page reloads, open the site and click **Resume my last room**.
- For networks that always block it, add your own TURN server in `config.js`: `window.PEER_OPTIONS = { config: { iceServers: [ { urls: 'turn:...', username: '...', credential: '...' } ] } };`
