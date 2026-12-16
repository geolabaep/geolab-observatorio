'use strict';
// Read the same data and forecasting functions used by the public viewer.
// This process never writes observations or changes the model parameters.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function context(){
 const html=read('index.html'),scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map(m=>m[2]);
 const pick=marker=>{const matches=scripts.filter(s=>s.includes(marker));assert.equal(matches.length,1,`No se identificó unívocamente ${marker}`);return matches[0]};
 const sandbox={console,document:{addEventListener(){}},window:null};sandbox.window=sandbox;vm.createContext(sandbox);
 const run=(s,label)=>vm.runInContext(s,sandbox,{timeout:30000,filename:label});
 run(read('data/datos.js'),'datos.js');run(read('data/recuperados-dmh.js'),'recuperados-dmh.js');
 run(pick('const RECOVERED_READINGS='),'referencias históricas del visor');
 run(pick('const APP_CONFIG = Object.freeze'),'núcleo de datos');
 run(pick('const HYDRO_THRESHOLDS=Object.freeze'),'análisis y observaciones');
 run(pick('const FC_H=7,FC_MIN=30'),'modelo compartido');
 run(pick('const QC_CACHE=new Map()'),'control de calidad');
 run('load();','consolidar observaciones');
 return {run};
}
function buildArchive(previous,env,created=new Date().toISOString()){
 assert(previous&&previous.schema===1&&Array.isArray(previous.records),'Archivo anterior inválido; no se sobrescribe');
 const {run}=env;const snapshot=JSON.parse(run(`JSON.stringify({cutoff:DATA_INDEX.dates.at(-1),stations:ESTACIONES_BASE.map(s=>s.id),models:ESTACIONES_BASE.map(s=>({id:s.id,...fcModel(s.id)}))})`,'evaluar red'));
 assert(snapshot.stations.length===31,'Cobertura inesperada de la red');
 const localDay=run(`fcLocalDay(${JSON.stringify(created)})`,'fecha emisión');
 assert(snapshot.cutoff<=localDay,'El corte de observaciones es posterior a la emisión');
 const existing=new Set();const records=previous.records.slice();
 for(const r of records){assert(run(`fcValidArchive(${JSON.stringify(r)})`,'validar registro'),'Registro previo inválido; no se sobrescribe');const k=[r.id,r.origin,r.date,r.model].join('|');assert(!existing.has(k),'Registro duplicado; no se sobrescribe');existing.add(k);}
 let added=0;
 // Archive only genuinely prospective targets. Do not fabricate earlier emissions.
 // Use a single first-issued value per origin/target/model; same-day corrections never rewrite it.
 for(const a of snapshot.models){if(!a.last||a.last.fecha!==snapshot.cutoff)continue;for(const p of a.points){if(p.fecha<=localDay)continue;
  const r={id:a.id,origin:snapshot.cutoff,date:p.fecha,h:p.h,level:p.nivel,base:a.last.nivel,created,model:'mediana7-v1',maeRetrospective:p.mae};const key=[r.id,r.origin,r.date,r.model].join('|');if(existing.has(key))continue;
  assert(run(`fcValidArchive(${JSON.stringify(r)})`,'validar emisión'),'Pronóstico inválido');records.push(r);existing.add(key);added++;
 }}
 assert.deepEqual(records.slice(0,previous.records.length),previous.records);
 return {archive:{schema:1,records},added,cutoff:snapshot.cutoff,available:snapshot.models.filter(m=>m.points.length).map(m=>({id:m.id,days:m.points.length})),localDay};
}
function main(){
 const target=path.join(root,'data/geolab-pronosticos-archivo.json');let previous={schema:1,records:[]};if(fs.existsSync(target))previous=JSON.parse(fs.readFileSync(target,'utf8'));
 const result=buildArchive(previous,context());
 if(result.added||!fs.existsSync(target)){const tmp=target+'.tmp';fs.writeFileSync(tmp,JSON.stringify(result.archive,null,2)+'\n');fs.renameSync(tmp,target);}
 console.log(JSON.stringify({cutoff:result.cutoff,localDay:result.localDay,added:result.added,total:result.archive.records.length,available:result.available}));
}
if(require.main===module)main();module.exports={context,buildArchive};
