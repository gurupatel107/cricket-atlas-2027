import React,{useState,useRef,useLayoutEffect,useEffect} from 'react'
import {Plus,Minus,Maximize,X,Layers,Plane,BedDouble,Camera} from 'lucide-react'
import {venues} from './data'
import {airports,cities} from './travel.js'
import {flight,mapsLink,hotelCity,read,store} from './planner'
import {SymbolPin} from './Places.jsx'
import {layoutLabels} from './labels'
import {atlas,points,project} from './atlas'

function Stadium(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round"><ellipse cx="12" cy="11" rx="10" ry="4"/><path d="M2 11l2 7q8 5 16 0l2-7M8 15l1 5m7-5-1 5M6 7V3l3 1M17 7V3l3 1"/></svg>}
const defaults={stadiums:true,route:true,flights:true,roads:true,airports:false,hotels:false,sights:false,km:false,dates:false,tilted:false}
const names={stadiums:'Stadiums',route:'Selected route',flights:'Flight legs',roads:'Road transfers',airports:'City airports',hotels:'Find hotels',sights:'Local attractions',km:'Distances',dates:'Match dates',tilted:'3D tilt'}
export function MapView({route,active,choose,toggle,legs,travel,focus,openHotel,showLeg,places,hidden,hide,focusPlace}){
 const [layers,change]=useState(()=>({...defaults,...read('layers2027',{})}))
 const [menu,open]=useState(false)
 useEffect(()=>{store('layers2027',layers)},[layers])
 const tilt=layers.tilted ? 0.69 : 0,cos=Math.cos(tilt)
 const extras=layers.hotels||layers.sights||layers.airports

 const canvas=useRef(),engine=useRef(),drag=useRef()
 const [size,resize]=useState([1,1]),[view,set]=useState([1,0,0])
 const [w,h]=size,[z,dx,dy]=view
 const s=Math.min(w/990,Math.max(1,h-(extras?84:42))/(855*cos))*z,x=w/2+dx,y=(h-(extras?70:42))*.51+dy
 const reset=()=>set([1,0,0])
 useLayoutEffect(()=>{
 engine.current=atlas(canvas.current)
 const observer=new ResizeObserver(([{contentRect:r}])=>{resize([r.width,r.height]);reset()})
 observer.observe(canvas.current.parentNode)
 return ()=>{observer.disconnect();engine.current.dispose()}
 },[])
 useLayoutEffect(()=>engine.current.draw({w,h,x,y,s,tilt},route,legs,layers,travel),[w,h,x,y,s,tilt,route,legs,layers,travel])
 useEffect(()=>{if(active||focus){const [u,v]=points[(active||focus).v];if(u*s+x<75||u*s+x>w-75||v*s*cos+y<75||v*s*cos+y>h-95)reset()}},[active,focus])
 function zoom(f){const n=Math.min(5,Math.max(1,z*f));set(n===1?[1,0,0]:[n,dx*n/z,dy*n/z])}
 const mobile=w<600
 const pins=[],distances=[]
 points.forEach(([u,v],i)=>{
   const [city,ground,,,a,b]=venues[i],on=(active||focus)?.v===i
   const numbers=route.flatMap((g,j)=>g.v===i?[j+1]:[])
   const selected=layers.route&&numbers.length>0
   const tools=extras&&(!route.length||numbers.length>0)
   if(!layers.stadiums&&!selected&&!on&&!tools)return
   const ox=a*b?a*(mobile?8:13):0,oy=a*b?b*(mobile?13:17):0
   const px=x+u*s+ox,py=y+v*s*cos+oy
   if(px<0||px>w||py<0||py>h)return
   const width=Math.max(city.length*(mobile?6:9)+4,tools?(mobile?75:94):0,layers.dates&&numbers.length>1?90:0)
   const height=(mobile?16:22)+(layers.dates&&numbers.length?13:0)+(tools?25:0)
   pins.push({x:px,y:py,u,v,i,city,ground,on,numbers,selected,tools,a,b,ox,oy,width,height})
 })
 if(layers.route&&layers.km)legs.forEach((l,i)=>{
   if(!l.km||!layers[flight(l.type)?'flights':'roads'])return
   const [a,b]=points[route[i].v],[d,e]=points[route[i+1].v]
   const height=travel&&flight(l.type)?Math.hypot(d-a,e-b)*.3:0
   const px=x+((a+d)/2+(e-b)*.11)*s
   const py=y+(((b+e)/2-(d-a)*.11)*cos-height*Math.sin(tilt)/2)*s
   if(px>=0&&px<w&&py>=0&&py<h)distances.push({x:px,y:py,i,l})
 })
 layoutLabels(pins,distances,w,h,mobile,active)
 return <section className="map" aria-label="South African venue map">
 <canvas ref={canvas} onPointerDown={e=>{open(false);e.target.setPointerCapture(e.pointerId);drag.current=[e.clientX-dx,e.clientY-dy]}} onLostPointerCapture={()=>drag.current=null} onPointerMove={e=>{
 if(!drag.current)return
 const bound=(n,b)=>Math.min(b,Math.max(-b,n))
 set([z,bound(e.clientX-drag.current[0],w*z*.39),bound(e.clientY-drag.current[1],h*z*.39)])
 }}/>
 {[[ -273,-190,'Namibia'],[0,-250,'Botswana'],[170,53,'Lesotho'],[-55,-18,'South Africa'],[-416,143,'Atlantic Ocean'],[383,292,'Indian Ocean']].map(([u,v,name],i)=><span key={name} className={'place p'+i} style={{left:x+u*s,top:y+v*s*cos}}>{name}</span>)}
 <svg className="guides" aria-hidden="true">
  {pins.map(({x,y,width,height,left,top,i})=>{
   const endX=Math.max(left,Math.min(x,left+width))
   const endY=Math.max(top,Math.min(y,top+height))
   return Math.hypot(x-endX,y-endY)>(mobile?20:32)&&<line key={i} x1={x} y1={y} x2={endX} y2={endY}/>
  })}
 </svg>
 {distances.map(({left,top,i,l})=><button key={i} className="km" title={'Stop '+(i+1)+' to '+(i+2)+' · direct distance'} style={{left,top}} onClick={()=>showLeg(i)}>{l.km} km</button>)}
 {pins.map(({u,v,i,city,ground,on,numbers,selected,tools,ox,oy,width,left,top,x:px})=>{
 return <div className={'marker '+(selected?'stop ':'')+(on?'active':'')} key={city} style={{left:x+u*s,top:y+v*s*cos}}>
 <button title={ground+' · '+city} aria-label={city+' venue'} onClick={()=>choose(i)} style={{left:ox,top:oy}}>
 {selected?numbers[0]:layers.stadiums||on?<Stadium/>:layers.airports?<Plane/>:layers.hotels?<BedDouble/>:<Camera/>}
 {selected&&numbers.length>1&&<small>{numbers.slice(1).join(' · ')}</small>}
 </button>
 <div className="mapLabel" style={{width,left:left-x-u*s,top:top-y-v*s*cos,textAlign:left+width<px?'right':left>px?'left':'center'}}>
  <button onClick={()=>choose(i)}>{city}</button>
  {layers.dates&&numbers.length>0&&<b title={numbers.map(n=>route[n-1].date).join(', ')}>{numbers.slice(0,2).map(n=>route[n-1].date).join(' · ')}{numbers.length>2?' +'+(numbers.length-2):''}</b>}
  {tools&&<div className="pinTools">
   {layers.airports&&<a href={mapsLink(cities[airports[i]]+' airport '+airports[i])} target="_blank" rel="noreferrer" title={'Airport for '+city}><Plane/>{airports[i]}</a>}
   {layers.hotels&&<button title={'Hotels in '+city} onClick={()=>openHotel(i)}><BedDouble/></button>}
   {layers.sights&&<a title={'Attractions in '+city} href={mapsLink('Tourist attractions in '+hotelCity(i))} target="_blank" rel="noreferrer"><Camera/></a>}
  </div>}
 </div></div>
 })}
 {!hidden&&places.map(p=>{
  if(!p.point)return null
  const [u,v]=project(p.point)
  return <button key={p.id} className="atlasPlace" style={{left:x+u*s,top:y+v*s*cos}} title={p.name} aria-label={'Explore '+p.name} onClick={()=>focusPlace(p)}><SymbolPin category={p.category}/></button>
 })}
 {!active&&<div className="mapTitle"><h1><img alt="" src={import.meta.env.BASE_URL+"flags/za.svg"}/> South Africa</h1><div>8 venues <b>·</b> 41 matches</div></div>}
 <div className="controls"><button aria-label="Zoom in" onClick={()=>zoom(1.4)}><Plus/></button><button aria-label="Zoom out" onClick={()=>zoom(1/1.4)}><Minus/></button><button aria-label="Fit map" onClick={reset}><Maximize/></button></div>
 <button className="layerButton" aria-label="Map layers" aria-expanded={menu} onClick={()=>open(!menu)}><Layers/>Layers</button>
 {menu&&<div className="layerPanel" onKeyDown={e=>{if(e.key==='Escape')open(false)}}>
 <div><strong>Map layers</strong><button onClick={()=>open(false)} aria-label="Close layers"><X/></button></div>
 {Object.entries(names).map(([k,name])=><label key={k}><input type="checkbox" checked={layers[k]} onChange={()=>change({...layers,[k]:!layers[k]})}/>{name}</label>)}
 <label><input type="checkbox" checked={!hidden} onChange={()=>hide(!hidden)}/>Saved places</label>
 <button onClick={()=>{change(defaults);hide(false)}}>Reset layers</button>
 </div>}
 {active&&<div className="detail"><div><strong>{venues[active.v][1]}</strong><p>{active.date} · {active.title}{active.stage==='Super 7'?' (seeded)':''}</p></div>
 <button onClick={()=>toggle(active)}>{route.includes(active)?'Remove':'Add to route'}</button>
 <button aria-label="Close preview" onClick={()=>choose(null)}><X/></button></div>}
 <div className="legend">{layers.stadiums&&<><i/> Venue</>} {layers.route&&<><i className="stopDot"/> Stop</>}
 {travel&&layers.route&&layers.flights&&<><span className="air"/>Flight</>}
 {travel&&layers.route&&layers.roads&&<><span/>Road</>}
 </div>
 <a className="credit" href="https://www.amcharts.com/" target="_blank" rel="noreferrer">amCharts</a>
 </section>
}
