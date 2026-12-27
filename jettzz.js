const byId = id => document.getElementById(id);
const put = (id,text) => {byId(id).textContent = text;};
const {storeKey,seeds} = JettziData;
let data, pending = null, previewReference = '';
byId('staff-login-form').addEventListener('submit',event => {
  event.preventDefault();
  const user = byId('staff-user').value.trim();
  if(!user || !byId('staff-password').value) return;
  put('staff-label','Demo staff · ' + user);
  byId('staff-password').value = '';
  byId('staff-login').hidden = true;
  byId('staff-workspace').hidden = false;
  if(read()) render();
});
byId('staff-signout').addEventListener('click',() => {
  if(byId('staff-pass-dialog').open) byId('staff-pass-dialog').close();
  clearReview();
  byId('staff-workspace').hidden = true;
  byId('staff-login').hidden = false;
  byId('staff-user').value = ''; byId('staff-password').value = '';
  put('staff-label',''); put('feedback','');
  byId('staff-user').focus();
});
function read(){
  try{
    const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if(saved && Array.isArray(saved.flights) && Array.isArray(saved.bookings)){
      data = saved;
      if(JettziData.addMissingFlights(data)) save();
      return true;
    }
  }catch(error){}
  return false;
}
function save(){
  try{localStorage.setItem(storeKey,JSON.stringify(data));return true;}
  catch(error){put('feedback','Browser storage is unavailable. Use the local server to share updates.');return false;}
}
function init(){
  if(!read()){
    data = {flights:JettziData.makeFlights(600),bookings:[],minute:600};
    try{
      const old = JSON.parse(localStorage.getItem('jettzi_esd_demo_v2') || 'null');
      if(old && Array.isArray(old.bookings)){
        data.bookings = old.bookings.map(b => ({...b,flightId:seeds[0][0]}));
        if(old.record){
          const f = data.flights[0];
          ['status','gate','terminal','time','version','stamp'].forEach(k => {if(old.record[k] !== undefined) f[k] = old.record[k];});
          if(Array.isArray(old.log)) f.log = old.log;
          if(old.copies) f.copies = old.copies;
          if(Number.isFinite(old.minute)) data.minute = old.minute;
        }
      }
    }catch(error){}
    save();
  }
  render();
}
function make(tag,text){
  const el = document.createElement(tag);
  if(text !== undefined) el.textContent = text;
  return el;
}
function rows(id,values){
  const body = byId(id); body.replaceChildren();
  if(!values.length){
    const tr = make('tr'), td = make('td','No records yet'); td.colSpan = 7; tr.append(td); body.append(tr); return;
  }
  values.forEach(row => {
    const tr = make('tr'); row.forEach(value => tr.append(make('td',value))); body.append(tr);
  });
}
function getFlight(id){return data.flights.find(f => f.id === id);}
function statusName(status){return ({scheduled:'Scheduled',delayed:'Delayed',cancelled:'Cancelled'})[status] || status;}
function renderManifest(){
  const query = byId('filter').value.trim().toLowerCase();
  const list = data.bookings.filter(b => [b.reference,b.name,b.flightId].join(' ').toLowerCase().includes(query));
  rows('manifest-rows',list.map(b => {
    const f = getFlight(b.flightId);
    return [b.reference,b.name,b.flightId,f ? f.from + ' → ' + f.to : '—',b.seat,
      f && f.status !== 'cancelled' ? f.terminal + ' / ' + f.gate : '—',f ? statusName(f.status) : 'Unavailable'];
  }));
  if(list.length){
    Array.from(byId('manifest-rows').children).forEach((tr,index) => {
      const b = list[index], f = getFlight(b.flightId), td = make('td');
      if(f && f.status !== 'cancelled'){
        const button = make('button','View pass'); button.className = 'action';
        button.addEventListener('click',() => showStaffPass(b.reference)); td.append(button);
      } else td.textContent = 'Unavailable';
      tr.append(td);
    });
  }
}
function staffPassDocument(reference){
  const b = data.bookings.find(item => item.reference === reference);
  const f = b && getFlight(b.flightId);
  return b && f && f.status !== 'cancelled' ? JettziPass.create(b,f,JettziData.cities) : null;
}
function showStaffPass(reference){
  const doc = staffPassDocument(reference); if(!doc) return;
  previewReference = reference;
  byId('staff-pass-preview').srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
  byId('staff-pass-dialog').showModal();
}
byId('staff-pass-close').addEventListener('click',() => byId('staff-pass-dialog').close());
byId('staff-pass-dialog').addEventListener('close',() => {previewReference = ''; byId('staff-pass-preview').srcdoc = '';});
byId('staff-pass-download').addEventListener('click',() => {
  const doc = staffPassDocument(previewReference); if(!doc) return;
  const url = URL.createObjectURL(new Blob(['<!DOCTYPE html>' + doc.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
  const a = make('a'); a.href = url; a.download = 'Jettzi-boarding-pass-' + previewReference + '.html';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),1000);
});
byId('staff-pass-print').addEventListener('click',() => {
  const doc = staffPassDocument(previewReference); if(!doc) return;
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-10000px;border:0';
  document.body.append(frame);
  const target = frame.contentDocument;
  target.replaceChild(target.importNode(doc.documentElement,true),target.documentElement);
  frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(),30000);
});
function loadFields(){
  const f = getFlight(byId('flight-select').value);
  if(!f) return;
  byId('terminal-select').value = f.terminal; byId('gate-select').value = f.gate;
  byId('status-select').value = f.status; byId('time-input').value = f.time;
  clearReview();
}
function render(){
  put('kpi-flights',data.flights.length); put('kpi-bookings',data.bookings.length);
  put('kpi-disrupted',data.flights.filter(f => f.status !== 'scheduled').length);
  const select = byId('flight-select'), previous = select.value;
  select.replaceChildren();
  data.flights.forEach(f => {const opt = make('option',f.id + ' · ' + f.from + ' → ' + f.to); opt.value = f.id; select.append(opt);});
  if(getFlight(previous)) select.value = previous;
  loadFields(); renderManifest();
  rows('flight-rows',data.flights.map(f => [f.id,f.from + ' → ' + f.to,f.time,f.terminal,f.gate,statusName(f.status),
    data.bookings.filter(b => b.flightId === f.id).length]));
  const history = data.flights.flatMap(f => f.log.map(item => [f.id,'v' + item.version,item.note,item.stamp]));
  history.sort((a,b) => b[3].localeCompare(a[3]));
  rows('history-rows',history);
  if(previewReference){
    const doc = staffPassDocument(previewReference);
    if(doc) byId('staff-pass-preview').srcdoc = '<!DOCTYPE html>' + doc.documentElement.outerHTML;
    else byId('staff-pass-dialog').close();
  }
}
function clearReview(){pending = null; byId('review-panel').hidden = true;}
function tab(id){
  document.querySelectorAll('.tab').forEach(el => {el.hidden = el.id !== id;});
  document.querySelectorAll('[data-tab]').forEach(el => {
    if(el.dataset.tab === id) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current');
  });
}
document.querySelectorAll('[data-tab]').forEach(el => el.addEventListener('click',() => tab(el.dataset.tab)));
byId('filter').addEventListener('input',renderManifest);
byId('flight-select').addEventListener('change',loadFields);
['terminal-select','gate-select','status-select','time-input'].forEach(id => byId(id).addEventListener('input',clearReview));
byId('review').addEventListener('click',() => {
  clearReview();
  const f = getFlight(byId('flight-select').value);
  const changes = {terminal:byId('terminal-select').value,gate:byId('gate-select').value,
    status:byId('status-select').value,time:byId('time-input').value};
  if(!changes.time){put('feedback','Choose a departure time.'); return;}
  if(Object.keys(changes).every(k => changes[k] === f[k])){put('feedback','No changes to review.');return;}
  const duration = (toMinutes(f.arrival) - toMinutes(f.time) + 1440) % 1440;
  if(toMinutes(changes.time) + duration >= 1440){put('feedback','Choose a departure with arrival on the same demo date.');return;}
  pending = {id:f.id,version:f.version,changes};
  put('review-text',f.id + ' · ' + changes.time + ' IST · ' + changes.terminal + ' / ' + changes.gate + ' · ' + statusName(changes.status));
  byId('review-panel').hidden = false; put('feedback','Review before publishing.');
});
function toMinutes(time){const [h,m] = time.split(':').map(Number);return h*60+m;}
function fromMinutes(n){return String(Math.floor(n/60)).padStart(2,'0') + ':' + String(n%60).padStart(2,'0');}
byId('publish').addEventListener('click',() => {
  if(!pending) return;
  const proposal = pending;
  read();
  const f = getFlight(proposal.id);
  if(!f || f.version !== proposal.version){render();put('feedback','Flight changed elsewhere. Review the latest values again.');return;}
  const duration = (toMinutes(f.arrival) - toMinutes(f.time) + 1440) % 1440;
  Object.assign(f,proposal.changes);
  f.arrival = fromMinutes(toMinutes(f.time) + duration);
  f.version++; data.minute = Math.min(1439,data.minute + 2);
  f.stamp = JettziData.stamp(data.minute);
  f.log.push({version:f.version,stamp:f.stamp,status:f.status,
    note:statusName(f.status) + ' · ' + f.time + ' · ' + f.terminal + ' / ' + f.gate});
  ['Airline app','Airport board','Staff desk'].forEach(name => {f.copies[name] = f.version;});
  const saved = save(); render();
  if(saved) put('feedback',f.id + ' · Published v' + f.version + '.');
});
byId('discard').addEventListener('click',() => {loadFields();put('feedback','Change discarded.');});
byId('refresh').addEventListener('click',() => {if(read()){render();put('feedback','Latest local data loaded.');}});
window.addEventListener('storage',event => {if(event.key === storeKey && read()) render();});
init();
