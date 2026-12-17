# Waymark · BuilderCSS preview

Waymark is a fictional Swiss walking guide. [The renderer](src/content.mjs) reads each Markdown file once per build. All five template families style the same HTML, including the same illustrations, headings and links.

## Run the preview

Use Node.js 22 and pnpm 9. Run all commands from the repository root.

```sh
pnpm --filter 'site...' install
pnpm site
```

Open the URL Vite prints. Changes to [content](content/), [public assets](public/) and [styles](../../package/styles/) refresh the preview. Use the bottom bar to select a template, theme and mode. The code button shows the original Markdown and generated `main` element.

The preview remembers your choices in local storage when available. After changing a setting, copy the URL to share the design. Explicit query parameters take precedence on load, as in `/blog/?template=studio&theme=clay&mode=dark`.

## Write a page

Create `apps/site/content/spring.md` and visit `/spring/`. Use one opening `#` heading, a short paragraph and an optional image on its own line. Each `##` starts a section.

```md
# Spring by the lake

The first boat leaves before the mist lifts.

[Explore the walks](/directory/)

![A pale sun over Lake Lucerne](/art/lucerne.jpg)

## In the guide

- [Along the shore](/directory/lucerne/)
- [Blue hour](/directory/dusk/)
```

On a marketing page, a standalone link becomes an action. A list consisting entirely of links to journal posts or walks becomes a set of previews. A section that opens with a `###` question and has only questions at that heading level becomes a native FAQ. See the [homepage](content/index.md) for a complete example.

| Source under `content/` | Convention |
| --- | --- |
| [blog/first-boat.md](content/blog/first-boat.md) | Posts use `date` in YYYY-MM-DD format and `author` in YAML front matter. |
| [directory/forest.md](content/directory/forest.md) | Walks use `region`, `distance`, `duration` and `level`. The build also emits `/directory/index.json` and one JSON file per walk. |
| [docs/index.md](content/docs/index.md) | Numeric `order` sets the navigation sequence. Section headings supply the page outline. |
| [api/index.md](content/api/index.md) | A fenced `http` block containing a GET request to a generated JSON path shows the matching response at build time. |
| [slides/index.md](content/slides/index.md) | The opening is the title slide. Each `##` adds a slide. |

The journal and directory indexes collect entries automatically. See [Writing in Markdown](content/docs/markdown.md), [Collections](content/docs/collections.md) and the [Walks API](content/docs/api.md).

In the slide deck, use the arrow buttons or left and right keys, Home and End, or Space to advance. Use **Fullscreen** to present. A section link such as `/slides/#the-larch-forest` opens that slide directly.

## Use the CSS with your own HTML

Copy [builder.css](../../package/styles/builder.css) **and the adjacent [families/](../../package/styles/families/) directory** into the same public CSS folder. Keep the relative paths intact for the stylesheet imports.

```html
<!doctype html>
<html lang="en" data-template="editorial" data-theme="pine" data-mode="auto">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Spring by the lake</title>
    <link rel="stylesheet" href="/css/builder.css">
  </head>
  <body data-page="home">
    <main>
      <header>
        <h1>Spring by the lake</h1>
        <p>The first boat leaves before the mist lifts.</p>
        <a href="/directory/">Explore the walks</a>
      </header>
    </main>
  </body>
</html>
```

Set `data-template` to `editorial`, `studio`, `technical`, `callboard` or `fenceline`. Pair it with `pine`, `clay` or `blueprint` and `auto`, `light` or `dark`. The body’s `data-page` identifies the structure as `home`, `blog`, `post`, `directory`, `walk`, `docs` or `slides`.

Callboard and Fenceline adapt Bryant’s [T1 and T2 designs](https://github.com/dot-do/headless-ui/tree/337af31/docs/handoff) from `dot-do/headless-ui` at `337af31`. They translate the [original layouts](https://github.com/dot-do/headless-ui/tree/337af31/src/site-templates) to Waymark’s shared markup and three palettes. The preview uses its own content and static API examples.

## Build and test

```sh
pnpm site:build
pnpm site:test
pnpm --filter site exec playwright install chromium
pnpm --filter site test:browser
```

Serve `apps/site/dist/` at the origin root. The build replaces that directory and publishes the original Markdown under `/content/`. Use trusted, public `.md` files only. The renderer escapes embedded HTML and does not compile MDX.

Run `pnpm site:publish` to upload that demo, including the downloadable Markdown, to a temporary public [Cloudflare preview](https://developers.cloudflare.com/workers/platform/claim-deployments/). Share the Workers URL. Keep the claim link on stderr private. For your own files, use the [Markdown CLI](../../package/README.md#markdown-cli).

The CSS uses modern browser features including nesting, `:has()` and `light-dark()`. The preview adds local fonts and JavaScript for appearance controls, source inspection, directory filters, navigation on scroll and slide controls. Without JavaScript the content remains readable and slides appear in document order.
