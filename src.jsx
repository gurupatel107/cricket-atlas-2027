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
import {Places} from './Places.jsx'
import {HotelDirectory,HotelCredit,useHotels} from './HotelDirectory.jsx'
import {emptySearch} from './hotels.js'
import {coordinates,position,onDate} from './places.js'
import {Map,Globe} from 'lucide-react'
import './explore.css'
import './hotels.css'
const Explore=React.lazy(()=>import('./Explore.jsx'))
const noPlaces=[]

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
 const [explore,mode]=useState(()=>read('explore2027',false))
 const [placesTab,showPlaces]=useState(false)
 const directory=useHotels(explore)
 const [hotelTab,showDirectory]=useState(false)
 const [target,aim]=useState(null)
 const [draft,setDraft]=useState(null)
 const [nearby,setNearby]=useState([])
 const [hidden,hide]=useState(()=>read('hidePlaces2027',false))
 const places=plan.places||noPlaces
 const [placeFilter,setPlaceFilter]=useState('')
 const pins=placeFilter?places.filter(p=>p.category===placeFilter):places
 const current=target?.id
 useEffect(()=>{store('explore2027',explore)},[explore])
 useEffect(()=>{store('hidePlaces2027',hidden)},[hidden])
 function switchTab(which){
   showDirectory(which==='hotels')
   if(which!=='hotels'&&hotelTab){
     directory.filter(emptySearch)
     directory.setCustom(null)
   }
   showPlaces(which==='places')
   tab(which==='trip')
   if(which!=='places'){aim(null);setDraft(null);setPlaceFilter('')}
   else{select(null);mode(true)}
 }
 function changeHotels(patch){
   const filters={...directory.filters,...patch}
   directory.filter(filters)
   if('city' in patch||(!filters.area&&('radius' in patch||patch.query===''))){
     const v=filters.city
     aim(v===''?{overview:true}:{point:venues[v].slice(2,4),v,range:filters.radius})
   }else if(target?.hotel||target?.restore)aim(null)
   list.current.scrollTop=0
 }
 function openDirectory(v,custom=null){
   open(null);select(null);mode(true);switchTab('hotels')
   directory.enable(true)
   const suggested=active&&active.v===Number(v)&&v!=null&&!stays.some(s=>s.v===active.v)
   directory.setCustom(custom||(suggested?suggestedStay(active.v,active):null))
   changeHotels({...emptySearch,city:v==null?'':String(v)})
 }
 function toggleHotels(v){
   if(!directory.enabled)return openDirectory(v)
   directory.enable(false)
   if(hotelTab)switchTab('matches')
 }
 function pickHotel(h){
   if(h){
     switchTab('hotels');select(null)
     aim({point:h.point,hotel:h})
   }else aim({restore:true})
   list.current.scrollTop=0
 }
 const hotels={...directory,panel:hotelTab,chosen:target?.hotel,change:changeHotels,
   pick:pickHotel,toggle:toggleHotels,open:openDirectory}
 function showAtlas(){
   if(hotelTab)switchTab('matches')
   mode(false)
 }
 function locate(point){mode(true);aim({point})}
 function edit(place={}){
   switchTab('places')
   const {point,v,...rest}=place
   const initial={name:'',category:'Hotel',date:selected||'',coords:position(point),...rest}
   if(initial.category==='Hotel'&&!initial.id&&!initial.until&&place.point==null&&today?.stay.count){
     initial.date=today.stay.arrival
     initial.until=today.stay.departure
   }
   setDraft(initial)
   if(coordinates(initial.coords))locate(coordinates(initial.coords))
   else if(v!=null)locate(venues[v].slice(2,4))
   list.current.scrollTop=0
 }
 function focusPlace(place){
   switchTab('places');setDraft(null);hide(false)
   setDay(days.some(d=>d.date===place.date)?place.date:null)
   aim({point:place.point,id:place.id})
   requestAnimationFrame(()=>list.current?.querySelector('.currentPlace')?.scrollIntoView({block:'nearest'}))
 }
 function savePlace(place){
   setPlaceFilter('')
   update({places:places.some(p=>p.id===place.id)?places.map(p=>p.id===place.id?place:p):[...places,place]})
   setDraft(null)
   if(place.point)focusPlace(place)
   else aim(null)
 }
 function remove(place){
   update({places:places.filter(p=>p.id!==place.id)})
   if(current===place.id)aim(null)
 }
 function reorder(place,other){
   if(!other)return
   const copy=places.slice()
   copy[places.indexOf(place)]=other
   copy[places.indexOf(other)]=place
   update({places:copy})
 }
 const showLeg=i=>onDay(legs[i].date,i+1)
 const openHotel=v=>open({type:'Hotels',v})
 function changeDeparture(key,date){
  update({dates:{...plan.dates,[key]:date}})
  setDay(date);select(null);aim(null)
 }
 function onDay(date,index){
   switchTab('trip');setDay(date)
   const g=route[index]
   const point=places.find(p=>p.point&&onDate(p,date))
   if(point&&matchDay(g)!==date&&!hidden)aim({point:point.point,id:point.id})
   select(matchDay(g)===date?g:null)
   requestAnimationFrame(()=>{
     const row=list.current?.querySelector('[data-stop="'+index+'"]')
     if(row)row.scrollIntoView({block:'center'})
   })
 }
 function load(next){
   if((ids.length||places.length||plan.budget)&&!saved.some(s=>JSON.stringify(s.plan)===JSON.stringify(plan))&&!window.confirm('Replace the current route? Save a copy first to keep your changes.'))return
   setPlan(next);open(null);setDay(null);select(null);aim(null);setDraft(null);setPlaceFilter('')
   switchTab(next.ids.length?'trip':next.places?.length?'places':'matches')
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

 useLayoutEffect(()=>{list.current.scrollTop=0},[team,venue,stage,trip,placesTab,!!draft])
 function toggle(g){
   setDay(null);select(null);aim(null)
   const next=ids.includes(g.id)?ids.filter(id=>id!==g.id):[...ids,g.id]
   update({ids:next.sort((a,b)=>a-b)})
 }
 function choose(i){
 setDay(null);if(i===null)return select(null)
 switchTab('matches');filter('');phase('');where(String(i));select(games.find(g=>g.v===i));list.current.scrollTop=0
 }
 function dropdown(value,fn,label,items){return <label><select aria-label={label} value={value} onChange={e=>{fn(e.target.value);select(null);setDay(null)}}><option value="">{label}</option>{Object.entries(items).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select><ChevronDown/></label>}
 return <><header><div className="brand"><svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#ffc748"/><g stroke="#092834" strokeWidth="2" fill="none" transform="rotate(36 20 20)"><path d="M16 1Q23 20 16 39M24 1Q31 20 24 39"/><path d="M20 1Q27 20 20 39" strokeDasharray="2 2"/></g></svg>Cricket Atlas</div>
 <div className="event">Men’s Cricket World Cup <b>2027</b></div>
 <div className="viewToggle" role="group" aria-label="Map view">
 <button aria-pressed={!explore} onClick={showAtlas}><Globe/>Atlas</button>
 <button aria-pressed={explore} onClick={()=>mode(true)}><Map/>Explore</button>
 </div>
 <div className="dates"><CalendarDays/>7 Oct – 21 Nov 2027</div>
 <button className="routeBtn" onClick={()=>switchTab(trip?'matches':'trip')}><Route/> My route <b>{ids.length}</b></button></header>
 <main><div className="workspace">
 {explore?<React.Suspense fallback={<div className="explore loading">Loading Explore…</div>}>
 <Explore {...{route,legs,travel,active,focus,choose,toggle,places:pins,current,focusPlace,draft,setDraft,edit,target,hidden,setNearby,placesTab,hotels}} back={showAtlas}/>
 </React.Suspense>:<MapView {...{route,active,choose,toggle,travel,legs,focus,openHotel,showLeg,places:pins,hidden,hide,focusPlace}}/>}
 {days.length>0&&<Timeline key={days[0].date} {...{journey,onDay,selected}}/>}
 </div>
 <aside><nav className={explore?'exploreNav':''}><button className={!trip&&!placesTab&&!hotelTab?'current':''} onClick={()=>switchTab('matches')}><CalendarDays/>Matches</button><button className={trip?'current':''} onClick={()=>switchTab('trip')}><Route/>My route <b>{ids.length}</b></button><button className={placesTab?'current':''} onClick={()=>switchTab('places')}><MapPin/>Places {places.length>0&&<b>{places.length}</b>}</button>
 {explore&&<button className={hotelTab?'current':''} aria-label="Browse hotels" onClick={()=>openDirectory((active||focus)?.v)}><BedDouble/>Hotels</button>}</nav>
 {placesTab||hotelTab?null:trip?<div className="summary"><b>{ids.length} stops · {journey.km.toLocaleString()} km direct</b><button className="switch" role="switch" aria-checked={travel} onClick={()=>setTravel(!travel)}>Travel options <span/></button></div>:
 <div className="filters">{dropdown(team,filter,'All teams',teams)}{dropdown(venue,where,'All venues',venues.map(v=>v[0]))}{dropdown(stage,phase,'All stages',Object.fromEntries(['Group stage','Super 7','Knockouts'].map(t=>[t,t])))}</div>}
 {trip&&<div className="planTools">
  <button onClick={()=>openHotel(null)} disabled={!ids.length}><BedDouble/>Hotels</button>
  <button onClick={()=>open({type:'Budget'})}><Wallet/>Budget</button>
  <button onClick={()=>open({type:'Save & compare'})}><GitCompare/>Save & compare</button>
 </div>}
 {storageError&&<p role="alert">Browser storage unavailable. Changes may be lost on reload.</p>}
 <div className="list" ref={list}>
 {hotelTab?<HotelDirectory {...{hotels,stays,selected,places,edit,focusPlace}}/>:placesTab?<Places {...{places,placeFilter,setPlaceFilter,draft,setDraft,locate,days,edit,remove,reorder,selected,hidden,hide,nearby,explore,focusPlace,current}} save={savePlace} unit={plan.budget?.unit||'INR'}/>:<>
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
 <button className="game" onClick={()=>{aim(null);select(g);setDay(ids.includes(g.id)?matchDay(g):null)}}>
 <div className="date">{g.d.padStart(2,'0')}<small>{g.month}</small></div>
 <div className="match"><strong>{g.a?<><Flag team={g.a}/>{teams[g.a]} <em>vs</em> <Flag team={g.b}/>{teams[g.b]}</>:<><Trophy/>{g.title}</>}</strong>
 <p><MapPin/>{venues[g.v][0]} <span>·</span> {venues[g.v][1]}</p>
 {g.stage==='Super 7'&&<small>Super 7 · Seeded teams, subject to qualification</small>}</div>
 </button>
 <button className={'add '+(selected?'added':'')} title={(selected?'Remove ':'Add ')+g.title+' · '+g.date} onClick={()=>toggle(g)}>{trip?<X/>:selected?<Check/>:<Plus/>}</button>
 </article></React.Fragment>})}</>}
 </div>
 <footer>{hotelTab?<HotelCredit date={directory.date}/>:<>{placesTab?'Saved in this browser':trip&&travel?'Routes checked Dec 2026 · Times may change':'South Africa only'} <a href={source} target="_blank" rel="noreferrer">ICC schedule <ArrowUpRight/></a></>}</footer>
 </aside></main>
 {modal&&<Dialog title={modal.type} close={()=>open(null)}>
 {modal.type==='Hotels'&&<Hotel onMap={stay=>openDirectory(stay.v,stay)} addPlace={place=>{open(null);edit(place)}} {...{plan,update}} cityOnly={modal.v!=null} stays={modal.v==null?stays:stays.some(s=>s.v===modal.v)?stays.filter(s=>s.v===modal.v):[suggestedStay(modal.v,active)]}/>}
 {modal.type==='Budget'&&<Budget places={places} budget={plan.budget} update={update}/>}
 {modal.type==='Save & compare'&&<RouteManager {...{plan,saved,load}} save={setSaved}/>}
 </Dialog>}
 </>
}
createRoot(document.getElementById('root')).render(<App/>)
