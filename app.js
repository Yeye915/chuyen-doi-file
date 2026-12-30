import {sheet,icon} from './icons.js'
import {groups,formats,targets,convert,zip} from './convert.js'
const $=q=>document.querySelector(q)
const dialog=$('dialog'),body=$('#modal-body'),queue=$('#queue'),pick=$('#pick'),sources=$('#sources')
const pairs=['JPG PDF','PDF JPG','PNG JPG','MP4 MP3','WEBP PNG','DOCX TXT','MP3 WAV','CSV JSON']
const items=[],log=[]
let preset,busy=false,next=0
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const size=b=>b>=1048576?(b/1048576).toLocaleString('vi-VN',{maximumFractionDigits:2})+' MB':Math.ceil(b/1024)+' KB'
const ext=file=>file.name.split('.').pop().toUpperCase().replace(/^JPEG$/,'JPG')
const accept=f=>f.flatMap(v=>v==='JPG'?['.jpg','.jpeg']:['.'+v.toLowerCase()]).join(',')
const disabled=()=>busy?'disabled':''
const home=()=>window.scrollTo({top:0,behavior:'smooth'})
function theme(){
 const dark=document.documentElement.classList.contains('dark')
 $('#theme').innerHTML=icon(dark?'sun':'moon',21)
 $('#theme').title=dark?'Chế độ sáng':'Chế độ tối'
 $('#theme').setAttribute('aria-label',$('#theme').title)
}
theme()
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
$('#pairs').innerHTML=pairs.map(p=>{
 const [a,b]=p.split(' ')
 return `<button class="pair" data-pair="${p}">${sheet(a)}<span>${a} sang ${b}</span></button>`
}).join('')
function modal(title,html){
 $('#modal-title').textContent=title
 body.innerHTML=html
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function note(text=''){
 $('#msg').textContent=text;$('#msg').hidden=!text
}
function formatsDialog(){
 modal('Định dạng hỗ trợ','<input type="search" placeholder="Tìm định dạng file gốc" aria-label="Tìm định dạng file gốc"><div id="matches"></div>')
 function show(q){
 $('#matches').innerHTML=Object.entries(groups).map(([name,fs])=>{
 const list=fs.filter(f=>f.includes(q)||f==='JPG'&&'JPEG'.includes(q))
 return list.length?`<h3>${name}</h3><div class="group">${list.map(f=>`<button class="format" data-from="${f}">${f}</button>`).join('')}</div>`:''
 }).join('')||'<p>Chưa hỗ trợ định dạng này.</p>'
 }
 show('')
 $('input[type=search]').oninput=e=>show(e.target.value.trim().toUpperCase())
}
function pairDialog(from,to=targets(from)[0]){
 const tips={PDF:to==='TXT'?'Trích xuất lớp văn bản có sẵn trong PDF. Bản quét dạng ảnh cần nhận dạng ký tự riêng.':'Với PDF nhiều trang, bạn sẽ nhận một file ZIP chứa ảnh của từng trang.',DOCX:'Chỉ giữ văn bản thuần. Hình ảnh và bố cục sẽ được bỏ qua.',GIF:'Chỉ chuyển đổi khung hình đầu tiên của ảnh động.',JSON:'Dùng một mảng JSON gồm các đối tượng hoặc các hàng.',CSV:'Khi xuất JSON, hàng đầu tiên được dùng làm tên cột.',TSV:'Khi xuất JSON, hàng đầu tiên được dùng làm tên cột.'}
 const audio=groups['Âm thanh và video'].includes(from)
 const tip=groups['Dữ liệu'].includes(from)?(tips[from]+' Giới hạn 16 MB.'):(tips[from]||(audio?'Tối đa 30 phút âm thanh. Khả năng đọc file phụ thuộc vào trình duyệt.':'Tối đa 100 MB mỗi file. Có thể chọn nhiều file cùng lúc.'))
 modal(from+' sang '+to,`<p>Chọn định dạng đầu ra</p><div class="group">${targets(from).map(t=>`<button aria-pressed="${t===to}" class="format ${t===to?'selected':''}" data-pair="${from} ${t}">${t}</button>`).join('')}</div><p>${tip}</p><button class="primary" data-pick="${from} ${to}" ${disabled()}>${icon('plus')} Chọn file ${from}</button>`)
}
function choose(pair){
 if(busy)return
 preset=pair
 pick.accept=accept(pair?[pair[0]]:formats)
 pick.value=''
 pick.click()
}
function add(files,pair){
 if(busy||!files.length)return
 let skipped=0,large=0,limit=0
 for(const file of files){
 const from=ext(file),opts=targets(from)
 if(!file.size||!opts.length||pair&&pair[0]!==from){skipped++;continue}
 if(file.size>100*1024**2){large++;continue}
 if(items.length>=30){limit++;continue}
 items.push({file,from,to:pair?.[1]||opts[0],id:++next})
 }
 dialog.close()
 note([skipped?skipped+' file trống hoặc không đúng định dạng.':'',large?large+' file vượt quá 100 MB.':'',limit?'Chỉ thêm được 30 file mỗi lần.':''].filter(Boolean).join(' '))
 render()
 $('#drop').scrollIntoView({behavior:'smooth',block:'nearest'})
}
function output(item){
 return `<button class="primary" data-save="${item.id}" aria-label="Tải xuống ${esc(item.filename)}">${icon('download',18)}Tải xuống</button>`
}
function historyDialog(){
 modal('Lịch sử chuyển đổi',log.length?`<p>Kết quả được giữ đến khi bạn tải lại hoặc đóng trang.</p>${log.map(item=>`<div class="file">${sheet(item.to)}<div class="name"><div title="${esc(item.filename)}">${esc(item.filename)}</div><small class="sub">${item.from} sang ${item.to} · ${size(item.blob.size)}</small></div>${output(item)}</div>`).join('')}<button class="outline" data-act="clear-history">Xóa lịch sử</button>`:'<p>Chưa có file nào được chuyển đổi trong phiên này. Các file đã chuyển đổi sẽ xuất hiện ở đây cho đến khi bạn đóng hoặc tải lại trang.</p>')
}
function render(){
 queue.hidden=!items.length;$('#start').hidden=!!items.length
 if(!items.length){queue.innerHTML='';return}
 const ready=items.filter(i=>i.blob).length
 const rows=items.map(i=>{
 const status=i.blob?`<small class="ok">Hoàn tất · ${i.to} · ${size(i.blob.size)}</small>`:i.error?`<small class="error">${esc(i.error)}</small>`:`<small class="sub" id="state-${i.id}">${i.progress||size(i.file.size)}</small>`
 return `<div class="file">${sheet(i.from)}<div class="name"><div title="${esc(i.file.name)}">${esc(i.file.name)}</div>${status}</div>
 ${i.blob?output(i):`<span class="sub">sang</span><select data-id="${i.id}" aria-label="Định dạng đầu ra của ${esc(i.file.name)}" ${disabled()}>${targets(i.from).map(t=>`<option ${t===i.to?'selected':''}>${t}</option>`).join('')}</select>`}
 <button class="iconbtn" data-remove="${i.id}" aria-label="Bỏ file ${esc(i.file.name)}" ${disabled()}>${icon('x')}</button></div>`
 }).join('')
 queue.innerHTML=`<div class="section-head"><h2>${items.length} file</h2><button class="view" data-act="choose" ${disabled()}>${icon('plus',19)}Thêm file</button></div><div>${rows}</div><div class="bar">
 <button class="outline" data-act="reset" ${disabled()}>${ready===items.length?'Đổi file khác':'Xóa tất cả'}</button>
 ${ready>1?`<button class="${ready===items.length?'primary':'outline'}" data-act="zip" ${disabled()}>Tải tất cả (.zip)</button>`:''}
 ${ready===items.length?'':`<button class="primary" data-act="run" ${disabled()}>${busy?'Đang chuyển đổi…':'Chuyển đổi'}</button>`}</div>`
}
function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function run(){
 if(busy)return
 note();busy=true;render()
 try{
 for(const item of items){
 if(item.blob)continue
 const progress=v=>{item.progress=v;const el=$('#state-'+item.id);if(el)el.textContent=v}
 item.error='';render();progress('Đang chuyển đổi…')
 try{
 const blob=await convert(item,progress)
 const extension=blob.type==='application/zip'?'zip':item.to.toLowerCase()
 item.filename=(item.file.name.replace(/\.[^.]*$/,'')||'ket-qua')+'.'+extension
 item.blob=blob
 log.unshift({id:item.id,blob,filename:item.filename,from:item.from,to:item.to})
 }catch(e){
 item.error=e.name==='PasswordException'?'PDF được bảo vệ bằng mật khẩu.':e.name==='ConversionError'?e.message:e.name==='EncodingError'?'Không đọc được âm thanh trong file này.':'Không đọc được file. Hãy kiểm tra nội dung và định dạng.'
 }
 item.progress='';render()
 }
 }finally{busy=false;render()}
}
function options(open){
 sources.hidden=!open
 $('#options').setAttribute('aria-expanded',String(open))
}
const actions={
 home,choose:()=>choose(),folder:()=>{if(!busy){$('#folder').value='';$('#folder').click()}},
 paste:async()=>{
 try{
 const data=await navigator.clipboard.read(),files=[]
 for(const entry of data){
 const type=entry.types.find(t=>['image/png','image/jpeg','image/webp'].includes(t))
 if(type)files.push(new File([await entry.getType(type)],'anh-da-dan.'+type.split('/')[1],{type}))
 }
 if(files.length)return add(files)
 }catch{}
 modal('Dán hình ảnh','<p>Sao chép ảnh, sau đó nhấn Ctrl + V (hoặc ⌘ + V trên Mac) để thêm ảnh. Bạn cũng có thể chọn file từ thiết bị.</p><button data-act="choose" class="primary">Chọn file</button>')
 },
 formats:formatsDialog,history:historyDialog,
 guide:()=>modal('Hướng dẫn chuyển đổi','<h3>Chọn file</h3><p>Kéo file vào vùng tải file hoặc nhấn “Chọn file”. Bạn có thể thêm tối đa 30 file, mỗi file tối đa 100 MB. Bảng dữ liệu có giới hạn 16 MB. Với âm thanh hoặc video, hãy chọn file dài tối đa 30 phút.</p><h3>Chọn định dạng</h3><p>Chọn định dạng đầu ra cho từng file rồi nhấn “Chuyển đổi”. Với PDF nhiều trang, các ảnh được đóng gói thành file ZIP. File TXT chỉ chứa văn bản có sẵn.</p><h3>Tải kết quả</h3><p>Nhấn “Tải xuống” cho từng file hoặc “Tải tất cả” để lưu cùng lúc. Hãy tải kết quả trước khi tải lại hoặc đóng trang.</p><button class="outline" data-act="formats">Xem định dạng hỗ trợ</button>'),
 privacy:()=>modal('Quyền riêng tư','<p>ĐổiFile xử lý file ngay trên thiết bị của bạn. Nội dung file không được gửi lên máy chủ.</p><h3>Lịch sử trong phiên</h3><p>Kết quả chỉ nằm trong bộ nhớ của trang. Bạn có thể xóa lịch sử bất cứ lúc nào. Khi đóng hoặc tải lại trang, danh sách và kết quả sẽ biến mất.</p><h3>Tùy chọn hiển thị</h3><p>Trình duyệt lưu lựa chọn chế độ sáng hoặc tối trên thiết bị này.</p>'),
 menu:()=>modal('Menu',`<div class="menu"><button data-act="home">${icon('folder')}Chuyển đổi</button><button data-act="formats">${icon('grid')}Định dạng</button><button data-act="guide">${icon('book')}Hướng dẫn</button><button data-act="privacy">${icon('shield')}Quyền riêng tư</button></div>`),
 'clear-history':()=>{log.length=0;historyDialog()},
 reset:()=>{items.length=0;render();note()},run,
 zip:async()=>{
 if(busy)return
 busy=true;note();render()
 try{download(await zip(items.filter(i=>i.blob).map(i=>[i.filename,i.blob])),'DoiFile.zip')}
 catch(e){note(e.message)}
 finally{busy=false;render()}
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button,a')
 if(btn===$('#options')){options(sources.hidden);return}
 options(false)
 if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
 return
 }
 if(!btn){if(e.target.closest('#start')&&!e.target.closest('.meta,.choose'))choose();return}
 const d=btn.dataset
 if(btn.matches('.brand')){e.preventDefault();return home()}
 if(btn.id==='theme'){
 document.documentElement.classList.toggle('dark')
 try{localStorage.theme=document.documentElement.classList.contains('dark')?'dark':'light'}catch{}
 theme();return
 }
 if(d.pair)return pairDialog(...d.pair.split(' '))
 if(d.from)return pairDialog(d.from)
 if(d.pick)return choose(d.pick.split(' '))
 if(d.remove&&!busy){items.splice(items.findIndex(i=>i.id===+d.remove),1);note();render();return}
 if(d.save){
 const item=[...items,...log].find(i=>i.id===+d.save)
 if(item)download(item.blob,item.filename)
 return
 }
 if(d.act){
 if(['home','close','choose'].includes(d.act))dialog.close()
 actions[d.act]?.()
 }
})
queue.addEventListener('change',e=>{
 const item=items.find(i=>i.id===+e.target.dataset.id)
 if(item&&!busy){item.to=e.target.value;item.error='';render()}
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sources.hidden){options(false);$('#options').focus()}})
pick.onchange=()=>{add([...pick.files],preset);pick.value=''}
$('#folder').onchange=e=>{add([...e.target.files]);e.target.value=''}
document.addEventListener('paste',e=>{if(e.clipboardData.files.length){e.preventDefault();add([...e.clipboardData.files])}})
let drag=0
window.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')){drag++;document.body.classList.add('dragging')}})
window.addEventListener('dragleave',()=>{if(--drag<=0){drag=0;document.body.classList.remove('dragging')}})
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>{
 e.preventDefault();drag=0;document.body.classList.remove('dragging');options(false)
 add([...e.dataTransfer.files])
})
