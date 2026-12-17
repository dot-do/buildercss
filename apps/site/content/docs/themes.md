---
order: 4
---
# Templates and themes

Use the appearance controls on any page to compare five designs. Change the layout, palette and light level independently.

## Choose a template

The template controls composition and typography. Compare the [journal](/blog/) across designs, then open a story to see how each handles a longer read.

| Template | What to look for |
| --- | --- |
| Editorial | Reading width, serif headlines and space around the illustration |
| Studio | Image placement, scale and contrast between sections |
| Technical | Alignment of labels, numbers and navigation |
| Callboard | Regular-weight headlines and a full-width illustration under a light veil |
| Fenceline | Rounded covers, dotted corners and a floating navigation bar |

## Choose a palette

The theme supplies the colours used for text, surfaces, lines and actions. Keep the template fixed while switching palettes to see the effect of colour alone.

- **Pine** pairs deep greens with warm paper.
- **Clay** brings a terracotta accent to a warm neutral ground.
- **Blueprint** uses a cool blue accent and crisp neutrals.

### Light and dark

Choose a light or dark appearance directly, or use the automatic setting to follow the device preference. Try each against a [page with an illustration](/directory/ridge/) and a [page with a table](/docs/collections/).

## Share a design

Change a setting in the preview bar, then copy the address from your browser. The URL includes the template, theme and mode you picked. For example, this address opens the journal in Studio with the Blueprint palette and dark mode.

```text
/blog/?template=studio&theme=blueprint&mode=dark
```

## Set the defaults in HTML

The site loads `/css/builder.css`. The opening `html` element holds three attributes. These are the values for the Editorial design in Pine, following the reader’s device.

```html
<html lang="en" data-template="editorial" data-theme="pine" data-mode="auto">
```

| Attribute | Values |
| --- | --- |
| `data-template` | `editorial`, `studio`, `technical`, `callboard`, `fenceline` |
| `data-theme` | `pine`, `clay`, `blueprint` |
| `data-mode` | `auto`, `light`, `dark` |

These settings belong to the site. Each walk, article and guide keeps one Markdown source across all combinations.
