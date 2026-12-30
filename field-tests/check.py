"""Run from this directory with Python 3.10+ and isotopo 0.31.0 on PATH."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
from unittest.mock import Mock
import xml.etree.ElementTree as ET

def run(*args, exit_code=0):
    result = subprocess.run(['isotopo', *args], capture_output=True, text=True)
    if result.returncode != exit_code:
        raise RuntimeError((args, result.returncode, result.stderr))
    return json.loads(result.stdout) if '--json' in args else None

def expect(value, expected):
    if value != expected:
        raise AssertionError((value, expected))

def snapshot():
    return {p: hashlib.sha256(p.read_bytes()).hexdigest()
            for pattern in ('*.drawio', '*.isotopo.json') for p in Path('.').glob(pattern)}

def insertion():
    for case, status in [('queued', 'pass'), ('reindented', 'pass'),
                         ('moved-worker', 'violation'), ('renamed', 'violation'),
                         ('reversed', 'violation'), ('unsupported', 'unverified')]:
        result = run('review', 'before.drawio', case + '.drawio',
                     '--insert', 'api', 'queue', 'worker', '--json',
                     exit_code=0 if status == 'pass' else 2)
        expect(result['status'], status)
        if case == 'moved-worker':
            expect(result['moved'], ['worker'])
        print(case, status)

def views():
    with tempfile.TemporaryDirectory() as tmp:
        for projection in ('top', 'iso'):
            dst = Path(tmp) / projection
            run('render', '--projection', projection, '--report',
                'two-zones.isotopo.json', str(dst))
            report = json.loads((dst / 'report.json').read_text())
            expect(report['defects'] or [], [])
            svg = ET.parse(dst / 'topology.svg').getroot()
            labels = ' '.join(svg.itertext())
            for name in ('Primary', 'Standby'):
                expect(name in labels, True)
            print(projection, svg.attrib['viewBox'])

def dispatch(statement, allowed, execute):
    if allowed(statement):
        execute(statement)

def last_hop():
    for name, kept in [('rename', 6), ('bypass', 5)]:
        diff = run('review', 'initial.isotopo.json', name + '.isotopo.json', '--json')
        edges = diff['connections']
        expect(edges['preserved'], kept)
        if name == 'rename':
            expect(diff['nodes']['changed'], [dict(id='check', fields=['label'])])
            expect(edges.get('added', []), [])
            expect(edges.get('removed', []), [])
        else:
            expect(edges['removed'], [{'from': 'check.port-left', 'to': 'run.port-right'}])
            expect(edges['added'], [{'from': 'draft.port-left', 'to': 'run.port-right'}])
        print(name, kept, 'unchanged connections')
    # Independent test harness. No SQL parser, model or database.
    execute = Mock()
    dispatch('rejected fixture', lambda _: False, execute)
    execute.assert_not_called()
    dispatch('accepted fixture', lambda _: True, execute)
    execute.assert_called_once_with('accepted fixture')
    print('Execution spy received only the accepted fixture')

if __name__ == '__main__':
    before = snapshot()
    insertion()
    views()
    last_hop()
    expect(snapshot(), before)
    print('Inputs unchanged')
