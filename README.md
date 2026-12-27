# Mnemochrome

**[Play it](https://nickcason.github.io/mnemochrome/)**

![A palette with four colors of paint stirred into each other, and four tubes beside it](public/card.jpg)

See a color. Flip the palette over. Mix it back from memory, with paint that behaves like paint.

The color is on the back of the palette. You can turn it over and look as often as you like, but you never see it next to your own. When you think you have it, your paint goes into an airbrush, and you spray the bare half of a board; the color you were after waits on the other half, under paper. Then you pull the paper off. If you remembered well, there is no seam.

Every round brings other tubes: quinacridones, cadmiums, phthalo, earths, and now and then silver, gold, pearl, or a paint that turns from violet to green. Those only fit if they fit from every side, while the light moves over them.

## How to play

- **Click a tube** to take it, then click on the glass where you want the paint. Every click is a drop, right there, as quickly as you can click. Hold it down for more: the longer you press, the faster it flows, and it draws a line if you move. Click beside the glass to put the tube back, or carry it over with the button held down and let go. Pressed where it lies, a tube squeezes onto a spot of its own.
- **Stir** with the left mouse button or a finger. **Scrape** with the right mouse button, or take the scraper: it leaves the glass bare, and pushes paint over the edge when there is too much. *Gather* brings everything together in one spot, *Slice off half* cuts it in two and shoves one half away.
- **Spray it** asks which paint: put the circle on the pile you want. Only what lies inside it goes into the airbrush.
- **Space** flips the palette, **1 to 5** squeeze the tubes, **X** stirs, **S** changes to the scraper, **Z** takes back what you squeezed last, **L** changes the light, **M** turns the sound off.

It says how far apart the two colors are in *steps*. One step is about the smallest difference an eye can see with both side by side (CIEDE2000).

Then change the light over the finished board: daylight, a lamp, an office tube, a candle. A match by day is only a match by day. Two paints can look the same in one light and come apart in the next, if they were mixed from different tubes.

## What is under it

Plain JavaScript and WebGL2, no libraries. The colors are mixed as pigments, not as light: each paint swallows and scatters twelve bands of light, and a mixture is worked out with the theory of Kubelka and Munk. That is why blue and yellow make green here, and why a little phthalo goes a long way.

The paint is worked out on the graphics card, on a grid of a tenth of a millimeter. Nothing gets lost: what leaves one spot arrives at another, on the glass, on the knife, or over the edge of the table. [How the paint works](docs/PAINT.md) tells what it took, and what did not work.

There are no recordings and no pictures in it either: tubes, knife, airbrush, board and sounds are all made while you play.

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
