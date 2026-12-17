# @buildercss/core

Semantic HTML templates with pure CSS styling. No utility classes. No build tools. No complexity.

## Installation

```bash
npm install @buildercss/core
# or
pnpm add @buildercss/core
```

## Markdown CLI

With the package installed, run `npx buildercss` in the project. For an agent or shell with the executable on its PATH, run it directly. The CLI uses Node.js. The Markdown renderer and the five classless stylesheets work without React.

```sh
buildercss serve guide.md --template editorial --theme pine
buildercss ./notes --port 0
buildercss render guide.md --home --template studio -o index.html
buildercss render talk.md --slides --mode dark -o talk.html
buildercss render ./notes --out ./public
printf '# Hello\n\nFrom a terminal.\n' | buildercss render - > hello.html
```

- **Serve** prints the local URL on stdout. It listens on 127.0.0.1, defaults to port 4321 and reads the source again on refresh. Use port 0 to choose a free port. A single file exposes only that rendered document and its referenced images. Folder mode serves Markdown as HTML and local raster images within the chosen tree.
- **Render** prints HTML on stdout or writes to a new HTML file. CSS and the appearance controls are embedded. A single HTML file retains image paths. Use a new or empty output directory to include local PNG, JPEG, GIF, WebP and AVIF images referenced from Markdown. Folder mode keeps nested paths, rewrites local `.md` links to `.html` and supplies a linked index if `index.md` is absent. Hidden files, symlinks and `node_modules`, `dist` and `build` subtrees are skipped.
- **Publish** runs only when explicitly requested. Install [Wrangler 4.102 or newer](https://developers.cloudflare.com/workers/platform/claim-deployments/) on PATH, then use `buildercss publish guide.md` or `buildercss publish ./notes --template technical`. This uploads the rendered pages and referenced local images to a **public** temporary Cloudflare preview. Review the selected file or folder first. Share the Workers URL and keep the claim URL on stderr private. Cloudflare gives you an hour to claim the deployment. This command isolates the temporary account from existing Wrangler projects and credentials.

An opening `#` supplies the title. Otherwise the CLI uses the YAML title or filename. Each `##` starts a section, or a slide with `--slides`. Use `--home` for a landing page with a standalone link as a call to action. Without either flag, single files render as articles and folders get documentation navigation. Embedded HTML is escaped, MDX is not executed and remote images are blocked in CLI output.

Use `--template` with `editorial`, `studio`, `technical`, `callboard` or `fenceline`. Pair any template with `--theme pine|clay|blueprint` and `--mode auto|light|dark`. The controls work on every page. Select a design, then copy the URL to share it.

## Classless templates

Import `@buildercss/core/styles/builder.css` with your CSS bundler or serve it alongside its `families/` folder. Set the appearance on the root and use meaningful HTML for the content.

```html
<html lang="en" data-template="editorial" data-theme="pine" data-mode="auto">
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Field notes</title>
    <link rel="stylesheet" href="/styles/builder.css">
  </head>
  <body data-page="home">
    <main>
      <header>
        <h1>Field notes</h1>
        <p>Six walks in Switzerland.</p>
        <a href="/walks/">Explore the walks</a>
      </header>
    </main>
  </body>
</html>
```

## Earlier layouts and MDX templates

### CSS

Import the complete stylesheet:

```css
@import '@buildercss/core/styles';
```

Or import individual files:

```css
@import '@buildercss/core/styles/variables.css';
@import '@buildercss/core/styles/base.css';
@import '@buildercss/core/styles/layouts/docs.css';
```

### HTML

Use semantic HTML with `data-layout` attributes:

```html
<body data-layout="docs">
  <header>
    <nav>
      <a href="/">Logo</a>
      <ul>
        <li><a href="/docs">Docs</a></li>
      </ul>
    </nav>
  </header>

  <aside>
    <nav aria-label="Sidebar">
      <a href="/intro">Introduction</a>
      <a href="/install" aria-current="page">Installation</a>
    </nav>
  </aside>

  <main>
    <article>
      <header>
        <h1>Installation</h1>
        <p>Get started with BuilderCSS</p>
      </header>
      <section>
        <!-- Content -->
      </section>
    </article>
    <aside>
      <nav aria-label="On this page">
        <!-- TOC -->
      </nav>
    </aside>
  </main>

  <footer>
    <!-- Footer content -->
  </footer>
</body>
```

## Layouts

| Layout | Description |
|--------|-------------|
| `stacked` | Simple vertical layout with header, main, footer |
| `sidebar` | Two-column layout with sidebar navigation |
| `docs` | Three-column documentation layout with sidebar and TOC |
| `auth` | Centered authentication form layout |
| `split` | Two-column split layout |
| `dashboard` | Application dashboard layout |
| `fullscreen` | Full viewport layout |

## MDX Components

The package includes MDX component definitions for:

### Layouts
- AuthLayout, DashboardLayout, DocsLayout, FullscreenLayout
- SidebarLayout, SplitLayout, StackedLayout

### Pages
- About, Article, Blog, Careers, Changelog, Contact
- Docs, Error, Home, NotFound, Pricing, PrivacyPolicy
- Product, Terms, Waitlist

### Sections
- CTA, FAQ, Features, Hero, Logos, Newsletter
- Stats, Team, Testimonials

### Views
- APIKeys, Billing, Calendar, Chat, Dashboard, Detail
- Editor, Form, Grid, Kanban, List, Settings, Table
- UserProfile, Users

### Containers
- Drawer, Fullscreen, Inline, Modal, Popup, Slideover

## CSS Variables

BuilderCSS uses CSS custom properties compatible with shadcn/ui:

```css
:root {
  --background: oklch(100% 0 0);
  --foreground: oklch(14.1% 0.005 285.82);
  --primary: oklch(20.5% 0.006 285.88);
  --primary-foreground: oklch(98.5% 0 0);
  --muted: oklch(96.9% 0.001 286.37);
  --muted-foreground: oklch(55.1% 0.014 285.94);
  --border: oklch(91.4% 0.004 286.32);
  /* ... */
}
```

## Philosophy

BuilderCSS uses CSS selectors based on HTML structure, not class names:

```css
/* NOT this */
.site-header { ... }
.sidebar { ... }

/* But THIS - pure semantic selectors */
body > header { ... }
body > aside { ... }
body > main > article { ... }
```

This approach means:
- **Zero class name conventions** to learn
- **Self-documenting HTML** - the structure IS the styling
- **CSS-only theming** - swap stylesheets, keep the same HTML

## Browser Support

Modern browsers (2+ years):
- Chrome/Edge 111+ (OKLCH colors)
- Safari 16.4+ (OKLCH colors)
- Firefox 113+ (OKLCH colors)

## License

MIT
