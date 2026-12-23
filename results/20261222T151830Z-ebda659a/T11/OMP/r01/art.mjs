// All inventory art uses the same 100-unit coordinate system.
const symbols = {
  sword:'M5 19 19 5m-3 1 4-2-1 5-9 9-4-4 10-8ZM4 13l7 7M3 18l3 3',
  shield:'M12 2 3 6v5q1 7 9 11 8-4 9-11V6L12 2Zm0 4v12',
  gem:'M3 9 8 3h8l5 6-9 12L3 9Zm0 0h18M8 3l4 6 4-6m-4 6v12',
  pack:'M8 7V5q0-3 4-3t4 3v2M5 19V9q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2Zm0-9H3v8h2m14-8h2v8h-2M8 21v-7h8v7M10 10h4',
  compare:'M3 7h17l-4-4m5 14H4l4 4M6 10v4m12-4v4',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  check:'m4 12 5 5L20 6',
  reset:'M4 4v6h6M4 10a8 8 0 1 1 1 7',
  fight:'m3 3 5 1 10 11-3 3L4 8 3 3ZM14 20l6-6m-3 3 4 4M13 8l3-4 5-1-1 5-4 4M4 14l6 6m-3-3-4 4m6-10-4 5m4 2 3-4',
  down:'m6 9 6 6 6-6', right:'m9 6 6 6-6 6', close:'M5 5l14 14M5 19 19 5',
  log:'M6 3h13v15h-3M6 3a3 3 0 0 0-3 3v1h4m-1-4v14m-3 0h12v2a2 2 0 0 0 4 0v-2m-2 4H6a3 3 0 0 1-3-3v-1M9 8h7m-7 4h5',
  helmet:'M5 10V8a7 6 0 0 1 14 0v2l2 3-3 8-4-2v-5l4-3-6 1-6-1 4 3v5l-4 2-3-8 2-3ZM12 2v6',
  hint:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4v-6m0-4v.5',
  alert:'M12 3 2 21h20L12 3Zm0 6v5m0 3v.4',
  sort:'M5 5h14M5 12h10m-10 7h6',
  arrow:'M3 12h17m-6-6 6 6-6 6',
  up:'m5 13 7-8 7 8m-7-8v15',
  loss:'m5 11 7 8 7-8m-7 8V4',
  feather:'M3 21 16 8M7 17 6 13 16 3l6-1-1 6-5 5h-4l1 2-3 3-3-1Z'
}
export function icon(key) {
  return `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[key]}"/></svg>`
}
export const crest = `<svg class="crest" viewBox="0 0 60 60" aria-hidden="true"><path fill="none" stroke="#a5804a" d="M6 13 30 2l24 11-4 27-20 18L10 40Z"/><path fill="#efcc87" d="M2 5 25 17l6-6 11 1 4 5 12 6-17 1-5 8 2 9-6-4-2 16-8-12-9-7 10 2-13-10 13 4L6 16l18 7Z"/><path fill="#131b23" d="m34 16 8 1-4 3zm-9 11 10-5-5 9z"/></svg>`
const gradients = {
  steel:['#fffce5','#acccd9','#4a6482','#dfedf1'],gold:['#fff3b5','#e8ad54','#8e4f26','#ffda7d'],
  leather:['#e8a95d','#95552f','#432329','#b57241'],green:['#cbfff7','#45d4c1','#147173','#0b3548'],
  cloth:['#bcd0df','#587294','#263651','#0e1d33'],copper:['#ffc580','#cf683b','#762f28','#3a1d25'],
  violet:['#ffefef','#bc94ff','#7646d9','#362458']
}
const path = (fill,d,stroke='#10141c',w=1.6) => `<path d="${d}" fill="${gradients[fill]?`url(#${fill})`:fill}" stroke="${stroke}" stroke-width="${w}"/>`
const line = (color,d,w=1.6) => path('none',d,color,w)
const jewel = (x,y,size,color='green') => `<g transform="translate(${x} ${y}) scale(${size/10})">${path(color,'M0-12 9-1 0 12-9-1Z','#ffda8a',2)}${path('#fff9da','M0-9 0 1-6-1Z','none')}</g>`
function blade(long) {
  return `<g transform="rotate(43 50 50)">${path('leather','M45 70h10v31H45z')}${line('#e5ab60','M45 75l10 4-10 4 10 4-10 4 10 4',2)}${path('gold','M50 94l9 6-9 8-9-8Z')}
  ${path('steel',long?'M50-12 60 16 58 50 62 57 50 69 38 57 42 50 40 16Z':'M50 2 62 31 59 60 50 70 41 59 38 31Z')}
  ${path('#eefaff',long?'M50-8 50 60 43 49 42 16Z':'M50 6 50 62 42 56 40 31Z','none')}
  ${line(long?'#8974d6':'#638399',long?'M50 11v35l-4-5m4 5 5-5':'M50 21v33',2)}
  ${path('gold',long?'M50 49 59 59 76 53 70 65 56 69 50 80 43 69 29 66 23 53 41 59Z':'M30 55 47 62 68 57 73 64 56 70 43 70 27 63Z')}
  ${long?jewel(50,64,9,'violet')+line('#fff4c4','M31 59l11 5m16 0 11-5',2):jewel(50,65,6)} </g>`
}
const art = [blade(false),
 line('#f9eac9','M14 15 32 72 87 87',1.7)+line('#c4d6ea','M18 85 78 24',2)+path('steel','M70 23 85 15 80 30 76 26 69 29Z')+path('cloth','M31 65 17 70 11 85 25 80 34 72Z')+line('#9dd9fb','M15 81 31 66',2)+
 path('leather','M10 10 23 17Q56 14 68 34 87 45 84 78L91 91 76 80Q80 51 57 42 46 21 21 25Z')+line('#fce097','M23 19Q55 18 64 37 84 45 82 78',2)+path('gold','M9 8 28 17 23 25 17 22Zm83 84L76 81l8-7ZM45 27l8-4 23 22-6 8-10-11Z')+jewel(61,37,7)+path('green','M34 18Q48 4 59 8L49 13l6 1-10 6Z M83 58l10-13-1 10-7 14Z'),
 blade(true),
 path('leather','M12 78 36 54 47 66 21 91Z')+line('#f3b25b','M17 77l8 9m-3-14 9 9m-3-14 9 9',3)+path('gold','M19 89 9 86 7 77 15 76 24 83Z')+path('steel','M32 52Q77 40 88 6 95 43 69 63l2-9-12 15-4-5-13 7Z')+path('#fff5cd','M88 11Q79 45 44 60l-6-6Q74 42 88 11Z','none')+path('gold','M19 43 36 47 45 55 55 64 57 82 45 69 29 55Z')+jewel(40,58,9,'violet'),
 path('leather','M32 11Q49 22 67 11L87 24 80 45 71 42 75 84Q50 95 25 84L29 42 20 45 12 24Z')+path('#492827','M32 11Q51 18 67 11L50 36Z')+path('leather','M32 10 51 30 67 10 74 15 52 44 25 14Z')+path('leather','M26 14Q11 14 8 35l19 5 11-20Zm47 0q15 0 19 21l-20 5-10-20Z')+line('#ffc878','M12 31l15 4m45 0 16-4M33 44l29 21M60 36l-7 15',2)+path('#4a2b25','M25 62q26 7 50 0l1 11q-25 7-52 0Z')+path('gold','M43 64h15v13H43Z')+path('#54312a','M47 68h7v5h-7Z','none')+line('#efa865','M28 80q24 7 44 0'),
 path('cloth','M38 12Q50 2 62 11l12 23 3 20 15 31-14-4 3 10-29-8-15 8-9-7-21 4 13-27 5-28Z')+path('#0c172b','M32 36 49 14 68 35 53 46Z')+path('cloth','M49 11Q19 20 16 48l12-3L12 74l15-7-3 15 20-16 8-19-23-10Zm3 0 17 26-18 7 15 27 11 6-2-13 12 10-8-28 7 3Q80 21 52 11Z')+line('#adc4da','M23 41l13-9m-13 25 15-13m23 4 12 10m-8-26 14 10M16 82l11-6m9 9 15-10 16 6',2)+line('#e3b97b','M29 34 50 45 71 35',3)+jewel(50,44,8),
 path('copper','M27 14 50 24 72 14 86 34 72 49 75 84 50 94 24 84 28 49 14 34Z')+path('copper','M28 30 50 38 72 30 72 57 50 73 28 56Z')+path('gold','M23 13 32 8 50 18 68 8 77 13 69 26 50 35 32 26Z')+path('#4b2122','M32 11 50 19 68 11 64 20 50 26 36 20Z')+path('copper','M32 13 14 17 4 40 26 43 35 35Zm36 0 18 4 10 23-21 3-10-8Z')+line('#ffc978','M8 35l15 2 6-7m63 5-15 2-6-7M30 60l20 14 20-14M28 71l22 13 22-13',3)+path('gold','M26 40 45 45 50 35 56 45 74 40 54 58 50 67 46 58Z')+jewel(50,49,7,'copper'),
 path('cloth','M20 36 53 10 75 21 85 62 63 89 29 82 14 61Z')+path('#84969d','M21 38 53 12 70 22 46 31 28 66 17 61Z','none')+path('#343d49','M31 70 54 78 81 59 63 87 30 81Z','none')+path('steel','M26 48 42 42 53 22 57 40 74 47 58 55 48 73 43 56Z')+jewel(50,48,9)+line('#b3e5e3','M34 30l7-6m17 52 14-9'),
 line('#805132','M17 9Q18 46 50 54 80 48 84 9',6)+line('#ffda8b','M17 9Q18 46 50 54 80 48 84 9',3)+path('gold','M41 36 50 29 59 36 56 46 68 57 73 71 50 94 27 71 32 57 44 46Z')+path('green','M50 41 66 68 50 86 34 68Z')+line('#ffe5a6','M50 47v30m-8-13 8-8 8 8m-19 6 11-9 11 9',2)+jewel(50,37,5)
]
export const sheet = `<svg width="0" height="0" class="sheet" aria-hidden="true"><defs>${Object.entries(gradients).map(([id,colors])=>`<linearGradient id="${id}" x2=".8" y2=".6">${colors.map((c,i)=>`<stop offset="${i/3}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')}${art.map((a,i)=>`<symbol id="art${i}" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">${a}</symbol>`).join('')}</defs></svg>`
export const picture = item => `<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><use href="#art${item.id}"/></svg>`
