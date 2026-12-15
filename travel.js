// Airport choices follow the venue order in data.js. Paarl uses Cape Town,
// and Centurion (Tshwane) shares O.R. Tambo with Johannesburg.
export const airports = ['CPT','JNB','JNB','CPT','ELS','BFN','DUR','PLZ']
export const cities={
 CPT:'Cape Town', JNB:'Johannesburg', DUR:'Durban', PLZ:'Gqeberha',
 BFN:'Bloemfontein', ELS:'KuGompo City'
}
const sources = {
 CPT:'cape-town-cpt', JNB:'johannesburg-jnb', DUR:'durban-dur',
 PLZ:'port-elizabeth-plz', BFN:'bloemfontein-bfn', ELS:'east-london-els'
}
// Scheduled nonstop airport pairs checked on FlightConnections, 16 Dec 2026.
// These describe route networks only. Search the selected day for inventory.
const nonstop = new Set([
 'CPT-JNB','CPT-DUR','BFN-CPT','CPT-ELS','CPT-PLZ',
 'DUR-JNB','BFN-JNB','ELS-JNB','JNB-PLZ',
 'BFN-DUR','DUR-ELS','DUR-PLZ'
])
export function day(g){return Date.UTC(2027,g.month==='Oct'?9:10,Number(g.d))}
export function leg(a,b){
 const from=airports[a.v],to=airports[b.v]
 const type=a.v===b.v?'stay':from===to?'road':
   nonstop.has([from,to].sort().join('-'))?'direct':'connection'
 const start=day(a),end=day(b),gap=(end-start)/86400000
 const dates=Array.from({length:gap+1},(_,i)=>new Date(start+i*86400000).toISOString().slice(0,10))
 return {from,to,type,dates,gap,key:'flight2027.'+a.id+'.'+b.id,source:'https://www.flightconnections.com/flights-from-'+sources[from]}
}
export function kayakUrl({from,to},date){
 return 'https://www.za.kayak.com/flights/'+from+'-'+to+'/'+date+'?sort=bestflight_a'
}

export function skyscannerUrl({from,to},date){
 const departure=date.slice(2).replaceAll('-','')
 return `https://www.skyscanner.co.in/transport/flights/${from.toLowerCase()}/${to.toLowerCase()}/${departure}/?adultsv2=1&cabinclass=economy&rtn=0&currency=INR`
}
