---
order: 1
---
# Start a field guide

Waymark is a working example of a BuilderCSS site. Use its Markdown files as a starting point for a collection of your own.

## Find the source

Open `apps/site/content/` in the repository. The folder names match the paths you see in the browser. Each page has one source file, including the page you’re reading.

| File | Page |
| --- | --- |
| `index.md` | Home |
| `blog/index.md` | [Journal](/blog/) |
| `directory/index.md` | [Walks](/directory/) |
| `docs/index.md` | [Start a field guide](/docs/) |
| `api/index.md` | [Waymark API](/api/) |
| `slides/index.md` | [Slides](/slides/) |

To inspect a page as you read, use the code button in the bar at the bottom. The **Markdown** tab shows the original file. The **HTML** tab shows the generated `main` element. Choose **Download .md** to save the source.

## Make a first edit

Open `directory/lucerne.md`. The first few lines between the two sets of dashes describe the walk. Below them, look for the heading and the first paragraph.

```md
# Along the shore

A morning of timber boathouses, reed beds and white sails, with the mountain in view almost all the way.
```

Change the title and the sentence below it. Keep the filename if you want the page to stay at [the same address](/directory/lucerne/).

### Check the listing

After rebuilding the site, visit [Walks](/directory/). The directory uses the new title and introduction from the file you edited. The description at the top of the directory lives in its own `index.md`.

## Try another design

Switch from Editorial to Studio, then to Technical. Look at the same walk in each layout. The heading, introduction and illustration travel together, even as their position and size change.

Continue with [Writing in Markdown](/docs/markdown/) to build out the rest of the page.
