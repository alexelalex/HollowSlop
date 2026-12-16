import {readFile,writeFile} from 'node:fs/promises';
const source=await readFile('index.html','utf8');
const theme=source
 .replace('body,html,main{margin:0;width:100%;height:100%;','html,body,main{margin:0;padding:0;width:100%;')
 .replace('body{background:#040918;', 'main{aspect-ratio:16 / 9}body{')
 .replace('</style>',`
#loading{transition:none}#fullscreen{display:none}
main{isolation:isolate}
@media(max-width:790px){
  :root{--unit:.56px}
  #game #location{font-size:.56px;top:11.8%}
  #keys{gap:1.06em;font-size:13px}
  .menu{font-size:min(.76px,.093vw)}
  .menu .crest,.menu .rule,.menu .name{display:none}
  .moves{gap:4px;padding:6px}
  p{margin:9px 0}
  nav{gap:4px;top:10px}
}
@media(max-width:580px){
  main{aspect-ratio:1 / 1.2}
  #game #location{font-size:.55px;top:17%}
  #tip{bottom:25%;font-size:13px}
  .menu{font-size:.73px}
  .moves em{display:none}
  #keys{display:none}
  #pad{bottom:3%}
  #pad .fight{display:flex;gap:4px}
  #pad .move{gap:4px}
  #pad .fight button,#pad .move button{width:44px}
  #pad .fight button{font-size:13px}
}
</style>`);
await writeFile('test/inline.html',theme.replace(/(?<=[ (:,])([.\d]+)vh(?=[ );,}])/g,(_,n)=>String(parseFloat(n)*.5625)+'vw'));
