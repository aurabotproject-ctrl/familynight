# Family Game Night

Mafia, Spyfall, Fake Artist, Two Rooms and a Boom, Texas Hold’em and Coyote Chaos, in English or Korean (pick on the first screen, or with the button in the corner). Upload everything to GitHub Pages as before. Spyfall art goes in `images/spy/`: `bodies.jpg` (one 1536x1024 sheet, 4 across and 2 down) and `loc-pirate-ship.jpg` style names.

A phone-based Mafia party game. The narrator hosts on a computer; players scan a QR code. No server or accounts needed.

## How to play animations
Open a game and press **Watch how to play** (or the yellow **❓ How to play** button once you are in a room, on the TV or a phone). It follows the English / Korean switch, and 🔇 turns on a read-aloud voice if the device has one. It only plays when someone presses the button. To change the wording, edit `howto.js`.

## Fake Artist Goes to New York
3–12 players, one colour each. No paper: each player draws on their phone and the picture builds up on the TV. Host on the TV, scan to join, take a face photo. Hold the button to see the word; the Fake Artist sees only the category. Each player adds one line, twice round (**Redo line** tries again before **Done**). Vote on phones. A caught Fake can still win by guessing the word. There are over 500 words (in `words.js`), and a word doesn’t come back until all have been used on that TV’s browser. Paste your own `Category: Word` lines in the lobby. Art: see `FAKE-ARTIST-PROMPTS.md` (pictures go in `images/fake/`).

## Two Rooms and a Boom
6–20 players and two separate rooms (or two ends of the house). Put the TV where both rooms can hear it.

1. Host on the TV. Players scan, take a face photo and join.
2. Choose **On phones** or **Playing cards**, 3 or 5 rounds, and whether to use the Doctor, Engineer and Spies.
3. **Deal roles**, send everyone to their room, then start the timer. The app picks a first leader for each room; a room can replace them by more than half pointing at someone else.
4. To share cards, show each other your phone screens (or playing cards). **Show colour only** shows just your team colour. A Spy's colour lies.
5. When time is up, each leader sends hostages across.
6. After the last swap, answer the Doctor and Engineer questions honestly, then **Reveal**.

With playing cards, the TV shows which cards to pull. With fewer than 6 phones joined, it runs as a timer and cheat sheet, and you set the head count yourself. **Print role cards** prints a paper set.

Based on the game by Alan Gerding and Sean McCoy (Tuesday Knight Games). This is an unofficial version for home play. The art is in `images/boom/`; `BOOM-PROMPTS.md` has the prompts if you want to replace any.

## Texas Hold’em
2–10 players. The TV is the table and the dealer; each phone is a player’s hand. **Play chips only.**

1. Host on the TV. Players scan, take a face photo and join.
2. Choose starting chips, blinds, how often the blinds double, a turn timer and whether players can buy back in.
3. **Deal the cards.** Phones: hold your cards to peek (or tap **Keep cards face up**). On your turn, Fold, Check, Call, Bet, Raise or All in.
4. After a hand, press **Next hand** on the TV or on any player’s phone. Winners of a folded pot can choose to show their cards.
5. **Finish and crown a winner** shows the standings.

**🏆 Hands** and **📜 Rules** are on every phone and on the TV, at any time. A late joiner is dealt in on the next hand. If a phone drops, rejoin with the same name to get the same seat, chips and cards; the TV can also check or fold for that player under **Phone not working?**

Pictures go in `images/poker/`; see `POKER-PROMPTS.md`. The game plays fine without them, using simple placeholders. To check the rules code: the hand ranking, betting and side pots are all in `poker-engine.js`.

## Coyote Chaos
3–10 players. A stomp-stomp-clap memory game, inspired by Coyote (Exploding Kittens). This is an unofficial version for home play.

1. Host on the TV (turn the sound up). Players scan, take a face photo and join.
2. Choose **Last one standing** or **Team play**, the card packs (Party, Gen Z, K-fun), blank cards, and the beat speed. The **Beat** button turns the drums on or off; with it off, tap **Next card** yourself.
3. **Start the game**, learn the line, then **Start the round** (the first player can also start from their phone). On each clap, the named player does the card.
4. Mistake? Press **OOPS!** on the TV or **I messed up** on a phone, choose who, and replay.
5. Clean round? Press **Nailed it!** The next player picks 1 of 3 cards on their phone and taps where it goes.

Card words are in `coyote-cards.js`. Pictures go in `images/coyote/`; see `COYOTE-PROMPTS.md`. It plays fine with emoji until you add them.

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
