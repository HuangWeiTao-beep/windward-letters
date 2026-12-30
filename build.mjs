import esbuild from 'esbuild'
import fs from 'node:fs'
const mode=process.argv[2]||'dev',release=mode==='release'
const project='main'
const result=await esbuild.build({entryPoints:['src/'+project+'.js'],minify:true,write:false,bundle:true,format:'iife',charset:'utf8',target:'es2020',legalComments:'none',define:{__DEBUG__:release?'false':'true',__SONG__:JSON.stringify('data:audio/mpeg;base64,'+fs.readFileSync('assets/wind.mp3').toString('base64'))}})
const template=fs.readFileSync('src/shell.html','utf8').replace('/*STYLE*/',()=>['style','life','mobile','handset','tides'].map(name=>fs.readFileSync('src/'+name+'.css','utf8')).join('\n'))
let code=result.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
const html=template.replace('<!--CODE-->',()=>'<!--\n'+fs.readFileSync('node_modules/three/LICENSE','utf8')+'\n-->\n<script>'+code+'</script>')
if(release)fs.mkdirSync('dist',{recursive:true})
const f=release?'dist/index.html':'game.html'
fs.writeFileSync(f,html)
console.log(f,fs.statSync(f).size)
