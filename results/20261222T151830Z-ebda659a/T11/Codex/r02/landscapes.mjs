// Original pen-and-wash illustrations. Rebuild with the bundled Node runtime.
import {writeFileSync} from 'node:fs'
let seed=383
const rng=()=>((seed=seed*16807%2147483647)/2147483647)
const r=n=>Math.round(n*10)/10
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const path=(d,c='none',stroke='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const pine=(x,y,h,c)=>{
 const a=r(h*.016),v=r(h*.18)
 return `<g transform="translate(${r(x)} ${r(y)})" fill="${c}"><path d="M0 -${r(h)}L-${a} 2H${a}Z${repeat(Math.ceil(h*.5),(i)=>{
 const t=i/Math.ceil(h*.5),w=r((i%2?1:-1)*(.3+.7*rng())*(2+t*v)),z=r(h*(.98-.89*t))
 return 'M0 -'+z+'l'+w+' '+r(2+Math.abs(w)*rng())+' '+r(-.6*w)+' -2 '+r(.24*w)+' 2L0 -'+r(z*.94)
 })}"/></g>`
}
const ridge=(points,color,detail=false)=>{
 let list=[]
 function line([x,y],[xx,yy],noise){
 if(xx-x<2.5){list.push([r(x),r(y)]);return}
 const mid=[(x+xx)/2,(y+yy)/2+noise*(rng()-.5)]
 line([x,y],mid,noise*.65)
 line(mid,[xx,yy],noise*.65)
 }
 points.slice(1).forEach((p,i)=>line(points[i],p,14))
 return path('M'+list.join('L')+'V300H0Z',color)+(detail?`<g opacity=".68">${list.map(([x,y],i)=>i%2===0?path('M'+x+' '+y+'l'+r(-rng()*28)+' '+r(7+rng()*16)+' 8 -4Z','#eae8d6'):'').join('')}</g>`:'')
}
const sky=`<defs>
<filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence baseFrequency=".12" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.3" xChannelSelector="R" yChannelSelector="G"/></filter>
<linearGradient id="mist" x2="0" y2="1"><stop stop-color="#aec0af"/><stop offset=".6" stop-color="#f7edd0"/><stop offset="1" stop-color="#edc89c"/></linearGradient>
<linearGradient id="cape"><stop stop-color="#1c322e"/><stop offset=".6" stop-color="#425548"/><stop offset="1" stop-color="#87927a"/></linearGradient>
<pattern id="etch" width="4" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M1 0V2" stroke="#172822" stroke-width="1"/></pattern>
</defs>`
const birds=(x,y,n)=>`<g transform="translate(${x} ${y})">${repeat(n,i=>`<g transform="translate(${i*16} ${r(rng()*20)}) scale(${r(.5+rng()*.6)}) rotate(${r(rng()*25-20)})">${path('M0 0Q7 0 10 4Q14 -2 21 -3L11 5 10 8 7 5Z','#273832')}</g>`)}</g>`
const body=`<g stroke-linejoin="round">
<!-- walking staff, cords and mantle -->
${path('M246 239L254 89 250 81 257 73 262 78 257 91 250 243','none','#282a20',3)}
${path('M255 96L259 79M254 138L250 230','none','#c49359',1.7)}
${path('M245 130L251 122 259 124 257 137 248 141 237 139Z','#774a32','#212b24',2)}
${path('M214 103L241 137 248 126 253 144 236 158 215 149Z','#30392f','#162623',2)}
${path('M164 115L192 118 197 233 137 238Z','#171f1b')}
${path('M179 87L212 90Q236 108 230 142L221 153Q219 188 253 220L231 215 244 234Q174 217 96 236L127 204 116 203Q141 182 145 134L135 147Q144 101 179 87Z','url(#cape)','#202d28',2)}
${path('M190 106Q204 151 148 221L180 204 166 221 207 214 204 156 216 213 243 224 217 177 212 121Z','#26352e')}
${path('M221 130Q208 171 241 210L232 203 239 216M222 144L228 117M195 145Q179 195 147 214','none','#a99c72',1.8)}
${path('M140 211Q158 177 148 151L204 119 195 179 154 217Z','url(#etch)')}
<!-- hood -->
${path('M160 98L168 60 177 47 199 40 217 52 223 74 213 72 210 92 224 103 181 108Z','url(#cape)','#182621',2)}
${path('M223 73L211 62 199 63 212 52 193 43 216 51Z','#a09f79')}
${path('M166 88L184 58 172 84 192 60 185 78 211 66 207 90 185 103Z','#1f2f29')}
${path('M207 64L213 88 217 79 216 71 222 74Z','#141f1f')}
${path('M171 70L186 49 200 43M171 79L193 53M183 84L195 71','none','#c0a771',1.1)}
<!-- scarf and pin -->
${path('M163 80Q196 99 219 80L227 94 220 100 223 108 181 104 157 93Q130 90 106 68L79 69Q104 54 134 71L148 73 129 63Z','#96472c','#342f22',1.8)}
${path('M168 92L215 100 223 94 202 96 218 87 187 92 146 74 109 73Z','#652e20')}
${path('M100 66L141 77 171 88M180 90L206 91 219 85','none','#d79858',1.6)}
${path('M209 91L215 98 210 105 204 98Z','#e6bd71','#402c21')}
<!-- travel pack -->
${path('M137 112Q157 101 181 111L194 163 181 180 145 180 128 169Z','#745034','#1a2721',2.8)}
${path('M133 124L185 117 180 139 159 145 134 140Z','#a57948','#29271e',2)}
${path('M147 106L150 180 142 177 139 109M170 104L180 179 171 180 162 105Z','#472f25','#282520',1.5)}
${path('M129 102L180 96Q191 97 188 115L131 122Q117 112 129 102Z','#b89d69','#182722',2.5)}
${path('M129 102Q139 102 137 116L130 121Q121 106 130 107L132 113M141 100L145 119M174 97L178 117','none','#413925',3)}
${path('M136 154L186 150 184 171 144 173Z','#573f2b','#22291d',2)}
${path('M138 154L172 155 183 150M143 172L166 171M142 137L150 137M168 134L176 133','none','#d5ae68',2)}
${path('M185 101L203 112 197 152 184 164Z','url(#etch)')}
</g>`
const scene=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 251">${sky}
<defs><clipPath id="crop"><path d="M9 228L18 175 42 162 48 97 67 114 98 67 136 66Q195 -22 300 45L354 87 368 146 391 213 354 229 365 234 271 240 130 243 53 238 90 233Z"/></clipPath></defs>
<g filter="url(#rough)"><g clip-path="url(#crop)">
<path fill="url(#mist)" d="M0 0H400V250H0Z"/>
<circle cx="265" cy="77" r="42" fill="#d09154"/>
${repeat(24,i=>path('M'+r(55+270*rng())+' '+r(47+rng()*96)+'l'+r(-35+rng()*130)+' -2 -12 4Z','#f7f0d9'))}
${ridge([[0,60],[100,103],[150,88],[193,130],[253,88],[272,97],[313,57],[383,111],[410,83]],'#86978c',true)}
${ridge([[0,153],[64,112],[162,152],[215,142],[280,126],[312,132],[390,90],[410,122]],'#b0b59c')}
${ridge([[0,97],[100,134],[192,186],[322,149],[400,128]],'#6a8171')}
${repeat(128,i=>pine(i*3.2,187+12*Math.sin(i/40),10+rng()*33,'#6a8171'))}
${path('M0 142L72 150 212 193 351 171 246 195 291 204 83 210Z','#d9d8bd')}
${repeat(40,i=>pine(285+rng()*135,207+rng()*30,18+rng()*66,'#445d50'))}
${ridge([[0,165],[103,180],[202,226],[358,186],[422,203]],'#354e42')}
${repeat(24,i=>pine(rng()*130,214,39+rng()*75,'#31483d'))}
${body}
${path('M0 219L54 212 143 225 182 228 265 224 332 213 384 207 400 250H0Z','#263c32')}
${repeat(80,i=>path('M'+r(rng()*360)+' '+r(220+rng()*26)+'l'+r(2+rng()*19)+' -2','none','#b5b294',.7))}
</g>
${pine(44,219,170,'#2f483d')}${pine(79,213,123,'#243931')}${pine(340,219,131,'#283c32')}${pine(369,212,86,'#364939')}
</g>${birds(219,25,3)}${birds(90,37,2)}
<circle cx="265" cy="77" r="50" fill="none" stroke="#ad8043" opacity=".65" stroke-dasharray="2 5"/>
${path('M320 16V45M310 30H330M316 26L324 34M324 26L316 34','none','#966538',1.4)}
</svg>`
writeFileSync('raven.svg',scene)
writeFileSync('range.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 120">${sky}<g filter="url(#rough)">
${ridge([[0,100],[96,79],[155,38],[170,45],[230,24],[330,82],[390,47],[453,77],[510,82],[597,42],[611,54],[650,20],[709,51],[756,44],[803,84],[910,55]],'#9fa697',true)}
${ridge([[0,103],[155,70],[320,102],[471,81],[611,76],[749,90],[905,55]],'#728374')}
${repeat(150,i=>pine(i*6,134,20+Math.pow(Math.cos(i*.043),4)*53*rng(),'#354c41'))}
</g>${birds(445,29,4)}</svg>`)

