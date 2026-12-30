"""Regenerate the two SVG regions in the offline viewer with iso-topology 0.31.0."""
import json
from pathlib import Path
import subprocess
import tempfile
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
PROJECT = HERE / 'shop.isotopo.json'
VIEWER = HERE / 'shop.html'
EXPECTED = {
    ('users', 'shop', 'HTTP'),
    ('shop', 'pg', 'stored-in'),
    ('shop', 'ext', 'HTTP'),
    ('shop', 'kafka', 'orders'),
    ('kafka', 'shop', 'shipments'),
}


def check(svg):
    root = ET.fromstring(svg)
    labels = {e.get('data-connector-label'): ''.join(e.itertext()).strip()
              for e in root.findall('.//*[@data-connector-label]')}
    paths = root.findall('.//*[@data-connector]')
    actual = {(p.get('data-from'), p.get('data-to'), labels[p.get('data-connector')])
              for p in paths}
    if len(paths) != 5 or len(labels) != 5 or actual != EXPECTED:
        raise ValueError(f'Unexpected Shop relationships: {actual}')


def replace(page, name, content):
    before, rest = page.split(f'<!-- {name}:start -->')
    _, after = rest.split(f'<!-- {name}:end -->')
    return f'{before}<!-- {name}:start -->\n{content}\n<!-- {name}:end -->{after}'


def main():
    page = VIEWER.read_text(encoding='utf-8')
    with tempfile.TemporaryDirectory() as tmp:
        for view in ('top', 'iso'):
            folder = Path(tmp) / view
            subprocess.run(['isotopo', 'render', '--projection', view, '--report',
                            PROJECT, folder], check=True)
            defects = json.loads((folder / 'report.json').read_text()).get('defects')
            if defects:
                raise ValueError(defects)
            drawing = (folder / 'topology.svg').read_text(encoding='utf-8')
            check(drawing)
            page = replace(page, view, drawing.strip())
    license_text = (HERE.parent / 'atlas' / 'SourceSansPro-OFL.txt').read_text(encoding='utf-8')
    VIEWER.write_text(replace(page, 'font', '<!--\n' + license_text + '\n-->'), encoding='utf-8')


if __name__ == '__main__':
    main()
