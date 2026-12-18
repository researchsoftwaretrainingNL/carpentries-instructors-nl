# Carpentries instructors in the Netherlands

An interactive RST-NL directory of certified, in-process and prospective Carpentries instructors across the Netherlands and Dutch Caribbean. It shows instructor concentrations by location and institution, with a searchable directory, certification and project affiliations, and links to professional profiles.

## Repository structure

| File | Purpose |
| --- | --- |
| `index.html` | Ready-to-host interactive map. Loads the TSV and the location lookup at runtime. |
| `data/instructors.tsv` | Authoritative public instructor roster. Update this file to add or edit instructors. |
| `data/locations.json` | Approximate city-centre coordinates and label positions; includes the schematic Dutch Caribbean inset. |
| `data/netherlands.geojson` | Simplified 2025 municipal boundary geometry used by the build. |
| `src/map.template.html` | Editable HTML, CSS and JavaScript for the map application. |
| `scripts/build.py` | Validates the roster and builds the geographic HTML shell. |
| `tests/map.test.cjs` | Checks TSV loading, geographic counts, filters, project labels and pagination in a mock DOM. |
| `tests/test_build.py` | Verifies the source data and deterministic HTML build. |

## Update the instructor roster

Edit `data/instructors.tsv` in GitHub or maintain a spreadsheet and export it as a UTF-8 tab-separated file. Commit the updated TSV using a pull request where possible. Do not edit the generated `index.html` just to change roster records. The application reads the latest served TSV at page load.

Use one row per instructor and keep all nine columns in this order:

```text
name    institution    city    certification    www    orcid    github    project    last_verified
```

The actual delimiters must be tabs, not spaces. Use consistent institution and city names. Separate multiple affiliations or cities by a semicolon; when there are two of each, use the same order so the city and institution can be paired. Leave unknown optional values blank. Only the name and certification status are required to be populated.

Supported certification values are `Certified`, `In process`, and `Pending training date`. The `project` field is optional; when populated, it appears underneath the instructor's certification status. Use an ORCID identifier such as `0000-0000-0000-0000` (format example only), a GitHub username, and a complete `https://` professional profile URL in `www`. Use `YYYY_MM_DD` or `YYYY-MM-DD` for `last_verified`.

When adding an instructor in an entirely new city, add its city-centre latitude, longitude and non-overlapping label position to `data/locations.json`. No HTML rebuild is needed. A location not in the lookup stays visible in the directory but is not mapped. Locations in `outside_scope` are deliberately not plotted. The Dutch Caribbean inset uses schematic island positions; its markers are specified in the `caribbean` lookup.

Counts in the directory are unique instructor rows. A person with affiliations in multiple cities is counted at each applicable location, and at each applicable institution. The national total counts that person only once. The date at the top reflects the latest recorded verification date in the TSV, not necessarily every record's verification date.

## Preview locally

No package installation or database is required. From the repository directory, run:

```bash
python -m http.server 8000
```

Open <http://localhost:8000/>. Opening `index.html` directly from the file system may block the TSV request because of browser security restrictions.

## Develop and validate

Python 3.10+ and Node.js 18+ are sufficient (standard libraries only):

```bash
python scripts/build.py
python -m unittest discover -s tests
node tests/map.test.cjs
```

Run the build after changing `src/map.template.html` or `data/netherlands.geojson`, then commit the regenerated `index.html`. The build does not embed the instructor roster. For an optional self-contained local export, run:

```bash
python scripts/build.py --standalone standalone-map.html
```

Do not commit the standalone export, as it duplicates the roster.

## Host and embed

On GitHub Pages, configure the repository to deploy from its default branch and the root directory. The intended URL for this repository is `https://researchsoftwaretrainingnl.github.io/carpentries-instructors-nl/` once Pages is enabled. The site can also be hosted on any static web server; `index.html` and the `data` directory must be served from the same directory hierarchy.

For a WordPress integration, embed the hosted page in an iframe or register a shortcode plugin similar to the RST-NL training initiatives map. A WordPress plugin is not included in this repository yet.

## Public data and attribution

Only publish information approved for the public instructor directory. Do not add private contact information, addresses or internal notes. Git history retains older public versions; removing a row from the latest TSV is not equivalent to erasing it from repository history.

The map uses approximate professional city centres rather than precise addresses. Municipality boundaries are simplified 2025 CBS/Kadaster data obtained through [Cartomap](https://cartomap.github.io/nl/), sourced via [PDOK CBS Gebiedsindelingen](https://api.pdok.nl/cbs/gebiedsindelingen/ogc/v1?f=html), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The data was reduced to essential geographic fields and projected into the map's display coordinates. See `NOTICE.md`.

Inspired by the [Bioconductor Carpentries instructor map](https://github.com/Bioconductor/bioconductor-training/blob/devel/collaborations/carpentries/instructors.qmd). This implementation uses HTML and JavaScript rather than the original R/Quarto implementation.

Contact: [rstnl@esciencecenter.nl](mailto:rstnl@esciencecenter.nl).
