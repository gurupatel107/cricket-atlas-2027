import React,{useEffect,useMemo,useState} from 'react'
import {ArrowUpRight,BedDouble,Check,ChevronRight,Globe,Phone,Plus,Scan,Search,X} from 'lucide-react'
import {venues} from './data.js'
import {read,short,store} from './planner.js'
import {directions,googleMap} from './places.js'
import {booking,emptySearch,findHotels,hotelStay,prepareHotel,savedHotel} from './hotels.js'

const none=[]
export function useHotels(explore){
 const [enabled,enable]=useState(()=>read('hotelLayer2027',false))
 const [data,setData]=useState(null)
 const [failed,fail]=useState(false)
 const [filters,filter]=useState(emptySearch)
 const [bounds,setBounds]=useState(null)
 const [custom,setCustom]=useState(null)
 useEffect(()=>{store('hotelLayer2027',enabled)},[enabled])
 useEffect(()=>{
   if(!explore||!enabled||data||failed)return
   const controller=new AbortController()
   fetch(import.meta.env.BASE_URL+'hotels.json',{signal:controller.signal})
    .then(response=>{
      if(!response.ok)throw Error('Hotel data unavailable')
      return response.json()
    })
    .then(({date,hotels})=>setData({date,items:hotels.map(prepareHotel)}))
    .catch(()=>{if(!controller.signal.aborted)fail(true)})
   return ()=>controller.abort()
 },[enabled,explore,data,failed])
 const area=filters.area?bounds:null
 const results=useMemo(()=>enabled&&data?findHotels(data.items,filters,area):none,[data,enabled,filters,area])
 const counts=useMemo(()=>{
   const total=venues.map(()=>0)
   for(const h of results)total[h.v]++
   return total
 },[results])
 return {enabled,enable,filters,filter,results,counts,setBounds,custom,setCustom,
   date:data?.date,failed,retry:()=>fail(false)}
}

const label=h=>h.name||'Unnamed hotel'
const distance=h=>h.km<1?Math.round(h.km*1000)+' m':h.km.toFixed(1)+' km'
function HotelDetails({hotel,stay,places,edit,focusPlace,close}){
 const saved=savedHotel(hotel,places)
 const {date,until}=stay
 const phone=hotel.phone?.replace(/[^+0-9]/g,'')
 return <section className="hotelDetails">
   <div className="hotelHeading">
    <strong>{label(hotel)}</strong>
    <button aria-label="Back to hotels" onClick={close}><X/></button>
   </div>
   <p>{distance(hotel)} from {venues[hotel.v][1]} · {venues[hotel.v][0]}</p>
   {hotel.address&&<p>{hotel.address}</p>}
   <div className="hotelLinks">
    <a href={googleMap(hotel)} target="_blank" rel="noreferrer">Google Maps <ArrowUpRight/></a>
    <a href={directions(hotel)} target="_blank" rel="noreferrer">Directions <ArrowUpRight/></a>
    {hotel.website&&/^https?:\/\//.test(hotel.website)&&<a href={hotel.website} target="_blank" rel="noreferrer"><Globe/>Website</a>}
    {phone&&<a href={'tel:'+phone}><Phone/>{hotel.phone}</a>}
   </div>
   <div className="hotelActions">
    <button className="solid" onClick={()=>saved?focusPlace(saved):edit({point:hotel.point,
       name:label(hotel),category:'Hotel',date:date||'',until:until||''})}>
       {saved?<><Check/>View saved</>:<><Plus/>Save to trip</>}
    </button>
    <a href={booking(hotel,stay)} target="_blank" rel="noreferrer">Booking.com <ArrowUpRight/></a>
   </div>
   <small>{date?short(date)+' – '+short(until)+' · ':''}Check price and availability on Booking.com</small>
 </section>
}

export function HotelDirectory({hotels,stays,selected,places,edit,focusPlace}){
 const {filters,results,change,pick,chosen,custom,failed,date,retry}=hotels
 const {city,radius,query,area}=filters
 const filtered=city!==''||radius!==10||query||area
 return <div className="hotelDirectory">
  {chosen&&<HotelDetails hotel={chosen} stay={hotelStay(chosen.v,stays,selected,custom)}
   {...{places,edit,focusPlace}} close={()=>pick(null)}/>}
  <div className="hotelSearch">
   <label><Search/><input type="search" value={query} aria-label="Search hotels" placeholder="Search hotels, cities or stadiums" onChange={e=>change({query:e.target.value})}/></label>
   <div className="hotelFilters">
    <select aria-label="Hotel venue" value={city} onChange={e=>change({city:e.target.value,area:false})}>
     <option value="">All venues</option>
     {venues.map(([name],i)=><option key={name} value={i}>{name}</option>)}
    </select>
    <select aria-label="Distance from stadium" value={radius} onChange={e=>change({radius:+e.target.value})}>
     {[1,3,5,10].map(n=><option key={n} value={n}>{n} km</option>)}
    </select>
    <button aria-label="Search this area" title="Limit results to the visible map" aria-pressed={area} onClick={()=>change({area:!area})}><Scan/>{area?'This area':'Search area'}</button>
   </div>
   <div className="hotelHeading">
    <strong role="status">{failed?'Hotel data unavailable':!date?'Loading hotels…':results.length+' '+(results.length===1?'hotel':'hotels')}</strong>
    {filtered?<button onClick={()=>change(emptySearch)}>Clear filters</button>:<small>Within 10 km · Nearest first</small>}
   </div>
  </div>
  {failed?<button className="solid" onClick={retry}>Retry</button>:date&&!results.length&&<p>No hotels match. Try a wider radius, another venue or clear the search.</p>}
  {results.map(h=><button key={h.id} className="hotelRow" aria-pressed={chosen===h} onClick={()=>pick(h)}>
    <span className="hotelIcon"><BedDouble/></span>
    <span><b>{label(h)}</b><small>{venues[h.v][0]} · {venues[h.v][1]}</small></span>
    <span className="hotelDistance">{distance(h)}</span><ChevronRight/>
   </button>)}
 </div>
}

export function HotelCredit({date}){
 return <><span>Direct distance{date&&<time dateTime={date}> · {date}</time>}</span>
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors <ArrowUpRight/></a></>
}
