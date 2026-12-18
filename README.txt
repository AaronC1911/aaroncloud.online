AaronCloud fresh website package

IMPORTANT: Upload the CONTENTS of this folder to the ROOT of your existing GitHub Pages repository, replacing the old website files. Do not upload the outer folder as a nested directory.

Structure:
index.html
games.html
about.html
geography.html
assets/css/style.css
assets/css/geography.css
assets/js/site.js
assets/js/geography.js

This version includes:
- More visually detailed homepage inspired by the supplied modern solar website reference: large hero, visual art panels, cards, clear nav, layered background.
- AaronCloud branding and existing blue/purple dark color family.
- Games and About pages with working navigation.
- Geography quiz with World and continent modes, named-country click quiz, score/accuracy, skip/restart, scroll zoom, drag pan, plus/minus/reset controls.
- Dynamic blurred ambient background and hover wobble animation.

The geography game fetches map data from jsDelivr CDN and uses D3 + TopoJSON, so it needs internet access. If GitHub Pages shows an old page, hard refresh with Ctrl+F5, check the repository root has this index.html, and confirm the custom domain is assigned to the same repository. The browser may cache the old site briefly.
