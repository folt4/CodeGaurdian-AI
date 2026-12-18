import app from '../dist/server/index.js'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import vm from 'node:vm'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0001_reviews.sql','utf8'))
const DB={prepare(sql){return {bind(...args){const stmt=db.prepare(sql);return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})}}}},batch:queries=>queries.map(q=>q.run())}
const call=(path,data,actor='owner')=>app.fetch(new Request('https://localhost/'+path,{headers:{'X-Guardian':'1','oai-authenticated-user-id':actor},method:data?'POST':'GET',body:data?JSON.stringify(data):undefined}),{DB})
let report
const self={postMessage:r=>report=r}
vm.runInNewContext(await (await call('review.js')).text(),{self,crypto,TextEncoder,TextDecoder,console,setTimeout,clearTimeout,performance})
await self.onmessage({data:{demo:true}})
assert.equal(report.findings.length,6)
const p=await (await call('api/projects',report)).json()
assert.ok(p._id)
const path='api/projects/'+p._id
assert.equal((await call(path,null,'other')).status,404)
const other=await (await call('api/me',null,'other')).json()
assert.equal((await call(path,{action:'invite',value:other.user})).status,200)
assert.equal((await call(path,null,'other')).status,200)
assert.equal((await call(path,{action:'resolve',id:p.findings[0].id,value:true},'other')).status,200)
assert.equal((await call(path+'/delete',{})).status,200)
assert.equal((await call(path)).status,404)
console.log('Sample review, storage, authorization, sharing, status and deletion passed.')
import {guestSession} from '../src/guest.js'
assert.equal((await (await call('api/me',null,'')).json()).guest,true)
assert.equal((await call('api/projects',null,'')).status,401)
const a=guestSession(),b=guestSession()
const guestProject=a('projects',report)
assert.equal(b('projects').length,0)
assert.equal(a('projects/'+guestProject._id,{action:'resolve',value:true,id:report.findings[0].id}).resolved.length,1)
console.log('Guest review, isolation and anonymous database denial passed.')
