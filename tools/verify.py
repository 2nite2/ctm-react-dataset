"""Read the published files directly, independently of the Babel generator."""
from collections import Counter, defaultdict
import json
from pathlib import Path

def read(path):
    return json.loads(Path(path).read_bytes())

summary = read('dataset-summary.json')
totals, counts = Counter(), defaultdict(Counter)
samples, used, support = {}, set(), set()
manifest = {m['id']: m for m in read('selected-files.json')}
for file in sorted(Path('annotations').glob('*/*.json')):
    d = read(file)
    sid = d['id']
    assert file == Path('annotations/samples')/(sid+'.json') and sid not in samples
    assert set(d)==set('id project vueFile sourcePath structure anchors resources relations'.split())
    assert d['sourcePath']==manifest[sid]['datasetPath'] and d['vueFile']==manifest[sid]['vueFile']
    assert set(d['structure'])=={'ui','script','style'}
    assert d['structure']['style']=={'nodes':[], 'parentEdges':[]}
    raw = Path(d['sourcePath']).read_bytes()
    assert raw == (Path('projects')/d['project']/manifest[sid]['projectRelativePath']).read_bytes()
    s = raw.decode().encode('utf-16-le')

    def bounds(x):
        points = []
        for key in ('start','end'):
            p = x['range'][key]
            i = p['offset']
            assert 0 <= i <= len(s)//2
            before = s[:2*i].decode('utf-16-le')
            assert p['line'] == before.count('\n')+1
            assert p['column'] == len(before.split('\n')[-1].encode('utf-16-le'))//2+1
            points.append(i)
        assert points[0] < points[1]
        return tuple(points)

    nodes, anchors = {}, {}
    for domain,t in d['structure'].items():
        parents = {}
        for n in t['nodes']:
            assert set(n)=={'id','kind','range'} and n['id'] not in nodes
            nodes[n['id']] = bounds(n)
        ids = {n['id'] for n in t['nodes']}
        for edge in t['parentEdges']:
            a,b = edge['parent'],edge['child']
            assert a in ids and b in ids and b not in parents
            assert nodes[a][0] <= nodes[b][0] < nodes[b][1] <= nodes[a][1]
            parents[b] = a
        assert len(ids)-len(parents) == int(bool(ids))
        for k in ids:
            seen = set()
            while k in parents:
                assert k not in seen
                seen.add(k)
                k = parents[k]
        totals['edges'] += len(parents)
    for a in d['anchors']:
        start,end = bounds(a)
        l,h = nodes[a['ownerId']]
        assert l <= start < end <= h and a['id'] not in anchors
        anchors[a['id']] = (s[2*start:2*end].decode('utf-16-le'),a['range']['start']['line'],a['ownerId'][0])
    samples[sid] = anchors
    resources = {r['id']:r['path'] for r in d.get('resources',[])}
    assert len(resources)==len(d.get('resources',[]))
    seen = set()
    for r in d['relations']:
        assert set(r)=={'type','from','to'}
        sample = sid
        k,a,b = r['type'],r['from'],r['to']
        key = sample,k,a,b
        assert key not in seen and a != b
        seen.add(key)
        counts[sample][k] += 1
        src = anchors[a]
        used.add((sample,a))
        if k == 'resource':
            assert resources[b] and src[2]=='s'
            continue
        dst = anchors[b]
        used.add((sid,b))
        if k == 'support':
            assert src[2]==dst[2]=='s'
            support.add((sample,src[:2],dst[:2]))
        elif k == 'binding':
            assert src[2]=='u' and dst[2]=='s'
        elif k == 'reference':
            assert src[0]==dst[0], (file,src,dst)
        else:
            assert k=='mapping' and src[2]==dst[2]
    totals.update(nodes=len(nodes),anchors=len(anchors),resources=len(resources),relations=len(seen))
assert set(samples)==set(manifest)
assert all((m,a) in used for m,aa in samples.items() for a in aa)
expected = {('001',('todos',6),p) for p in [('useState',6),('persistData',9),('useEffect',33),('setTodos',16),('setTodos',24),('setTodos',45)]}
expected.update(('001',('todoValue',7),p) for p in [('useState',7),('setTodoValue',29)])
expected.update(('005',(name,18),p) for name in ['currentOperand','previousOperand','operation'] for p in [('initialState',11),('useReducer',18),('reducer',70)])
assert expected == support, expected ^ support
assert summary['vueSamples']==summary['annotationFiles']==len(samples)
assert summary['projects']==len({m['project'] for m in manifest.values()})
print('OK',dict(totals),dict(sum(counts.values(),Counter())))
