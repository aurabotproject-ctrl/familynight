# ChatGPT image prompts: Police Description

These make the game match the rest of Family Game Night. Start ONE new chat, paste the style message, then send the prompts one at a time. Save each picture with the file name shown, into `images/police/`.

All of these pictures are already in `images/police/`. The prompts are here if you want to replace one: delete the old file and save the new one with the same name.

Suspect faces are separate: see `SUSPECT-PROMPTS.txt`.

## Style message (paste first)
> We are making art for a family party game called "Police Description", where one player describes a silly suspect and everyone else draws the face. Style: quirky 3D vinyl-toy cartoon, oversized heads, tiny bodies, chunky shapes, huge expressions, glossy finish. Setting: a gloriously chaotic toy police station at night, with a height chart wall, pinned-up scribbled face sketches, giant pencils, doughnuts, mugs and red and blue flashing lights. Mascot: Chief Doodle, a plump little bloodhound detective with long droopy ears, an oversized deerstalker hat, a huge magnifying glass and a chewed pencil behind one ear. Palette: deep purple background with hot pink, golden yellow, sky blue and mint. Family friendly and silly, never scary, no weapons. Original characters only, not resembling any real person or existing cartoon. No text, letters, numbers or watermarks unless I ask for them. Keep the same style and keep repeated characters identical across every image.

## 1. Player characters: `lobby.png`  (do this one first)
> A 1536x1024 PNG sprite sheet with a FULLY TRANSPARENT background (real alpha, not a checkerboard): 8 character bodies in an invisible grid, 4 across and 2 down, each cell exactly 384x512. No grid lines, borders or labels, and nothing crosses into another cell. Each character faces front, shown to the waist. Instead of a face, each has a perfectly round, empty, fully transparent hole, centred across the cell, its centre 35% down from the top of the cell, its diameter half the cell's width. Hair, hats and collars frame the hole and are never drawn over it. All holes are the same size and in the same position in every cell. Left to right, top row then bottom row:
> 1. a trench-coat detective with a turned-up collar, holding a giant magnifying glass
> 2. a police officer in a too-big cap, holding a doughnut on each thumb
> 3. a sketch artist in a striped shirt and beret, clutching an enormous pencil and a pad
> 4. a police puppy onesie with floppy ears and a shiny badge
> 5. a forensic scientist in a white suit hood and huge gloves, holding a fingerprint card
> 6. a sleepy night-shift sergeant in a dressing gown and police cap, holding a giant mug
> 7. a press photographer with a flashing old-fashioned camera and a feather in the hat
> 8. a burglar in a black-and-white striped jumper with a swag bag, looking innocent (hat only, no mask over the hole)

## 2. Mascot: `mascot.png`
> A 1024x1024 PNG with a FULLY TRANSPARENT background: Chief Doodle the bloodhound, full body, peering through his giant magnifying glass so one eye looks enormous, holding up a hilariously bad scribbled drawing of a face.

## 3. Big scenes: `moments.jpg`
> A 1024x1536 image made of two separate landscape scenes stacked, each exactly 1024x768, meeting in a straight edge with no border between them. TOP scene: the eight characters from the first image and Chief Doodle in the police station, one standing on a chair describing something with wild hand gestures while the others scribble furiously on big pads. BOTTOM scene: the winner on a podium of giant doughnut boxes holding a golden pencil trophy, while the others throw paper confetti and Chief Doodle howls with joy. These two scenes have normal cartoon faces (not holes).

## 4. Game tile: `cover.jpg`
> A 1024x768 landscape picture: Chief Doodle holding up a wanted poster showing a goofy scribbled face with a huge moustache, lit by a red and blue siren glow. Bold and readable when shrunk very small.

## 5. TV background: `backdrop.png`
> A 1536x1024 wide background of the toy police station interview room at night: a height chart wall, a hanging lamp, a corkboard of scribbled face sketches and a desk with doughnuts, with red and blue light spilling in from the sides. No characters. Keep the middle dark and plain so game screens stay readable on top.

## 6. Title banner: `title.png`
> A wide PNG with a FULLY TRANSPARENT background: the words POLICE DESCRIPTION in chunky hand-painted marker lettering, hot pink and golden yellow with a thick dark purple outline, a tiny siren on top and a giant pencil underneath. Spell it exactly: POLICE DESCRIPTION.

## 7. Case closed stamp: `stamp.png`
> A wide PNG with a FULLY TRANSPARENT background: a red rubber-stamp mark reading CASE CLOSED in big chunky letters, slightly smudged, with a paw print beside it. Spell it exactly: CASE CLOSED.

## Tips
- If ChatGPT paints a checkerboard instead of real transparency, say: "Export it again as a PNG with a real transparent background, including the face holes."
