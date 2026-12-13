# Smiley Sans webfont source

- Font: Smiley Sans Oblique, v2.0.1
- Official repository: https://github.com/atelier-anchor/smiley-sans
- Official release: https://github.com/atelier-anchor/smiley-sans/releases/tag/v2.0.1
- File: `SmileySans-Oblique.ttf.woff2`
- SHA-256: `731f22973349404b15a88a99ef3b5dd4104c0965c23b7e485c1f11e84fea99e2`
- License: SIL Open Font License 1.1, retained locally as `OFL-1.1.txt`

These files are retained for the earlier oblique design. The main site now uses upright system fonts and no longer preloads this subset.

## Current pairing

Chinese text and inline Latin words use Xiaomi MiSans VF 4.009 (misans@5.0.0, lib/Normal). WOFF2 slices are unchanged. The unicode ranges in misans/fonts.css select the characters used on these pages. New characters outside the ranges fall back to system fonts.
https://hyperos.mi.com/font/faq

The wordmark and standalone display numbers use Space Grotesk Variable from @fontsource-variable/space-grotesk (Latin wght, OFL, see space-grotesk-LICENSE.txt).
