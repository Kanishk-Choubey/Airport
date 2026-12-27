const byId = id => document.getElementById(id);
const put = (id, value) => { byId(id).textContent = value; };
const {cities,seeds,storeKey} = JettziData;
const words = {
  en:{departure:'Departure',gate:'Gate',version:'Version',title:'What to do next',help:'Ask the airline desk or airport staff for help. Follow official airport instructions.',scheduled:'Scheduled',delayed:'Delayed',cancelled:'Cancelled',boarding:'Check the confirmed gate',wait:'Wait for the revised departure and follow staff instructions.',cancel:'Do not proceed to boarding. Contact the airline desk for rebooking guidance.'},
  hi:{departure:'प्रस्थान',gate:'गेट',version:'संस्करण',title:'अब क्या करें',help:'सहायता के लिए एयरलाइन डेस्क या हवाई अड्डे के कर्मचारी से संपर्क करें। आधिकारिक निर्देशों का पालन करें।',scheduled:'निर्धारित',delayed:'विलंबित',cancelled:'रद्द',boarding:'पुष्टि किया गया गेट देखें',wait:'नए प्रस्थान समय की प्रतीक्षा करें और कर्मचारियों के निर्देश मानें।',cancel:'बोर्डिंग के लिए न जाएँ। पुनः बुकिंग के लिए एयरलाइन डेस्क से संपर्क करें।'},
  bn:{departure:'প্রস্থান',gate:'গেট',version:'সংস্করণ',title:'এখন কী করবেন',help:'সহায়তার জন্য এয়ারলাইন ডেস্ক বা বিমানবন্দর কর্মীদের সঙ্গে যোগাযোগ করুন। সরকারি নির্দেশ অনুসরণ করুন।',scheduled:'নির্ধারিত',delayed:'বিলম্বিত',cancelled:'বাতিল',boarding:'নিশ্চিত গেট দেখুন',wait:'নতুন প্রস্থানের সময়ের জন্য অপেক্ষা করুন এবং কর্মীদের নির্দেশ মানুন।',cancel:'বোর্ডিংয়ে যাবেন না। পুনরায় বুকিংয়ের জন্য এয়ারলাইন ডেস্কে যোগাযোগ করুন।'}
};
let flights, bookings, minute;
let passenger = '', otpStep = false;
let statusId = seeds[0][0], historyId = seeds[0][0], bookingId = '';
let previewBooking = null;
function stamp(){
  return JettziData.stamp(minute);
}
function seedFlights(){
  minute = 600;
  flights = JettziData.makeFlights(minute);
}
function save(){
  try{localStorage.setItem(storeKey,JSON.stringify({flights,bookings,minute}));}catch(error){}
}
function restore(){
  try{
    const data = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if(!data || !Array.isArray(data.flights) || !Array.isArray(data.bookings)) return false;
    ({flights,bookings,minute} = data);
    if(JettziData.addMissingFlights(data)) save();
    return true;
  }catch(error){return false;}
}
function init(){
  if(!restore()){
    seedFlights(); bookings = [];
    try{
      const old = JSON.parse(localStorage.getItem('jettzi_esd_demo_v2') || 'null');
      if(old && Array.isArray(old.bookings)){
        bookings = old.bookings.map(b => ({...b,flightId:seeds[0][0]}));
        if(old.record){
          const f = flights[0];
          ['status','gate','terminal','time','version','stamp'].forEach(k => {if(old.record[k] !== undefined) f[k] = old.record[k];});
          if(Array.isArray(old.log)) f.log = old.log;
          if(old.copies) f.copies = old.copies;
          if(Number.isFinite(old.minute)) minute = old.minute;
        }
        save();
      }
    }catch(error){}
  }
  renderAll();
}
const flight = id => flights.find(f => f.id === id);
function node(tag, text, className){
  const el = document.createElement(tag);
  if(text !== undefined) el.textContent = text;
  if(className) el.className = className;
  return el;
}
function entry(parent,title,detail){
  const el = node('div',undefined,'entry');
  el.append(node('strong',title),node('p',detail)); parent.append(el);
  return el;
}
function button(parent,label,action){
  const b = node('button',label,'secondary'); b.type = 'button';
  b.addEventListener('click',action); parent.append(b); return b;
}
function fillFlights(id,selected){
  const select = byId(id); select.replaceChildren();
  flights.forEach(f => {
    const opt = node('option',f.id + ' · ' + f.from + ' → ' + f.to);
    opt.value = f.id; select.append(opt);
  });
  select.value = selected;
}
function view(id){
  document.body.dataset.view = id;
  {
    put('workspace-label',id === 'book' ? 'Jettzi flight booking' : 'Passenger workspace');
    put('workspace-title',id === 'book' ? 'Book Indian Flights Smarter with Jettzi' : 'Flight information');
    put('workspace-description',id === 'book' ? 'Compare sample fares, book a seat and follow confirmed flight updates.' : 'View confirmed flight changes, timestamps and next steps.');
  }
  document.querySelectorAll('.view').forEach(el => {el.hidden = el.id !== id;});
  document.querySelectorAll('[data-view]').forEach(el => {
    if(el.dataset.view === id) el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  });
  if(id === 'book') renderResults();
  if(id === 'updates') renderHistory();
}
function loginStep(next){
  otpStep = next;
  byId('login-details').hidden = next;
  byId('otp-details').hidden = !next;
  byId('demo-id').disabled = next; byId('demo-pass').disabled = next;
  byId('login-back').hidden = !next;
  put('login-submit',next ? 'Enter passenger site' : 'Continue to demo OTP');
  byId('demo-code').value = ''; put('login-message','');
  if(next) byId('demo-code').focus();
}
function enter(){
  document.body.dataset.role = 'passenger';
  byId('login-page').hidden = true;
  ['workspace-nav','workspace-hero','workspace-toolbar'].forEach(id => {byId(id).hidden = false;});
  document.querySelectorAll('[data-view]').forEach(el => {
    el.hidden = false;
  });
  byId('demo-pass').value = ''; loginStep(false); renderAll(); view('book');
}
function signout(){
  passenger = ''; bookingId = '';
  document.body.dataset.role = 'login';
  delete document.body.dataset.view;
  ['workspace-nav','workspace-hero','workspace-toolbar'].forEach(id => {byId(id).hidden = true;});
  document.querySelectorAll('.view').forEach(el => {el.hidden = true;});
  byId('login-page').hidden = false; byId('demo-id').value = ''; byId('demo-pass').value = '';
  byId('booking-panel').hidden = true;
  loginStep(false);
}
function renderStatus(){
  const f = flight(statusId), w = words[byId('language').value] || words.en;
  const cancelled = f.status === 'cancelled';
  put('status-route',f.id + ' · ' + cities[f.from] + ' → ' + cities[f.to]);
  put('route-from',f.from); put('route-to',f.to); put('city-from',cities[f.from]); put('city-to',cities[f.to]);
  put('status',w[f.status]); byId('status').className = 'status ' + (cancelled ? 'cancel' : f.status === 'scheduled' ? 'ok' : '');
  put('departure-label',w.departure); put('gate-label',w.gate); put('version-label',w.version);
  put('departure',cancelled ? '—' : f.time); put('gate',cancelled ? '—' : f.gate);
  put('terminal',cancelled ? '—' : f.terminal); put('version','v' + f.version);
  put('stamp','✓ Confirmed source · ' + f.stamp);
  put('action-title',w.title); put('action-heading',cancelled ? w.cancelled : f.status === 'delayed' ? w.delayed : w.boarding);
  put('action-text',cancelled ? w.cancel : f.status === 'delayed' ? w.wait : w.gate + ' ' + f.gate);
  put('help-text',w.help); byId('status-book').disabled = cancelled;
  renderRelated(f);
}
function openFlightBooking(id){
  const f = flight(id); if(!f || f.status === 'cancelled') return;
  byId('search-from').value = f.from; byId('search-to').value = f.to;
  view('book'); selectBooking(id);
}
function renderRelated(selected){
  const list = byId('related-flights'); list.replaceChildren();
  put('related-route',cities[selected.from] + ' → ' + cities[selected.to] + ' · 26 December · IST');
  flights.filter(f => f.from === selected.from && f.to === selected.to)
    .sort((a,b) => a.time.localeCompare(b.time)).forEach(f => {
      const row = node('div',undefined,'flight-option');
      const details = node('div');
      details.append(node('strong',f.id + ' · ' + f.time + ' – ' + f.arrival),
        node('p',f.terminal + ' / ' + f.gate + ' · ' + words.en[f.status] + ' · ₹' + f.price.toLocaleString('en-IN'),'muted'));
      row.append(details);
      if(f.status === 'cancelled') row.append(node('span','Unavailable','status cancel'));
      else {
        const book = node('button','Book flight','primary no-print'); book.type = 'button';
        book.addEventListener('click',() => openFlightBooking(f.id)); row.append(book);
      }
      list.append(row);
    });
}
function renderResults(){
  const from = byId('search-from').value, to = byId('search-to').value;
  const list = byId('flight-results'); list.replaceChildren();
  if(from === to){put('results-count','0 flights');entry(list,'Select different cities','Choose a different destination.'); return;}
  const matches = flights.filter(f => f.from === from && f.to === to).sort((a,b) => a.time.localeCompare(b.time));
  put('results-count',matches.length + ' flights');
  if(!matches.length){entry(list,'No flights found','Try another route, such as Kolkata to Delhi or Delhi to Mumbai.'); return;}
  matches.forEach(f => {
    const item = node('article',undefined,'flight-result');
    const airline = node('div',undefined,'airline-block');
    airline.append(node('div','JZ','airline-mark'));
    const name = node('div'); name.append(node('strong','Jettzi Air'),node('p',f.id + ' · ' + f.terminal,'muted')); airline.append(name);
    const route = node('div',undefined,'result-route');
    const dep = node('div'); dep.append(node('strong',f.time),node('p',f.from,'muted'));
    const arr = node('div'); arr.append(node('strong',f.arrival),node('p',f.to,'muted'));
    route.append(dep,node('div','✈  Non-stop','result-line'),arr);
    const price = node('div',undefined,'result-price');
    price.append(node('strong','₹' + f.price.toLocaleString('en-IN')),node('p','per adult · ' + words.en[f.status],'muted'));
    item.append(airline,route,price);
    if(f.status !== 'cancelled'){
      const book = node('button','Book flight','primary orange-btn'); book.type = 'button';
      book.addEventListener('click',() => selectBooking(f.id)); item.append(book);
    } else item.append(node('span','Cancelled','status cancel'));
    list.append(item);
  });
}
function selectBooking(id){
  const f = flight(id); if(!f || f.status === 'cancelled') return;
  bookingId = id; byId('booking-panel').hidden = false;
  put('booking-flight',f.id + ' · ' + f.from + ' → ' + f.to);
  put('book-flight-info',f.time + ' IST · Terminal ' + f.terminal + ' · Gate ' + f.gate);
  put('booking-fare','Sample fare ₹' + f.price.toLocaleString('en-IN') + ' · No real payment is collected.');
  byId('booking-seat').value = '';
  put('booking-feedback',''); renderSeats();
  byId('booking-panel').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function renderSeats(){
  const map = byId('seat-map'), selected = byId('booking-seat');
  map.replaceChildren();
  const used = new Set(bookings.filter(b => b.flightId === bookingId).map(b => b.seat));
  const blocked = JettziData.blockedSeats();
  if(used.has(selected.value) || blocked.has(selected.value)) selected.value = '';
  for(let row=1;row<=JettziData.seatRows;row++){
    const line = node('div',undefined,'seat-row');
    for(const col of 'ABC DEF'){
      if(col === ' '){line.append(node('span',String(row),'aisle')); continue;}
      const seat = row + col, occupied = used.has(seat) || blocked.has(seat);
      const b = node('button',seat,'seat-button' + (occupied ? ' taken' : selected.value === seat ? ' chosen' : ''));
      b.type = 'button'; b.disabled = occupied; b.dataset.seat = seat;
      b.setAttribute('aria-label','Seat ' + seat + (occupied ? ', occupied' : ', available'));
      b.setAttribute('aria-pressed',String(selected.value === seat));
      if(!occupied) b.addEventListener('click',() => {
        selected.value = seat;
        map.querySelectorAll('.seat-button').forEach(other => {
          const active = other.dataset.seat === seat;
          other.classList.toggle('chosen',active);
          other.setAttribute('aria-pressed',String(active));
        });
        updateSeatSummary();
      });
      line.append(b);
    }
    map.append(line);
  }
  updateSeatSummary();
}
function updateSeatSummary(){
  const seat = byId('booking-seat').value;
  put('seat-summary',seat ? 'Selected seat · ' + seat : 'No seat selected');
  const f = flight(bookingId);
  byId('book-submit').disabled = !seat || !f || f.status === 'cancelled';
}
function renderBookings(){
  const mine = byId('passenger-bookings');
  mine.replaceChildren();
  const own = bookings.filter(b => b.owner === passenger && passenger);
  if(!own.length) entry(mine,'No bookings yet','Choose Book flights to reserve a sample seat.');
  function detail(b){
    const f = flight(b.flightId); if(!f) return 'Flight unavailable';
    return f.id + ' · ' + f.from + ' → ' + f.to + ' · Seat ' + b.seat + ' · ' + b.reference +
      ' · ' + (f.status === 'cancelled' ? 'Cancelled' : f.terminal + ' / ' + f.gate);
  }
  own.forEach(b => {
    const item = entry(mine,b.name,detail(b)), f = flight(b.flightId);
    if(f && f.status !== 'cancelled'){
      button(item,'View boarding pass',() => showPass(b));
      button(item,'Download boarding pass',() => downloadPass(b));
      button(item,'Print / Save PDF',() => printPass(b));
    }
  });
}
function passDocument(b){
  return JettziPass.create(b,flight(b.flightId),cities);
}
function showPass(b){
  const f = flight(b.flightId);
  if(!f || f.status === 'cancelled') return;
  previewBooking = b;
  byId('pass-preview').srcdoc = '<!DOCTYPE html>' + passDocument(b).documentElement.outerHTML;
  byId('pass-dialog').showModal();
}
function closePass(){
  byId('pass-dialog').close();
  previewBooking = null;
  byId('pass-preview').srcdoc = '';
}
function downloadPass(b){
  const doc = passDocument(b);
  const blob = new Blob(['<!DOCTYPE html>' + doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'});
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = 'Jettzi-boarding-pass-' + b.reference + '.html';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),1000);
}
function printPass(b){
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-10000px;border:0';
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.replaceChild(doc.importNode(passDocument(b).documentElement,true),doc.documentElement);
  frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(),30000);
}
function renderHistory(){
  const f = flight(historyId), history = byId('history'), channels = byId('channels');
  history.replaceChildren(); channels.replaceChildren();
  f.log.slice().reverse().forEach((item,i) => entry(history,'v' + item.version + ' · ' + item.note + (i ? ' · Superseded' : ' · Latest confirmed'),item.stamp + ' · ' + words.en[item.status]));
  Object.entries(f.copies).forEach(([name,v]) => entry(channels,name,'v' + v + (v === f.version ? ' · Current' : ' · Older message')));
}
function renderBoard(){
  const rows = byId('board-rows'); rows.replaceChildren();
  flights.forEach(f => {
    const tr = node('tr');
    [f.id,f.to,f.status === 'cancelled' ? '—' : f.time,f.status === 'cancelled' ? '—' : f.terminal,
     f.status === 'cancelled' ? '—' : f.gate,words.en[f.status]].forEach(v => tr.append(node('td',v)));
    rows.append(tr);
  });
  put('board-stamp','Each flight shows its latest confirmed record · All times IST');
}
function renderAll(){
  fillFlights('status-flight',statusId); fillFlights('history-flight',historyId);
  renderStatus(); renderResults(); renderBookings(); renderHistory(); renderBoard();
}
document.querySelectorAll('[data-view]').forEach(el => el.addEventListener('click',() => view(el.dataset.view)));
document.querySelectorAll('[data-go]').forEach(el => el.addEventListener('click',() => view(el.dataset.go)));
byId('demo-login').addEventListener('submit',event => {
  event.preventDefault();
  if(!otpStep){
    if(!byId('demo-id').value.trim() || !byId('demo-pass').value) return;
    byId('demo-pass').value = '';
    loginStep(true);
    return;
  }
  if(byId('demo-code').value !== '123456'){put('login-message','Enter the displayed fictional OTP 123456.'); return;}
  passenger = byId('demo-id').value.trim().toLowerCase(); enter();
});
byId('login-back').addEventListener('click',() => loginStep(false));
byId('signout').addEventListener('click',signout);
byId('language').addEventListener('change',renderStatus);
byId('status-flight').addEventListener('change',() => {statusId = byId('status-flight').value; renderStatus();});
byId('history-flight').addEventListener('change',() => {historyId = byId('history-flight').value; renderHistory();});
byId('search-flights').addEventListener('click',() => {bookingId='';byId('booking-panel').hidden=true;renderResults();});
byId('swap-route').addEventListener('click',() => {
  const from = byId('search-from'), to = byId('search-to'), previous = from.value;
  from.value = to.value; to.value = previous;
  bookingId = ''; byId('booking-panel').hidden = true; renderResults();
});
byId('status-book').addEventListener('click',() => {
  openFlightBooking(statusId);
});
byId('booking-form').addEventListener('submit',event => {
  event.preventDefault();
  const f = flight(bookingId), name = byId('booking-name').value.trim(), seat = byId('booking-seat').value;
  if(!f || f.status === 'cancelled' || !passenger || !name || !seat || JettziData.blockedSeats().has(seat) || bookings.some(b => b.flightId === bookingId && b.seat === seat)){
    put('booking-feedback','Booking unavailable. Check the flight and seat.'); renderSeats(); return;
  }
  const reference = 'JZ' + String(bookings.length+1).padStart(5,'0');
  bookings.push({owner:passenger,name,seat,reference,flightId:bookingId});
  save(); byId('booking-name').value = ''; byId('booking-panel').hidden = true;
  bookingId = ''; renderBookings(); view('my-bookings');
});
byId('close-pass').addEventListener('click',closePass);
byId('pass-dialog').addEventListener('close',() => {previewBooking = null; byId('pass-preview').srcdoc = '';});
byId('preview-download').addEventListener('click',() => {if(previewBooking) downloadPass(previewBooking);});
byId('preview-print').addEventListener('click',() => {if(previewBooking) printPass(previewBooking);});
byId('print').addEventListener('click',() => window.print());
byId('print-board').addEventListener('click',() => window.print());
window.addEventListener('storage',event => {
  if(event.key === storeKey && restore()){
    renderAll(); if(bookingId) renderSeats();
    if(previewBooking){
      const f = flight(previewBooking.flightId);
      if(!f || f.status === 'cancelled') closePass();
      else byId('pass-preview').srcdoc = '<!DOCTYPE html>' + passDocument(previewBooking).documentElement.outerHTML;
    }
  }
});
init();
