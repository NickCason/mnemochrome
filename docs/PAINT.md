# How the paint works

Everything here happens in `src/paint/glass.js`. Lengths are in centimeters, amounts in cubic centimeters.

## What a spot knows

The glass is a grid of 100 cells to a centimeter (75 on phones). Every cell knows how much of each paint lies on it, up to seven, as heights. The sum of them is how thick the paint lies there. There is no second picture for relief, and none for color: ridges are paint, and color is what the paints in a cell come to.

The field is a little larger than the glass. Beyond its edge the table lies lower, so paint that is pushed over falls down there and pools.

## The knife moves what is under it

A stroke is cut into steps of exactly one cell. In every step, each cell under the blade hands a share of its paint to the next cell in the way of the stroke, and keeps the rest. Outside the blade nothing moves. From that alone paint piles up in front, is squeezed out into ridges at both ends, and leaves a film behind, streaked by the nicks of the steel.

How much stays behind is what makes it feel thick or thin, and it is also what decides how fast colors mix: of everything that was tried, only how far paint is dragged along mattered.

**What did not work:** a flow around the blade, drawn from a stream function. It kept the amount, but it moved everything within two centimeters, as water would, and strokes nobody had touched were pulled into the gap beside them.

## Nothing gets lost

Every move is a trade between two cells, so on paper the amount is exact. In fact half of the paint was gone after 48 swipes. Graphics cards keep these numbers with eleven binary digits, and many cut off the rest instead of rounding. So every number is rounded up or down by lot, and what a cell lost or won by that is kept in a spare channel and counts as paint the next time. Since then: 2.18 of 2.18.

What lies on the glass is weighed four times a second. That, and not what was squeezed out, is what the airbrush gets.

## What sticks to the knife

The blade carries a film with cells of its own. Where steel and glass part, the wet layer between them splits: of a thin one each side keeps half, of a thick one the blade takes what it can hold. That one rule picks paint up, carries it through the air, leaves it on bare glass, and rubs it into the next color.

## Heaps

Thick paint stands as long as it is stiff enough for its own weight, so the higher it lies, the flatter it has to be: the steepest slope is `min(1.6, 1.05 / height)`. Ropes and furrows keep their shape; five cubic centimeters settle into a pool.

## Ripples

Two kinds of ripples took longest to find, and both came from time, not from paint. Steps of 0.90 to 0.96 cells fell out of beat with the grid and left rungs 27 cells apart. And a blade that turned in jerks, once per picture, pressed the frame rate into the paint. Now every step is one whole cell, what is left over waits for the next piece of the way, and the wrist turns evenly.

## Color

Twelve bands of light from 412 to 688 nanometers. Each paint has a curve of what it swallows and a number for how strongly it scatters; the curves follow the real pigments in their character and are not measured from any particular tube. Mixtures add up both and go through Kubelka and Munk. Flat paint shows exactly the color the numbers say, whatever the light does; only what is furrowed glints.

The light over the finished board can be changed: daylight (D65), a lamp (a black body at 2856 kelvin), an office tube (CIE F2, with its lines of mercury) and a candle (1900 kelvin). Nothing is tinted. Both colors are worked out anew from their twelve bands with what that light sends out, for an eye that gets used to it, but not all the way (CAT02, between half and three quarters), so the room turns warm and white paper still passes for white. With four or five tubes on the table there is rarely more than one way to a color: of 109 that were tried, about five could be matched with a clearly different mixture. So a match by day mostly holds, and when it does not, it is worth seeing.

Metallic, pearl and glitter paints hold flakes that lie in the coat like tiny mirrors. Four things tell them apart: which color they mirror towards the light, beside it and away from it; how gently the light spreads over them (metal falls off fast, pearl hardly at all); how finely they glitter; and how much they hide of the coat they lie in. At first all of them had the same hard specks and looked like glitter over flat paint. They are compared from three sides, the way car painters do it.

Pearl follows the inside of a real shell: warm white towards the light, a hint of sea green beside it, a cool gray in the shade, and far more light and dark than color. Its flakes turn with the least furrow, so it shines along every ridge. An earlier pearl had strong rose, green and blue in bands along the ridges. That was beautiful, but it was foil and not pearl, so it became a paint of its own: holographic. On a sprayed board its bands run across the seam, so both halves show the same ones and can be compared.
