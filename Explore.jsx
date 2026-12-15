import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {Maximize,MapPinPlus,ArrowUpRight,X,MapPin} from 'lucide-react'
import {venues} from './data'
import {flight} from './planner'
import {coordinates,groupFor,position} from './places.js'
import {SymbolPin} from './Places.jsx'
import {labelPlacer} from './labels.js'

const style='https://tiles.openfreemap.org/styles/bright'
const pointFor=i=>venues[i].slice(2,4)
const bounds=venues.map((_,i)=>pointFor(i))
// Replace overlapping city names at overview zooms. Keep the original
// labels at street level, where the venue pins show stadium names instead.
function prepareLabels(map){
 const hosts=[...venues.map(v=>v[0]),'East London','Port Elizabeth','Pretoria']
 const name=['coalesce',['get','name:en'],['get','name']]
 for(const layer of map.getStyle().layers){
   if(layer['source-layer']!=='place'||layer.type!=='symbol')continue
   if(/^label_(city|town)/.test(layer.id)){
     map.setPaintProperty(layer.id,'text-opacity',['step',['zoom'],['match',name,hosts,0,1],11,1])
   }
   if(layer.id.startsWith('label_country')){
     const offset=xy=>['case',['==',name,'South Africa'],['literal',xy],['literal',[0,0]]]
     map.setLayoutProperty(layer.id,'text-offset',['step',['zoom'],offset([-6,-1]),3.55,offset([-5,-1.6])])
   }
 }
}

// Measure the rendered pins so offsets, font size and repeated visits are
// included. Reserve space for map controls and previously placed labels.
function positionLabels(host){
 const area=host.getBoundingClientRect()
 const radius=area.width<=600?18:22
 const rect=element=>{
   const r=element.getBoundingClientRect()
   return [r.left-area.left,r.top-area.top,r.width,r.height]
 }
 const occupied=[...host.parentElement.querySelectorAll('.groundPin,.customPin,.draftPin,.customPin small,.exploreTools,.exploreDetail,.pinHint,.maplibregl-ctrl')].map(rect)
 const place=labelPlacer(area.width,area.height,occupied,radius)
 const positions=[]
 for(const label of host.querySelectorAll('.venueLabel')){
   const [left,top,w,h]=rect(label.parentElement)
   const x=left+w/2,y=top+h/2
   if(x<0||y<0||x>area.width||y>area.height)continue
   const [,,width,height]=rect(label)
   const side=Number(label.dataset.side)
   const gap=Math.max(radius,w/2+5)
   const preferred=[side>0?x+gap:x-width-gap,y-height/2]
   const [a,b]=place(x,y,width,height,preferred)
   positions.push([label,Math.round(a-left),Math.round(b-top)])
 }
 for(const [label,x,y] of positions){
   const transform='translate('+x+'px, '+y+'px)'
   if(label.style.transform!==transform)label.style.transform=transform
 }
}
function fit(map,points){
 const box=new maplibregl.LngLatBounds()
 for(const point of points)box.extend(point)
 const compact=map.getContainer().clientWidth<=600
 const options={padding:{top:76,left:45,right:62,bottom:compact?69:55},maxZoom:13,duration:0}
 // On a short phone map, a coast-to-coast route can leave the northern
 // grounds halfway under the toolbar. Include them when the scale is similar.
 if(compact){
   const all=new maplibregl.LngLatBounds().extend(box)
   for(const point of bounds)all.extend(point)
   const routeZoom=map.cameraForBounds(box,options)?.zoom
   const overviewZoom=map.cameraForBounds(all,options)?.zoom
   if(routeZoom-overviewZoom<1){
     map.fitBounds(all,options)
     return
   }
 }
 map.fitBounds(box,options)
}
function Pin({map,point,children,offset=0}){
 const [element]=useState(()=>document.createElement('div'))
 useEffect(()=>{
   const pin=new maplibregl.Marker({element,offset:[offset,-offset]}).setLngLat(point).addTo(map)
   return ()=>pin.remove()
 },[element,map,point[0],point[1],offset])
 return createPortal(children,element)
}
function lines(route,legs,travel){
 return {type:'FeatureCollection',features:legs.flatMap((l,i)=>{
   if(l.type==='stay')return []
   const [x,y]=pointFor(route[i].v),[u,v]=pointFor(route[i+1].v)
   const air=travel&&flight(l.type)
   const coords=Array.from({length:41},(_,j)=>{
     const t=j/40,curve=air ? .36*t*(1-t) : 0
     return [x+(u-x)*t-(v-y)*curve,y+(v-y)*t+(u-x)*curve]
   })
   return [{type:'Feature',properties:{air},geometry:{type:'LineString',coordinates:coords}}]
 })}
}
function pois(map){
 if(map.getZoom()<13||!map.getSource('openmaptiles'))return []
 const items=new Map()
 const view=map.getBounds(),center=map.getCenter()
 for(const f of map.querySourceFeatures('openmaptiles',{sourceLayer:'poi'})){
   const point=f.geometry.coordinates
   const name=f.properties['name:en']||f.properties.name
   if(!name||f.geometry.type!=='Point'||!view.contains(point))continue
   const coords=position(point)
   items.set(name+coords,{name,coords,distance:center.distanceTo(point),category:groupFor(f.properties.class+' '+f.properties.subclass)})
 }
 return [...items.values()].sort((a,b)=>a.distance-b.distance)
}
export default function Explore({route,legs,travel,active,focus,choose,toggle,places,current,focusPlace,draft,setDraft,edit,target,hidden,setNearby,back,placesTab}){
 const host=useRef()
 const [map,ready]=useState(null)
 const [problem,error]=useState('')
 const [closePins,spread]=useState(true)
 const [street,showGround]=useState(false)
 const [retry,reload]=useState(0)
 const [town,city]=useState('')
 const latest=useRef()
 const routeKey=route.map(g=>g.id).join(',')
 const tripPoints=[...route.map(g=>pointFor(g.v)),...places.filter(p=>p.point&&!hidden).map(p=>p.point)]
 function fitTrip(){
   city('')
   fit(map,tripPoints.length?tripPoints:bounds)
 }
 latest.current={draft,setDraft,edit,route,setNearby,placesTab}
 const venue=(active||focus)?.v
 const draftPoint=coordinates(draft?.coords)
 useEffect(()=>{
   let m
   try{
     m=new maplibregl.Map({container:host.current,style,center:[24,-29],zoom:4,maxZoom:19,renderWorldCopies:false,attributionControl:false})
   }catch{error('Explore requires WebGL. You can still use Atlas.');return}
   const timeout=setTimeout(()=>{if(!m.getLayer('atlas-road'))error('The street map is taking longer than expected.')},15000)
   m.addControl(new maplibregl.AttributionControl({compact:false}),'bottom-right')
   m.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right')
   const observer=new ResizeObserver(()=>m.resize())
   observer.observe(host.current)
   m.on('error',e=>{
     if(!m.getStyle()?.layers?.length||e.sourceId==='openmaptiles')error('Street map unavailable. Check your connection.')
   })
   m.on('load',()=>{
     clearTimeout(timeout)
     error('')
     prepareLabels(m)
     const firstSymbol=m.getStyle().layers.find(l=>l.type==='symbol')?.id
     m.addSource('atlas-legs',{type:'geojson',data:lines([],[],false)})
     for(const [id,paint,air] of [
       ['outline',{'line-width':6,'line-color':'#fff','line-opacity':.84}],
       ['road',{'line-width':3.5,'line-color':'#b05a00'},false],
       ['flight',{'line-width':3.5,'line-color':'#006557','line-dasharray':[3,1.8]},true]
     ]){
       m.addLayer({id:'atlas-'+id,type:'line',source:'atlas-legs',paint,
        ...(air===undefined?{}:{filter:['==',['get','air'],air]})},firstSymbol)
     }
     ready(m)
   })
   m.on('zoom',()=>{spread(m.getZoom()<7);showGround(m.getZoom()>=11)})
   m.on('idle',()=>{
     if(latest.current.placesTab)latest.current.setNearby(pois(m))
   })
   m.on('click',e=>{
     const {draft,setDraft,edit}=latest.current
     const coords=position(e.lngLat.toArray())
     if(draft){setDraft(prev=>({...prev,coords}));return}
     const feature=m.queryRenderedFeatures(e.point).find(f=>f.sourceLayer==='poi'&&f.geometry.type==='Point'&&f.properties.name)
     if(feature){
       const {name,subclass}=feature.properties
       edit({name,category:groupFor(feature.properties.class+' '+subclass),coords:position(feature.geometry.coordinates)})
     }
   })
   return ()=>{clearTimeout(timeout);observer.disconnect();m.remove()}
 },[retry])
 useLayoutEffect(()=>{
   if(!map)return
   const layout=()=>positionLabels(host.current)
   layout()
   map.on('render',layout)
   return ()=>map.off('render',layout)
 },[map,route,street,closePins,places,hidden,draft,active,current])
 useEffect(()=>{
   if(!map)return
   map.getSource('atlas-legs').setData(lines(route,legs,travel))
 },[map,legs,travel,route])
 useEffect(()=>{
   if(!map)return
   if(placesTab)setNearby(pois(map))
 },[placesTab,map,setNearby])
 useEffect(()=>{
   if(!map)return
   if(!target&&venue==null)fitTrip()
 },[map,routeKey])
 // Clearing a preview should leave the street view in place for pinning.
 useEffect(()=>{
   if(!map)return
   if(target){
     map.easeTo({center:target.point,zoom:Math.max(15,map.getZoom()),duration:450})
     city('')
   }else if(venue!=null){
     city(String(venue))
     map.easeTo({center:pointFor(venue),zoom:14,duration:450})
   }
 },[map,venue,target])
 function jump(v){
   city(v)
   if(v==='')fit(map,bounds)
   else map.easeTo({center:pointFor(+v),zoom:14,duration:400})
 }
 return <section className={'explore '+(draft?'picking':'')} aria-label="Explore street map">
   <div className="streets" ref={host}/>
   {map&&<>
    <div className="exploreTools">
      <select aria-label="Explore city" value={town} onChange={e=>jump(e.target.value)}>
        <option value="">South Africa</option>
        {venues.map(([name],i)=><option key={name} value={i}>{name}</option>)}
      </select>
      {!draft&&<button className="solid" onClick={()=>edit()}><MapPinPlus/>Add place</button>}
      <button title="Fit route" aria-label="Fit route" onClick={fitTrip}><Maximize/></button>
    </div>
    {venues.map(([name,ground],i)=>{
     const stops=route.flatMap((g,j)=>g.v===i?[j+1]:[])
     const offset=closePins?[-12,12,-12,12][i]||0:0
     return <Pin key={name} map={map} point={pointFor(i)} offset={offset}>
       <button className={'groundPin '+(stops.length?'chosen ':'')+(venue===i?'watch':'')} title={ground+' · '+name} aria-label={'Explore '+name}
        onClick={e=>{e.stopPropagation();if(draft)setDraft({...draft,coords:position(pointFor(i))});else choose(i)}}>
        {stops.length?stops.join('·'):<MapPin/>}
        <span className="venueLabel" data-side={i===1?-1:venues[i][4]||-1}>{street?ground:name}</span>
       </button>
     </Pin>
    })}
    {!hidden&&places.filter(p=>p.point&&draft?.id!==p.id).map(p=>
     <Pin key={p.id} point={p.point} map={map}>
      <button className={'customPin '+(current===p.id?'watch':'')} title={p.name} aria-label={'Show '+p.name} onClick={e=>{e.stopPropagation();if(!draft)focusPlace(p)}}>
       <SymbolPin category={p.category}/>{current===p.id&&<small>{p.name}</small>}
      </button>
     </Pin>)}
    {draftPoint&&<Pin map={map} point={draftPoint}><div className="draftPin"><SymbolPin category={draft.category}/></div></Pin>}
    {draft?<div className="pinHint">Tap the map to {draftPoint?'move':'drop'} your pin</div>:active&&<div className="exploreDetail">
     <div><strong>{venues[active.v][1]}</strong><small>{active.date} · {active.title}{active.stage==='Super 7'?' (seeded)':''}</small></div>
     <button onClick={()=>toggle(active)}>{route.includes(active)?'Remove':'Add to route'}</button>
     <a title="Open stadium in Google Maps" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(position(pointFor(active.v)))} target="_blank" rel="noreferrer"><ArrowUpRight/></a>
     <button aria-label="Close preview" onClick={()=>choose(null)}><X/></button>
    </div>}
   </>}
   {problem?<div className="mapError" role="alert">{problem}<button onClick={()=>{ready(null);error('');reload(r=>r+1)}}>Retry</button><button onClick={back}>Use Atlas</button></div>:!map&&<div className="mapError">Loading street map…</div>}
 </section>
}
