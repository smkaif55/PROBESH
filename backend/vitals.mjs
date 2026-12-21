import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {api} from './api.mts'
import assert from 'node:assert/strict'

// A fresh browser context per sample. All pages and assets use loopback.
const browser=await chromium.launch({channel:'chrome',headless:true})
const script=await readFile('node_modules/web-vitals/dist/web-vitals.iife.js','utf8')
try {
  for(const width of [360,1280]){
    const samples=[]
    for(let i=0;i<3;i++){
      const server=api(async()=>({rows:[]}),'demo')
      await new Promise(done=>server.listen(0,'127.0.0.1',done))
      const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'})
      try{
        const page=await context.newPage()
        await page.addInitScript(()=>{
          window.shifts=[]
          new PerformanceObserver(list=>{
            for(const e of list.getEntries()) if(!e.hadRecentInput && e.value>0.01)
              window.shifts.push([Math.round(e.startTime),e.value,...e.sources.map(s=>[s.node?.id||s.node?.nodeName,s.previousRect.y,s.currentRect.y])])
          }).observe({type:'layout-shift',buffered:true})
        })
        page.setDefaultTimeout(6000)
        await page.addInitScript({content:script+'\nwindow.metrics={}; for(const name of ["LCP","CLS","INP"]) webVitals["on"+name](m=>window.metrics[m.name]=m.value,{reportAllChanges:true})'})
        await page.goto('http://127.0.0.1:'+server.address().port)
        await page.waitForSelector('#login:enabled')
        await page.evaluate(()=>document.fonts.ready)
        await page.waitForFunction(()=>window.metrics.LCP>0)
        await page.click('#lang')
        await page.click('#theme')
        await page.fill('#ssc','3.50')
        await page.fill('#hsc','4')
        await page.click('#check')
        await page.click('#page3')
        await page.click('#page0')
        await page.waitForFunction(()=>window.metrics.INP!==undefined && window.metrics.CLS!==undefined)
        const result=await page.evaluate(()=>window.metrics)
        if(result.CLS>0.1) console.log(await page.evaluate(()=>window.shifts))
        samples.push(result)
      } finally {await context.close();server.close()}
    }
    console.log(width,JSON.stringify(samples))
    for(const m of samples){
      assert.ok(m.LCP<=2500 && m.CLS<=0.1 && m.INP<=200,'Local timing budget exceeded')
    }
  }
}finally{await browser.close()}
