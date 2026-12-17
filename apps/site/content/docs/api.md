---
order: 5
---
# Walks API

The [Waymark API](/api/) publishes the walk directory as read-only JSON. Read the files directly from a browser or request them from your own application. No account or key is required.

## Get every walk

```http
GET /directory/index.json
```

The [directory file](/directory/index.json) contains an array of walk objects. Use it to build a list, compare distances or pick out the walks in one region. This example runs on the Waymark site.

```js
const response = await fetch('/directory/index.json')
const walks = await response.json()
const lakeside = walks.filter(walk => walk.region === 'Lake Lucerne')
console.log(lakeside.map(walk => walk.title))
```

## Get one walk

Use the filename of a walk as its slug. For example, the source file `directory/forest.md` becomes the [forest page](/directory/forest/) and the [forest JSON file](/directory/forest.json).

```http
GET /directory/forest.json
```

The response contains one object.

```json
{
  "title": "The larch forest",
  "region": "Engadin",
  "distance": "8 km",
  "duration": "2 h 30 min",
  "level": "Moderate",
  "url": "/directory/forest/",
  "image": "/art/forest.jpg",
  "summary": "A long curve through the woods above the village. In October the needles turn the colour of honey."
}
```

## Read the fields

Each value is a string. The individual file and the corresponding entry in the directory array have the same fields.

| Field | Meaning |
| --- | --- |
| `title` | Name of the walk |
| `region` | Area of the Alps |
| `distance` | Length of the walk, including the unit |
| `duration` | Approximate time on foot |
| `level` | Difficulty label |
| `url` | Path to the full guide |
| `image` | Path to the illustration |
| `summary` | Opening paragraph |

The two paths start at the root of the Waymark site. To display a walk on another site, resolve both against the address of the directory file.
