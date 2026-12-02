// A small front-end prototype. All records are stored in this browser only.
const $ = id => document.getElementById(id);
const slots = ['10:00', '12:00', '14:00'];
const languages = ['English', 'Bahasa Melayu', 'Tamil', 'Mandarin'];
const categories = [
  ['Malaysian adult', 'Dewasa Malaysia', 2], ['Malaysian child', 'Kanak-kanak Malaysia', 1],
  ['Non-Malaysian adult', 'Dewasa bukan Malaysia', 5], ['Non-Malaysian child', 'Kanak-kanak bukan Malaysia', 2],
  ['Senior citizen', 'Warga emas', 1], ['Student', 'Pelajar', 1], ['School group', 'Kumpulan sekolah', 1]
];
function dateToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function freshData() {
  return { accounts: [], bookings: [], closures: [], capacities: {}, nextBooking: 1001, nextTicket: 1,
    guides: [{id:1,name:'Aisha',languages:['English','Bahasa Melayu'],blocked:[]},
      {id:2,name:'Kumar',languages:['English','Tamil'],blocked:[]},
      {id:3,name:'Mei',languages:['English','Mandarin'],blocked:[]}] };
}
let data;
try { data = JSON.parse(localStorage.getItem('mnDemoV1')) || freshData(); } catch { data = freshData(); }
let role = 'visitor', page = 'home', account = null, lookupId = '', staffSignedIn = false;
const ms = false; // The website interface is English only.
data.audit ||= [];
const demoStaff={staff:'COUNTER01',guide:'GUIDE01',manager:'MANAGER01'};
function audit(action, ref='') { data.audit.unshift({time:new Date().toLocaleString(),actor:role==='visitor'?(account?.email||'Guest'):demoStaff[role],action,ref}); data.audit=data.audit.slice(0,100); }
function save() { try { localStorage.setItem('mnDemoV1', JSON.stringify(data)); } catch { /* still works until page is closed */ } }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function money(n) { return 'RM ' + Number(n).toFixed(2); }
function say(en, bm) { return ms && bm ? bm : en; }
function notify(text, error=false) { $('message').textContent=text; $('message').hidden=false; $('message').classList.toggle('error',error); window.scrollTo(0,0); }
function formData(form) { return Object.fromEntries(new FormData(form)); }
function table(headers, rows) {
  if (!rows.length) return `<p class="muted">${say('No records yet.','Tiada rekod.')}</p>`;
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const menus = {
  visitor: [['home','Home','Utama'],['booking','Book tickets','Tempah tiket'],['bookings','My bookings','Tempahan saya'],['account','Account','Akaun']],
  staff: [['booking','Counter booking'],['bookings','Manage bookings'],['checkin','Entry check-in'],['staff-closure','Record closure']],
  guide: [['guide','Tour schedule']], manager: [['manager','Management'],['bookings','View bookings']]
};
function showPage(id) {
  if(role!=='visitor'&&!staffSignedIn) id='staff-login';
  else if (!menus[role].some(m=>m[0]===id)) id=menus[role][0][0];
  $('refund-form').hidden=true; $('reschedule-form').hidden=true;
  page=id; document.body.dataset.role=role; $('message').hidden=true;
  document.querySelectorAll('.page').forEach(s=>s.hidden=s.id!==id);
  $('nav').innerHTML=(id==='staff-login'?[]:menus[role]).map(m=>`<button class="${id===m[0]?'active':''}" onclick="showPage('${m[0]}')">${say(m[1],m[2])}</button>`).join('');
  render(); window.scrollTo(0,0);
}
function render() {
  if(page==='staff-login') $('staff-credentials').textContent='Staff ID: '+demoStaff[role]+' | Password: demo123';
  if(page==='home') renderHome();
  if(page==='account') renderAccount();
  if(page==='booking') updateBooking();
  if(page==='bookings') renderBookings();
  if(page==='checkin') renderCheckin();
  if(page==='guide') renderGuide();
  if(page==='staff-closure') $('staff-closures').innerHTML=data.closures.map(closureNotice).join('')||'<p>No closures recorded.</p>';
  if(page==='manager') renderManager();
}
$('role').onchange = () => {
  role=$('role').value; staffSignedIn=false; $('staff-login-error').hidden=true; $('staff-login-form').reset(); $('booking-form').reset(); $('reschedule-form').hidden=true;
  lookupId=''; $('visit-date').value=dateToday();
  showPage(menus[role][0][0]);
};
$('staff-login-form').onsubmit=e=>{e.preventDefault();const f=formData(e.target);if(f.id.trim().toUpperCase()!==demoStaff[role]||f.password!=='demo123'){ $('staff-login-error').textContent='Incorrect demo staff ID or password.'; $('staff-login-error').hidden=false;return; } staffSignedIn=true;audit('Staff sign in');save();showPage(menus[role][0][0]);notify('Signed in as '+demoStaff[role]);};
function renderHome() {
  $('prices').innerHTML=table([say('Category','Kategori'),say('Price','Harga')], categories.map(c=>[ms?c[1]:c[0],money(c[2])]));
  const active=data.closures.filter(c=>c.date>=dateToday());
  $('public-closures').innerHTML=active.length?active.map(closureNotice).join(''):`<p>${say('No upcoming closure notices.','Tiada notis penutupan akan datang.')}</p>`;
}
function renderAccount() {
  $('account-summary').innerHTML=account?`<p>${say('Signed in as','Log masuk sebagai')} <strong>${esc(account.name)}</strong> (${esc(account.email)})</p><button class="secondary" onclick="signOut()">${say('Sign out','Log keluar')}</button>`:`<p>${say('Register, sign in or book as a guest.','Daftar, log masuk atau tempah sebagai tetamu.')}</p>`;
}
function demoHash(s){let h=0;for(const ch of s)h=(Math.imul(31,h)+ch.charCodeAt(0))|0;return String(h);}
function signOut() { account=null; lookupId=''; $('booking-form').reset(); renderAccount(); notify('Signed out.'); }
$('register-form').onsubmit=e=>{
  e.preventDefault(); const f=formData(e.target);
  if(data.accounts.some(a=>a.email===f.email.toLowerCase())) return notify('This demo email is already registered.',true);
  // No password or identity number is saved: this is not real authentication.
  account={name:f.name.trim(),email:f.email.toLowerCase(),phone:f.phone,passwordCheck:demoHash(f.password)};
  data.accounts.push(account); audit('Account registered'); save(); e.target.reset(); renderAccount(); notify('Demo account created.');
};
$('login-form').onsubmit=e=>{
  e.preventDefault(); const f=formData(e.target); account=data.accounts.find(a=>a.email===f.email.toLowerCase()&&a.passwordCheck===demoHash(f.password))||null;
  if(!account) return notify('Incorrect email or demo password. Register a new sample account if needed.',true);
  audit('Visitor sign in');save();e.target.reset(); renderAccount(); notify('Signed in to the demo account.');
};
function activeBooking(b) { return ['Pending','Confirmed','Refund requested'].includes(b.status); }
function capacity(date,slot) { return data.capacities[date+' '+slot] ?? 30; }
function usedCapacity(date,slot,ignore='') { return data.bookings.filter(b=>b.id!==ignore&&activeBooking(b)&&b.date===date&&b.slot===slot).reduce((sum,b)=>sum+b.quantity,0); }
function closed(date,slot) { return data.closures.some(c=>c.date===date&&(c.slot==='All'||c.slot===slot)); }
function freeSeats(date,slot,ignore='') { const dayLimit=data.capacities[date+' All day']??Infinity; const dayUsed=slots.reduce((n,s)=>n+usedCapacity(date,s,ignore),0);return Math.max(0,Math.min(capacity(date,slot)-usedCapacity(date,slot,ignore),dayLimit-dayUsed)); }
function findGuide(date,slot,language,ignore='') {
  return data.guides.find(g=>g.languages.includes(language)&&!g.blocked.includes(date+' '+slot)&&!data.bookings.some(b=>b.id!==ignore&&activeBooking(b)&&b.date===date&&b.slot===slot&&b.guideId===g.id));
}
function slotOptions() {
  const date=$('visit-date').value; const old=$('visit-slot').value;
  $('visit-slot').innerHTML=slots.map(s=>`<option value="${s}" ${closed(date,s)||freeSeats(date,s)===0?'disabled':''}>${s} — ${closed(date,s)?say('Closed','Ditutup'):freeSeats(date,s)+' '+say('available','tersedia')}</option>`).join('');
  if(slots.includes(old)&&!closed(date,old)&&freeSeats(date,old)>0) $('visit-slot').value=old;
}
function updateBooking() {
  const f=$('booking-form'); const staff=role==='staff';
  $('booking-heading').textContent=staff?'Counter / telephone booking':say('Book tickets','Tempah tiket');
  $('booking-intro').textContent=staff?'Use the same availability records as the online portal.':say('Select a visit slot and your ticket categories.','Pilih slot lawatan dan kategori tiket.');
  $('channel-row').hidden=!staff;
  if(account&&!staff) { if(!f.elements.name.value) f.elements.name.value=account.name; if(!f.elements.email.value) f.elements.email.value=account.email; if(!f.elements.phone.value) f.elements.phone.value=account.phone; }
  if(!$('visit-date').value) $('visit-date').value=dateToday();
  const oldQuantities=Array.from(document.querySelectorAll('.qty')).map(e=>e.value);
  $('ticket-choices').innerHTML=categories.map((c,i)=>`<tr><td>${ms?c[1]:c[0]}</td><td>${c[2].toFixed(2)}</td><td><input class="qty" type="number" aria-label="${esc(c[0])} quantity" min="0" max="200" step="1" value="${oldQuantities[i]??0}"></td></tr>`).join('');
  const oldMethod=$('payment-method').value;
  $('payment-method').innerHTML=(staff?['Cash','Card','FPX','E-wallet','Pay later (telephone)']:['FPX','Credit / debit card','E-wallet']).map(m=>`<option>${m}</option>`).join('');
  if(Array.from($('payment-method').options).some(o=>o.value===oldMethod)) $('payment-method').value=oldMethod;
  slotOptions(); calculate();
}
// Group ticket quantities come from the two headcount fields, not the ticket table.
function getItems() {
  const f=$('booking-form');
  if(f.elements.visitType.value==='Group') {
    return [[6, f.elements.students.value], [0, f.elements.teachers.value]]
      .map(([i,n])=>({category:categories[i][0],price:categories[i][2],quantity:Number(n)||0}))
      .filter(i=>i.quantity>0);
  }
  return Array.from(document.querySelectorAll('.qty')).map((q,i)=>({category:categories[i][0],price:categories[i][2],quantity:Number(q.value)||0})).filter(i=>i.quantity>0);
}
let groupMode = false;
function updateGroupTickets() {
  const f=$('booking-form'), group=f.elements.visitType.value==='Group';
  $('ticket-heading').textContent=group?'Group ticket summary':'Select tickets';
  $('group-ticket-note').hidden=!group;
  document.querySelectorAll('.qty').forEach((input,i)=>{
    input.closest('tr').hidden=group&&i!==0&&i!==6;
    input.disabled=group;
    if(group) input.value=i===6?f.elements.students.value:i===0?f.elements.teachers.value:0;
    else if(groupMode) input.value=0;
  });
  groupMode=group;
}
function quote() {
  const f=$('booking-form'), items=getItems(); const quantity=items.reduce((s,i)=>s+i.quantity,0);
  const subtotal=items.reduce((s,i)=>s+i.quantity*i.price,0), promo=f.elements.promo.value.trim().toUpperCase();
  const tourFee=f.elements.tour.value==='yes'?10:0;
  const discount=promo==='DEMO10' ? 0.10 : 0;
  return {items,quantity,total:Math.round((subtotal+tourFee)*(1-discount)*100)/100,promo,validPromo:!promo||discount>0};
}
function calculate() {
  const f=$('booking-form'), date=f.elements.date.value, slot=f.elements.slot.value;
  updateGroupTickets();
  const q=quote();
  $('group-fields').hidden=f.elements.visitType.value!=='Group'; f.elements.groupName.required=!$('group-fields').hidden; for(const el of $('group-fields').querySelectorAll('input'))el.disabled=$('group-fields').hidden;
  $('tour-language').hidden=f.elements.tour.value!=='yes';
  $('total').textContent=q.quantity ? money(q.total) : '—';
  $('availability').textContent=slot?`${freeSeats(date,slot)} ${say('places available','tempat tersedia')} · ${q.quantity} ${say('tickets selected','tiket dipilih')}`:say('No available slot.','Tiada slot tersedia.');
  const g=findGuide(date,slot,f.elements.tourLanguage.value);
  $('tour-availability').textContent=f.elements.tour.value==='yes'?(q.quantity>20?'Guided tours allow up to 20 visitors per booking.':g?say('Guide available. Demo tour fee: RM 10 per booking.','Pemandu tersedia. Caj demo: RM 10 setiap tempahan.'):say('No guide available for this language and slot.','Tiada pemandu tersedia.')):'';
}
$('booking-form').addEventListener('input',e=>{if(e.target.id==='visit-date')slotOptions();calculate();});
$('booking-form').addEventListener('change',calculate);
function newTicketCode(b) {
  let code;
  do {
    const bytes = crypto.getRandomValues(new Uint8Array(6));
    code = 'MN-' + Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  } while (data.bookings.some(record => record.tickets.some(t => t.code === code)) ||
           b.tickets.some(t => t.code === code));
  return code;
}
function issueTickets(b) {
  if(b.tickets.length) return; // do not issue a ticket twice
  b.payment='Successful'; b.status='Confirmed'; b.paidAt=dateToday();
  for(const item of b.items) for(let i=0;i<item.quantity;i++) {
    b.tickets.push({code:newTicketCode(b),category:item.category,status:'Unused',checkInDate:'',checkInTime:''});
  }
}
// Show booking errors in the page, even when browser pop-ups are unavailable.
function bookingError(message) {
  $('booking-error').textContent=message;
  $('booking-error').hidden=false;
}
$('booking-form').addEventListener('invalid', e=>{
  const field=e.target;
  bookingError('Please check '+(field.getAttribute('aria-label')||field.name||'the form')+': '+field.validationMessage);
}, true);
$('booking-form').addEventListener('input', ()=>{$('booking-error').hidden=true;});
$('booking-form').onsubmit=e=>{
  e.preventDefault(); $('booking-error').hidden=true;
  const f=formData(e.target), q=quote();
  if(f.date<dateToday()||!slots.includes(f.slot)) return bookingError('Select an available visit date and time.');
  if(!q.quantity||q.items.some(i=>!Number.isInteger(i.quantity)||i.quantity<1)) return bookingError('Select at least one valid ticket quantity.');
  if(!q.validPromo) return bookingError('Invalid promotion code. Use DEMO10.');
  if(q.total<=0) return bookingError('The booking total must be greater than zero.');
  if(closed(f.date,f.slot)||q.quantity>freeSeats(f.date,f.slot)) return bookingError('Not enough available places in this slot.');
  if(f.visitType==='Group'&&[f.students,f.teachers].some(n=>!Number.isInteger(Number(n))||Number(n)<0||Number(n)>200)) return bookingError('Enter valid student and teacher counts.');
  const guide=f.tour==='yes'?findGuide(f.date,f.slot,f.tourLanguage):null;
  if(f.tour==='yes'&&(!guide||q.quantity>20)) return bookingError('No suitable guide, or group exceeds the demo tour limit of 20.');
  const channel=role==='staff'?f.channel:'Online';
  const payLater=role==='staff'&&f.method==='Pay later (telephone)';
  if(payLater&&channel!=='Telephone') return bookingError('Pay later is only available for telephone bookings.');
  // Clicking Confirm booking is the confirmation for the simulated payment.
  const b={id:'B'+data.nextBooking++,name:f.name,email:f.email.trim().toLowerCase(),phone:f.phone,channel,
    date:f.date,slot:f.slot,groupName:f.visitType==='Group'?f.groupName:'',students:Number(f.students)||0,teachers:Number(f.teachers)||0,
    items:q.items,quantity:q.quantity,total:q.total,promo:q.promo,method:f.method,
    guideId:guide?.id||null,language:guide?f.tourLanguage:'',status:'Pending',payment:'Pending',tickets:[],created:dateToday()};
  if(!payLater) issueTickets(b);
  data.bookings.push(b); audit('Booking '+b.status,b.id); save(); lookupId=b.id; e.target.reset(); document.querySelectorAll('.qty').forEach(i=>i.value=0); showPage('bookings'); notify('Booking '+b.id+' '+(payLater?'reserved. Payment pending.':'confirmed. E-tickets issued.'));
};
function closureNotice(c) { return `<p class="notice"><strong>${esc(c.area)}</strong> — ${esc(c.date)} (${esc(c.slot)}). ${esc(c.reason)}</p>`; }
function guideName(id) { return data.guides.find(g=>g.id===id)?.name||'Not assigned'; }
function renderBookings() {
  $('bookings-heading').textContent=role==='visitor'?say('My bookings','Tempahan saya'):role==='staff'?'Manage bookings':'All bookings';
  $('lookup-form').hidden=role!=='visitor';
  const visible=data.bookings.filter(b=>role!=='visitor'||b.id===lookupId||(account&&b.email===account.email));
  $('booking-list').innerHTML=visible.length?visible.slice().reverse().map(b=>{
    const notices=data.closures.filter(c=>c.date===b.date&&(c.slot==='All'||c.slot===b.slot));
    const unused=b.tickets.every(t=>t.status==='Unused');
    const changeable=activeBooking(b)&&b.status!=='Refund requested'&&unused&&b.date>=dateToday();
    return `<article class="panel"><div class="section-heading"><h2>${esc(b.id)} — ${esc(b.name)}</h2><span class="status">${esc(b.status)}</span></div>
      <p>${esc(b.date)} · ${esc(b.slot)} · ${esc(b.channel)} · ${b.quantity} ticket(s)</p><p>${b.items.map(i=>esc(i.category)+' × '+i.quantity).join(', ')}</p>
      ${b.groupName?`<p>Group: ${esc(b.groupName)} (${b.students} students, ${b.teachers} teachers)</p>`:''}
      ${b.guideId?`<p>Guided tour: ${esc(guideName(b.guideId))} — ${esc(b.language)}</p>`:''}
      <p><strong>${money(b.total)}</strong> · Payment: ${esc(b.payment)}</p>
      ${notices.map(closureNotice).join('')}${(b.notifications||[]).map(n=>`<p class="notice">${esc(n)}</p>`).join('')}${b.status==='Refund requested'?'<p class="notice">Refund awaiting manager approval.</p>':''}${b.refundOutcome?`<p class="notice">${esc(b.refundOutcome)}</p>`:''}
      ${b.tickets.map(t=>`<div class="ticket"><div><strong>${esc(t.code)}</strong><p>${esc(t.category)} · ${esc(t.status)}</p><small>${esc(b.date)} ${esc(b.slot)} · ${esc(b.id)}</small></div>${qrImage(t.code)}</div>`).join('')}
      <div class="actions">${changeable?`<button class="secondary" onclick="openReschedule('${b.id}')">${say('Reschedule','Tukar tarikh')}</button>`:''}
      ${changeable&&b.payment==='Successful'&&b.total>0?`<button class="secondary" onclick="requestRefund('${b.id}')">${say('Request refund','Mohon bayaran balik')}</button>`:''}
      ${changeable&&b.status==='Pending'?`<button class="secondary" onclick="cancelBooking('${b.id}')">Cancel reservation</button>`:''}
      ${role==='staff'&&b.status==='Pending'?`<button onclick="collectPayment('${b.id}')">Collect payment</button>`:''}
      ${b.tickets.length?`<button class="secondary" onclick="downloadTicket('${b.id}')">Download e-ticket</button>`:''}</div></article>`;
  }).join(''):`<article class="panel"><p>${say('No bookings to display. Sign in or enter your booking reference and email.','Tiada tempahan. Log masuk atau masukkan rujukan dan e-mel.')}</p></article>`;
}
// Generate a real QR image from each ticket's own reference, offline.
function qrDataURL(code) {
  const qr = new QRCodeEncoder(-1, 1); // Auto size, error correction L
  qr.addData(code);
  qr.make();
  const size = qr.getModuleCount(), scale = 8, margin = 4;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = (size + margin * 2) * scale;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.isDark(row, col)) ctx.fillRect((col + margin) * scale, (row + margin) * scale, scale, scale);
    }
  }
  return canvas.toDataURL('image/png');
}
function qrImage(code) {
  return `<img alt="QR code ${esc(code)}" src="${qrDataURL(code)}">`;
}
$('lookup-form').onsubmit=e=>{e.preventDefault();const f=formData(e.target); const b=data.bookings.find(b=>b.id===f.ref.trim().toUpperCase()&&b.email===f.email.trim().toLowerCase());lookupId=b?.id||'';renderBookings();if(!b)notify('Booking reference or email not found.',true);};
function openReschedule(id) { const b=data.bookings.find(b=>b.id===id); const form=$('reschedule-form'); form.elements.id.value=id; form.elements.date.value=b.date; form.elements.slot.value=b.slot; $('reschedule-tour').hidden=!b.guideId; form.elements.language.value=b.language||'English'; form.hidden=false;form.scrollIntoView({behavior:'smooth'}); }
$('reschedule-form').onsubmit=e=>{
  e.preventDefault();const f=formData(e.target), b=data.bookings.find(b=>b.id===f.id);
  if(!b||!['Pending','Confirmed'].includes(b.status)||b.tickets.some(t=>t.status!=='Unused'))return notify('This booking cannot be rescheduled.',true);
  if(f.date<dateToday()||closed(f.date,f.slot)||freeSeats(f.date,f.slot,b.id)<b.quantity)return notify('New slot unavailable.',true);
  if(b.guideId){const g=findGuide(f.date,f.slot,f.language,b.id);if(!g)return notify('No suitable guide in the new slot.',true);b.guideId=g.id;b.language=f.language;}
  b.date=f.date;b.slot=f.slot;audit('Booking rescheduled',b.id);save();e.target.hidden=true;renderBookings();notify('Booking rescheduled.');
};
function collectPayment(id) {
  const b=data.bookings.find(b=>b.id===id); if(role!=='staff'||!b||b.status!=='Pending')return notify('No pending payment.',true);
  if(closed(b.date,b.slot))return notify('Reschedule the affected booking first.',true);
  b.method='Cash';issueTickets(b);audit('Counter payment',id);save();renderBookings();notify('Payment confirmed. E-tickets issued.');
}
function cancelBooking(id){const b=data.bookings.find(b=>b.id===id);if(!b||b.status!=='Pending')return notify('Only unpaid reservations can be cancelled.',true);b.status='Cancelled';audit('Reservation cancelled',id);save();renderBookings();notify('Reservation cancelled. Capacity released.');}
function requestRefund(id){
  const b=data.bookings.find(b=>b.id===id);
  if(!b||b.status!=='Confirmed'||b.tickets.some(t=>t.status!=='Unused')||b.total<=0)return notify('This booking is not eligible for refund.',true);
  const form=$('refund-form');form.reset();form.elements.id.value=id;$('refund-summary').textContent=id+' — Refund amount: '+money(b.total);$('refund-error').hidden=true;form.hidden=false;form.scrollIntoView();form.elements.reason.focus();
}
$('refund-form').addEventListener('invalid',()=>{$('refund-error').textContent='Enter a refund reason.';$('refund-error').hidden=false;},true);
$('refund-form').onsubmit=e=>{
  e.preventDefault();const f=formData(e.target), b=data.bookings.find(b=>b.id===f.id);
  if(!b||b.status!=='Confirmed'||b.payment!=='Successful'||b.tickets.some(t=>t.status!=='Unused')||b.total<=0||!f.reason.trim()){$('refund-error').textContent='Enter a reason for an eligible unused paid booking.';$('refund-error').hidden=false;return;}
  b.status='Refund requested';b.refundReason=f.reason.trim();b.refundOutcome='Refund request submitted.';audit('Refund requested',b.id);save();e.target.hidden=true;renderBookings();notify('Refund request sent to the manager.');
};
async function downloadTicket(id){
  const b=data.bookings.find(b=>b.id===id);if(!b)return;
  const rows=[];
  for (const t of b.tickets) {
    rows.push('<div><p>'+esc(t.code)+' — '+esc(t.category)+' — '+esc(t.status)+'</p><img width="160" alt="QR code '+esc(t.code)+'" src="'+qrDataURL(t.code)+'"></div>');
  }
  const content='<html><meta charset="UTF-8"><title>'+esc(id)+'</title><h1>Muzium Negara — Demo E-ticket</h1><p>'+esc(id)+' | '+esc(b.date)+' '+esc(b.slot)+'</p>'+rows.join('')+'<p>Show the ticket reference at the demo check-in desk. Coursework only.</p></html>';downloadFile(id+'-ticket.html',content,'text/html');notify('E-ticket file prepared.');
}
function downloadFile(name,content,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function renderCheckin() {
  const today=dateToday(); $('attendance-count').textContent=data.bookings.flatMap(b=>b.tickets).filter(t=>t.checkInDate===today).length;
  $('arrivals').innerHTML=table(['Group','Slot','Remaining'],data.bookings.filter(b=>b.groupName&&b.date===today&&activeBooking(b)&&b.quantity>b.tickets.filter(t=>t.status==='Used').length).map(b=>[b.groupName,b.slot,b.quantity-b.tickets.filter(t=>t.status==='Used').length]));
}
$('scan-form').onsubmit=e=>{
  e.preventDefault();const code=formData(e.target).code.trim().toUpperCase();const b=data.bookings.find(b=>b.tickets.some(t=>t.code===code));const t=b?.tickets.find(t=>t.code===code);
  let result='';let ok=false;
  if(!t)result='Invalid QR code.';else if(t.status==='Used')result='Ticket already used.';else if(t.status!=='Unused'||b.status!=='Confirmed'||b.payment!=='Successful')result='Ticket is not valid for admission.';
  else if(b.date!==dateToday())result='Wrong visit date.';else if(closed(b.date,b.slot))result='Affected slot is closed. Please reschedule.';
  else { // Demo check-in uses a selected time slot rather than the computer clock.
    if($('scan-slot').value!==b.slot)result='Wrong visit time slot.';
    else{t.status='Used';t.checkInDate=dateToday();t.checkInTime=new Date().toLocaleTimeString();t.validatedBy='COUNTER01';audit('Ticket checked in',t.code);save();ok=true;result='Valid ticket. Entry recorded.';}
  }
  $('scan-result').hidden=false;$('scan-result').textContent=result;$('scan-result').classList.toggle('error',!ok);renderCheckin();
};
function selectedGuide(){return data.guides.find(g=>g.id===Number($('guide-select').value))||data.guides[0];}
function renderGuide(){const current=selectedGuide().id;$('guide-select').innerHTML=data.guides.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('');$('guide-select').value=current;const g=selectedGuide();$('guide-schedule').innerHTML=table(['Booking','Date','Slot','Group','Language'],data.bookings.filter(b=>b.guideId===g.id&&activeBooking(b)).map(b=>[b.id,b.date,b.slot,b.groupName||b.name,b.language]));$('guide-languages').innerHTML=languages.map(l=>`<label>${esc(l)}<select name="${esc(l)}"><option value="yes" ${g.languages.includes(l)?'selected':''}>Yes</option><option value="no" ${!g.languages.includes(l)?'selected':''}>No</option></select></label>`).join('');$('blocked-times').innerHTML=g.blocked.map((time,i)=>`<p>${esc(time)} <button type="button" class="secondary" onclick="unblock(${i})">Remove</button></p>`).join('');}
$('guide-select').onchange=renderGuide;
$('guide-form').onsubmit=e=>{e.preventDefault();const g=selectedGuide(),list=languages.filter(l=>e.target.elements[l].value==='yes');if(!list.length)return notify('Select at least one language.',true);if(data.bookings.some(b=>b.guideId===g.id&&activeBooking(b)&&b.date>=dateToday()&&!list.includes(b.language)))return notify('Cannot remove a language required by an assigned tour.',true);g.languages=list;audit('Guide languages updated',g.name);save();renderGuide();notify('Guide languages updated.');};
$('unavailable-form').onsubmit=e=>{e.preventDefault();const g=selectedGuide(),f=formData(e.target),key=f.date+' '+f.slot;if(data.bookings.some(b=>activeBooking(b)&&b.guideId===g.id&&b.date===f.date&&b.slot===f.slot))return notify('A tour is already assigned to this slot.',true);if(!g.blocked.includes(key))g.blocked.push(key);audit('Guide availability updated',g.name);save();renderGuide();notify('Guide availability updated.');};
function unblock(index){selectedGuide().blocked.splice(index,1);audit('Guide availability restored',selectedGuide().name);save();renderGuide();notify('Time slot unblocked.');}
function reportBookings(){const period=$('report-period').value, today=dateToday();const d=new Date();d.setDate(d.getDate()-6);const week=d.toISOString().slice(0,10);return data.bookings.filter(b=>period==='all'||(period==='day'?b.created===today:period==='week'?b.created>=week:b.created.slice(0,7)===today.slice(0,7)));}
function reportRows(bs){return categories.map(c=>[c[0],bs.flatMap(b=>b.tickets).filter(t=>t.category===c[0]&&['Unused','Used'].includes(t.status)).length,bs.flatMap(b=>b.tickets).filter(t=>t.category===c[0]&&t.status==='Used').length]);}
function reportSections(){const bs=reportBookings(),paid=bs.filter(b=>b.payment==='Successful');return [
  ['Ticket category summary',['Category','Valid tickets sold','Check-ins'],reportRows(bs)],
  ['Sales by booking channel',['Channel','Bookings','Revenue (RM)'],['Online','Walk-in','Telephone'].map(c=>[c,paid.filter(b=>b.channel===c).length,paid.filter(b=>b.channel===c).reduce((s,b)=>s+b.total,0).toFixed(2)])],
  ['Visit periods and guide utilisation',['Time slot','Reserved visitors','Guided tours'],slots.map(s=>[s,bs.filter(b=>activeBooking(b)&&b.slot===s).reduce((n,b)=>n+b.quantity,0),bs.filter(b=>activeBooking(b)&&b.slot===s&&b.guideId).length])],
  ['Requested tour languages',['Language','Tours'],languages.map(l=>[l,bs.filter(b=>b.language===l&&activeBooking(b)).length])],
  ['Booking outcomes',['Status','Count'],['Pending','Confirmed','Cancelled','Refund requested','Refunded'].map(s=>[s,bs.filter(b=>b.status===s).length])]];}
function renderManager(){const bs=reportBookings(),paid=bs.filter(b=>b.payment==='Successful'),revenue=paid.reduce((s,b)=>s+b.total,0),used=bs.flatMap(b=>b.tickets).filter(t=>t.status==='Used').length;
  $('manager-stats').innerHTML=[['Net ticket revenue',money(revenue)],['Bookings',bs.length],['Successful check-ins',used]].map(r=>`<article class="panel">${r[0]}<strong>${r[1]}</strong></article>`).join('');
  $('manager-closures').innerHTML=data.closures.length?data.closures.map((c,i)=>closureNotice(c)+`<button class="secondary" onclick="removeClosure(${i})">Remove closure</button>`).join(''):'<p>No closures recorded.</p>';
  $('refunds').innerHTML=data.bookings.filter(b=>b.status==='Refund requested').map(b=>`<p><strong>${esc(b.id)}</strong> · ${money(b.total)} · ${esc(b.refundReason)} <button onclick="approveRefund('${b.id}')">Approve</button> <button class="secondary" onclick="rejectRefund('${b.id}')">Reject</button></p>`).join('')||'<p>No pending refund requests.</p>';
  $('report').innerHTML=reportSections().map(([title,headers,rows])=>'<h3>'+title+'</h3>'+table(headers,rows)).join('');
  $('audit').innerHTML=table(['Time','Actor','Action','Reference'],data.audit.slice(0,20).map(a=>[a.time,a.actor,a.action,a.ref]));
}
$('report-period').onchange=renderManager;
$('capacity-form').onsubmit=e=>{e.preventDefault();const f=formData(e.target),cap=Number(f.capacity);if(cap<(f.slot==='All day'?slots.reduce((n,s)=>n+usedCapacity(f.date,s),0):usedCapacity(f.date,f.slot)))return notify('Capacity cannot be lower than existing reservations.',true);data.capacities[f.date+' '+f.slot]=cap;audit('Capacity updated',f.date+' '+f.slot);save();renderManager();notify('Slot capacity updated.');};
function recordClosure(e){e.preventDefault();const f=formData(e.target);data.closures.push(f);audit('Closure recorded',f.area);for(const b of data.bookings.filter(b=>activeBooking(b)&&b.date===f.date&&(f.slot==='All'||b.slot===f.slot))){b.notifications||=[];b.notifications.push('Closure notice: '+f.area+' — '+f.reason+' (simulated email/SMS).');}save();e.target.reset();e.target.elements.date.value=dateToday();render();notify('Closure recorded. Affected bookings will display a notice.');}
$('closure-form').onsubmit=recordClosure; $('staff-closure-form').onsubmit=recordClosure;
function removeClosure(i){data.closures.splice(i,1);audit('Closure removed');save();renderManager();notify('Closure removed.');}
function approveRefund(id){const b=data.bookings.find(b=>b.id===id);if(b.status!=='Refund requested')return;b.status='Refunded';b.payment='Refunded';b.refundOutcome='Refund approved: '+money(b.total)+' (simulated).';b.refundedAt=dateToday();b.tickets.forEach(t=>t.status='Refunded');audit('Refund approved',id);save();renderManager();notify('Simulated refund completed. Capacity released.');}
function rejectRefund(id){const b=data.bookings.find(b=>b.id===id);if(b.status!=='Refund requested')return;b.status='Confirmed';b.refundOutcome='Refund rejected. Booking remains confirmed.';audit('Refund rejected',id);save();renderManager();notify('Refund rejected. Booking retained.');}
function exportReport(){const rows=reportSections().flatMap(([name,headers,rows])=>[[name],headers,...rows,[]]);const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n');downloadFile('museum-report.csv',csv,'text/csv');notify('Report file prepared.');}
// Set default dates and show the visitor home page.
document.querySelectorAll('input[type=date]').forEach(i=>{i.value=dateToday();i.min=dateToday();});
showPage('home');
