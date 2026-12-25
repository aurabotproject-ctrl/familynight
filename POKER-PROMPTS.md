# ChatGPT image prompts: Texas Hold'em

6 images. Start ONE new chat, paste the style message, then send the prompts one at a time.
Save each with the exact file name into `images/poker/`. Add them in any order; anything missing shows a simple placeholder.
Cards and chips are drawn by the game itself, so they stay sharp and readable. Don't generate them.

## Style message (paste first)
> We are making art for a family party game of Texas Hold'em played only for pretend chips. Style: quirky 3D vinyl-toy cartoon, oversized heads, tiny bodies, chunky shapes, expressive and very funny. Setting: a ridiculous, cosy living-room "casino" built by a family: blanket curtains, fairy lights, snack bowls, a wonky homemade neon sign with no writing on it. Palette: deep purple, hot pink, golden yellow, sky blue, mint and felt green. Family friendly: no alcohol, no cigars, no real money. Original characters only, not resembling any real person. No text, letters, numbers or watermarks. Keep the same style and keep repeated characters identical across every image.

## 1. Player characters: `lobby.png`  (most important)
> A 1536x1024 PNG sprite sheet with a FULLY TRANSPARENT background (real alpha, not a checkerboard): 8 character bodies in an invisible grid, 4 across and 2 down, each cell exactly 384x512. No grid lines, borders or labels, and nothing crosses into another cell. Each character faces front, shown to the waist. Instead of a face, each has a perfectly round, empty, fully transparent hole, centred across the cell, its centre 35% down from the top of the cell, its diameter half the cell's width. Hair, hats and collars frame the hole and are never drawn over it. All holes are the same size and in the same position in every cell. Left to right, top row then bottom row:
> 1. The Llama Wrangler: a huge cowboy hat, fringed vest, a smug baby llama peeking over one shoulder
> 2. The Card Shark: a squishy shark onesie with teeth around the hood, a green dealer visor, flipper holding cards
> 3. High-Roller Granny: a lavender cardigan, big pearls, a curly silver wig with knitting needles in it, hugging a biscuit tin of pretend chips
> 4. The So-So Magician: a floppy top hat with a grumpy rabbit, a cape, cards falling out of both sleeves
> 5. The Sleepy Panda: a panda pyjama onesie, a sleep mask pushed up, a giant mug of cocoa
> 6. Captain All-In: a pirate coat and hat, a parrot secretly peeking at the captain's cards
> 7. The Disco Bluffer: a sparkly silver jumpsuit with a giant collar and star sunglasses pushed up on the hair, doing finger guns
> 8. Cactus Poker-Face: a chunky cactus costume with a flower on top and tiny arms holding cards very close

## 2. Title and all-in: `moments.jpg`
> A 1024x1536 portrait image made of two equal landscape scenes stacked top and bottom, each 1024x768, meeting exactly at the middle with no border or gap.
> Top: all eight characters, with funny faces, squeezed around a round green felt table in the living-room casino, each making their worst "poker face", one secretly peeking at a neighbour's cards.
> Bottom: the "all in" moment: one character dramatically shoving a mountain of pretend chips across the table with both arms, everyone else gasping, popcorn flying.

## 3. Winner and busted: `endings.jpg`
> Same layout: 1024x1536, two equal scenes stacked, each 1024x768, no border or gap. Keep the main action in the centre.
> Top (champion): Granny standing on her chair wearing a paper crown under a shower of golden confetti and chips, the others cheering and pretending not to be jealous.
> Bottom (out of chips): the Card Shark, down to a single chip, hugging a cushion with giant teary eyes while the baby llama pats his head.

## 4. TV background: `room.jpg`
> Landscape 1536x1024. The living-room casino at night seen straight on: blanket curtains, fairy lights and snack shelves around the edges. Dark, soft and low contrast, with an empty centre so a poker table drawn on top stays readable. No characters.

## 5. Card backs: `cardback.png`
> A portrait 1024x1434 playing-card back that fills the whole image edge to edge with no margin: a symmetrical pattern of tiny llamas, sharks and cactuses in hot pink and golden yellow on deep purple, with a thick cream border. Bold and simple enough to read when very small.

## 6. Table emblem and dealer: `emblem.png` and `dealer.png`
Send these as two separate prompts.
> `emblem.png`: A 1024x1024 PNG with a fully transparent background: a simple round badge of a winking baby llama wearing a dealer visor, flat bold shapes in cream and gold, no text.

> `dealer.png`: A 1024x1024 PNG with a fully transparent background: a cheerful octopus dealer with a bow tie and green visor, shuffling in mid-air with several tentacles, cards flying.

## Tips
- Player faces are placed in the holes automatically; the game finds each hole itself.
- If ChatGPT paints a checkerboard or white instead of real transparency, ask: "Export with a real transparent alpha background, including inside the face holes." If it still can't, ask for plain cream circles on solid colour backgrounds. That works too.
- If a face looks off-centre, ask it to redo the sheet with identical, perfectly round holes in the same position in every cell.
- Big files load slowly on phones. Shrinking them (for example with tinypng.com) helps.
