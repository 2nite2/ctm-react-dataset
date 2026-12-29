const fs=require('fs'), assert=require('assert'), path=require('path')
const parse=process.env.BABEL_BUNDLE ? s=>require(process.env.BABEL_BUNDLE).babelParse(s,'file.jsx',true) : s=>require('@babel/parser').parse(s,{sourceType:'module',plugins:['jsx']})
const traverse=process.env.BABEL_BUNDLE?require(process.env.BABEL_BUNDLE).traverse:require('@babel/traverse').default
const read=p=>fs.readFileSync(p,'utf8'), json=p=>JSON.parse(read(p))
const save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n')
fs.mkdirSync('annotations/samples',{recursive:true})
// Annotation policy is specific to the seven pinned sources; never infer gold labels for new samples.
const inputs=json('selected-files.json'), cases=json('decomponentized/manifest.json')
const counter=(obj,k)=>obj[k]=(obj[k]||0)+1
const totals={nodes:0,edges:0,anchors:0,resources:0,relations:0},byType={}
function point(s,i){return {line:s.slice(0,i).split('\n').length,column:i-s.lastIndexOf('\n',i-1),offset:i}}
function span(s,n){assert(n.start>=0&&n.end>n.start&&n.end<=s.length);return {start:point(s,n.start),end:point(s,n.end)}}
function inside(n,x){return n.range.start.offset<=x.start&&n.range.end.offset>=x.end}
const tree=()=>({nodes:[],parentEdges:[]})
for(const m of inputs){
 const s=read(m.datasetPath),ast=parse(s),i=Number(m.id)
 assert.strictEqual(s,read('projects/'+m.project+'/'+m.projectRelativePath))
 const structure={ui:tree(),script:tree(),style:tree()},anchors=[],resources=[],relations=[]
 const add=(d,k,n,parent,name)=>{
  const t=structure[d],id=d[0]+(t.nodes.length+1)
  const prev=t.nodes.find(v=>v.kind===k&&v.range.start.offset===n.start&&v.range.end.offset===n.end);if(prev)return prev.id
  t.nodes.push({id,kind:k,range:span(s,n)})
  if(parent)t.parentEdges.push({parent,child:id})
  return id
 }
 const root=add('script','documentSymbol',ast.program,null,'module')
 const scopes=new Map()
 function owner(d,n){
  const candidates=structure[d].nodes.filter(v=>inside(v,n))
  assert(candidates.length,'missing '+d+' owner '+s.slice(n.start,n.end))
  return candidates.at(-1).id
 }
 function up(p){for(let a=p.parentPath;a;a=a.parentPath)if(scopes.has(a.node))return scopes.get(a.node)}
 traverse(ast,{enter(p){
  const n=p.node,par=up(p)
  let k,name
  if(p.isJSXFragment())k='block'
  else if(p.isJSXElement()){
   name=n.openingElement.name.name;k=/^[A-Z]/.test(name)?'component':'element'
  }else if(p.isJSXText()&&n.value.trim())k='text'
  else if(p.isJSXExpressionContainer()&&!p.parentPath.isJSXAttribute()&&!p.get('expression').isJSXEmptyExpression())k='interpolation'
  if(k){scopes.set(n,add('ui',k,n,par,name));return}
  // Outer declaration / statement units, then their named subobjects.
  const parent=()=>owner('script',n)
  if(p.isBlockStatement())add("script","block",n,parent())
  if(p.isStatement()&&!p.isBlockStatement()&&!p.parentPath.isExportDefaultDeclaration())
    add('script','statement',n,parent())
  if(p.isFunctionDeclaration()||p.isVariableDeclarator()||p.isImportSpecifier()||p.isImportDefaultSpecifier()||p.isObjectProperty()){
   name=n.local?.name||n.id?.name||n.key?.name
   if(name)add('script','documentSymbol',n,parent(),name)
  }
  if(p.isIdentifier()&&p.isBindingIdentifier()&&!p.parentPath.isFunctionDeclaration()&&!p.parentPath.isVariableDeclarator()&&!p.parentPath.isImportSpecifier()&&!p.parentPath.isImportDefaultSpecifier()&&!p.parentPath.isAssignmentExpression()){
   if(p.scope.getBinding(n.name)?.identifier===n)add('script','documentSymbol',n,parent(),n.name)
  }
 }})
 const seen=new Map()
 function anchor(n,d='script'){
  let key=n.start+':'+n.end
  if(!seen.has(key)){
   let id='a'+(anchors.length+1)
   anchors.push({id,range:span(s,n),ownerId:owner(d,n)});seen.set(key,id)
  }
  return seen.get(key)
 }
 function link(type,from,to){
  assert(from&&to&&from!==to)
  if(!relations.some(r=>r.type===type&&r.from===from&&r.to===to))relations.push({type,from,to})
 }
 const pos=(line,word,idx=0)=>{
  let lines=s.split('\n'),v=lines[line-1],start=lines.slice(0,line-1).join('\n').length+Number(line>1)
  const a=[...v.matchAll(/[$\w]+/g)].filter(m=>m[0]===word)[idx]
  assert(a,line+':'+word);start+=a.index;return {start,end:start+word.length}
 }
 const at=(...args)=>anchor(pos(...args))

 traverse(ast,{
  ImportDeclaration(p){
   const n=p.node,v=n.source.value
   const used=n.specifiers.filter(t=>p.scope.getBinding(t.local.name)?.referenced)
   const r={id:'r'+(resources.length+1),path:v,type:v.startsWith('.')?'project-file':'package'}
   resources.push(r);link('resource',anchor(n.source),r.id)
   for(const t of used){link('resource',anchor(t.local),r.id)}
  },
  ReferencedIdentifier(p){
   let n=p.node
   if(p.parentPath.isJSXClosingElement())return
   const b=p.scope.getBinding(n.name)
   if(!b||n.start===b.identifier.start)return
   const ui=!!p.findParent(a=>a.isJSXElement()||a.isJSXFragment())
   const internal=ui&&structure.ui.nodes.some(t=>inside(t,b.identifier))
   link(ui&&!internal?'binding':'reference',anchor(n,ui?'ui':'script'),anchor(b.identifier))
  },
  JSXAttribute(p){
   // A direct passthrough associates the child-facing prop with its source expression.
   let n=p.node,v=n.value?.expression
   if(!/^[A-Z]/.test(p.parent.name.name)||n.name.name==='key'||!v)return
   if(v.type==='Identifier'||v.type==='MemberExpression')link('mapping',anchor(n.name,'ui'),anchor(v.property||v,'ui'))
  },
  MemberExpression(p){
   if(i!==5||p.node.object.name!=='actions')return
   const n=p.node.property
   const line={addDigit:63,chooseOperation:64,clear:65,deleteDigit:66,evaluate:67}[n.name]
   link('binding',anchor(n,'ui'),at(line,n.name))
  }
 })
 if(i===1){
  link("reference",at(44,"localTodos"),at(38,"localTodos"))
  link("support",at(6,"todos"),at(9,"persistData"))
  link("support",at(6,"todos"),at(33,"useEffect"))
  for(let [line,key,set,updates] of [[6,'todos','setTodos',[16,24,45]],[7,'todoValue','setTodoValue',[29]]]){
   const state=at(line,key)
   link('support',state,at(line,'useState'))
   for(let l of updates)link('support',state,at(l,set))
  }
 }
 if(i===5){
  for(let [name,l] of [['previousOperand',12],['operation',13],['currentOperand',14]]){
   const state=at(18,name)
   link('mapping',state,at(l,name))
   for(const target of [at(18,'useReducer'),at(11,'initialState'),at(70,'reducer')])link('support',state,target)
  }
  link('mapping',at(62,'dispatch'),at(19,'dispatch'))
 }
 if([2,3,4].includes(i)){
  const line=i===3?5:4
  const keys={2:['handleAddTodos','todoValue','setTodoValue'],3:['todos'],4:['children','handleDeleteTodo','index','handleEditTodo']}
  for(const key of keys[i])relations.push({type:'mapping',from:at(line,key),to:at(line,'props')})
 }
 const out={id:m.id,project:m.project,vueFile:m.vueFile,sourcePath:m.datasetPath,structure,anchors,resources,relations}
 for(const r of relations)counter(byType,r.type)
 const nodes=Object.values(structure).flatMap(t=>t.nodes)
 for(let n of [...nodes,...anchors])assert(n.range.end.offset<=s.length&&n.range.start.offset<n.range.end.offset)
 for(let a of anchors){let n=nodes.find(n=>n.id===a.ownerId);assert(n.range.start.offset<=a.range.start.offset&&n.range.end.offset>=a.range.end.offset)}
 totals.nodes+=nodes.length;totals.edges+=Object.values(structure).reduce((v,t)=>v+t.parentEdges.length,0)
 for(let k of ['anchors','resources','relations'])totals[k]+=out[k].length
 save('annotations/samples/'+m.id+'.json',out)
}
for(let m of cases){
 let s=read(m.generatedFile),r=m.inlinedRegionInGeneratedFile,found=0
 const parent=read(m.replaces.parentSample)
 assert.equal(parent.split(m.originalParentCall).length,2)
 const body=src=>src.slice(src.indexOf("function App("))
 assert.equal(body(parent.replace(m.originalParentCall,()=>s.slice(r.start.offset,r.end.offset))),body(s))
 traverse(parse(s),{JSXElement(p){if(p.node.start===r.start.offset&&p.node.end===r.end.offset)found++},
 ImportDeclaration(p){let v=p.node.source.value;if(v.startsWith('.')){let f=path.resolve('projects',m.project,path.dirname(m.replaces.parentProjectRelativePath),v);assert(['','.js','.jsx'].some(ext=>fs.existsSync(f+ext)))}},
 ReferencedIdentifier(p){if(!p.scope.getBinding(p.node.name)&&!['console','JSON','localStorage','parseFloat','isNaN','undefined'].includes(p.node.name)&&!p.isJSXIdentifier())throw Error(p.node.name)}
 })
 assert.equal(found,1)
}
save('dataset-summary.json',{name:'CTM React Component Dataset',projects:2,vueSamples:inputs.length,annotationFiles:inputs.length})
console.log(totals,byType)
