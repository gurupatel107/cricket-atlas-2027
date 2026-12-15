import React,{useState,useRef,useLayoutEffect,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Plus,Minus,Maximize,MapPin,Route,CalendarDays,ChevronDown,X,Check,Trophy,ArrowUpRight,Navigation2,SlidersHorizontal} from 'lucide-react'
import '@fontsource-variable/manrope'
import '@fontsource-variable/space-grotesk'
import './style.css'
import {games,teams,venues,source} from './data'
import {Travel} from './Travel.jsx'
import {leg} from './travel.js'
import {atlas,points} from './atlas'

function Stadium(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><ellipse cx="12" cy="11" rx="10" ry="4"/><path d="M2 11l2 7q8 5 16 0l2-7M8 15l1 5m7-5-1 5M6 7V3l3 1M17 7V3l3 1"/></svg>}
function Flag({team}){return teams[team]?.startsWith('Qualifier')?<b className="unknown">?</b>:<img alt="" src={import.meta.env.BASE_URL+'flags/'+team+'.svg'}/>}
function distance(a,b){
 const [,,x,y]=venues[a.v],[,,u,v]=venues[b.v],r=Math.PI/180
 return 12742*Math.asin(Math.sqrt(Math.sin((y-v)*r/2)**2+Math.cos(y*r)*Math.cos(v*r)*Math.sin((x-u)*r/2)**2))
}
function MapView({route,active,choose,toggle,legs,travel}){
 const canvas=useRef(),engine=useRef(),drag=useRef()
 const [size,resize]=useState([1,1]),[view,set]=useState([1,0,0])
 const [w,h]=size,[z,dx,dy]=view
 const s=Math.min(w/990,Math.max(1,h-42)/855)*z,x=w/2+dx,y=(h-42)*.51+dy
 const reset=()=>set([1,0,0])
 useLayoutEffect(()=>{
 engine.current=atlas(canvas.current)
 const observer=new ResizeObserver(([{contentRect:r}])=>{resize([r.width,r.height]);reset()})
 observer.observe(canvas.current.parentNode)
 return ()=>{observer.disconnect();engine.current.dispose()}
 },[])
 useLayoutEffect(()=>engine.current.draw({w,h,x,y,s},route,travel?legs:[]),[w,h,x,y,s,route,legs,travel])
 useEffect(()=>{if(active){const [u,v]=points[active.v];if(u*s+x<75||u*s+x>w-75||v*s+y<75||v*s+y>h-95)reset()}},[active])
 function zoom(f){const n=Math.min(5,Math.max(1,z*f));set(n===1?[1,0,0]:[n,dx*n/z,dy*n/z])}
 const mobile=w<600
 return <section className="map" aria-label="South African venue map">
 <canvas ref={canvas} onPointerDown={e=>{e.target.setPointerCapture(e.pointerId);drag.current=[e.clientX-dx,e.clientY-dy]}} onLostPointerCapture={()=>drag.current=null} onPointerMove={e=>{
 if(!drag.current)return
 const bound=(n,b)=>Math.min(b,Math.max(-b,n))
 set([z,bound(e.clientX-drag.current[0],w*z*.39),bound(e.clientY-drag.current[1],h*z*.39)])
 }}/>
 {[[ -273,-190,'Namibia'],[0,-250,'Botswana'],[170,53,'Lesotho'],[-55,-18,'South Africa'],[-416,143,'Atlantic Ocean'],[383,292,'Indian Ocean']].map(([u,v,name],i)=><span key={name} className={'place p'+i} style={{left:x+u*s,top:y+v*s}}>{name}</span>)}
 {points.map(([u,v],i)=>{
 const [city,ground,,,a,b]=venues[i],on=active?.v===i
 const numbers=route.flatMap((g,j)=>g.v===i?[j+1]:[])
 const shift=mobile?16:23
 const lx=(i===0&&mobile?0:a)*shift,ly=b*shift
 return <div className={'marker '+(numbers.length?'stop ':'')+(on?'active':'')} key={city} style={{left:x+u*s,top:y+v*s}}>
 <button title={ground+' · '+city} aria-label={city+' venue'} onClick={()=>choose(i)} style={{left:a*b?Math.sign(a)*(mobile?8:13):0,top:a*b?Math.sign(b)*(mobile?13:17):0}}>
 {numbers.length?numbers[0]:<Stadium/>}
 {numbers.length>1&&<small>{numbers.slice(1).join(' · ')}</small>}
 <span style={{left:'calc(50% + '+lx+'px)',top:'calc(50% + '+ly+'px)',transform:'translate('+(lx<0?'-100%':lx?'0%':'-50%')+','+(lx?'-50%':'0%')+')'}}>{city}</span>
 </button></div>
 })}
 {!active&&<div className="mapTitle"><h1><Flag team="za"/> South Africa</h1><div>8 venues <b>·</b> 41 matches</div></div>}
 <div className="controls"><Navigation2 size={24} fill="white"/><button aria-label="Zoom in" onClick={()=>zoom(1.4)}><Plus/></button><button aria-label="Zoom out" onClick={()=>zoom(1/1.4)}><Minus/></button><button aria-label="Fit map" onClick={reset}><Maximize/></button></div>
 {active&&<div className="detail"><div><strong>{venues[active.v][1]}</strong><p>{active.date} · {active.title}{active.stage==='Super 7'?' (seeded)':''}</p></div>
 <button onClick={()=>toggle(active)}>{route.includes(active)?'Remove':'Add to route'}</button>
 <button aria-label="Close preview" onClick={()=>choose(null)}><X/></button></div>}
 <div className="legend"><i/> Venue <i/> Stop
 {travel&&<><span className="air"/>Flight<span/>Road</>}
 </div>
 <a className="credit" href="https://www.amcharts.com/" target="_blank" rel="noreferrer">amCharts</a>
 </section>
}

function App(){
 const [selectedIds,save]=useState(()=>{
   try {
     const stored=JSON.parse(localStorage.trip2027)
     return Array.isArray(stored)?stored:[]
   } catch {return []}
 })
 const [trip,tab]=useState(false),[active,select]=useState(null),[team,filter]=useState(''),[venue,where]=useState(''),[stage,phase]=useState('')
 const [travel,setTravel]=useState(()=>{
   try{return localStorage.travel2027!=='off'}catch{return true}
 })
 useEffect(()=>{try{localStorage.travel2027=travel?'on':'off'}catch{}},[travel])
 // Use fixture order for the sidebar, map and saved route, including legacy selections.
 const route=React.useMemo(()=>games.filter(g=>selectedIds.includes(g.id)),[selectedIds])
 const legs=React.useMemo(()=>route.slice(1).map((g,i)=>leg(route[i],g)),[route])
 const ids=React.useMemo(()=>route.map(g=>g.id),[route])
 const shown=trip?route:games.filter(g=>(!team||[g.a,g.b].includes(team))&&(venue===''||g.v===+venue)&&(!stage||g.stage===stage))
 const list=useRef()
 useEffect(()=>{try{localStorage.trip2027=JSON.stringify(ids)}catch{}},[ids])
 useLayoutEffect(()=>{list.current.scrollTop=0},[team,venue,stage,trip])
 function toggle(g){select(null);save(ids.includes(g.id)?ids.filter(id=>id!==g.id):[...ids,g.id])}
 function choose(i){
 if(i===null)return select(null)
 tab(false);filter('');phase('');where(String(i));select(games.find(g=>g.v===i));list.current.scrollTop=0
 }
 function dropdown(value,fn,label,items){return <label><select aria-label={label} value={value} onChange={e=>{fn(e.target.value);select(null)}}><option value="">{label}</option>{Object.entries(items).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select><ChevronDown/></label>}
 return <><header><div className="brand"><svg width="38" height="38" viewBox="0 0 40 40"><circle cx="20" cy="20" r="19" fill="#ffc748"/><g stroke="#092834" strokeWidth="2" fill="none" transform="rotate(36 20 20)"><path d="M16 1Q23 20 16 39M24 1Q31 20 24 39"/><path d="M20 1Q27 20 20 39" strokeDasharray="2 2"/></g></svg>Cricket Atlas</div>
 <div className="event">Men’s Cricket World Cup <b>2027</b></div>
 <div className="dates"><CalendarDays/>7 Oct – 21 Nov 2027</div>
 <button className="routeBtn" onClick={()=>tab(!trip)}><Route/> My route <b>{ids.length}</b></button></header>
 <main><MapView {...{route,active,choose,toggle,travel,legs}}/>
 <aside><nav><button className={!trip?'current':''} onClick={()=>tab(false)}><CalendarDays/>Matches</button><button className={trip?'current':''} onClick={()=>tab(true)}><Route/>My route <b>{ids.length}</b></button></nav>
 {trip?<div className="summary"><b>{ids.length} stops · {Math.round(route.slice(1).reduce((t,g,i)=>t+distance(route[i],g),0)).toLocaleString()} km direct</b><button className="switch" role="switch" aria-checked={travel} onClick={()=>setTravel(!travel)}>Travel options <span/></button></div>:
 <div className="filters">{dropdown(team,filter,'All teams',teams)}{dropdown(venue,where,'All venues',venues.map(v=>v[0]))}{dropdown(stage,phase,'All stages',Object.fromEntries(['Group stage','Super 7','Knockouts'].map(t=>[t,t])))}</div>}
 <div className="list" ref={list}>
 {!shown.length&&<div className="empty">{trip?<Route/>:<SlidersHorizontal/>}<h3>{trip?'Plan your route':'No matching fixtures'}</h3>{trip?'Use + beside a match to add a stop.':'Try another team, venue or stage.'}<button onClick={()=>{tab(false);where('');filter('');phase('')}}>Show all matches</button></div>}
 {shown.map((g,i)=>{
 const selected=ids.includes(g.id)
 return <React.Fragment key={g.id}>
 {!trip&&(i===0||shown[i-1].month!==g.month)&&<h2>{g.month==='Oct'?'October':'November'} 2027 <span>{shown.filter(m=>m.month===g.month).length} matches</span></h2>}
 {trip&&travel&&i>0&&<Travel key={route[i-1].id} index={i} info={legs[i-1]}/>}
 <article className={active===g?'focused':''}>
 {trip&&<b className="num">{i+1}</b>}
 <button className="game" onClick={()=>select(g)}>
 <div className="date">{g.d.padStart(2,'0')}<small>{g.month}</small></div>
 <div className="match"><strong>{g.a?<><Flag team={g.a}/>{teams[g.a]} <em>vs</em> <Flag team={g.b}/>{teams[g.b]}</>:<><Trophy/>{g.title}</>}</strong>
 <p><MapPin/>{venues[g.v][0]} <span>·</span> {venues[g.v][1]}</p>
 {g.stage==='Super 7'&&<small>Super 7 · Seeded teams, subject to qualification</small>}</div>
 </button>
 <button className={'add '+(selected?'added':'')} title={(selected?'Remove ':'Add ')+g.title+' · '+g.date} onClick={()=>toggle(g)}>{trip?<X/>:selected?<Check/>:<Plus/>}</button>
 </article></React.Fragment>})}
 </div>
 <footer>{trip&&travel?'Routes checked Dec 2026 · Times may change':'South Africa only'} <a href={source} target="_blank" rel="noreferrer">ICC schedule <ArrowUpRight/></a></footer>
 </aside></main></>
}
createRoot(document.getElementById('root')).render(<App/>)
