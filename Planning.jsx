import React,{useEffect,useRef,useState} from 'react'
import {X,ChevronLeft,ChevronRight,ChevronDown,ChevronUp,Plane,Car,Trophy,Sun,ArrowUpRight,BedDouble,LogIn,LogOut,Trash2} from 'lucide-react'
import {placeTotal} from './places.js'
import {venues} from './data'
import {flight,hotelCity,hotelLink,itinerary,mapsLink,nights,shift,short} from './planner'

const count=(n,word)=>n+' '+word+(n===1?'':'s')

export function Timeline({journey,onDay,selected}){
 const strip=useRef()
 const [folded,fold]=useState(false)
 const {days,nights}=journey
 useEffect(()=>{
   const el=strip.current?.querySelector('[aria-pressed=true]')
   if(el)el.scrollIntoView({inline:'center',block:'nearest'})
   else if(strip.current)strip.current.scrollTo({left:0,behavior:"instant"})
 },[selected,folded,days[0].date])
 function scroll(direction){
   strip.current.scrollBy({left:direction*strip.current.clientWidth*.8,behavior:'smooth'})
 }
 return <section className="timeline" aria-label="Trip timeline">
   <div className="timeHead">
    <button onClick={()=>fold(!folded)} aria-expanded={!folded}>Timeline {folded?<ChevronUp/>:<ChevronDown/>}</button>
    <span>{short(days[0].date)} – {short(days.at(-1).date)} · {count(nights,'night')}</span>
    {!folded&&<><button aria-label="Earlier days" onClick={()=>scroll(-1)}><ChevronLeft/></button><button aria-label="Later days" onClick={()=>scroll(1)}><ChevronRight/></button></>}
   </div>
   {!folded&&<div className="strip" ref={strip}>
    {days.map(({date,moves,matches,stay,index,places},i)=>{
      const move=moves[0],game=matches[0]
      const city=venues[stay.v][0]
      const kind=game?'matchDay':move?'transferDay':'idleDay'
      const Icon=game?Trophy:move?flight(move.type)?Plane:Car:i===0?LogIn:i===days.length-1?LogOut:Sun
      const label=game?(matches.length===1?'Match':matches.length+' matches'):move?flight(move.type)?'Flight':'Road':i===0?'Arrival':i===days.length-1?'Departure':'Free day'
      const details=[...places.map(p=>p.name),...matches.map(g=>g.title+' in '+venues[g.v][0]),...moves.map(l=>l.type==='road'?'Road to '+city:l.from+' → '+l.to),city].join(' · ')
      return <button key={date} className={kind} title={details} aria-pressed={date===selected} onClick={()=>onDay(date,index)}>
        <b>{short(date)}{places.length>0&&<em className="dayPlaces">+{places.length}</em>}</b><span><Icon/>{label}{move&&game&&(flight(move.type)?<Plane/>:<Car/>)}</span>
        <small>{game?matches.map(g=>venues[g.v][0]).join(' / '):places[0]?.name||city}</small>
      </button>
    })}
   </div>}
 </section>
}

export function Dialog({title,close,children}){
 const dialog=useRef()
 useEffect(()=>{const el=dialog.current;el.showModal();return ()=>el.close()},[])
 return <dialog ref={dialog} aria-label={title} onCancel={close} onClick={e=>{if(e.target===dialog.current)close()}}>
  <div className="modalBody"><div className="modalHead"><strong>{title}</strong><button aria-label="Close" onClick={close}><X/></button></div>
   {children}
  </div>
 </dialog>
}
function StaySearch({stay,addPlace,onMap}){
 const {v,arrival,departure}=stay
 const [start,checkIn]=useState(arrival)
 const [end,checkOut]=useState(departure>arrival?departure:shift(arrival,1))
 const [adults,set]=useState(1)
 const ok=start&&end&&start<end
 return <section className="staySearch">
  <strong><BedDouble/>{venues[v][0]} <small>{stay.count?count(stay.count,'night')+' planned':'Day visit'}</small></strong>
  <p>{venues[v][1]} · Search area near {hotelCity(v)}</p>
  <div className="formGrid">
   <label>Check-in<input type="date" value={start} onChange={e=>checkIn(e.target.value)}/></label>
   <label>Check-out<input type="date" value={end} onChange={e=>checkOut(e.target.value)}/></label>
   <label>Adults<select value={adults} onChange={e=>set(+e.target.value)}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
  </div>
  <div className="quickDates">
   <button disabled={!start} onClick={()=>checkIn(shift(start,-1))}>1 night earlier</button>
   <button disabled={!end} onClick={()=>checkOut(shift(end,1))}>1 night later</button>
   <button onClick={()=>{checkIn(arrival);checkOut(departure>arrival?departure:shift(arrival,1))}}>Reset</button>
  </div>
  <div className="bookingLinks">
   {ok&&<button type="button" onClick={()=>onMap({v,arrival:start,departure:end,adults})}>View on map</button>}
   {ok?<a className="primary" href={hotelLink(v,start,end,adults)} target="_blank" rel="noopener noreferrer">Booking.com · {count(nights(start,end),'night')} <ArrowUpRight/></a>:<b role="alert">Choose a check-out after check-in.</b>}
   <a href={mapsLink('Hotels near '+venues[v][1]+', '+hotelCity(v))} target="_blank" rel="noopener noreferrer">Near stadium <ArrowUpRight/></a>
   {ok&&<button type="button" onClick={()=>addPlace({category:'Hotel',date:start,until:end,v})}>Add hotel</button>}
  </div>
 </section>
}
export function Hotel({stays,plan,update,cityOnly,addPlace,onMap}){
 return <>
  {!cityOnly&&<div className="paddingDays">
   {['early','late'].map((k,i)=><label key={k}>{i?'Nights after last match':'Nights before first match'}
    <select value={plan[k]??1} onChange={e=>update({[k]:+e.target.value})}>
     {Array.from({length:15},(_,j)=><option key={j}>{j}</option>)}
    </select>
   </label>)}
  </div>}
  <p className="intro">Stay dates follow your transfers. Adjust individual search dates below without changing the itinerary. Check rates and availability on Booking.com for one room.</p>
  {stays.map(s=><StaySearch onMap={onMap} addPlace={addPlace} key={[s.i,s.arrival,s.departure].join('.')} stay={s}/>)}
 </>
}
const categories=['Flights','Hotels','Road transfers','Match tickets','Other']
const money=(n,currency)=>n.toLocaleString(currency==='INR'?'en-IN':'en-ZA',{style:'currency',currency,maximumFractionDigits:0})
function totals(budget={},places=[],divisor=1){
 const amount=categories.reduce((n,key)=>n+Number(budget[key]||0),placeTotal(places))/divisor
 if(!amount)return '—'
 const currency=budget.unit||'INR'
 const other=currency==='INR'?'ZAR':'INR'
 const rate=+budget.rate
 const converted=currency==='INR'?amount/rate:amount*rate
 return money(amount,currency)+(rate>0?' ≈ '+money(converted,other):'')
}
export function Budget({budget={},update,places}){
 const [message,set]=useState('')
 const request=useRef()
 useEffect(()=>()=>request.current?.abort(),[])
 const patch=values=>update({budget:{...budget,...values}})
 const unit=budget.unit||'INR'
 async function refresh(){
  request.current?.abort()
  const control=new AbortController()
  request.current=control
  set('Fetching rate…')
  try{
   const response=await fetch('https://api.frankfurter.dev/v2/rate/ZAR/INR',{signal:AbortSignal.any([control.signal,AbortSignal.timeout(8000)])})
   if(!response.ok)throw Error()
   const {rate,date}=await response.json()
   if(control.signal.aborted)return
   if(!(rate>0))throw Error()
   update(prev=>({budget:{...prev.budget,rate,asOf:date}}))
   set('')
  }catch{if(!control.signal.aborted)set('Rate unavailable. Enter it manually.')}
 }
 return <>
  <p className="intro">Optional estimates for the whole route. Enter additional costs in one currency. Costs on saved places are included automatically, even if shortlisted. Save a route to include its budget in comparisons.</p>
  <div className="budget">
   <label>Entry currency<select value={unit} onChange={e=>patch({unit:e.target.value})} disabled={placeTotal(places)>0||categories.some(k=>+budget[k]>0)}><option>INR</option><option>ZAR</option></select></label>
   {categories.map(k=><label key={k}>{k}<input type="number" min="0" step="any" placeholder="0" value={budget[k]??''} onChange={e=>{if(+e.target.value>=0)patch({[k]:e.target.value})}}/></label>)}
   {placeTotal(places)>0&&<div>Saved place costs (included)<b>{money(placeTotal(places),unit)}</b></div>}
   <label>INR per ZAR<input type="number" step="any" min="0" placeholder="Optional" value={budget.rate??''} onChange={e=>{request.current?.abort();set('');if(+e.target.value>=0)patch({rate:e.target.value,asOf:null})}}/></label>
   <div><button onClick={refresh}>Get reference rate</button><small>{message||(budget.asOf?'Frankfurter · '+budget.asOf:'Or enter a rate manually')}</small></div>
   <label>Split between<select value={budget.people||1} onChange={e=>patch({people:+e.target.value})}>
    {Array.from({length:20},(_,i)=><option key={i} value={i+1}>{i+1} {i?'people':'person'}</option>)}
   </select></label>
   <strong>Total <span>{totals(budget,places)}</span></strong>
   {budget.people>1&&<strong>Per person <span>{totals(budget,places,budget.people)}</span></strong>}
  </div>
 </>
}

export function RouteManager({plan,saved,save,load}){
 const [name,setName]=useState('')
 const [remove,confirm]=useState(null)
 const rows=[['Matches',j=>j.route.length],['Cities',j=>j.cities],['Flight legs',j=>j.flights],['Road legs',j=>j.legs.filter(l=>l.type==='road').length],['Nights',j=>j.nights],['Direct km',j=>j.km.toLocaleString()],['Places',(_,p)=>p.places?.length||0],['Budget',(_,p)=>totals(p.budget,p.places)],['Stops',j=>j.route.map(g=>g.date+' · '+venues[g.v][0]).join('\n')]]
 const plans=[{name:'Current route',plan},...saved].map(item=>({...item,journey:itinerary(item.plan)}))
 const duplicate=saved.some(item=>item.name.toLowerCase()===name.trim().toLowerCase())
 return <>
  <p className="intro">Save a copy before editing your route. Opening a saved copy replaces the current plan. Copies stay in this browser.</p>
  <form className="saveForm" onSubmit={e=>{e.preventDefault();if(!name.trim()||duplicate||(!plan.ids.length&&!plan.places?.length))return;save([{name:name.trim(),plan},...saved]);setName('')}}>
   <input aria-label="Route name" maxLength={36} value={name} placeholder="Name this route" onChange={e=>setName(e.target.value)}/>
   <button className="primary" disabled={!name.trim()||duplicate||(!plan.ids.length&&!plan.places?.length)}>Save copy</button>
  </form>
  {duplicate&&<p>Choose a different name.</p>}
  <div className="compare"><table><thead><tr><th>Compare</th>{plans.map(({name},i)=><th key={i}>{name}</th>)}</tr></thead>
   <tbody>{rows.map(([title,value])=><tr key={title}><th>{title}</th>{plans.map(({journey,plan},i)=><td key={i}>{value(journey,plan)}</td>)}</tr>)}
   <tr><th/><td><button onClick={()=>load({ids:[],dates:{}})}>Start new</button></td>
   {saved.map((s,i)=><td key={s.name}><div><button onClick={()=>load(s.plan)}>Open</button>
    {remove===s.name?<button onClick={()=>{save(saved.filter(item=>item!==s));confirm(null)}}>Delete copy?</button>:<button aria-label={'Delete '+s.name} onClick={()=>confirm(s.name)}><Trash2/></button>}</div></td>)}</tr>
   </tbody></table></div>
 </>
}
