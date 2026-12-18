// Isolated in memory for the lifetime of this page. No shared storage.
export function guestSession(){
 const projects=new Map()
 return (path,data)=>{
 if(path==='projects'){
 if(!data)return [...projects.values()].map(({_id,name,revision})=>({_id,name,revision}))
 const p={...data,_id:crypto.randomUUID(),created:Date.now(),revision:1,owner:'~guest',members:['~guest'],notes:[],resolved:[]}
 projects.set(p._id,p)
 return p
 }
 const [,id,action]=path.split('/')
 const p=projects.get(id)
 if(!p)throw Error('Guest project unavailable.')
 if(action==='delete'){projects.delete(id);return {}}
 if(!data)return p
 const {value,id:key}=data
 const next={...p,revision:p.revision+1}
 if(data.action==='resolve')next.resolved=value?[...new Set([...p.resolved,key])]:p.resolved.filter(x=>x!==key)
 else if(data.action==='note'&&value.trim())next.notes=[...p.notes,{id:key,text:value.trim(),author:p.owner,time:Date.now()}]
 else throw Error('Enter a comment.')
 projects.set(id,next)
 return next
 }
}
