AaronCloud Geography — map data and quiz coverage

- The game bundles Natural Earth-derived 1:10m Admin-0 country geometry through the World Atlas TopoJSON distribution (world-atlas 2.0.2; Natural Earth source data version 4.1.0).
- Map data is stored locally in vendor/world-data.js. The page does not request map data from a CDN at runtime.
- geography.js filters the map geometry to the exact 196 answer countries shown in JetPunk's featured “Countries of the World Quiz”:
  https://www.jetpunk.com/quizzes/how-many-countries-can-you-name
- The 196-country target list is grouped into Europe, Asia, Africa, North America, South America, and Oceania. Natural Earth label aliases are mapped to JetPunk's answer names (for example, Czechia → Czech Republic and Timor-Leste → East Timor).
- Kosovo is included even though its Natural Earth TopoJSON feature has no numeric ISO id; the game assigns it a stable name-based internal id.
- Small or narrow countries receive a clickable map marker. Ordinary polygon hover and clicks are resolved by geographic point-in-polygon testing, not by overlapping SVG border strokes.

Source notes:
- Natural Earth 1:10m Admin-0 Countries: https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/
- World Atlas TopoJSON: https://github.com/topojson/world-atlas
- JetPunk quiz target list: https://www.jetpunk.com/quizzes/how-many-countries-can-you-name
