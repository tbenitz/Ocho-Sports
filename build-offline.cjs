const fs=require('fs'),esbuild=require('esbuild')
process.chdir(__dirname)
const load=f=>fs.readFileSync(f,'utf8')
const data=(f,mime)=>'data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
let html=load('index.html'), styles=load('style.css')
html=html.replace(/<link rel="preload".*?>/g,'').replaceAll('logo.svg',data('logo.svg','image/svg+xml'))
styles=styles.replace(/art\/\w+.woff2/g,s=>data(s,'font/woff2'))
let code=load('app.js')
const pics={},mods=['moto','hoops','golf','table']
for(let name of ['kick','moto','hoops','golf','puck'])pics[name]=data('art/'+name+'.webp','image/webp')
code='const images='+JSON.stringify(pics)+';\n'+code.replaceAll('src="art/\'+g.id+\'.webp"','src="\'+images[g.id]+\'"')
code=code.replace(/import\('\.\/'\+\(.*?\+'\.js'\)/,'({'+mods.map(m=>m+':()=>import("./'+m+'.js")').join(',')+'})[(["kick","puck"].includes(g.id)?"table":g.id)]()')
const out=esbuild.buildSync({bundle:true,minify:true,write:false,legalComments:'none',format:'iife',stdin:{resolveDir:process.cwd(),contents:code},target:'chrome108'}).outputFiles[0].text
if(out.includes('import(')||out.includes('"art/'))throw Error('dynamic asset remains')
html=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+styles+'</style>').replace('<script type="module" src="app.js"></script>',()=>'<script>'+out.replace(/<\/script/ig,'<\\/script')+'</script>')
html+='\n<!--\n'+load('THREE-LICENSE.txt')+'\n'+load('BARLOW-LICENSE.txt')+'\n-->'
fs.writeFileSync('Ocho-Sports-Offline.html',html)
