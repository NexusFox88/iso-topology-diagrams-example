"""Replay a maintenance ticket, or check two revisions of this six-node fabric."""
import argparse
import difflib
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'tmp' / 'network-review'
UPLINK = ('spine_a.port-right', 'leaf_a.port-left')
RACK = ('leaf_a.port-right', 'rack_a.port-left')


def without(project, cable):
    # This fixture has one YAML block per cable. Refuse ambiguous matches.
    doc = json.loads(project.read_text())
    parts = doc['source'].split('    - from: ')
    prefix = cable[0] + '\n      to: ' + cable[1] + '\n'
    matches = [i for i, part in enumerate(parts) if i and part.startswith(prefix)]
    if len(matches) != 1:
        raise ValueError(f'Expected one fixture cable {cable}')
    del parts[matches[0]]
    doc['source'] = '    - from: '.join(parts)
    return json.dumps(doc, indent=2, ensure_ascii=False) + '\n'


def source(path):
    return json.loads(path.read_text())['source'].splitlines(keepends=True)


def check(base, candidate, out):
    out.mkdir(parents=True, exist_ok=True)
    patch = difflib.unified_diff(source(base), source(candidate), 'base.yaml', 'candidate.yaml')
    (out / 'source.diff').write_text(''.join(patch))
    for view in ('top', 'iso'):
        subprocess.run(['isotopo', 'render', '--projection', view, candidate, out / view], check=True)
    review = ['isotopo', 'review', base, candidate]
    summary = subprocess.check_output(review, text=True)
    (out / 'review.txt').write_text(summary)
    print(summary, flush=True)
    report = json.loads(subprocess.check_output([*review, '--json']))
    (out / 'review.json').write_text(json.dumps(report, indent=2) + '\n')
    # The ticket names both ports. Equal connection counts alone miss the outage.
    expected = {'removed': [{'from': UPLINK[0], 'to': UPLINK[1]}], 'preserved': 5}
    return (not report['nodes'] and report['connections'] == expected
            and report['routes'] == {'unchanged': 5})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('projects', type=Path, nargs='*', metavar='PROJECT')
    parser.add_argument('--replay', type=Path, help='Use an alternative exercise baseline')
    args = parser.parse_args()
    if len(args.projects) == 2:
        if not check(*args.projects, OUT / 'candidate'):
            raise SystemExit('Unexpected cable, saved positions or routing. Check source.diff and review.txt.')
        print('Matches the uplink ticket. Inspect the source diff and both views.')
    elif args.projects:
        parser.error('Provide the base and candidate projects, or no arguments to replay both edits.')
    else:
        base = args.replay or HERE / 'fabric.isotopo.json'
        for name, cable, expected in [('uplink', UPLINK, True), ('rack', RACK, False)]:
            out = OUT / name
            out.mkdir(parents=True, exist_ok=True)
            candidate = out / 'after.isotopo.json'
            candidate.write_text(without(base, cable))
            if check(base, candidate, out) != expected:
                raise SystemExit(f'Unexpected review result for {name}')
            print(name, 'matches ticket' if expected else 'rejected as expected')


if __name__ == '__main__':
    main()
