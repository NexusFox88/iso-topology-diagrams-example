"""Compare both DBeaver format samples to a newly captured SQLite catalog."""
import json
from pathlib import Path


def read(name):
    return json.loads(Path(name).read_text())


def endpoint(stage):
    report = read(stage + '/evidence.json')
    tables = {row['id']: row['name'] for row in report['tables']}
    assert sorted(tables.values()) == ['archived', 'payments', 'tenants']
    edge, = report['relations']
    return tables[edge['from']], tables[edge['to']], list(map(list, zip(edge['left'], edge['right'], strict=True)))


first = endpoint('before')
second = endpoint('after')
assert first == ('payments', 'tenants', [['org', 'org'], ['customer', 'account']])
assert second == ('payments', 'archived', first[2])
for name in ['erd', 'graphml']:
    exported = read(name + '.json')
    edge, = exported['relationships']
    endpoints = tuple(exported['entities'][edge[k]]['name'] for k in ('source', 'target'))
    assert endpoints == first[:2] and endpoints != second[:2]
    if name == 'erd':
        assert edge['pairs'] == first[2]
    else:
        assert edge['pairs'] is None
print('Both static exports still point to tenants. The migrated foreign key points to archived.')
