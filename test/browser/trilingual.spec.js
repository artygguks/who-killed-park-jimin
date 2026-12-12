'use strict';
// Serve _site/ built with WKPJ_TRILINGUAL=1. Each route starts with fresh storage.
// Run sequential language pairs to bound browser memory on small runners.
const {route,engine}=require('./full-investigation.spec');
(async()=>{
  const browser=await engine.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{});
  let errors=0;
  try {
    for(const language of ['es','fr','en']){
      const results=await Promise.allSettled(['canon','alt'].map(ending=>
        route(browser,{language,ending,explore:ending==='alt',mobile:process.env.MOBILE==='1',reduce:process.env.REDUCE_MOTION==='1'})));
      for(const r of results)if(r.status==='rejected'){console.error(language,r.reason);errors++;}
    }
    if(errors)throw Error(errors+' investigation runs failed');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
