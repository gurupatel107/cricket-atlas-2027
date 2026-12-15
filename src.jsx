import React,{useState,useRef,useLayoutEffect,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Plus,MapPin,Route,CalendarDays,ChevronDown,X,Check,Trophy,ArrowUpRight,SlidersHorizontal,Wallet,GitCompare,BedDouble} from 'lucide-react'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import './style.css'
import {games,teams,venues,source} from './data'
import {Travel} from './Travel.jsx'
import {MapView} from './MapView'
import {initialPlan,itinerary,read,store,matchDay,short,shift} from './planner'
import {Timeline,Hotel,Dialog,RouteManager,Budget} from './Planning.jsx'
import './planner.css'

function Flag({team}){return teams[team]?.startsWith('Qualifier')?<b className="unknown">?</b>:<img alt="" src={import.meta.env.BASE_URL+'flags/'+team+'.svg'}/>}
function suggestedStay(v,active){
 const date=matchDay(active?.v===v?active:games.find(g=>g.v===v))
 return {v,arrival:shift(date,-1),departure:shift(date,1),count:2,i:0}
}
function App(){
 const [plan,setPlan]=useState(initialPlan)
 const [saved,setSaved]=useState(()=>read('savedRoutes2027',[]))
 const [modal,open]=useState(null)
 const [selected,setDay]=useState(null)
 const [storageError,fail]=useState(false)
 const update=values=>setPlan(prev=>({...prev,...(typeof values==='function'?values(prev):values)}))
 const journey=React.useMemo(()=>itinerary(plan),[plan])
 const {route,legs,stays,days}=journey
 const ids=plan.ids
 const today=days.find(d=>d.date===selected)
 const focus=today&&today.stay
 const showLeg=i=>onDay(legs[i].date,i+1)
 const openHotel=v=>open({type:'Hotels',v})
 function changeDeparture(key,date){
  update({dates:{...plan.dates,[key]:date}})
  setDay(date);select(null)
 }
 function onDay(date,index){
   tab(true);setDay(date)
   const g=route[index]
   select(matchDay(g)===date?g:null)
   requestAnimationFrame(()=>{
     const row=list.current?.querySelector('[data-stop="'+index+'"]')
     if(row)row.scrollIntoView({block:'center'})
   })
 }
 function load(next){
   if(ids.length&&!saved.some(s=>JSON.stringify(s.plan)===JSON.stringify(plan))&&!window.confirm('Replace the current route? Save a copy first to keep your changes.'))return
   setPlan(next);open(null);setDay(null);select(null);tab(!!next.ids.length)
   filter('');where('');phase('');list.current.scrollTop=0
 }
 const [trip,tab]=useState(false),[active,select]=useState(null),[team,filter]=useState(''),[venue,where]=useState(''),[stage,phase]=useState('')
 const [travel,setTravel]=useState(()=>{
   try{return localStorage.travel2027!=='off'}catch{return true}
 })
 useEffect(()=>{try{localStorage.travel2027=travel?'on':'off'}catch{}},[travel])
 useEffect(()=>{
   const {ids,...rest}=plan
   fail(!store('trip2027',ids)||!store('itinerary2027',rest)||!store('savedRoutes2027',saved))
 },[plan,saved])
 const shown=trip?route:games.filter(g=>(!team||[g.a,g.b].includes(team))&&(venue===''||g.v===+venue)&&(!stage||g.stage===stage))
 const list=useRef()

 useLayoutEffect(()=>{list.current.scrollTop=0},[team,venue,stage,trip])
 function toggle(g){
   setDay(null);select(null)
   const next=ids.includes(g.id)?ids.filter(id=>id!==g.id):[...ids,g.id]
   update({ids:next.sort((a,b)=>a-b)})
 }
 function choose(i){
 setDay(null);if(i===null)return select(null)
 tab(false);filter('');phase('');where(String(i));select(games.find(g=>g.v===i));list.current.scrollTop=0
 }
 function dropdown(value,fn,label,items){return <label><select aria-label={label} value={value} onChange={e=>{fn(e.target.value);select(null);setDay(null)}}><option value="">{label}</option>{Object.entries(items).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select><ChevronDown/></label>}
 return <><header><div className="brand"><svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#ffc748"/><g stroke="#092834" strokeWidth="2" fill="none" transform="rotate(36 20 20)"><path d="M16 1Q23 20 16 39M24 1Q31 20 24 39"/><path d="M20 1Q27 20 20 39" strokeDasharray="2 2"/></g></svg>Cricket Atlas</div>
 <div className="event">Men’s Cricket World Cup <b>2027</b></div>
 <div className="dates"><CalendarDays/>7 Oct – 21 Nov 2027</div>
 <button className="routeBtn" onClick={()=>tab(!trip)}><Route/> My route <b>{ids.length}</b></button></header>
 <main><div className="workspace">
 <MapView {...{route,active,choose,toggle,travel,legs,focus,openHotel,showLeg}}/>
 {days.length>0&&<Timeline key={days[0].date} {...{journey,onDay,selected}}/>}
 </div>
 <aside><nav><button className={!trip?'current':''} onClick={()=>tab(false)}><CalendarDays/>Matches</button><button className={trip?'current':''} onClick={()=>tab(true)}><Route/>My route <b>{ids.length}</b></button></nav>
 {trip?<div className="summary"><b>{ids.length} stops · {journey.km.toLocaleString()} km direct</b><button className="switch" role="switch" aria-checked={travel} onClick={()=>setTravel(!travel)}>Travel options <span/></button></div>:
 <div className="filters">{dropdown(team,filter,'All teams',teams)}{dropdown(venue,where,'All venues',venues.map(v=>v[0]))}{dropdown(stage,phase,'All stages',Object.fromEntries(['Group stage','Super 7','Knockouts'].map(t=>[t,t])))}</div>}
 {trip&&<div className="planTools">
  <button onClick={()=>openHotel(null)} disabled={!ids.length}><BedDouble/>Hotels</button>
  <button onClick={()=>open({type:'Budget'})}><Wallet/>Budget</button>
  <button onClick={()=>open({type:'Save & compare'})}><GitCompare/>Save & compare</button>
 </div>}
 {storageError&&<p role="alert">Browser storage unavailable. Changes may be lost on reload.</p>}
 <div className="list" ref={list}>
 {!shown.length&&<div className="empty">{trip?<Route/>:<SlidersHorizontal/>}<h3>{trip?'Plan your route':'No matching fixtures'}</h3>{trip?'Use + beside a match to add a stop.':'Try another team, venue or stage.'}<button onClick={()=>{tab(false);where('');filter('');phase('')}}>Show all matches</button></div>}
 {shown.map((g,i)=>{
 const selected=ids.includes(g.id)
 return <React.Fragment key={g.id}>
 {!trip&&(i===0||shown[i-1].month!==g.month)&&<h2>{g.month==='Oct'?'October':'November'} 2027 <span>{shown.filter(m=>m.month===g.month).length} matches</span></h2>}
 {trip&&travel&&i>0&&<Travel key={route[i-1].id} index={i} info={legs[i-1]} onDate={changeDeparture}/>}
 {trip&&stays.map((stay,j)=>stay.i===i&&<button key={j} className={'stayLine '+(today?.stay===stay?'here':'')} onClick={()=>openHotel(stay.v)}>
 <BedDouble/>{venues[stay.v][0]} · {short(stay.arrival)}{stay.count?' – '+short(stay.departure):''} <b>{stay.count?stay.count+' night'+(stay.count===1?'':'s'):'Day visit'}</b><ChevronDown/></button>)}
 <article data-stop={i} className={active===g?'focused':''}>
 {trip&&<b className="num">{i+1}</b>}
 <button className="game" onClick={()=>{select(g);setDay(ids.includes(g.id)?matchDay(g):null)}}>
 <div className="date">{g.d.padStart(2,'0')}<small>{g.month}</small></div>
 <div className="match"><strong>{g.a?<><Flag team={g.a}/>{teams[g.a]} <em>vs</em> <Flag team={g.b}/>{teams[g.b]}</>:<><Trophy/>{g.title}</>}</strong>
 <p><MapPin/>{venues[g.v][0]} <span>·</span> {venues[g.v][1]}</p>
 {g.stage==='Super 7'&&<small>Super 7 · Seeded teams, subject to qualification</small>}</div>
 </button>
 <button className={'add '+(selected?'added':'')} title={(selected?'Remove ':'Add ')+g.title+' · '+g.date} onClick={()=>toggle(g)}>{trip?<X/>:selected?<Check/>:<Plus/>}</button>
 </article></React.Fragment>})}
 </div>
 <footer>{trip&&travel?'Routes checked Dec 2026 · Times may change':'South Africa only'} <a href={source} target="_blank" rel="noreferrer">ICC schedule <ArrowUpRight/></a></footer>
 </aside></main>
 {modal&&<Dialog title={modal.type} close={()=>open(null)}>
 {modal.type==='Hotels'&&<Hotel {...{plan,update}} cityOnly={modal.v!=null} stays={modal.v==null?stays:stays.some(s=>s.v===modal.v)?stays.filter(s=>s.v===modal.v):[suggestedStay(modal.v,active)]}/>}
 {modal.type==='Budget'&&<Budget budget={plan.budget} update={update}/>}
 {modal.type==='Save & compare'&&<RouteManager {...{plan,saved,load}} save={setSaved}/>}
 </Dialog>}
 </>
}
createRoot(document.getElementById('root')).render(<App/>)
