/* Shared engine loader for build and local audit programs. */
const fs=require('node:fs'),path=require('node:path');
const source=['trial.js','engine.js','stats.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n');
const {makeTrial,Study,Stats}=new Function('"use strict";\n'+source+'\nreturn {makeTrial,Study,Stats};')();
const trial=makeTrial(), mapped=trial.map(trial.raw);
const compute=(p={})=>Study.derive(trial.raw,mapped,p);
module.exports={makeTrial,Study,Stats,trial,mapped,compute};
if (require.main===module) {
  const m=compute();
  process.stdout.write(JSON.stringify({raw:m.raw,sdtm:m.sdtm,adam:m.adam,issues:m.issues}));
}
