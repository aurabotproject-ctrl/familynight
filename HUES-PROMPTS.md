# ChatGPT image prompts: Hues and Clues

4 images. Start ONE new chat, paste the style message, then send the prompts one at a time.
The pictures are already in `images/hues/`. These prompts are here if you want to replace one: save it with the same file name so it overwrites the old one. The character sheet may need its figures spaced into the 4 by 2 grid.

## Style message (paste first)
> We are making art for a family party game called "Hues and Clues", where one player gives tiny clues about a secret colour and everyone else hunts for it on a giant colour board. Style: quirky 3D vinyl-toy cartoon, oversized heads, tiny bodies, chunky shapes, huge expressions, glossy paint everywhere. Setting: a gloriously messy art studio inside a rainbow, with giant paint tubes, dripping brushes and floating paint blobs. Mascot: Professor Hue, a plump little chameleon with a paint-splattered beret, a curly moustache and enormous swivelling eyes, whose skin shows rainbow patches. Palette: deep purple background with hot pink, golden yellow, sky blue, orange and mint. Family friendly. Original characters only, not resembling any real person or existing cartoon. No text, letters, numbers or watermarks. Keep the same style and keep repeated characters identical across every image.

## 1. Player characters: `lobby.webp`  (do this one first)
> A 1536x1024 PNG sprite sheet with a FULLY TRANSPARENT background (real alpha, not a checkerboard): 8 character bodies in an invisible grid, 4 across and 2 down, each cell exactly 384x512. No grid lines, borders or labels, and nothing crosses into another cell. Each character faces front, shown to the waist, in a silly art-class pose. Instead of a face, each has a perfectly round, empty, fully transparent hole, centred across the cell, its centre 35% down from the top of the cell, its diameter half the cell's width. Hair, hats and collars frame the hole and are never drawn over it. All holes are the same size and in the same position in every cell. Left to right, top row then bottom row:
> 1. a chameleon onesie with a curly tail, holding a paintbrush
> 2. a flamingo costume with a tiny beret and a paint palette
> 3. an octopus suit, every tentacle holding a different dripping brush
> 4. a unicorn hoodie with a rainbow scarf and a paint roller
> 5. a frog raincoat with yellow boots and a bucket of paint overflowing
> 6. a peacock costume with a fan of colour swatches as tail feathers
> 7. a paint-tube costume squirting a ribbon of paint from its cap
> 8. a disco-ball jumpsuit with huge star-shaped shoulder pads

## 2. Mascot: `mascot.webp`
> A 1024x1024 PNG with a FULLY TRANSPARENT background: Professor Hue the chameleon, full body, standing on a paint tube, squinting through a giant magnifying glass with one eye and pressing a finger to his lips as if keeping a secret.

## 3. Big scenes: `moments.jpg`
> A 1024x1536 image made of two separate landscape scenes stacked, each exactly 1024x768, meeting in a straight edge with no border between them. TOP scene: the eight characters from the first image and Professor Hue crowding excitedly round a giant wall of colour squares, pointing in completely different directions and arguing happily. BOTTOM scene: the winner on a podium of giant paint cans, holding a golden paintbrush trophy, while the others throw paint confetti and Professor Hue cries rainbow tears of joy. These two scenes have normal human faces (not holes).

## 4. Reactions after each reveal: `reactions.jpg`
> A 1024x1024 image: a perfectly even 2 by 2 grid of square pictures, each exactly 512x512, no gaps, borders or labels, each with its own bright solid background. Professor Hue fills each one. Top left (bullseye): exploding with joy, turned fully rainbow, party popper in hand. Top right (close): a big proud grin and two thumbs up. Bottom left (nearly): a nervous half-smile, sweating a drop of paint, holding finger and thumb a tiny bit apart. Bottom right (miss): face-planted into a puddle of paint, legs in the air.

## Tips
- If ChatGPT paints a checkerboard instead of real transparency, say: "Export it again as a PNG with a real transparent background, including the face holes."
