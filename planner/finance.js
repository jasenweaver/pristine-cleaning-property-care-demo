'use strict';
const categories=['Cleaning supplies','Fuel','Equipment','Advertising','Insurance','Parking & tolls','Other'];
let period='Month', periodDate='';
const cents=value=>Math.round(Number(value)*100);
const dollars=value=>cash(value/100);
const sumBy=(rows,fn)=>rows.reduce((sum,row)=>sum+fn(row),0);
function periodInfo(){
 const reference=date(periodDate||today());
 const span={Month:1,Quarter:3,Year:12}[period];
 const month=Math.floor(reference.getMonth()/span)*span,year=reference.getFullYear();
 const start=iso(new Date(year,month,1)),end=iso(new Date(year,month+span,0));
 const title=period==='Month'?fmt(start,{month:'long',year:'numeric'}):period==='Quarter'?'Q'+(month/3+1)+' '+year:String(year);
 return {span,start,end,title};
}
function financials(){
 const range=periodInfo();
 const inside=x=>x.day>=range.start&&x.day<=range.end;
 const payments=db.bills.flatMap(b=>b.payments.map(p=>({...p,name:b.name,number:b.number,visit:b.visit}))).filter(inside);
 const expenses=(db.expenses||[]).filter(inside),trips=(db.trips||[]).filter(inside);
 const collected=sumBy(payments,p=>cents(p.amount)),spent=sumBy(expenses,e=>cents(e.amount));
 const outstanding=db.bills.filter(b=>balance(b)>0);
 const due=b=>b.due||add(b.issued,30);
 const overdue=outstanding.filter(b=>due(b)<today());
 const booked=db.visits.filter(v=>!v.done&&v.day>=today()&&v.day<add(today(),30));
 const completed=db.visits.filter(v=>v.done&&inside(v));
 const jobs=completed.map(v=>{
 const bill=db.bills.find(b=>b.visit===v.id);
 const revenue=bill?cents(total(bill)):0;
 const costs=sumBy(db.logs.filter(l=>l.visit===v.id),l=>cents(l.cost))+sumBy(expenses.filter(e=>e.visit===v.id&&e.category!=='Cleaning supplies'),e=>cents(e.amount));
 return {id:v.id,name:client(v.client).name,client:v.client,day:v.day,revenue,costs,margin:revenue-costs,minutes:Number(v.actual||v.duration),billed:!!bill};
 });
 const byClient=new Map();
 for(const j of jobs.filter(x=>x.billed)){
 const row=byClient.get(j.client)||{name:j.name,margin:0,minutes:0,count:0};
 row.margin+=j.margin;row.minutes+=j.minutes;row.count++;byClient.set(j.client,row);
 }
 const clients=[...byClient.values()].sort((a,b)=>b.margin-a.margin);
 const minutes=sumBy(jobs,j=>j.minutes);
 return {...range,expenses,trips,payments,collected,spent,net:collected-spent,minutes,jobs,clients,due,outstanding,overdue,
 miles:sumBy(trips,t=>Math.round(t.miles*100))/100,
 upcoming:sumBy(booked,v=>cents(visitValue(v))),recurring:sumBy(booked.filter(v=>v.series&&db.visits.some(x=>x.series===v.series&&x.id!==v.id)),v=>cents(visitValue(v))),
 breakdown:categories.map(name=>[name,sumBy(expenses.filter(e=>e.category===name),e=>cents(e.amount))])};
}
const stat=(label,value)=>'<div class="row line"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>';
const hourly=f=>f.minutes?dollars(Math.round(f.net*60/f.minutes)):'—';
function finance(){
 const f=financials();
 const dueTotal=list=>dollars(sumBy(list,b=>cents(balance(b))));
 const table=(title,rows,empty)=>'<div class="panel"><h2>'+title+'</h2>'+(rows.length?rows.join(''):'<p class="space">'+empty+'</p>')+'</div>';
 return heading('Finances',primary('+ Expense','expense')+button('+ Trip','trip'))+
 '<div class="tools">'+['Month','Quarter','Year'].map(x=>button(x,'period',x,x===period?'active':'')).join('')+
 button('Current period','current')+'</div><div class="sheet"><div class="row">'+button('‹ Previous','periodMove','-1')+'<h2>'+f.title+'</h2>'+button('Next ›','periodMove','1')+'</div><div class="metrics">'+
 [['Collected',dollars(f.collected)],['Expenses',dollars(f.spent)],['Net cash',dollars(f.net)]].map(([k,v])=>'<div><p>'+k+'</p><b>'+v+'</b></div>').join('')+
 '</div><p class="sub">Payments received less purchases recorded, before owner pay and taxes. Product usage and miles are tracked separately.</p><div class="tools">'+button('Export CSV','csv')+button('Report PDF','report')+button('Payment settings','settings')+'</div></div>'+
 '<div class="grid"><div><div class="panel"><h2>Where money went</h2>'+f.breakdown.filter(x=>x[1]).map(([k,n])=>stat(k,dollars(n))+'<div class="meter"><i style="width:'+100*n/f.spent+'%"></i></div>').join('')+stat('Total expenses',dollars(f.spent))+stat('Business miles',f.miles.toFixed(2))+stat('Completed visit hours',(f.minutes/60).toFixed(2))+stat('Net cash per visit hour',hourly(f))+'<p class="sub">Hours use recorded time where available and booked duration otherwise. Payments may relate to earlier work.</p></div>'+
 table('Expenses',f.expenses.sort((a,b)=>b.day.localeCompare(a.day)).map(e=>'<div class="line row"><div><strong>'+esc(e.vendor)+'</strong><p>'+e.day+' · '+esc(e.category)+(e.photo?' · Receipt':'')+'</p></div>'+button(cash(e.amount)+' · Edit','expense',e.id)+'</div>'),'Log a purchase and attach a receipt.')+
 table('Mileage',f.trips.map(t=>'<div class="line row"><div>'+esc(t.route)+'<p>'+t.day+' · '+esc(t.purpose)+'</p></div>'+button(t.miles+' mi · Edit','trip',t.id)+'</div>'),'Record a business trip with its purpose.')+
 table('Payments received',f.payments.map(p=>stat(p.day+' · '+p.name+' · '+p.method,cash(p.amount))),'Record payments from the Invoices tab.')+
 '</div><div><div class="panel"><h2>Open invoices</h2>'+stat('All dates',dueTotal(f.outstanding))+stat('Overdue',dueTotal(f.overdue))+f.outstanding.map(b=>button(b.number+' · '+b.name+' · Due '+f.due(b),'bill',b.id,'link')).join('')+'<p class="sub">Older invoices use 30 days from issue unless you edit the due date.</p></div>'+
 '<div class="panel"><h2>Next 30 days</h2>'+stat('Scheduled visits',dollars(f.upcoming))+stat('Of which recurring',dollars(f.recurring))+'<small>Based on upcoming bookings, including selected extras.</small></div>'+
 '<div class="panel"><h2>Client profitability</h2><p class="sub space">Completed, invoiced work less linked product usage and other direct costs in this period. Excludes overhead and labor.</p>'+f.clients.map(c=>stat(c.name+' · '+c.count+' visits',dollars(c.margin))+'<small>'+dollars(Math.round(c.margin*60/c.minutes))+' per hour</small>').join('')+
 '<h3 class="space">By visit</h3>'+f.jobs.map(j=>button(j.day+' · '+j.name+' · '+(j.billed?dollars(j.margin):'Unbilled'),'visit',j.id,'link')).join('')+'</div></div></div>';
}
function photoField(title,name,value){
 return (value?'<img class="receiptPhoto" src="'+esc(value)+'" alt="'+title+'">'+check('Remove photo','remove'+name,false):'')+field(title,name,'','file','accept="image/*"');
}
async function photo(data,name,current){
 const file=data[name];if(!file?.size)return data['remove'+name]?'':current||'';
 const image=new Image(),url=URL.createObjectURL(file);
 try{
 image.src=url;await image.decode();
 const scale=Math.min(1,1400/Math.max(image.width,image.height));
 const canvas=document.createElement('canvas');canvas.width=Math.round(scale*image.width);canvas.height=Math.round(scale*image.height);
 canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/jpeg',.8);
 }finally{URL.revokeObjectURL(url)}
}
function chooseVisit(value){
 return select('Related visit','related',[['general','General business'],...db.visits.slice().sort((a,b)=>b.day.localeCompare(a.day)).map(v=>[v.id,v.day+' · '+v.time+' · '+client(v.client).name])],value);
}
function entry(kind,id){
 const expense=kind==='expenses',list=db[kind]??=[],old=list.find(x=>x.id===id),item=old||{id:uid(),day:today()};
 const fields=expense?select('Category','category',categories,item.category)+field('Store or vendor','vendor',item.vendor)+field('Amount paid ($)','amount',item.amount,'number','required min=".01" step=".01"')+chooseVisit(item.visit)+
 '<p class="sub">Record supplies here when purchased. Log the amount used on a visit under Products for client profitability.</p>'+photoField('Receipt photo','photo',item.photo):
 field('Route or destination','route',item.route)+field('Business purpose','purpose',item.purpose)+field('Miles driven','miles',item.miles,'number','required min=".01" step=".01"');
 openForm(expense?'Business expense':'Mileage log',field('Date','day',item.day,'date')+fields+area('Notes','notes',item.notes)+(old?button('Delete entry','removeEntry',kind+':'+id,'danger'):''),'Save entry',async d=>{
 const next={id:item.id,day:d.day,notes:d.notes};
 try{
 if(expense)Object.assign(next,{vendor:d.vendor,category:d.category,amount:d.amount,visit:d.related,photo:await photo(d,'photo',item.photo)});
 else Object.assign(next,{route:d.route,purpose:d.purpose,miles:d.miles});
 }catch{return $('[role=alert]').textContent='Could not read this image. Try a JPEG or PNG.'}
 if(old)Object.assign(old,next);else list.push(next);
 periodDate=d.day;finish();
 });
}
function exportFinance(){
 const f=financials();
 const rows=[['Type','Date','Reference','Client / vendor / route','Category / method / purpose','Amount USD','Miles','Hours','Notes','Visit ID']];
 for(const p of f.payments)rows.push(['Payment',p.day,p.number,p.name,p.method,Number(p.amount),'','','',p.visit]);
 for(const e of f.expenses)rows.push(['Expense',e.day,e.id,e.vendor,e.category,-Number(e.amount),'','',e.notes,e.visit]);
 for(const t of f.trips)rows.push(['Mileage',t.day,t.id,t.route,t.purpose,'',Number(t.miles),'',t.notes,'']);
 for(const j of f.jobs)rows.push(['Hours',j.day,'',j.name,'','','',Number((j.minutes/60).toFixed(3)),'',j.id]);
 const cell=x=>{let s=String(x??'');if(typeof x==='string'&&/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 download('Glass-Slipper-'+f.start+'-to-'+f.end+'.csv','\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
async function reportPDF(){
 const f=financials(),doc=await PDFLib.PDFDocument.create(),p=doc.addPage([612,792]);
 const font=await doc.embedFont('Helvetica'),bold=await doc.embedFont('Helvetica-Bold'),ink=PDFLib.rgb(.06,.17,.34);
 const mark=await doc.embedJpg(logo);p.drawImage(mark,{x:470,y:679,width:88,height:81});
 const line=(s,y,size=12,face=font,x=48)=>p.drawText(s,{x,y,size,font:face,color:ink});
 line('Glass Slipper Clean',725,23,bold);line('Cash income & expenses   /   '+f.title,694,16);
 let y=640;
 for(const [k,v] of [['Payments received',dollars(f.collected)],...f.breakdown.map(([c,n])=>[c,dollars(n)]),['Total expenses',dollars(f.spent)],['Net cash before owner pay and taxes',dollars(f.net)],['Business miles',f.miles.toFixed(2)],['Completed visit hours',(f.minutes/60).toFixed(2)],['Net cash per visit hour',hourly(f)]]){
 line(k,y,12,k.startsWith('Net cash before')?bold:font);line(v,y,12,bold,560-bold.widthOfTextAtSize(v,12));y-=34;
 }
 line('Cash basis • Includes logged purchases and payments by transaction date.',144,10);
 line('Hours use booked duration when actual time is missing. Mileage is shown separately.',126,10);
 line('Product usage is excluded here because supply purchases are recorded as expenses.',108,10);
 download('Glass-Slipper-'+f.start+'-to-'+f.end+'.pdf',await doc.save(),'application/pdf');
}
function settings(){
 const method=db.paymentSettings||{};
 openForm('Invoice payment details',field('Venmo username (optional)','venmo',method.venmo,'text','pattern="@?[A-Za-z0-9_-]{1,64}"')+field('Zelle email, tag or phone (optional)','zelle',method.zelle,'text','maxlength="80"')+'<p class="space">Confirm the recipient before sharing. These details appear on new invoices. Zelle payments use the recipient shown in the client’s bank app.</p>','Save settings',d=>{db.paymentSettings={venmo:d.venmo.trim().replace(/^@/,''),zelle:d.zelle.trim()};finish()});
}
function visitDetails(v){
 openForm('Time & photos',field('Actual minutes worked','actual',v.actual,'number','min="1" max="1440"')+photoField('Before photo','before',v.before)+photoField('After photo','after',v.after)+'<p class="sub">Private to this visit. Photos are compressed and included in backups.</p>','Save details',async d=>{
 try{
 const before=await photo(d,'before',v.before),after=await photo(d,'after',v.after);
 Object.assign(v,{before,after,actual:d.actual});finish();showVisit(v.id)
 }catch{$('[role=alert]').textContent='Could not read this image. Try JPEG or PNG.'}
 });
}
function estimate(v){
 const prior=v.quote;
 const items=[{label:v.service,price:Number(v.amount)},...(v.extras||[])];
 if(items.some(x=>x.price===''))return alert('Set each add-on price in Edit visit first. Enter 0 for included work.');
 const draft={estimate:true,number:'EST-'+v.id.slice(0,8).toUpperCase(),name:client(v.client).name,day:v.day,issued:today(),scope:v.scope,items,payments:[],instructions:'Please confirm the listed work and price before service.'};
 const quote=prior||draft;
 openForm('Service estimate',billHTML(quote)+'<div class="tools">'+primary('Share estimate PDF','estimateShare',v.id)+button('Download estimate PDF','estimatePDF',v.id)+(prior?button('Refresh from visit','refreshEstimate',v.id):'')+'</div>'+field('Approved by','approvedBy',quote.approvedBy)+field('Approval date','approvalDay',quote.approvalDay||today(),'date')+area('How approval was received','approvalNote',quote.approvalNote,'required')+'<p class="sub">On iPhone or iPad, Share estimate PDF opens the system share sheet so you can send the itemized quote in Messages or Mail. Record approval after the client replies.</p>','Record approval',d=>{
 v.quote={...quote,...d};finish();showVisit(v.id)
 });
 const persistQuote=()=>{v.quote=quote;save()};
 form.querySelector('[data-action=estimatePDF]').onclick=async()=>{
  const file=await makePDF(quote);persistQuote();download(file.name,file,file.type);
 };
 form.querySelector('[data-action=estimateShare]').onclick=async()=>{
  try{
   const file=await makePDF(quote);persistQuote();
   if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'Cleaning estimate '+quote.number,text:'Itemized cleaning estimate for '+quote.name+'.'});return}
   download(file.name,file,file.type);
   alert('The estimate PDF was downloaded. Attach it to a message or email to send it to the prospective client.');
  }catch(error){if(error.name!=='AbortError')alert('Could not prepare the share sheet. Download the estimate PDF and attach it to a message or email.');}
 };
}
function financeAction(action,id){
 const v=visit(id);
 switch(action){
 case 'period':period=id;break;
 case 'current':periodDate=today();break;
 case 'periodMove':{const f=periodInfo(),d=date(f.start);periodDate=iso(new Date(d.getFullYear(),d.getMonth()+Number(id)*f.span,1));break}
 case 'expense':entry('expenses',id);return true;
 case 'trip':entry('trips',id);return true;
 case 'removeEntry':{
 const [kind,record]=id.split(':');
 if(confirm('Delete this record and its attached photo?')){db[kind]=db[kind].filter(x=>x.id!==record);finish()}return true;
 }
 case 'csv':exportFinance();return true;
 case 'report':reportPDF().catch(()=>alert('Report unavailable. Reload when online.'));return true;
 case 'settings':settings();return true;
 case 'visitDetails':visitDetails(v);return true;
 case 'estimate':estimate(v);return true;
 case 'refreshEstimate':if(confirm('Replace this quote and clear any prior approval?')){delete v.quote;save();estimate(v)}return true;
 default:return false;
 }
 render();return true;
}
function paymentHTML(b){
 const m=b.payment||{};
 return (m.venmo?'<a class="btn" rel="noopener" target="_blank" href="https://venmo.com/'+encodeURIComponent(m.venmo)+'">Venmo @'+esc(m.venmo)+'</a>':'')+(m.zelle?'<p>Zelle · '+esc(m.zelle)+'</p>':'');
}
