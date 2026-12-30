const paths={
plus:'M12 5v14M5 12h14',
down:'m6 9 6 6 6-6',
history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
moon:'M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z',
sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
shield:'M12 2c3 2 5 3 8 3v6c0 6-3 9-8 11-5-2-8-5-8-11V5c3 0 5-1 8-3Zm-3 10 2 2 4-4',
grid:'M5 3h4q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 2-1Zm10 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1V4q0-1 1-1ZM4 14h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1Zm11 0h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1v-5q0-1 1-1Z',
menu:'M3 5h18M3 12h18M3 19h18',
x:'m6 6 12 12M6 18 18 6',
folder:'M2 7V5q0-1 2-1h6l2 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2ZM2 10h20',
monitor:'M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4m-5 0h10',
clip:'M8 4H6q-2 0-2 2v14q0 2 2 2h12q2 0 2-2V6q0-2-2-2h-2M8 2h8v5H8ZM9 12h6m-6 5h4',
download:'M12 3v12m-5-5 5 5 5-5M3 15v5q0 1 1 1h16q1 0 1-1v-5',
book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
}
export function icon(name,size={plus:24,down:16,grid:17,shield:17}[name]||20){
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${name==='plus'?2.4:1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
const glyph={
 image:'<rect x="7.8" y="15" width="20.4" height="16.4" rx="2.4"/><circle cx="13.5" cy="20" r="1.3" fill="white" stroke="none"/><path d="m8 28 5-4 4 3 6-6 5 5"/>',
 audio:'<path d="M15 29V17l11-3v12M15 21l11-3"/><ellipse cx="12" cy="29" rx="3" ry="2.4"/><ellipse cx="23" cy="26" rx="3" ry="2.4"/>',
 video:'<rect x="7" y="16" width="15" height="14" rx="2.5"/><path d="m22 21 7-4v12l-7-4Z"/>',
 doc:'<path d="M9.5 16h12M9.5 21.5h17M9.5 27h17M9.5 32h11"/>',
 pdf:'<path stroke-width="1.65" d="M11 32c-5 0 1-7 12-8 7-.7 6 4 2 3-6-1.5-12-14-8-14 5 0-2 19-6 19Z"/>',
 table:'<rect x="8" y="15" width="20" height="17" rx="2.2"/><path d="M8 21h20M8 26.5h20M15 21v11M22 21v11"/>',
}
let uid=0
export function sheet(f){
 const type=['PNG','JPG','WEBP','AVIF','GIF','BMP'].includes(f)?'image':f==='PDF'?'pdf':['CSV','JSON','TSV'].includes(f)?'table':['MP4','WEBM'].includes(f)?'video':['DOCX','TXT'].includes(f)?'doc':'audio'
 const [hi,lo]=({JPG:['#ffb13d','#ff811c'],PDF:['#ff7168','#eb3835'],PNG:['#61b2ff','#3478f5'],WEBP:['#44d6b8','#07ac90'],DOCX:['#6a95ff','#325dea'],MP3:['#ff81b4','#ed4391'],CSV:['#58d694','#1aa76d']})[f]||['#b98bff','#8144f2']
 const id='g'+(++uid)
 return `<svg aria-hidden="true" class="fileicon" viewBox="0 0 36 42" fill="none"><defs><linearGradient id="${id}" x2=".25" y2="1"><stop stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs><path d="M2 6a5 5 0 0 1 5-5h15l12 12v23a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5Z" fill="url(#${id})"/><path d="M22 1v8a4 4 0 0 0 4 4h8Z" fill="#fff" opacity=".52"/><g stroke="white" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${glyph[type]}</g></svg>`
}
