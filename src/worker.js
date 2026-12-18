import {analyze,sample} from './review.js'
import {github} from './github.js'
self.onmessage=async({data})=>{
try{
 const raw=data.demo?{name:'marketplace-api',files:sample}:data.repo?await github(data.repo):data
 if(!raw.files?.length)throw Error('No JS or TS source files found. Choose a project with source code.')
 self.postMessage({name:raw.name,notice:raw.notice,...analyze(raw.files)})
}catch(e){self.postMessage({error:e.message})}
}
