const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
export default {async fetch(request,env){
const url=new URL(request.url),path=url.pathname
if(Object.hasOwn(assets,path))return new Response(assets[path],{headers:{'content-type':path==='/'?'text/html; charset=utf-8':path.endsWith('.css')?'text/css':'text/javascript','X-Content-Type-Options':'nosniff','cache-control':'no-cache'}})
const uid=request.headers.get('oai-authenticated-user-id')
if(!uid&&path==="/api/me")return json({user:"~guest",guest:true,storage:"Browser only"})
if(!uid)return json({error:'Please sign in to open your private workspace.'},401)
const user=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('codeguardian:'+uid)))).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,16)
const DB=env.DB,post=request.method==='POST'
if(post&&request.headers.get('X-Guardian')!=='1')return json({error:'Invalid request'},403)
try{
if(path==='/api/me')return json({user,storage:'Private workspace'})
if(path==='/api/projects'&&!post){
const {results}=await DB.prepare('SELECT r.id AS _id,r.name,r.revision FROM reviews r JOIN viewers v ON r.id=v.project WHERE v.handle=? ORDER BY r.created').bind(user).all()
return json(results)
}
const data=post?await request.json():{}
const validSize=p=>new TextEncoder().encode(JSON.stringify(p)).length<1900000
if(path==='/api/projects'&&post){
 const {files,findings,edges,name,notice}=data
 if(typeof name!=='string'||!name.trim()||name.length>150||!Array.isArray(files)||!files.length||files.length>80||!Array.isArray(findings)||!Array.isArray(edges))return json({error:'Check your project name and files.'},400)
 const p={files,findings,edges,name,notice:String(notice||''),_id:crypto.randomUUID(),created:Date.now(),revision:1,owner:user,members:[user],notes:[],resolved:[]}
 if(!validSize(p))return json({error:'Review too large. Select fewer files.'},400)
 await DB.batch([DB.prepare('INSERT INTO reviews VALUES (?,?,?,1,?,?)').bind(p._id,user,name,JSON.stringify(p),p.created),DB.prepare('INSERT INTO viewers VALUES (?,?)').bind(p._id,user)])
 return json(p)
}
const id=path.split('/')[3]||''
const row=await DB.prepare('SELECT doc FROM reviews JOIN viewers ON reviews.id=viewers.project WHERE id=? AND handle=?').bind(id,user).first()
if(!row)return json({error:'Project unavailable.'},404)
const p=JSON.parse(row.doc)
if(!post)return json(p)
if(path.endsWith('/delete')&&user===p.owner){
 await DB.batch([DB.prepare('DELETE FROM viewers WHERE project=?').bind(id),DB.prepare('DELETE FROM reviews WHERE id=?').bind(id)])
 return json({})
}
const {action,value,id:key}=data
const sharing=action==='invite'&&p.owner===user&&typeof value==='string'&&/^[a-f0-9]{16}$/.test(value)
if(sharing){
 if(!p.members.includes(value))p.members.push(value)
}else if(!p.findings.some(x=>x.id===key))return json({error:'Check the member ID or finding.'},400)
else if(action==='note'&&typeof value==='string'&&value.trim()&&value.length<=1000)p.notes.push({id:key,author:user,text:value.trim()})
else if(action==='resolve')p.resolved=value?[...new Set([...p.resolved,key])]:p.resolved.filter(i=>i!==key)
else return json({error:'Invalid change'},400)
const prev=p.revision++
if(!validSize(p))return json({error:'Project size limit reached.'},400)
const actions=[DB.prepare('UPDATE reviews SET doc=?,revision=? WHERE id=? AND revision=?').bind(JSON.stringify(p),p.revision,id,prev)]
if(sharing)actions.push(DB.prepare("INSERT OR IGNORE INTO viewers SELECT id,? FROM reviews WHERE id=? AND EXISTS (SELECT 1 FROM json_each(doc,'$.members') WHERE value=?)").bind(value,id,value))
const [result]=await DB.batch(actions)
if(!result.meta.changes)return json({error:'Project updated. Refresh and try again.'},409)
return json(p)
}catch{return json({error:'Could not access workspace storage. Try refreshing.'},500)}
}}
