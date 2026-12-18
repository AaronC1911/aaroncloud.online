AaronCloud Geography replacement files

Included:
- geography.html
- geography.css
- geography.js (matched to this HTML/CSS, with geographic-coordinate hover/click hit testing)

Upload these three files to the ROOT of your AaronCloud GitHub Pages repository and overwrite the existing geography.html, geography.css, and geography.js. Keep all other site files and your existing vendor/ folder unchanged.

This package fixes the stuck/loading mismatch by using the same element IDs and initialization flow across the three page files, and improves selection for thin/small map shapes by testing the pointer's geographic coordinate against the actual GeoJSON country polygons.

Important: the game still uses the map data already bundled in vendor/world-data.js. This replacement does not include a new Natural Earth 1:10m data file or a newly curated 196-country geometry set. Those require updating the local vendor/world-data.js data separately; don't delete or replace your vendor files with this ZIP.
