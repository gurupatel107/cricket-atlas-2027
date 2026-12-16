import {venues} from './data.js'
import {kilometres,nearest} from './places.js'
import {hotelCity,hotelLink,shift} from './planner.js'

export const emptySearch={city:'',radius:10,query:'',area:false}
const normalize=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim()

export function prepareHotel(hotel){
 const {v,km}=nearest(hotel.point)
 const search=normalize([hotel.name,hotel.address,venues[v][0],venues[v][1],hotelCity(v)].join(' '))
 return {...hotel,v,km,search}
}

export function findHotels(directory,{city,radius,query,area},bounds){
 const words=normalize(query).split(/\s+/)
 return directory.filter(h=>{
   if(city!==''&&h.v!==Number(city)||h.km>radius)return false
   if(area&&bounds){
     const [x,y]=h.point
     if(x<bounds[0]||y<bounds[1]||x>bounds[2]||y>bounds[3])return false
   }
   return words.every(word=>h.search.includes(word))
 }).sort((a,b)=>a.km-b.km||a.name.localeCompare(b.name))
}

export function hotelStay(v,stays,selected,custom){
 const candidates=stays.filter(s=>s.v===v)
 const stay=custom?.v===v?custom:candidates.find(s=>selected>=s.arrival&&selected<s.departure)||candidates[0]
 if(!stay)return {}
 return {date:stay.arrival,until:stay.departure>stay.arrival?stay.departure:shift(stay.arrival,1),adults:stay.adults||1}
}

export function booking(hotel,{date,until,adults=1}){
 const url=new URL(hotelLink(hotel.v,date||'',until||'',adults))
 url.searchParams.set('ss',[hotel.name,hotelCity(hotel.v),'South Africa'].filter(Boolean).join(', '))
 if(!date||!until){
   url.searchParams.delete('checkin')
   url.searchParams.delete('checkout')
 }
 return url.href
}

export function savedHotel(hotel,places){
 return places.find(p=>p.category==='Hotel'&&p.point&&kilometres(p.point,hotel.point)<.015&&(!hotel.name||p.name===hotel.name))
}
