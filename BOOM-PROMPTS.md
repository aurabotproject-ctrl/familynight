# ChatGPT image prompts: Two Rooms and a Boom

5 images make 22 pictures. Start ONE new chat, paste the style message, then send the prompts one at a time.
Save each with the exact file name into `images/boom/`. Add them in any order; anything missing shows a simple placeholder.

## Style message (paste first)
> We are making art for a family party game called "Two Rooms and a Boom". Style: quirky 3D vinyl-toy cartoon, oversized heads, tiny bodies, chunky shapes, expressive and funny. Setting: a ridiculous secret-agent world where the "bomb" is a silly cartoon bomb full of glitter. No blood, no injuries, no realistic weapons. Palette: deep purple, hot pink, golden yellow, sky blue and mint. Original characters only. No text, letters, numbers or watermarks. Keep the same style and keep repeated characters identical across every image.

## 1. Player characters: `lobby.png`
> A 1536x1024 PNG sprite sheet with a FULLY TRANSPARENT background (real alpha, not a checkerboard): 8 character bodies in an invisible grid, 4 across and 2 down, each cell exactly 384x512. No grid lines, borders or labels, and nothing crosses into another cell. Each character faces front, shown to the waist. Instead of a face, each has a perfectly round, empty, fully transparent hole, centred across the cell, its centre 35% down from the top of the cell, its diameter half the cell's width. Hair, hats and collars frame the hole and are never drawn over it. All holes are the same size and in the same position in every cell. Left to right, top row then bottom row:
> 1. a unicorn onesie with a rainbow mane hood
> 2. a frog rain suit holding a tiny umbrella
> 3. a cardboard-box robot with bottle-cap buttons
> 4. a chubby dinosaur costume holding a lunchbox
> 5. an octopus hat, each tentacle holding a different snack
> 6. a cupcake costume with a cherry on the hat
> 7. a friendly alien tourist with a camera and a flowery shirt
> 8. a flamingo pool floatie around the waist, with sunglasses pushed up on the head

## 2. Secret role characters: `roles.png`
> Make another sprite sheet with exactly the same layout, size, transparent background and face holes as the last one: 8 bodies, 4 across and 2 down, each cell 384x512. The top row wears mostly blue and the bottom row mostly red. Left to right:
> 1. The President: a too-big suit, a sash with a gold rosette, a tall top hat, proudly holding a golden sandwich
> 2. The Doctor: white coat, head mirror, a bendy straw as a stethoscope, holding a giant banana-flavoured medicine spoon
> 3. Blue Agent: a blue suit, earpiece, sunglasses pushed up on the hair, striking a serious bodyguard pose
> 4. The Gambler: a grey and purple glittery waistcoat (not blue or red), juggling giant dice, one lucky sock on a hand
> 5. The Bomber: a red jumpsuit and aviator goggles on the head, hugging a round cartoon bomb with a party-streamer fuse and glitter leaking out
> 6. The Engineer: red overalls, hard hat, tool belt stuffed with rolls of tape, a giant wrench
> 7. Red Agent: a red bomber jacket with a high collar, rubbing hands together mischievously
> 8. The Spy: a trench coat that is half red and half blue, a fedora, holding a fake moustache on a stick

## 3. The two rooms: `rooms.jpg`
> A 1024x1536 portrait image made of two equal landscape scenes stacked top and bottom, each 1024x768, meeting exactly at the middle with no border or gap. No characters.
> Top: "the pancake bunker", a cosy underground hideout with towering pancake stacks, a syrup-barrel table, warm golden yellow light, maps on the wall.
> Bottom: "the disco submarine", the inside of a submarine with a mirror ball, round portholes with curious fish, a light-up floor, cool blue and pink light.
> Keep the main details in a horizontal band across the middle of each scene, because the tops and bottoms get trimmed.

## 4. Title and hostage swap: `moments.jpg`
> Same layout: 1024x1536, two equal scenes stacked, each 1024x768, no border or gap.
> Top: a hero shot of the President with a golden sandwich and the Bomber hugging the glitter bomb, back to back in a split doorway between a golden pancake room and a blue disco room, the other role characters peeking around them. Show their faces in this picture.
> Bottom: two characters being escorted in opposite directions across a hallway between the rooms, passing each other with dramatic suspicious side-eyes, one carrying a suitcase and one hugging a pillow.

## 5. Endings: `endings.jpg`
> Same layout: 1024x1536, two equal scenes stacked, each 1024x768, no border or gap. Keep the main action in the centre.
> Top (Red Team wins): a gigantic harmless explosion of glitter, confetti and pancakes. The President sits dazed, covered in glitter, hair sticking straight up, while the Red Team cheers.
> Bottom (Blue Team wins): the Blue Team hoisting the laughing President on their shoulders under golden confetti, while in the distance the Bomber sits sadly as the bomb lets out a tiny puff.

## Tips
- Player faces are placed in the holes automatically; the game finds each hole itself.
- If ChatGPT paints a checkerboard or white instead of real transparency, ask: "Export with a real transparent alpha background, including inside the face holes." If it still can't, ask for plain cream circles on solid colour backgrounds (like your Spyfall sheet). That works too.
- If a face looks off-centre, ask it to redo the sheet with identical, perfectly round holes in the same position in every cell.
- Big files load slowly on phones. Shrinking them (for example with tinypng.com) helps.
