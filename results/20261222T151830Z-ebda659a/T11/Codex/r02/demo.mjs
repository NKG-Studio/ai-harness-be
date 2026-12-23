// Build two captioned walkthroughs from real local Chrome states.
import {chromium} from './runtime/playwright-core/index.mjs'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
async function walkthrough(width,height){
 const mobile=width===390
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 await p.goto('http://127.0.0.1:8111/')
 const frames=[]
 const act=selector=>mobile?p.tap(selector):p.click(selector)
 async function take(title,note,mark){
  await p.waitForTimeout(640)
  const pos=mark&&await p.locator(mark).boundingBox()
  const src='data:image/png;base64,'+(await p.screenshot()).toString('base64')
  frames.push({src,title,note,pos})
 }
 await take('挑选武器','先看已锁定的史诗长剑。锁定只防误丢。','.card:nth-child(3)')
 await act('.card:nth-child(3)')
 await take('核对穿戴资格','长剑需要 8 级，可以穿戴。攻击 +3，防御 +2。','.new')
 if(mobile)await act('#back')
 await take('再选逆风长弓','比较同一槽位的另一件装备。','.card:nth-child(2)')
 await act('.card:nth-child(2)')
 await take('权衡攻防','与匕首相比，攻击 +6，防御 -2。','#changes')
 await take('确认更换','预计多造成 12 点伤害，也会多承受 2 点伤害。','#equip')
 await act('#equip')
 await take('核对换装结果','当前攻击 22、防御 11，出战使用这组属性。','#fight')
 await act('#fight')
 await take('查看实战结果','造成 44、受到 13，与换装预览一致。','#report')
 await p.close()
 const screen=await browser.newPage()
 await screen.goto('http://127.0.0.1:8111/')
 const result=await screen.evaluate(async({width,height,frames,mobile})=>{
  const canvas=document.createElement('canvas')
  canvas.width=width
  canvas.height=height+82
  const ctx=canvas.getContext('2d')
  const imgs=await Promise.all(frames.map(async({src})=>{
   const img=new Image()
   img.src=src
   await img.decode()
   return img
  }))
  function markFooter(pos,h){return pos.y>h-141}
  function draw(i,t){
   const {title,note,pos}=frames[i]
   ctx.drawImage(imgs[i],0,0)
   ctx.fillStyle='#273e35'
   ctx.fillRect(0,height,width,82)
   ctx.fillStyle='#efd8ad'
   ctx.fillRect(0,height,width*(i+t)/frames.length,3)
   ctx.font='bold 18px "Microsoft YaHei"'
   ctx.fillText('0'+(i+1)+' / 07     '+title,16,height+34)
   ctx.fillStyle='#fff9eb'
   ctx.font=(mobile?14:17)+'px "Microsoft YaHei"'
   ctx.fillText(note,16,height+65,width-32)
   if(pos){
    ctx.beginPath()
    ctx.roundRect(pos.x-3,pos.y-3,pos.width+6,pos.height+6,10)
    ctx.strokeStyle=(markFooter(pos,height)?'rgba(255,231,177,':'rgba(145,62,31,')+(.8+.2*Math.sin(t*12))+')'
    ctx.lineWidth=3
    ctx.stroke()
   }
  }
  draw(0,0)
  const stream=canvas.captureStream(12)
  const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:4000000})
  const chunks=[]
  recorder.ondataavailable=e=>chunks.push(e.data)
  const end=new Promise(resolve=>recorder.onstop=resolve)
  recorder.start()
  const start=performance.now()
  while(true){
   const f=(performance.now()-start)/3000
   if(f>=frames.length)break
   draw(Math.floor(f),f%1)
   await new Promise(r=>setTimeout(r,75))
  }
  recorder.stop()
  await end
  const blob=new Blob(chunks,{type:'video/webm'})
  const v=document.createElement('video')
  v.src=URL.createObjectURL(blob)
  v.muted=true
  v.playbackRate=4
  await v.play()
  await new Promise((resolve,reject)=>{v.onended=resolve;v.onerror=reject})
  if(v.currentTime<20||v.videoWidth!==width)throw Error('Video validation failed')
  const reader=new FileReader()
  const data=await new Promise(resolve=>{reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob)})
  return {data:data.split(',')[1],duration:v.currentTime}
 },{width,height,frames,mobile})
 await writeFile('evidence/demo'+width+'.webm',Buffer.from(result.data,'base64'))
 console.log(width,'playback OK',result.duration)
 await screen.close()
}
try{await Promise.all([walkthrough(1280,720),walkthrough(390,844)])}finally{await browser.close()}
