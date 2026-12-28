from pathlib import Path as P
import json,re,hashlib
def save(p,x):
 p=P(p);p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(x.encode() if isinstance(x,str) else (json.dumps(x,ensure_ascii=False,indent=2)+'\n').encode())
def loc(s,i):
 return dict(line=s[:i].count('\n')+1,column=i-s[:i].rfind('\n'),offset=i)
def region(s,x):
 assert s.count(x)==1
 i=s.index(x);assert s.isascii() or all(ord(c)<65536 for c in s)
 return dict(start=loc(s,i),end=loc(s,i+len(x)))
files=[];src=[];manifest=[];notices=''
for repo,sha,prefix,names in [('ravindudinushan/React-ToDoList','de6baf1de85808ed4ff51581f88088fb6da41ec8','reactjs-todolist/',['App','TodoInput','TodoList','TodoCard']),('Falcowoski/calculator-in-react','d4a777cf6848af0001c4d170df125a0d8baffbff','',['App','DigitButton','OperationButton'])]:
 project=repo.split('/')[1];base=P('projects')/project
 notices+='## ['+repo+'](https://github.com/'+repo+'/tree/'+sha+')\n\n'+(base/'LICENSE').read_text()+'\n'
 for n in names:
  id=f'{len(files)+1:03}';fn=n+'.jsx';path=prefix+'src/'+('' if n=='App' else 'components/')+fn
  dst='raw-react/samples/'+id+'/'+fn;s=(base/path).read_bytes().decode();src.append(s)
  meta=dict(id=id,project=project,reactFile=fn,sourceRepository='https://github.com/'+repo,sourceCommit=sha,sourceLicense='MIT',projectRelativePath=path,datasetPath=dst,licenseName='MIT License',redistribution='source-included-under-upstream-license',sha256=hashlib.sha256(s.encode()).hexdigest())
  save(dst,s);save(P(dst).with_name('meta.json'),meta);files.append(meta)
save('THIRD_PARTY_NOTICES.md',notices);save('selected-files.json',files)
for pi,ci in [(1,2),(1,3),(5,6),(5,7)]:
 p,c=files[pi-1],files[ci-1];s=src[pi-1];child=src[ci-1];n=c['reactFile'][:-4]
 calls=list(re.finditer('<'+n+r'\b[^>]*>(?:</'+n+'>)?',s));call=calls[0].group()
 x=child.split('return (',1)[1].rsplit(')',1)[0].strip()
 if ci==3:
  x=x.replace('{...props}', 'handleEditTodo={handleEditTodo} handleDeleteTodo={handleDeleteTodo}')
  s=s.replace('import TodoList from "./components/TodoList"','import TodoCard from "./components/TodoCard"')
 if ci==2:s=s.replace('import TodoInput from "./components/TodoInput"\n','')
 if ci>=6:
  prop,fn=('digit','addDigit') if ci==6 else ('operation','chooseOperation')
  v=re.search(prop+'="([^"]+)"',call)[1]
  x=x.replace(fn+'('+prop+')','actions.'+fn+'("'+v+'")').replace('{'+prop+'}',v)
 assert s.count(call)==1
 g=s.replace(call,x);id=f'{len(manifest)+1:03}';path=f'decomponentized/samples/{id}/'+p['project']+'__App__inline__'+n+'.jsx'
 m={k:p[k] for k in ['project','sourceRepository','sourceCommit','sourceLicense','licenseName','redistribution']}
 m.update(id=id,generatedFile=path,description='Replace the first '+n+' call only. Other call sites are unchanged.',replaces=dict(parentComponentCall=n,parentImport='./components/'+n,parentSample=p['datasetPath'],inlinedChildSample=c['datasetPath'],parentProjectRelativePath=p['projectRelativePath'],inlinedChildProjectRelativePath=c['projectRelativePath']),originalParentCall=call,originalParentRange=region(src[pi-1],call),hasVFor=False,inlinedRegionInGeneratedFile=region(g,x),referenceJSX=x,generationNotes=['Textual JSX inlining with prop substitution. The original parent path is the compilation context.'])
 save(path,g);save(P(path).with_name('meta.json'),m);manifest.append(m)
save('decomponentized/manifest.json',manifest)
