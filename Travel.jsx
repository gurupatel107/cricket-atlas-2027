import React from 'react'
import {Car,Plane,ArrowUpRight,MapPin} from 'lucide-react'
import {kayakUrl,skyscannerUrl,cities} from './travel.js'
const format=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
export function Travel({info,index,onDate}){
 const {from,to,type,dates,gap,source}=info
 const date=info.date
 const picker=<select value={date} aria-label={'Departure date from stop '+index} onChange={e=>onDate(info.key,e.target.value)}>
   {dates.map(d=><option key={d} value={d}>{format.format(new Date(d))} 2027</option>)}
 </select>
 const flight=type==='direct'||type==='connection'
 const Icon=flight?Plane:type==='stay'?MapPin:Car
 const status={direct:'Nonstop route listed',connection:'No nonstop listed',road:'Road transfer',stay:'Same stadium'}
 return <section className={'leg '+type} aria-label={'Travel from stop '+index+' to '+(index+1)}>
   <Icon/>
   <div>
     <div className="legHead"><b>{flight?from+' → '+to:status[type]}</b>
       {flight&&<a target="_blank" rel="noreferrer" href={source} title="FlightConnections route guide · December 2026">{status[type]} <ArrowUpRight/></a>}
     </div>
     {type==='road'&&<p>Both venues use {from}. No flight needed.</p>}
     {type==='road'&&<div className="search">Transfer date {picker}</div>}
     {type==='stay'&&<p>No transfer needed.</p>}
     {flight&&<>
       <p>{cities[from]} → {cities[to]}</p>
       <div className="search">
        {picker}
        <a href={skyscannerUrl(info,date)} target="_blank" rel="noopener noreferrer">Skyscanner <ArrowUpRight/></a>
        <a href={kayakUrl(info,date)} target="_blank" rel="noopener noreferrer">KAYAK <ArrowUpRight/></a>
       </div>
       <p>Compare one-way fares in a new tab.</p>
     </>}
     {!gap?<p className="warning">Same day · Match times may overlap.</p>:
       flight&&(date===dates[0]||date===dates.at(-1))&&<p className="warning">Match day · Check match times and airport transfers.</p>}
   </div>
 </section>
}
