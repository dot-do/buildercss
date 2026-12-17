# A field guide for your app

Read the same walks that power Waymark. Each record includes an illustration, a summary and the details of the route.

[Read the API docs](/docs/api/)

![A light mist over the lake at dusk](/art/dusk.jpg)

```http
GET /directory/forest.json
```

## Inside each record

- **A short introduction** Give readers a feel for the walk before they open the full guide.
- **Route details** Show the region, distance, duration and difficulty alongside each walk.
- **One illustration** Use the same landscape print as the guide.

## Sample routes

- [Along the shore](/directory/lucerne/)
- [The larch forest](/directory/forest/)
- [Above the clouds](/directory/ridge/)

## Common questions

### How do I get the whole collection?

The [directory index](/directory/index.json) contains every walk as an array of objects.

### Do I need an API key?

No. These are public, read-only files generated from the guide’s Markdown.

## Try a request

See exactly what the forest walk returns.

[Open the JSON](/directory/forest.json)
