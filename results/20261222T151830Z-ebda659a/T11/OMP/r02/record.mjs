import { chromium } from './runtime/playwright-core/index.mjs'
import { writeFile, mkdir } from 'node:fs/promises'

const browser = await chromium.launch({channel:'chrome'})
await mkdir('proof',{recursive:true})
try {
  await Promise.all([[1280,720],[390,844]].map(async ([width,height]) => {
    const mobile = width === 390
    const context = await browser.newContext({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
    const recorder = await context.newPage()
    await recorder.evaluate(([w,h])=>{
      const canvas=document.createElement('canvas')
      canvas.width=w; canvas.height=h
      const ctx=canvas.getContext('2d')
      const chunks=[]
      const stream=canvas.captureStream(12)
      const video=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4500000})
      video.ondataavailable=e=>chunks.push(e.data)
      window.frame=async (src,point)=>{
        const img=new Image()
        img.src='data:image/png;base64,'+src
        await img.decode()
        ctx.drawImage(img,0,0)
        if(point){
          ctx.beginPath();ctx.arc(...point,15,0,Math.PI*2)
          ctx.fillStyle='#ffda7b55';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffda7b';ctx.stroke()
        }
        if(video.state==='inactive')video.start()
      }
      window.finish=()=>new Promise(resolve=>{
        video.onstop=()=>{
          const reader=new FileReader()
          reader.onload=()=>resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks,{type:'video/webm'}))
        }
        video.stop()
      })
    },[width,height])
    const page = await context.newPage()
    await page.goto('http://127.0.0.1:4173/')
    await page.waitForSelector('#pack .tile')
    const capture = async (ms,point) => {
      const src=(await page.screenshot()).toString('base64')
      await recorder.evaluate(([s,p])=>window.frame(s,p),[src,point])
      await page.waitForTimeout(ms)
    }
    const action = async (selector,ms=1400) => {
      const target=page.locator(selector)
      await target.scrollIntoViewIfNeeded()
      const {x,y,width:w,height:h}=await target.boundingBox()
      const point=[x+w/2,y+h/2]
      if(!mobile)await page.mouse.move(...point)
      await capture(360,point)
      if(mobile)await target.tap()
      else await target.click()
      await capture(210)
      await capture(ms)
    }
    await capture(1100)
    await action('#fight')
    await action('[data-id="5"]',1000)
    await action('[data-id="1"]',2400)
    await action('#equip',1700)
    await action('#fight',2200)
    await action('[data-id="2"]',2000)
    await action('#equip',1500)
    await action('#fight',1800)
    await capture(200)
    const data=await recorder.evaluate(()=>window.finish())
    const bytes=Buffer.from(data,'base64')
    await writeFile(`proof/demo-${width}.webm`,bytes)
    console.log(width,bytes.length)
    await context.close()
  }))
} finally { await browser.close() }
