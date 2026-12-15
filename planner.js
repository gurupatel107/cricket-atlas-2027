import {games,venues} from './data.js'
import {onDate} from './places.js'
import {day,leg} from './travel.js'

export const iso=ms=>new Date(ms).toISOString().slice(0,10)
export const matchDay=g=>iso(day(g))
export const shift=(date,n)=>iso(Date.parse(date)+n*86400000)
export const nights=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000
const label=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
export const short=date=>label.format(new Date(date))
export const flight=type=>type==='direct'||type==='connection'

export function read(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
export function store(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function distance(a,b){
 const [,,x,y]=venues[a.v],[,,u,v]=venues[b.v],r=Math.PI/180
 return Math.round(12742*Math.asin(Math.sqrt(Math.sin((y-v)*r/2)**2+Math.cos(y*r)*Math.cos(v*r)*Math.sin((x-u)*r/2)**2)))
}
export function initialPlan(){
 const ids=read('trip2027',[])
 const prefs=read('itinerary2027',{})
 const dates={...prefs.dates}
 const route=games.filter(g=>Array.isArray(ids)&&ids.includes(g.id))
 if(!prefs.dates)route.slice(1).forEach((g,i)=>{
   const {key}=leg(route[i],g)
   try{dates[key]=localStorage.getItem(key)}catch{}
 })
 return {...prefs,dates,ids:route.map(g=>g.id)}
}

export function itinerary(plan){
 const route=games.filter(g=>plan.ids.includes(g.id))
 const legs=route.slice(1).map((g,i)=>{
   const part=leg(route[i],g)
   const chosen=plan.dates?.[part.key]
   const date=part.dates.includes(chosen)?chosen:part.dates[1]||part.dates[0]
   return {...part,date,km:distance(route[i],g)}
 })
 const first=route[0],last=route.at(-1)
 const start=first&&shift(matchDay(first),-(plan.early??1))
 const end=last&&shift(matchDay(last),plan.late??1)
 const stays=[]
 route.forEach((g,i)=>{
   if(i&&legs[i-1].type==='stay')return
   let j=i
   while(legs[j]?.type==='stay')j++
   const arrival=i?legs[i-1].date:start
   const departure=legs[j]?.date||end
   stays.push({i,j,v:g.v,arrival,departure,count:nights(arrival,departure)})
 })
 const days=[]
 if(first)for(let date=start;date<=end;date=shift(date,1)){
   const matches=route.filter(g=>matchDay(g)===date)
   const moves=legs.filter(l=>l.date===date&&l.type!=='stay')
   const stay=stays.find(s=>s.arrival<=date&&s.departure>date)||stays.at(-1)
   const index=matches.length?route.indexOf(matches[0]):stay.i
   days.push({date,matches,moves,stay,index,places:(plan.places||[]).filter(p=>onDate(p,date))})
 }
 return {route,legs,stays,days,km:legs.reduce((sum,l)=>sum+l.km,0),nights:Math.max(0,days.length-1),
   cities:new Set(route.map(g=>g.v)).size,flights:legs.filter(l=>flight(l.type)).length}
}
export const hotelCity=v=>({1:'Centurion',4:'East London',7:'Port Elizabeth'}[v]||venues[v][0])
export function hotelLink(v,checkin,checkout,adults){
 return 'https://www.booking.com/searchresults.html?'+new URLSearchParams({
   ss:hotelCity(v)+', South Africa',checkin,checkout,group_adults:adults,group_children:0,no_rooms:1
 })
}
export function mapsLink(query){
 return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(query+', South Africa')
}
