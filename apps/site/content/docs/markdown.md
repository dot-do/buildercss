---
order: 2
---
# Writing in Markdown

A title, an opening paragraph and a single illustration give a reader enough information to choose a walk. Start there, then add the details.

## Write the opening

Use one level-one heading for the title. Leave a blank line before the introduction and another before the image. This example comes from [The larch forest](/directory/forest/).

```md
# The larch forest

A long curve through the woods above the village. In October the needles turn the colour of honey.

![A winding path through golden larches in autumn sunlight](/art/forest.jpg)
```

The opening sentence also appears in the directory. Read it alongside the title to catch any repetition.

### Add a new illustration

Place the image in `apps/site/public/art/`. For a file called `station.jpg`, the link in the Markdown file is `/art/station.jpg`. Describe what the illustration shows in the square brackets.

## Give the page a rhythm

Use `##` to begin a section and `###` for a smaller topic inside it. A blank line separates paragraphs. To set off a line from a notebook, start the line with `>`.

```md
## The first crossing

The landing stage is already stirring.

> Leave a little paper in the water.
```

The quote keeps its meaning in each design.

> Leave a little paper in the water.

## Link related pages

Use the public address of the destination, including the final slash. A link to a walk is the same whether it appears in the journal or the guide.

```md
See [Blue hour](/directory/dusk/) for an evening by the lake.
```

## Make a slide deck

Open `slides/index.md` to edit the [slide deck](/slides/). Give the deck one `#` title. Each `##` heading starts a new slide, and everything up to the next heading belongs on that slide.

```md
# A morning by the lake

## First light

![Sunrise over Lake Lucerne](/art/lucerne.jpg)

## In the sketchbook

> Leave a little paper in the water.
```

Use the left and right arrow keys to move between slides. The address changes with each slide, so you can copy it to share a specific page. A link to [the larch forest slide](/slides/#the-larch-forest) opens the deck at that illustration.

Next, learn how to [add a walk or journal entry](/docs/collections/).
