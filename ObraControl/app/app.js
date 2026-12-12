const KEY='obracontrol_mvp_v1';
const example={
 project:{name:'Vivienda ejemplo',client:'Cliente ejemplo',currency:'COP'},
 aiu:{adm:15,imp:3,uti:5},
 activities:[
 {code:'01.01',desc:'Excavación manual',unit:'m3',qty:10,items:[
  {type:'Material',name:'Herramienta menor',qty:0.03,price:100000},
  {type:'Mano de obra',name:'Ayudante',qty:0.8,price:12000}
 ]},
 {code:'01.02',desc:'Concreto 3000 PSI',unit:'m3',qty:12,items:[
  {type:'Material',name:'Cemento',qty:7.5,price:38000},
  {type:'Material',name:'Arena',qty:0.55,price:90000},
  {type:'Material',name:'Grava',qty:0.8,price:110000},
  {type:'Mano de obra',name:'Oficial',qty:1.2,price:18000},
  {type:'Mano de obra',name:'Ayudante',qty:1.2,price:12000},
  {type:'Equipo',name:'Mezcladora',qty:0.5,price:25000}
 ]}
]};
let state=JSON.parse(localStorage.getItem(KEY)||'null')||example;
let selected=0;
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:state.project.currency,maximumFractionDigits:0}).format(n||0);
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
function activityPU(a){return a.items.reduce((s,x)=>s+x.qty*x.price,0)}
function render(){
 $('projectName').value=state.project.name;$('client').value=state.project.client;$('currency').value=state.project.currency;
 $('adm').value=state.aiu.adm;$('imp').value=state.aiu.imp;$('uti').value=state.aiu.uti;
 const body=$('activities');body.innerHTML='';
 state.activities.forEach((a,i)=>{
  const tr=document.createElement('tr');if(i===selected)tr.className='selected';
  const pu=activityPU(a), total=pu*a.qty;
  tr.innerHTML=`<td>${a.code}</td><td>${a.desc}</td><td>${a.unit}</td><td><input class="qty" data-i="${i}" type="number" step="0.001" value="${a.qty}"></td><td class="num">${money(pu)}</td><td class="num">${money(total)}</td><td><button class="mini remove" data-del="${i}">×</button></td>`;
  tr.onclick=e=>{if(!e.target.classList.contains('qty')&&!e.target.dataset.del){selected=i;render()}};
  body.appendChild(tr);
 });
 document.querySelectorAll('.qty').forEach(x=>x.onchange=()=>{state.activities[x.dataset.i].qty=+x.value||0;save();render()});
 document.querySelectorAll('[data-del]').forEach(x=>x.onclick=e=>{e.stopPropagation();state.activities.splice(+x.dataset.del,1);selected=Math.max(0,selected-1);save();render()});
 renderAPU();renderSummary();
}
function renderAPU(){
 if(!state.activities[selected]){$('apuPanel').innerHTML='<div class="empty">No hay actividades.</div>';return}
 const a=state.activities[selected];$('selectedLabel').textContent=`${a.code} — ${a.desc}`;
 let html=`<div class="apu-group"><button id="addItem">+ Recurso</button><div>`;
 a.items.forEach((x,i)=>html+=`<div class="apu-row">
 <select data-field="type" data-i="${i}"><option ${x.type==='Material'?'selected':''}>Material</option><option ${x.type==='Mano de obra'?'selected':''}>Mano de obra</option><option ${x.type==='Equipo'?'selected':''}>Equipo</option></select>
 <input data-field="name" data-i="${i}" value="${x.name}">
 <input data-field="qty" data-i="${i}" type="number" step="0.0001" value="${x.qty}">
 <input data-field="price" data-i="${i}" type="number" step="1" value="${x.price}">
 <button class="mini remove" data-ri="${i}">×</button></div>`);
 html+=`</div><p><b>Costo unitario:</b> ${money(activityPU(a))}</p></div>`;
 $('apuPanel').innerHTML=html;
 $('addItem').onclick=()=>{a.items.push({type:'Material',name:'Nuevo recurso',qty:1,price:0});save();render()};
 document.querySelectorAll('[data-field]').forEach(el=>el.onchange=()=>{const i=+el.dataset.i;const f=el.dataset.field;a.items[i][f]=(f==='qty'||f==='price')?(+el.value||0):el.value;save();render()});
 document.querySelectorAll('[data-ri]').forEach(el=>el.onclick=()=>{a.items.splice(+el.dataset.ri,1);save();render()});
}
function renderSummary(){
 const direct=state.activities.reduce((s,a)=>s+activityPU(a)*a.qty,0);
 const adm=direct*state.aiu.adm/100,imp=direct*state.aiu.imp/100,uti=direct*state.aiu.uti/100,total=direct+adm+imp+uti;
 $('summary').innerHTML=`<div class="totals">
 <div class="total-box">Costo directo<br><b>${money(direct)}</b></div>
 <div class="total-box">Administración<br><b>${money(adm)}</b></div>
 <div class="total-box">Imprevistos<br><b>${money(imp)}</b></div>
 <div class="total-box">Utilidad<br><b>${money(uti)}</b></div>
 <div class="total-box grand">Total presupuesto<br>${money(total)}</div></div>
 <p style="margin-top:18px"><button id="csv">Exportar CSV</button></p>`;
 $('csv').onclick=exportCSV;
}
$('addActivity').onclick=()=>{const n=state.activities.length+1;state.activities.push({code:`01.${String(n).padStart(2,'0')}`,desc:'Nueva actividad',unit:'und',qty:1,items:[]});selected=state.activities.length-1;save();render()};
['projectName','client'].forEach(id=>$(id).onchange=()=>{state.project[id==='projectName'?'name':'client']=$('#'+id).value;save()});
$('currency').onchange=()=>{state.project.currency=$('currency').value;save();render()};
['adm','imp','uti'].forEach(id=>$(id).onchange=()=>{state.aiu[id]=+$(id).value||0;save();render()});
$('resetBtn').onclick=()=>{if(confirm('¿Restablecer el proyecto de ejemplo?')){state=JSON.parse(JSON.stringify(example));selected=0;save();render()}};
function exportCSV(){
 let rows=[['Código','Descripción','Unidad','Cantidad','PU','Total']];
 state.activities.forEach(a=>rows.push([a.code,a.desc,a.unit,a.qty,activityPU(a),activityPU(a)*a.qty]));
 const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(';')).join('\n');
 const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='presupuesto_obracontrol.csv';link.click();URL.revokeObjectURL(url);
}
render();
