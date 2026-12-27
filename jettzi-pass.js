const JettziPass = (() => {
  // Code 39 patterns for the alphanumeric demo booking references.
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ*';
  const patterns = [
    0x034,0x121,0x061,0x160,0x031,0x130,0x070,0x025,0x124,0x064,
    0x109,0x049,0x148,0x019,0x118,0x058,0x00D,0x10C,0x04C,0x01C,
    0x103,0x043,0x142,0x013,0x112,0x052,0x007,0x106,0x046,0x016,
    0x181,0x0C1,0x1C0,0x091,0x190,0x0D0,0x094
  ];
  function barcode(doc,reference){
    const value = String(reference).toUpperCase().replace(/[^A-Z0-9]/g,'');
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns,'svg');
    svg.setAttribute('role','img'); svg.setAttribute('aria-label','Demo Code 39 barcode ' + value);
    svg.setAttribute('preserveAspectRatio','xMidYMid meet');
    let x = 12;
    for(const char of '*' + value + '*'){
      const pattern = patterns[alphabet.indexOf(char)];
      for(let i=0;i<9;i++){
        const width = (pattern & (1 << (8-i))) ? 3 : 1;
        if(i % 2 === 0){
          const bar = doc.createElementNS(ns,'rect');
          bar.setAttribute('x',String(x)); bar.setAttribute('y','0');
          bar.setAttribute('width',String(width)); bar.setAttribute('height','60');
          bar.setAttribute('fill','#111827'); svg.append(bar);
        }
        x += width;
      }
      x += 1;
    }
    svg.setAttribute('viewBox','0 0 ' + (x+11) + ' 60');
    return svg;
  }
  function boardingTime(time){
    const [h,m] = time.split(':').map(Number);
    const total = (h*60 + m - 40 + 1440) % 1440;
    return String(Math.floor(total/60)).padStart(2,'0') + ':' + String(total%60).padStart(2,'0');
  }
  function create(b,f,cities){
    const doc = document.implementation.createHTMLDocument('Jettzi boarding pass · ' + b.reference);
    const charset = doc.createElement('meta'); charset.setAttribute('charset','utf-8'); doc.head.prepend(charset);
    const style = doc.createElement('style');
    style.textContent = [
      '*{box-sizing:border-box}body{margin:0;padding:22px;background:#f3f5fa;color:#17223d;font:15px/1.4 system-ui,Segoe UI,sans-serif}',
      '.ticket{max-width:800px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) 205px;background:white;border:1px solid #bdc9df;border-radius:18px;overflow:hidden;box-shadow:0 8px 24px #17235b18}',
      '.head{grid-column:1/-1;background:linear-gradient(120deg,#141c49,#273b83);color:white;padding:16px 22px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}',
      '.brand{font-size:26px;font-weight:850;letter-spacing:-1.2px}.brand b{color:#ff8750}.type{font-size:11px;letter-spacing:2px;font-weight:800}',
      '.main{padding:22px;min-width:0}.stub{padding:22px 16px;background:#f8faff;border-left:2px dashed #bdc9df;display:flex;flex-direction:column;justify-content:space-between;gap:16px}',
      '.label{font-size:10px;letter-spacing:1.1px;text-transform:uppercase;color:#52627a;font-weight:750}.value{font-size:17px;font-weight:800;color:#17235b;overflow-wrap:anywhere}',
      '.name{margin-bottom:18px}.name .value{font-size:23px}.route{display:flex;justify-content:space-between;align-items:center;gap:9px;padding:14px 0 18px;border-top:1px solid #dce2ed;border-bottom:1px solid #dce2ed}',
      '.code{font-size:clamp(29px,6vw,48px);line-height:1;font-weight:850;letter-spacing:-2px;color:#17235b}.city{font-size:13px;color:#52627a}.flightline{flex:1;text-align:center;color:#c44817;border-bottom:2px solid #dce2ed;padding-bottom:5px}',
      '.details{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px 8px;margin-top:18px}.big{font-size:28px;color:#c44817}',
      '.barcode{width:100%;background:white;padding:7px 0}.barcode svg{display:block;width:100%;height:auto}.ref{font:12px monospace;text-align:center;overflow-wrap:anywhere}',
      '.foot{grid-column:1/-1;padding:10px 18px;background:#fff1e8;color:#854019;font-size:11px;font-weight:700;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}',
      '@media(max-width:540px){body{padding:8px}.ticket{grid-template-columns:1fr}.stub{border-left:0;border-top:2px dashed #bdc9df}.details{grid-template-columns:repeat(2,1fr)}.main{padding:16px}}',
      '@media print{body{padding:0;background:white}.ticket{box-shadow:none;break-inside:avoid;print-color-adjust:exact;-webkit-print-color-adjust:exact}@page{margin:12mm}}'
    ].join('');
    doc.head.append(style);
    function el(tag,cls,text){
      const n = doc.createElement(tag); if(cls) n.className = cls;
      if(text !== undefined) n.textContent = text;
      return n;
    }
    function field(label,value,extra){
      const n = el('div'); n.append(el('div','label',label),el('div','value' + (extra ? ' ' + extra : ''),value)); return n;
    }
    const ticket = el('article','ticket'), head = el('header','head');
    const brand = el('div','brand','jettzi'); brand.append(el('b','','.'));
    head.append(brand,el('div','type','Boarding pass')); ticket.append(head);
    const main = el('section','main'), name = field('Passenger',b.name);
    name.className = 'name'; main.append(name);
    const route = el('div','route');
    function airport(code){
      const n = el('div'); n.append(el('div','code',code),el('div','city',cities[code] || code)); return n;
    }
    route.append(airport(f.from),el('div','flightline','✈'),airport(f.to)); main.append(route);
    const details = el('div','details');
    [['Flight',f.id],['Date','26 Dec 2026'],['Boarding',boardingTime(f.time)],['Departure',f.time + ' IST'],
     ['Terminal',f.terminal],['Gate',f.gate],['Seat',b.seat],['Class','Economy'],
     ['Arrival',f.arrival + ' IST'],['Zone',String(Math.ceil(Number.parseInt(b.seat,10)/4) || 1)],
     ['Status',f.status === 'delayed' ? 'Delayed' : 'Confirmed'],['Reference',b.reference]].forEach(([label,value]) => {
      details.append(field(label,value,label === 'Gate' || label === 'Seat' ? 'big' : ''));
    });
    main.append(details); ticket.append(main);
    const stub = el('aside','stub');
    stub.append(field('Flight',f.id),field('Seat',b.seat,'big'),field('Gate / terminal',f.gate + ' / ' + f.terminal));
    const scan = el('div','barcode'); scan.append(barcode(doc,b.reference));
    stub.append(scan,el('div','ref',b.reference)); ticket.append(stub);
    const foot = el('footer','foot');
    foot.append(el('span','','DEMO ONLY · Not valid for travel'),el('span','','Confirmed ' + f.stamp + ' · v' + f.version));
    ticket.append(foot); doc.body.append(ticket);
    return doc;
  }
  return {create};
})();
