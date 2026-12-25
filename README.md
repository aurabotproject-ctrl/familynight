# Family Game Night

Mafia, Spyfall and Fake Artist. Upload everything to GitHub Pages as before. Spyfall art goes in `images/spy/`: `bodies.jpg` (one 1536x1024 sheet, 4 across and 2 down) and `loc-pirate-ship.jpg` style names.

A phone-based Mafia party game. The narrator hosts on a computer; players scan a QR code. No server or accounts needed.

## Fake Artist Goes to New York
3–12 players, one sheet of paper, one pen colour each. Host on the TV, scan to join, take a face photo. Hold the button to see the word; the Fake Artist sees only the category. Each player adds one line, twice round. Vote on phones. A caught Fake can still win by guessing the word. Paste your own `Category: Word` lines in the lobby. Art: see `FAKE-ARTIST-PROMPTS.md` (pictures go in `images/fake/`).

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
