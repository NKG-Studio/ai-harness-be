const metal = {
 gold:['f8e4b7','b28543','6e4927','ead29a','a67937'],
 steel:['fdf4dc','abb4ad','52675f','e6e4cc','919b92'],
 ebony:['8b9480','435748','1e312b'],
 wood:['d4b987','8b5132','492e21','92623f'],
 ruby:['f9ce91','b05232','6d3328'],
 sea:['f5f3ca','85b4a4','306b62','273c35'],
 leather:['cc9d62','88563c','563a2e'],
 copper:['f1d6a2','ac5736','6e352a','dda375','884a36']
}
export const defs = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>
<filter id="nib" x="-15%" y="-15%" width="130%" height="130%">
<feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" result="noise"/>
<feDisplacementMap in="SourceGraphic" in2="noise" xChannelSelector="R" yChannelSelector="G" scale="2.1"/>
</filter><pattern id="hatch" width="3" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M1 0V4" stroke="#443c2e" stroke-width=".8"/></pattern>
${Object.entries(metal).map(([id,colors])=>`<linearGradient id="${id}" x2="74%" y2="95%">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`).join('')}
</defs></svg>`
const path=(d,f='none',s='#372e21',w=1.6)=>`<path d="${d}" fill="${metal[f]?'url(#'+f+')':f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`
const gem=(x,y,r=6,f='sea')=>`<g transform="translate(${x} ${y}) scale(${r/6})">${path('M0 -8L6 0 0 8 -6 0Z',f,'#dfc28c',1.5)}${path('M-4 0L0 -6 1 -2Z','#fff','none')}</g>`
const mirror=s=>s+'<g transform="translate(100) scale(-1 1)">'+s+'</g>'
const blade=(type)=>`<g transform="rotate(45 50 50)">`+
 (type===0?path('M39 55L44 31 50 3 59 43 56 58Z','steel')+path('M50 5L50 56 41 53Z','#fff9db','none')+path('M50 15L55 45 50 52Z','#4b625a','none'):
 type===2?path('M50 -11L58 6 56 48 61 52 50 64 39 52 44 48 42 6Z','steel')+path('M50 -9L44 7 46 48 50 56Z','#f8efd5','none')+path('M50 1L54 12 50 49Z','#445a58','none')+path('M46 38L50 27 54 38 50 50Z','gold','#7b541c',1):
 path('M45 62Q27 19 69 -7Q55 8 67 26L61 24 66 39 58 36 63 48 55 47 56 59Z','gold')+path('M48 53Q32 20 65 -3Q45 16 48 53Z','#fffad0','none')+path('M52 48Q46 26 57 12L56 28 61 33 55 31Z','#762627','none'))+
 path('M45 57H55V89H45Z',type===2?'ebony':'wood')+
 path('M46 62L54 66M46 69L54 73M46 76L54 80M46 83L54 87','none','#d1a971',2)+
 path('M44 85H56L58 91 50 98 42 91Z',type===0?'steel':'gold')+
 (type===0?path('M30 52L46 54H65L69 60 39 61 32 58Z','gold'):
 mirror(path('M50 51L38 54 27 44 24 42 26 56 39 61 50 60Z','gold')+path('M28 50L38 57 48 55','none','#fff2b6',1.5)))+
 gem(50,57,type===0?5:8,type===2?'sea':'ruby')+'</g>'
const bow=`<g transform="rotate(45 50 50)">`+
 path('M-5 29L50 84 105 29','none','#e4f6ff',1.5)+
 mirror(path('M50 34C22 8 18 30 6 28L-9 21 1 33C17 42 26 22 44 41H50Z','wood')+
 path('M39 26Q30 17 17 23L21 18 3 23 8 26 -8 22Q0 33 14 30L29 26 38 32Z','gold')+
 path('M4 26L21 24 12 28Z','#e7dfbd','none')+path('M47 32L38 22 40 33 32 33 43 43 50 41Z','gold'))+
 path('M50 81V4','none','#d6f6ff',2)+path('M50 -8L58 12 50 8 42 12Z','steel')+
 path('M50 88L41 98 42 84 50 73 58 84 59 98Z','sea')+path('M50 77V98','none','#fff6c3',1.5)+gem(50,37,6)+'</g>'
const vest=heavy=>path('M22 20L40 11Q50 19 60 11L78 20 88 38 77 52 74 75 80 84 50 95 20 84 26 75 23 52 12 38Z','ebony')+
 mirror(path('M50 32L34 14 23 24 21 47 29 67 22 83 50 92Z',heavy?'copper':'leather')+
 path('M49 55L27 47 30 63 50 74Z',heavy?'copper':'wood')+
 path('M50 59L23 49 18 29 35 22 50 33Z',heavy?'copper':'leather')+
 path('M50 35L35 25 27 29M27 47L48 55','none','#f9bd76',2)+
 path('M24 12L36 17 25 28 20 45 3 40 9 21Z',heavy?'copper':'wood')+
 path('M4 33L19 37 24 25 33 17 27 11 10 19Z',heavy?'copper':'leather')+
 path('M8 29L19 32 22 22 29 15','none','#ffd893',2)+
 (heavy?path('M12 18L11 6 22 14 27 3 33 15 25 25Z','gold')+path('M50 46L28 30 34 46 44 50 35 53 50 65Z','gold'):'')+
 path('M25 63L50 70V80L24 72Z','ebony','#c28d4f',2))+
 path('M32 10L50 15 68 10 65 24 50 36 35 24Z','ebony','#e7ac66',2)+
 (heavy?gem(50,47,9,'ruby'):path('M26 18L34 15 67 61 60 69Z','wood')+path('M36 39L47 31 54 41 43 49Z','gold'))+gem(50,74,6,heavy?'ruby':'sea')
const cloak=path('M14 39L37 15 53 5 68 12 73 29Q79 62 96 77L86 73 91 83 70 78 72 91 53 83 39 96 30 85 9 87Q27 59 14 39Z','ebony')+
 path('M17 39L29 14 52 4 66 9 74 30 61 45 38 54Z','steel')+
 path('M22 36Q45 -1 61 39L44 51Z','#232f2a')+
 path('M28 28L44 43 63 34 75 20 79 40 61 53 34 56 15 41Z','ebony')+
 [0,1,2,3,4].map(i=>`<g transform="rotate(${i*14-28} 45 41)">`+path('M43 42L59 34Q66 65 53 88L44 79 50 68 44 71Z','steel')+path('M57 40L46 73 54 67 52 82Z','#3b506d','none')+'</g>').join('')+
 path('M9 35L22 23 22 34 42 45 74 24 87 41 74 40 81 49 61 47 49 60 23 51Z','ebony','#c2dce6')+gem(43,48,9)
const stone=path('M10 57L27 20 58 7 81 22 91 64 68 88 30 92 13 78Z','steel')+
 path('M10 57L34 35 71 28 58 7 81 22 91 64 68 88 30 92 13 78Z','ebony')+
 path('M34 35L69 24 79 61 58 78 22 72Z','#59675d')+path('M48 69L51 32 65 46 36 56 38 42M58 59L65 63','none','#ffe2a4',4)
const charm=mirror(path('M16 5Q15 31 50 52','none','#663c1c',6)+path('M16 5Q15 31 50 52','none','#ffda89',3)+path('M39 45L13 31 21 47 11 44 26 60 19 60 42 82 50 57Z','gold')+path('M21 42L40 53 37 63Z','#f8efd5','none'))+path('M50 34L70 60 50 95 30 60Z','ebony','#ffe195',3)+gem(50,61,15)+gem(50,36,5)
const art=[blade(0),bow,blade(2),blade(3),vest(false),cloak,vest(true),stone,charm]
export const picture=id=>`<svg viewBox="-6 -6 112 112" class="picture" aria-hidden="true"><g filter="url(#nib)"><path fill="url(#hatch)" opacity=".55" d="M6 64L75 12 95 52 33 93Z"/>${art[id]}</g></svg>`
const icons={
 attack:'M3 21L8 16M4 13L11 20M7 14L17 4 21 3 20 7 10 17M9 15L17 7',
 defense:'M12 2L21 6V11Q20 18 12 22Q4 18 3 11V6ZM12 6L17 8V11Q17 14 12 17Z',
 lock:'M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17',
 bag:'M5 9V7Q5 4 9 4H15Q19 4 19 7V9L21 11V20H3V11ZM9 4V2H15V4M5 9L12 12 19 9M12 12V15M7 14V20M17 14V20',
 compare:'M3 8H21L16 3M21 16H3L8 21',
 fight:'M3 3L7 4 17 14 14 17 4 7ZM14 8L18 4 21 3 20 7 16 11M10 14L7 17M14 20L20 14M17 17L21 21M4 14L10 20M7 17L3 21',
 reset:'M3 5V11H9M3 11A9 9 0 1 1 6 19',
 check:'M4 12L10 18 21 6',
 down:'M5 9L12 16 19 9',
 arrow:'M4 12H20L14 6M20 12L14 18',
 empty:'M3 6L12 15 21 6M9 18L12 15 15 18 12 22Z',
 flag:'M5 22V3M6 4Q10 1 14 4T21 4V15Q18 17 14 15T6 15'
}
export const icon=k=>`<svg class="icon ${k}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`
