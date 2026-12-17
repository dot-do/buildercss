---
order: 7
---
# Markdown from the terminal

Use the `buildercss` command in `@buildercss/core` to preview a local file, turn notes into slides or send HTML to another program. In the BuilderCSS repository, use `pnpm buildercss`.

## Start a local preview

Save these lines as `walk.md`.

```md
# The first boat

The jetty is quiet at dawn.

## At the harbour

The bakery opens at six.

## On the water

Look back as the boat leaves the pier.
```

Run the command and open the URL it prints. Edit the file and refresh the page to see the change.

```sh
buildercss serve walk.md --template studio --theme clay
```

For a folder of notes, run `buildercss serve ./notes`. Each Markdown file becomes a page. The file list appears beside the text. Use `index.md` for a custom start page.

## Export a document

A single HTML file includes all five templates, the theme controls and any slide controls. Images keep their paths. To include referenced local images, write to a new folder.

```sh
buildercss render walk.md -o walk.html
buildercss render ./notes --out ./public
```

Use a dash to read standard input. An agent can capture the resulting HTML directly.

```sh
printf '# Field notes\n\nA cold morning.\n' | buildercss render - > notes.html
```

## Give a talk

The opening becomes the title slide. Each second-level heading starts a new slide. This example produces three slides from the same walk.

```sh
buildercss render walk.md --slides --mode dark -o talk.html
```

Open the file and use the arrow keys to move between slides. See the [illustrated deck](/slides/) for a longer example.

## Share a temporary preview

Use Wrangler 4.102 or newer on your PATH. Review the selected file or folder before sharing. This command uploads the rendered pages and their referenced local images to a public Cloudflare preview.

```sh
buildercss publish walk.md --slides
```

Send readers the Workers URL. Keep the separate claim link private. Cloudflare gives you an hour to claim the preview.
