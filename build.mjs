import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('dist/server',{recursive:true});
const files = Object.fromEntries(['index.html','atlas.css','atlas.js'].map(name=>[name,readFileSync('src/'+name,'utf8')]));
files['atlas.js'] = readFileSync('src/functional.js','utf8') + '\n' + files['atlas.js'] + '\n' + readFileSync('src/conect.js','utf8') + '\n' + readFileSync('src/funding.js','utf8') + '\n' + readFileSync('src/radar.js','utf8') + '\n' + readFileSync('src/workshop.js','utf8') + '\n' + readFileSync('src/integra.js','utf8') + '\n' + readFileSync('src/epct.js','utf8') + '\n' + readFileSync('src/production.js','utf8');
for (const name of ['simbolo.webp','atlas-logo.webp','horizonte.webp','open-sans-condensed.woff','open-sans-license.txt']) {
  files[name] = readFileSync('src/'+name).toString('base64');
}
writeFileSync('dist/server/index.js','const assets = '+JSON.stringify(files)+';\n'+
  'const educationSnapshot = '+JSON.stringify(JSON.parse(readFileSync('epct/snapshot.json','utf8')))+';\n'+
  readFileSync('src/worker-fallback.js','utf8')+'\n'+readFileSync('src/worker.js','utf8'));
