const JettziData = (() => {
  const cities = {CCU:'Kolkata',DEL:'New Delhi',BOM:'Mumbai',BLR:'Bengaluru'};
  const seeds = [
    ['JZ 204','CCU','DEL','14:20','16:35','T1','G4',4299],
    ['JZ 318','CCU','DEL','16:10','18:25','T2','G7',3890],
    ['JZ 506','CCU','DEL','19:30','21:45','T3','G9',4590],
    ['JZ 211','DEL','CCU','08:15','10:30','T2','G4',4120],
    ['JZ 427','DEL','BOM','11:00','13:10','T1','G7',4990],
    ['JZ 608','DEL','BOM','17:45','19:55','T3','G12',5350],
    ['JZ 352','BOM','BLR','09:40','11:15','T2','G9',3290],
    ['JZ 731','BLR','CCU','13:20','15:55','T1','G12',5590],
    ['JZ 112','CCU','DEL','08:10','10:25','T2','G7',3690],
    ['JZ 184','CCU','DEL','11:35','13:50','T1','G12',3990],
    ['JZ 245','DEL','CCU','07:25','09:40','T1','G9',3980],
    ['JZ 287','DEL','CCU','18:30','20:45','T3','G7',4490],
    ['JZ 401','DEL','BOM','07:10','09:20','T2','G4',4290],
    ['JZ 466','DEL','BOM','14:25','16:35','T1','G9',4690],
    ['JZ 510','BOM','DEL','08:40','10:50','T3','G7',4380],
    ['JZ 548','BOM','DEL','15:15','17:25','T2','G12',4890],
    ['JZ 322','BOM','BLR','16:05','17:40','T1','G4',3450],
    ['JZ 715','BLR','CCU','08:35','11:10','T2','G9',4980],
    ['JZ 620','BLR','BOM','10:20','11:55','T3','G7',3290],
    ['JZ 654','BLR','BOM','18:10','19:45','T1','G4',3790],
    ['JZ 741','CCU','BLR','09:15','11:45','T2','G12',4690],
    ['JZ 775','CCU','BLR','16:50','19:20','T1','G9',5190],
    ['JZ 830','BOM','CCU','10:10','12:55','T2','G4',5290],
    ['JZ 831','BOM','CCU','17:20','20:05','T1','G7',5490],
    ['JZ 260','CCU','BOM','10:30','13:15','T3','G9',5190],
    ['JZ 294','CCU','BOM','18:00','20:45','T2','G4',5790],
    ['JZ 690','DEL','BLR','08:20','11:00','T1','G7',4590],
    ['JZ 697','DEL','BLR','16:10','18:50','T3','G12',5090],
    ['JZ 698','BLR','DEL','12:15','14:55','T2','G4',4890],
    ['JZ 699','BLR','DEL','20:00','22:40','T1','G9',4390]
  ];
  function stamp(minute){
    return '26 Dec 2026, ' + String(Math.floor(minute/60)).padStart(2,'0') + ':' + String(minute%60).padStart(2,'0') + ' IST';
  }
  function makeFlights(minute){
    return seeds.map(([id,from,to,time,arrival,terminal,gate,price]) => {
      const f = {id,from,to,time,arrival,terminal,gate,price,status:'scheduled',version:1,stamp:stamp(minute)};
      f.log = [{version:1,stamp:f.stamp,note:'Initial confirmed schedule',status:f.status}];
      f.copies = {'Airline app':1,'Email / SMS':1,'Airport board':1,'Staff desk':1};
      return f;
    });
  }
  function addMissingFlights(data){
    const existing = new Set(data.flights.map(f => f.id));
    const missing = makeFlights(data.minute).filter(f => !existing.has(f.id));
    data.flights.push(...missing);
    return missing.length;
  }
  const seatRows = 12;
  function blockedSeats(){return new Set(['2B','3D','5A','7F','9C','11E']);}
  return {cities,seeds,stamp,makeFlights,addMissingFlights,seatRows,blockedSeats,storeKey:'jettzi_esd_flights_v3'};
})();
