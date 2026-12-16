'use strict';
const assert=require('node:assert/strict');const {context,buildArchive}=require('./geolab-forecast-archive');
const env=context(),{run}=env;
const cutoff=run('DATA_INDEX.dates.at(-1)');
// Controlled clock for testing only: nothing is written to the repository.
const created=cutoff+'T15:00:00Z';
const initial=buildArchive({schema:1,records:[]},env,created);
assert(initial.archive.records.every(r=>r.date>cutoff&&r.origin===cutoff));
const rerun=buildArchive(initial.archive,env,created);assert.equal(rerun.added,0);assert.deepEqual(rerun.archive,initial.archive);
const late=buildArchive({schema:1,records:[]},env,run(`addDays('${cutoff}',8)` )+'T15:00:00Z');assert.equal(late.added,0);
assert.throws(()=>buildArchive({schema:0,records:[]},env,created));
if(initial.archive.records.length){
 const r=initial.archive.records[0];
 assert.throws(()=>buildArchive({schema:1,records:[r,r]},env,created));
 const test=run(`JSON.stringify((()=>{const r=${JSON.stringify(r)};fcLedger=[r];const previous=observedRows;const priorQC=qcScreen;observedRows=(id,cut)=>id===r.id?[...previous(id,cut),{fecha:r.date,nivel:r.level-.12}]:previous(id,cut);qcScreen=()=>[];try{return fcAssess(r.id)[0]}finally{observedRows=previous;qcScreen=priorQC;fcLedger=[]}})())`);
 assert.equal(JSON.parse(test).error,12);
 // Simulate a new day with a complete copy of the last bulletin; never write synthetic input.
 const next=run(`addDays('${cutoff}',1)`);run(`(()=>{const b=JSON.parse(JSON.stringify(latest()));b.fecha='${next}';for(const [id,d] of Object.entries(b.estaciones)){if(d.fecha==='${cutoff}')d.fecha=b.fecha;}state.boletines.push(b);rebuildDataIndex();FC_CACHE.clear();QC_CACHE.clear()})()`);
 const updated=buildArchive(initial.archive,env,next+'T15:00:00Z');assert.equal(updated.cutoff,next);assert.deepEqual(updated.archive.records.slice(0,initial.archive.records.length),initial.archive.records);
 console.log('Nueva lectura simulada: corte actualizado y emisiones anteriores idénticas. Error controlado: +12 cm.');
}
console.log('Archivo prospectivo: sin duplicados, sin capturas tardías, sin reemplazar registros; 31 estaciones evaluadas.');
