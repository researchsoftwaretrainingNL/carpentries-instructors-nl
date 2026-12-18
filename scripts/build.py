#!/usr/bin/env python3
"""Validate the public roster and render the geographic HTML shell.

Instructor and location data are loaded at runtime, so editing either data
file does not require rendering the HTML again.
"""
from __future__ import annotations

import argparse
import csv
import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = ('name', 'institution', 'city', 'certification', 'www', 'orcid', 'github', 'project', 'last_verified')
STATUSES = ('Certified', 'In process', 'Pending training date')


def load_roster(path: Path) -> list[dict[str, str]]:
    with path.open(encoding='utf-8-sig', newline='') as f:
        reader = csv.DictReader(f, delimiter='\t', strict=True)
        if reader.fieldnames != list(FIELDS):
            raise ValueError(f'Expected the following columns in order: {", ".join(FIELDS)}')
        rows = list(reader)
    for line, row in enumerate(rows, start=2):
        if None in row or any(v is None for v in row.values()):
            raise ValueError(f'Row {line} has an incorrect number of fields')
        if not row['name'].strip():
            raise ValueError(f'Row {line} is missing the instructor name')
        if row['certification'] not in STATUSES:
            raise ValueError(f'Unexpected certification status at row {line}: {row["certification"]!r}')
    duplicates = [n for n, c in Counter(r['name'].strip().casefold() for r in rows).items() if c > 1]
    if duplicates:
        raise ValueError('Duplicate names need review before publication; one row should represent one instructor')
    return rows


def project(lon: float, lat: float) -> tuple[float, float]:
    return (122+(lon-3.1)*124, 24+(53.68-lat)*195)


def svg_ring(points: list) -> str:
    return 'M'+'L'.join(f'{x:.1f},{y:.1f}' for x, y in (project(*p[:2]) for p in points))+'Z'


def build(standalone: Path | None = None) -> None:
    rows = load_roster(ROOT/'data/instructors.tsv')
    config = json.loads((ROOT/'data/locations.json').read_text(encoding='utf-8'))
    all_cities = {city.strip() for r in rows for city in r['city'].split(';') if city.strip()}
    unknown = all_cities - set(config['locations']) - set(config['caribbean']) - set(config.get('outside_scope', []))
    if unknown:
        print('Locations without map coordinates (still visible in the directory):', ', '.join(sorted(unknown)))
    geo = json.loads((ROOT/'data/netherlands.geojson').read_text(encoding='utf-8'))
    land = []
    for feature in geo['features']:
        geom = feature['geometry']
        for polygon in ([geom['coordinates']] if geom['type']=='Polygon' else geom['coordinates']):
            land.append('<path d="'+''.join(svg_ring(r) for r in polygon)+'"/>')
    template = (ROOT/'src/map.template.html').read_text(encoding='utf-8')
    data = {'rows': rows, 'config': config} if standalone else {}
    encoded = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    output = standalone or ROOT/'index.html'
    output.write_text(template.replace('__LAND__', ''.join(land)).replace('__DATA__', encoded), encoding='utf-8')
    print(f'{len(rows)} instructor records; wrote {output.name} ({output.stat().st_size:,} bytes)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--standalone', type=Path, help='Optional local export with embedded data (do not commit).')
    args = parser.parse_args()
    build(args.standalone)
