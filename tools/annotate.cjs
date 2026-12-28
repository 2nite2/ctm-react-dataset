const fs=require('fs'), assert=require('assert'), path=require('path')
const parse=process.env.BABEL_BUNDLE ? s=>require(process.env.BABEL_BUNDLE).babelParse(s,'file.jsx',true) : s=>require('@babel/parser').parse(s,{sourceType:'module',plugins:['jsx']})
const traverse=process.env.BABEL_BUNDLE?require(process.env.BABEL_BUNDLE).traverse:require('@babel/traverse').default
const read=p=>fs.readFileSync(p,'utf8'), json=p=>JSON.parse(read(p))
const save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n')
fs.mkdirSync('annotations/samples',{recursive:true})
const inputs=json('selected-files.json'), cases=json('decomponentized/manifest.json')
let totals={nodes:0,edges:0,anchors:0,resources:0,relations:0}
for(const m of inputs){
 const s=read(m.datasetPath),ast=parse(s)
 assert.strictEqual(s,read('projects/'+m.project+'/'+m.projectRelativePath))
 const structure={}, anchors=[], resources=[], relations=[]
 for(const d of ['ui','script','style'])structure[d]={nodes:[],parentEdges:[]}
 const point=i=>({line:s.slice(0,i).split('\n').length,column:i-s.lastIndexOf('\n',i-1),offset:i})
 const range=n=>({start:point(n.start),end:point(n.end)})
 function add(d,k,n,parent){
  const t=structure[d],id=(d==='ui'?'u':'s')+(t.nodes.length+1)
  t.nodes.push({id,kind:k,range:range(n)})
  if(parent)t.parentEdges.push({parent,child:id})
  return id
 }
 const roots={},ids=new Map()
 for(const d of ['ui','script'])roots[d]=add(d,'documentSymbol',ast.program)
 function ancestor(p,d){
  for(let a=p;a;a=a.parentPath)if(ids.get(a.node)?.d===d)return ids.get(a.node).id
  return roots[d]
 }
 traverse(ast,{enter(p){
  let n=p.node,d='ui',kind
  if(p.isJSXFragment())kind='block'
  else if(p.isJSXElement())kind=/^[A-Z]/.test(n.openingElement.name.name)?'component':'element'
  else if(p.isJSXText()&&n.value.trim())kind='text'
  else if(p.isJSXExpressionContainer()&&n.expression.type!=='JSXEmptyExpression'&&!p.parentPath.isJSXAttribute())kind='interpolation'
  else if(p.isStatement()||p.isBlockStatement()){d='script';kind=p.isBlockStatement()?'block':'statement'}
  if(kind)ids.set(n,{d,id:add(d,kind,n,ancestor(p.parentPath,d))})
 }})
 const seen=new Map()
 function anchor(p,ui=false){
  const n=p.node,key=n.start+':'+n.end
  if(!seen.has(key)){
   let id='a'+(anchors.length+1)
   anchors.push({id,range:range(n),ownerId:ancestor(p,ui?'ui':'script')});seen.set(key,id)
  }
  return seen.get(key)
 }
 function link(type,from,to){
  if(from!==to&&!relations.some(r=>r.type===type&&r.from===from&&r.to===to))relations.push({type,from,to})
 }
 traverse(ast,{
  ImportDeclaration(p){
   const v=p.node.source.value
   const r={id:'r'+(resources.length+1),path:v,type:v.startsWith('.')?'project-file':'package'}
   resources.push(r);link('resource',anchor(p.get('source')),r.id)
  },
  ReferencedIdentifier(p){
   let n=p.node
   if(p.parentPath.isJSXClosingElement())return
   const b=p.scope.getBinding(n.name)
   if(!b||n.start===b.identifier.start)return
   let q=b.path
   if(q.node!==b.identifier)q={node:b.identifier,parentPath:q}
   const ui=!!p.findParent(a=>a.isJSXElement()||a.isJSXFragment())
   link(ui?'binding':'reference',anchor(p,ui),anchor(q))
  }
 })
 const out={id:m.id,project:m.project,reactFile:m.reactFile,sourcePath:m.datasetPath,structure,anchors,resources,relations,annotationStatus:'automatic-draft'}
 const nodes=Object.values(structure).flatMap(t=>t.nodes)
 for(let n of [...nodes,...anchors])assert(n.range.end.offset<=s.length&&n.range.start.offset<n.range.end.offset)
 for(let a of anchors){let n=nodes.find(n=>n.id===a.ownerId);assert(n.range.start.offset<=a.range.start.offset&&n.range.end.offset>=a.range.end.offset)}
 totals.nodes+=nodes.length;totals.edges+=Object.values(structure).reduce((v,t)=>v+t.parentEdges.length,0)
 for(let k of ['anchors','resources','relations'])totals[k]+=out[k].length
 save('annotations/samples/'+m.id+'.json',out)
}
for(let m of cases){
 let s=read(m.generatedFile),r=m.inlinedRegionInGeneratedFile,found=0
 assert.equal(s.slice(r.start.offset,r.end.offset),m.referenceJSX)
 assert.equal(read(m.replaces.parentSample).slice(m.originalParentRange.start.offset,m.originalParentRange.end.offset),m.originalParentCall)
 traverse(parse(s),{JSXElement(p){if(p.node.start===r.start.offset&&p.node.end===r.end.offset)found++},
 ImportDeclaration(p){let v=p.node.source.value;if(v.startsWith('.')){let f=path.resolve('projects',m.project,path.dirname(m.replaces.parentProjectRelativePath),v);assert(['','.js','.jsx'].some(ext=>fs.existsSync(f+ext)))}},
 ReferencedIdentifier(p){if(!p.scope.getBinding(p.node.name)&&!['console','JSON','localStorage','parseFloat','isNaN','undefined'].includes(p.node.name)&&!p.isJSXIdentifier())throw Error(p.node.name)}
 })
 assert.equal(found,1)
}
save('dataset-summary.json',{name:'CTM React Pilot',projects:2,reactSamples:inputs.length,annotationFiles:inputs.length,annotationStatus:'automatic-draft',decomponentizedSamples:cases.length,totals})
console.log(totals)
