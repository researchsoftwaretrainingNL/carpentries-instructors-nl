# Data sources and attribution

## Instructor roster

Source: RST-NL instructor web list supplied for this project, initial roster dated 17 December 2026. Data is maintained in `data/instructors.tsv`. No separate data reuse license has been assigned by the repository maintainer in this initial version.

## Geography

* Source: CBS, Kadaster / PDOK, CBS Gebiedsindelingen, 2025 generalized municipal boundaries.
* Distributor: Cartomap, https://github.com/cartomap/nl/blob/gh-pages/wgs84/gemeente_2025.geojson (retrieved source blob SHA `8854cdea359de1cd95d6e4db0106c1c567566981`).
* Official dataset terms: https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1?f=html
* License: Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/
* Modifications: removed unnecessary feature attributes, retained municipal name and code and original coordinates, then projected polygons into the visualization's coordinate system. The simplified boundaries are intended for national-scale cartography, not precise municipal or address determination.

The Dutch Caribbean inset is a schematic drawing, not real boundaries or a scale map. City locations are approximate professional city centres.

## Code and inspiration

The inspiration source is Bioconductor's `instructors.qmd` (https://github.com/Bioconductor/bioconductor-training/blob/devel/collaborations/carpentries/instructors.qmd). No original R/Quarto source code is incorporated. The map implementation is based on the RST-NL visualization developed for this project. A license for the repository's own source code should be selected by RST-NL before inviting third-party reuse.
