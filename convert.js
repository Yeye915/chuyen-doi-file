export const groups={
 'Hình ảnh':['JPG','PNG','WEBP','AVIF','GIF','BMP'],
 'Tài liệu':['PDF','DOCX'],
 'Âm thanh và video':['MP3','WAV','M4A','OGG','FLAC','MP4','WEBM','AAC'],
 'Dữ liệu':['CSV','TSV','JSON']
}
export const formats=Object.values(groups).flat()
export function targets(f){
 if(groups['Hình ảnh'].includes(f))return ['JPG','PNG','WEBP','PDF'].filter(x=>x!==f)
 if(f==='PDF')return ['JPG','PNG','TXT']
 if(f==='DOCX')return ['TXT']
 if(groups['Dữ liệu'].includes(f))return ['JSON','CSV','TSV'].filter(x=>x!==f)
 if(groups['Âm thanh và video'].includes(f))return ['MP3','WAV'].filter(x=>x!==f)
 return []
}
const libs={}
async function lib(name){
 if(!libs[name])libs[name]=new Promise((resolve,reject)=>{
 const script=document.createElement('script')
 script.src='./vendor/'+name+'.js'
 script.onload=resolve
 script.onerror=()=>{delete libs[name];reject(new Error('Không thể tải công cụ. Hãy thử lại.'))}
 document.head.appendChild(script)
 })
 await libs[name]
}
const fail=msg=>{const e=new Error(msg);e.name='ConversionError';throw e}
const wait=()=>new Promise(resolve=>setTimeout(resolve,0))
export async function zip(entries){
 await lib('fflate')
 const files=Object.create(null)
 let total=0
 for(const [name,blob] of entries){
 total+=blob.size
 if(total>350*1024**2)fail('Tổng dung lượng quá lớn để nén. Hãy tải từng file.')
 let safe=name.replace(/[\\/]/g,'-'), key=safe
 let i=1
 while(files[key])key=safe.replace(/(\.[^.]+)$/,' ('+(++i)+')$1')
 files[key]=new Uint8Array(await blob.arrayBuffer())
 }
 return new Blob([fflate.zipSync(files,{level:0})],{type:'application/zip'})
}
function canvas(w,h,white=false){
 if(!w||!h||w*h>40000000||w>16384||h>16384)fail('Kích thước ảnh vượt giới hạn xử lý.')
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 if(white){
 const ctx=c.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,w,h)
 }
 return c
}
async function raster(c,to){
 const mime='image/'+(to==='JPG'?'jpeg':to.toLowerCase())
 const blob=await new Promise(resolve=>c.toBlob(resolve,mime,.94))
 if(blob?.type!==mime)fail('Trình duyệt chưa hỗ trợ định dạng này.')
 return blob
}
async function imageConvert(file,to){
 const bmp=await createImageBitmap(file)
 const c=canvas(bmp.width,bmp.height,to==='JPG'||to==='PDF')
 c.getContext('2d').drawImage(bmp,0,0)
 bmp.close()
 if(to!=='PDF')return raster(c,to)
 await lib('pdf-lib.min')
 const doc=await PDFLib.PDFDocument.create()
 const img=await doc.embedJpg(await (await raster(c,'JPG')).arrayBuffer())
 const scale=Math.min(.75,14000/Math.max(c.width,c.height))
 const w=c.width*scale,h=c.height*scale
 doc.addPage([w,h]).drawImage(img,{x:0,y:0,width:w,height:h})
 return new Blob([await doc.save()],{type:'application/pdf'})
}
const plain=s=>new Blob([s],{type:'text/plain;charset=utf-8'})
async function pdfConvert(file,to,progress){
 const pdf=await import('./vendor/pdf.min.mjs')
 pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',import.meta.url).href
 const task=pdf.getDocument({data:await file.arrayBuffer(),standardFontDataUrl:new URL('./vendor/standard_fonts/',import.meta.url).href,isEvalSupported:false})
 const pages=[]
 let size=0
 try{
 const doc=await task.promise
 for(let i=1;i<=doc.numPages;i++){
 progress('Trang '+i+' / '+doc.numPages)
 const page=await doc.getPage(i)
 if(to==='TXT'){
 const text=await page.getTextContent()
 pages.push(text.items.map(t=>t.str+(t.hasEOL?'\n':' ')).join('').trim())
 }else{
 const viewport=page.getViewport({scale:2})
 const c=canvas(Math.ceil(viewport.width),Math.ceil(viewport.height),true)
 await page.render({canvasContext:c.getContext('2d'),viewport}).promise
 const blob=await raster(c,to)
 c.width=c.height=0
 size+=blob.size
 if(size>350*1024**2)fail('PDF có quá nhiều dữ liệu ảnh. Hãy thử file nhỏ hơn.')
 pages.push(['trang-'+String(i).padStart(3,'0')+'.'+to.toLowerCase(),blob])
 }
 page.cleanup()
 }
 }finally{await task.destroy()}
 if(to==='TXT'){
 const text=pages.join('\n\n').trim()
 if(!text)fail('PDF không có lớp văn bản để trích xuất.')
 return plain(text)
 }
 return pages.length===1?pages[0][1]:zip(pages)
}
async function dataConvert(file,from,to){
 await lib('papaparse.min')
 if(file.size>16*1024**2)fail('Bảng dữ liệu cần nhỏ hơn 16 MB.')
 const raw=await file.text()
 let rows
 if(from==='JSON'){
 try{rows=JSON.parse(raw)}catch{fail('Nội dung JSON không hợp lệ.')}
 if(!Array.isArray(rows)||!rows.length||!rows.every(r=>r&&typeof r==='object'&&Array.isArray(r)===Array.isArray(rows[0])))fail('Cần một mảng JSON chứa các đối tượng hoặc các hàng.')
 const fields=Array.isArray(rows[0])?null:[...new Set(rows.flatMap(Object.keys))]
 const cell=v=>v&&typeof v==='object'?JSON.stringify(v):v
 rows=rows.map(row=>fields?fields.map(k=>Object.hasOwn(row,k)?cell(row[k]):''):row.map(cell))
 if(fields)rows.unshift(fields)
 }else{
 const delim=from==='TSV'?'\t':''
 const parsed=Papa.parse(raw,{delimiter:delim,skipEmptyLines:true})
 if(!parsed.data.length||parsed.errors.some(e=>e.type==='Quotes'))fail('Bảng dữ liệu trống hoặc sai định dạng.')
 rows=parsed.data
 }
 if(to==='JSON'){
 const [keys,...data]=rows
 if(new Set(keys).size!==keys.length||keys.some(k=>!k.trim())||data.some(r=>r.length!==keys.length))fail('Cần tên cột riêng biệt và số cột nhất quán.')
 const result=data.map(row=>Object.fromEntries(keys.map((k,i)=>[k,row[i]])))
 return new Blob([JSON.stringify(result,null,2)],{type:'application/json'})
 }
 return new Blob(['\uFEFF',Papa.unparse(rows,{delimiter:to==='TSV'?'\t':',',escapeFormulae:true})],{type:(to==='TSV'?'text/tab-separated-values':'text/csv')+';charset=utf-8'})
}
async function sound(file,to,progress){
 const ctx=new OfflineAudioContext(2,1,44100)
 const buf=await ctx.decodeAudioData(await file.arrayBuffer())
 const n=Math.min(buf.numberOfChannels,2), rate=buf.sampleRate
 if(buf.duration>1800)fail('Âm thanh dài quá 30 phút.')
 const samples=Array.from({length:n},(_,i)=>buf.getChannelData(i))
 const pcm=x=>Math.round(Math.max(-1,Math.min(1,x))*32767)
 if(to==='WAV'){
 const bytes=buf.length*n*2,v=new DataView(new ArrayBuffer(44+bytes))
 const label=(i,s)=>[...s].forEach((ch,k)=>v.setUint8(i+k,ch.charCodeAt(0)))
 label(0,'RIFF');v.setUint32(4,bytes+36,true);label(8,'WAVEfmt ')
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,n,true)
 v.setUint32(24,rate,true);v.setUint32(28,rate*n*2,true)
 v.setUint16(32,n*2,true);v.setUint16(34,16,true)
 label(36,'data');v.setUint32(40,bytes,true)
 for(let i=0;i<buf.length;i++)for(let j=0;j<n;j++)v.setInt16(44+2*(i*n+j),pcm(samples[j][i]),true)
 return new Blob([v.buffer],{type:'audio/wav'})
 }
 await lib('lamejs.iife')
 const enc=new lamejs.Mp3Encoder(n,rate,192),chunks=[]
 for(let i=0;i<buf.length;i+=1152){
 if(i%(1152*100)===0){progress(Math.round(i/buf.length*100)+'%');await wait()}
 chunks.push(enc.encodeBuffer(...samples.map(s=>Int16Array.from(s.subarray(i,i+1152),pcm))))
 }
 chunks.push(enc.flush())
 return new Blob(chunks,{type:'audio/mpeg'})
}
export async function convert({file,from,to},progress){
 if(!targets(from).includes(to))fail('Định dạng không hỗ trợ.')
 if(from==='PDF')return pdfConvert(file,to,progress)
 if(from==='DOCX'){
 await lib('mammoth.browser.min')
 const {value}=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()})
 if(!value.trim())fail('Tài liệu không có văn bản.')
 return plain(value)
 }
 if(groups['Hình ảnh'].includes(from))return imageConvert(file,to)
 if(groups['Dữ liệu'].includes(from))return dataConvert(file,from,to)
 return sound(file,to,progress)
}
