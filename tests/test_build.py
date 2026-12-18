from pathlib import Path
import json
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from build import load_roster


class BuildTests(unittest.TestCase):
    def test_roster_schema(self):
        rows = load_roster(ROOT/'data/instructors.tsv')
        self.assertTrue(rows)
        self.assertTrue(all(r['name'] for r in rows))

    def test_location_configuration(self):
        conf = json.loads((ROOT/'data/locations.json').read_text(encoding='utf-8'))
        for location in conf['locations'].values():
            self.assertTrue(50 <= location['latitude'] <= 54)
            self.assertTrue(3 <= location['longitude'] <= 8)
            self.assertEqual(len(location['label']), 2)

    def test_build_reproducibility_and_data_separation(self):
        old = (ROOT/'index.html').read_bytes()
        subprocess.run([sys.executable, str(ROOT/'scripts/build.py')], check=True, cwd=ROOT)
        built = (ROOT/'index.html').read_bytes()
        self.assertEqual(old, built, 'Rebuild index.html and commit the generated version')
        html = built.decode('utf-8')
        match = re.search(r'<script id="map-data" type="application/json">(.*?)</script>', html, re.S)
        self.assertIsNotNone(match)
        self.assertEqual(json.loads(match.group(1)), {})
        self.assertIn("./data/instructors.tsv", html)
        self.assertIn("./data/locations.json", html)


if __name__ == '__main__':
    unittest.main()
