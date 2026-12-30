# Mnemochrome

**[Play it](https://nickcason.github.io/mnemochrome/)**

![A palette with four colors of paint stirred into each other, and four tubes beside it](public/card.jpg)

See a color. Flip the palette over. Mix it back from memory, with paint that behaves like paint.

The color is on the back of the palette. You can turn it over and look as often as you like, but you never see it next to your own. When you think you have it, your paint goes into an airbrush, and you spray the bare half of a board; the color you were after waits on the other half, under paper. Then you pull the paper off. If you remembered well, there is no seam.

It begins with two tubes and nothing but the right ones. Then there are one or two too many. Then come the paints that gleam: gold, silver and copper, pearl, glitter, two that change their color with the light, and one that splits it into a rainbow. And from the nineteenth color on, the whole box of twenty-five lies on the table, the same for every job, and what is asked for gets crazier: pearl with glitter in it, copper that turns green.

## How to play

- **Click a tube** to take it, then click on the glass where you want the paint. Every click is a drop, right there, as quickly as you can click. Hold it down for more: the longer you press, the faster it flows, and it draws a line if you move. Click beside the glass to put the tube back, or carry it over with the button held down and let go. Pressed where it lies, a tube squeezes onto a spot of its own.
- **Stir** with the left mouse button or a finger. **Scrape** with the right mouse button, or take the scraper that lies beside the glass: it leaves the glass bare, and pushes paint over the edge when there is too much. *Gather* brings everything together in one spot, *Slice off half* cuts it in two and shoves one half away.
- **Spray it** asks which paint: put the circle on the pile you want. Only what lies inside it goes into the airbrush.
- **Space** flips the palette, **1 to 9** squeeze the tubes (in the big box the **arrow keys** choose one and **C** squeezes it), **X** stirs, **S** changes to the scraper, **Z** takes back what you squeezed last, **L** changes the light, **M** turns the sound off.

It says how far apart the two colors are in *steps*. One step is about the smallest difference an eye can see with both side by side (CIEDE2000).

Up to four steps is good work. Each board also shows how long you took and how much paint you used, next to what is usual for you, so you can watch yourself get closer, faster and thriftier.

**Sound** opens a panel on which every sound is a dab of paint: tap it to let it in or out, push it up to make it louder, and blend as many as you like. There are blades, paints, tings, rain, a fire and a purring cat, eight whole blends to begin with, and for headphones a way to have the knife move around your head. Should there ever be nothing to hear, **No sound?** starts it anew, and from then on it also plays on an iPhone or iPad that is set to silent. **Just stir** is for when you do not want to match anything; by itself the knife then goes on for as long as you like to watch and listen.

Then change the light over the finished board: daylight, a lamp, an office tube, a candle. A match by day is only a match by day. Two paints can look the same in one light and come apart in the next, if they were mixed from different tubes. **On real things** puts both colors on a toy car, a guitar, a mug and a wall, with a line between them that you can drag.

**Ultra hard** goes one further: you see the color in one light and have to mix it in another.

## What is under it

Plain JavaScript and WebGL2, no libraries. The colors are mixed as pigments, not as light: each paint swallows and scatters twelve bands of light, and a mixture is worked out with the theory of Kubelka and Munk. That is why blue and yellow make green here, and why a little phthalo goes a long way.

The paint is worked out on the graphics card, on a grid of a tenth of a millimeter. Nothing gets lost: what leaves one spot arrives at another, on the glass, on the knife, or over the edge of the table. [How the paint works](docs/PAINT.md) tells what it took, and what did not work.

The table, the glass and everything else that lies there were built in 3D and taken by a path tracer, each of the four lights by itself ([tools/studio](tools/studio)). The game adds them up, colors them, and moves the leaves in front of the sun. The real things were taken twice in every light, once painted black and once white; every color lies on the straight line between the two, so whatever you mix can be put in, along with the glow it throws on the table.

What you hear are recordings, cut into grains of a tenth of a second and put together again while you play, by how fast the blade goes and how much paint lies under it ([tools/sounds](tools/sounds)).

On iPhones and iPads the sound of a web app stops now and then without saying so, most of all in one that lies on the Home Screen. [src/sound/keeper.js](src/sound/keeper.js) watches whether its clock still runs, starts it again, and makes it anew if that does not help. It needs no other file and can be used in any web app.

## Where things come from

All of it was given away freely (CC0), thank you:

- Wood, parquet, leaves, armchair, side table and potted plant: [Poly Haven](https://polyhaven.com). Toy car: Guido Odendahl, from the [glTF sample assets](https://github.com/KhronosGroup/glTF-Sample-Assets) of the Khronos Group. Glass, brushes, cup, candle, mug and guitar were made for this.
- Sounds: [freesound.org](https://freesound.org), numbers 746796, 740836, 634152, 676371, 680684, 351366, 351367, 516815, 568949, 610391, 218333, 204349, 540972, 337524, 489759, 418522, 463437, 638895, 464052, 845462, 459491, 536551, 659909, 535950, 162267, 661219, 631968, 831386, 466201, 542989, 699146, 676610, 711416, 448893, 327939, 835810, 170237, 667186, 872569, 444920, 866343, 517102, 431853, 718411 and 478115.

## Working on it

```
npm install
npm run dev        # http://127.0.0.1:5341/
npm test           # colors, mixtures, steps
npm run play       # plays a whole round with real gestures (needs the dev server)
npm run weigh      # swipes paint together 48 times and weighs it
npm run pictures   # icons and link picture, taken from the game
npm run build
```

`tools/lab.html` is a bench with nothing but the paint on it.

Type: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License.
