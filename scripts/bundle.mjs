import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
const assets={'/':read('index.html','utf8')}
for(const out of (await build({entryPoints:{app:'src/app.jsx',review:'src/worker.js'},write:false,bundle:true,minify:true,outdir:'out',define:{'process.env.NODE_ENV':'"production"'}})).outputFiles)assets['/'+out.path.split('/').pop()]=out.text
write('dist/server/index.js','const assets='+JSON.stringify(assets)+';\n'+read('worker/backend.js','utf8'))
