---
order: 3
---
# Collections

A collection is a folder of related pages. The index introduces the collection, and each entry supplies the information for its own listing.

## Add a walk

Create `apps/site/content/directory/orchard.md`. The filename gives the new page its address, `/directory/orchard/`. Put the details that readers compare at the very top, between sets of three dashes.

```md
---
region: Lake Lucerne
distance: 5 km
duration: 1 h 30 min
level: Easy
---
# The old orchard

A gentle circuit among the pear trees above the lake.

![A view across Lake Lucerne](/art/lucerne.jpg)

## In the spring

The first blossoms open on the trees beside the wall.
```

### Keep the details consistent

Use the same units and spelling across entries so readers can scan the directory.

| Field | Example | What it describes |
| --- | --- | --- |
| `region` | Engadin | Area covered by the walk |
| `distance` | 8 km | Total distance |
| `duration` | 2 h 30 min | Approximate walking time |
| `level` | Moderate | Easy, Moderate or Steep |

## Publish a journal entry

Add a file under `apps/site/content/blog/` with a date and a byline. Follow the same opening pattern as a walk.

```md
---
date: 2026-04-09
author: Emil Roth
---
# The first blossom

My grandfather marked the first day of spring in pencil on the packing shed door.

![Morning light on the lake](/art/lucerne.jpg)
```

## Arrange the docs

Each page in `docs/` has a numeric `order` in its front matter. The first five positions belong to this guide. Start a sixth page with the following lines.

```md
---
order: 6
---
# Print editions

Prepare a collection of walks for a printed booklet.
```

Read [Templates and themes](/docs/themes/) to see how the same entries appear in different designs.
