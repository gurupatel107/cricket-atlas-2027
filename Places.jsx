import React,{useState} from 'react'
import {BedDouble,Utensils,Camera,Plane,Train,ShoppingBag,MapPin,ArrowUpRight,LocateFixed,Plus,Trash2,Eye,EyeOff,ArrowUp,ArrowDown,Pencil,X} from 'lucide-react'
import {categories,colors,position,coordinates,googleLink,googleMap,directions,nearest} from './places.js'
import {venues} from './data'
import {short,shift} from './planner'

const icons=[BedDouble,Utensils,Camera,Plane,Train,ShoppingBag,MapPin]
export function SymbolPin({category}){
 const i=categories.indexOf(category)
 const Icon=icons[i]||MapPin
 return <span className="categoryIcon" style={{background:colors[i]}}><Icon/></span>
}
function LocationInfo({point}){
 if(!point)return null
 const {v,km}=nearest(point)
 return <small>{km.toFixed(1)} km from {venues[v][1]} · straight line</small>
}
function ExternalLinks({place}){
 return <div className="outLinks">
  {(place.point||place.link)&&<a href={googleMap(place)} target="_blank" rel="noreferrer">Google Maps <ArrowUpRight/></a>}
  {place.point&&<a href={directions(place)} target="_blank" rel="noreferrer">Directions <ArrowUpRight/></a>}
 </div>
}
function Editor({draft,setDraft,save,unit,locate,days}){
 const patch=p=>setDraft(prev=>({...prev,...p}))
 const {name='',category,coords='',link='',date='',until='',cost='',notes='',status='Shortlisted'}=draft
 const google=googleLink(link)
 const point=coordinates(coords)
 const hotel=category==='Hotel'
 const invalid=(!point&&(!!coords.trim()||!google))||(!!link&&!google)||(hotel&&until&&(!date||date>=until))
 const outside=date&&days.length&&(date<days[0].date||date>days.at(-1).date)
 function paste(value){
   const parsed=googleLink(value.trim())
   const next={link:value.trim()}
   if(parsed?.point){
    next.coords=position(parsed.point)
    locate(parsed.point)
   }
   if(parsed?.name&&!name)next.name=parsed.name.slice(0,90)
   patch(next)
 }
 return <form className="placeEditor" onSubmit={e=>{
   e.preventDefault()
   if(invalid||!name.trim())return
   save({id:draft.id||crypto.randomUUID(),name:name.trim(),category,point,link:google?.url||'',date,until:hotel?until:'',notes,cost,status})
 }}>
  <div className="placeHeading"><strong>{draft.id?'Edit place':'Add a place'}</strong><button type="button" onClick={()=>setDraft(null)} aria-label="Cancel place"><X/></button></div>
  <p>Tap the map to position your pin, enter coordinates or paste a Google Maps link.</p>
  <label>Google Maps link<input value={link} type="url" placeholder="https://maps.app.goo.gl/…" onChange={e=>paste(e.target.value)}/></label>
  {link&&!google&&<small role="alert">Use an HTTPS Google Maps link.</small>}
  {google&&!google.point&&!point&&<small>This link has no explicit coordinates. Save as a bookmark or tap the map to place a pin.</small>}
  <label>Latitude, longitude<div className="coordRow"><input value={coords} placeholder="-33.973, 18.468" onChange={e=>patch({coords:e.target.value})}/><button type="button" disabled={!point} onClick={()=>locate(point)} title="Preview pin"><LocateFixed/></button></div></label>
  {coords&&!point&&<small role="alert">Enter a valid latitude, longitude pair.</small>}
  <LocationInfo point={point}/>
  <label>Place name<input required maxLength={90} placeholder="Hotel or place name" value={name} onChange={e=>patch({name:e.target.value})}/></label>
  <div className="placeGrid">
   <label>Category<select value={category} onChange={e=>patch({category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
   <label>Status<select value={status} onChange={e=>patch({status:e.target.value})}>{['Shortlisted','Planned','Booked'].map(c=><option key={c}>{c}</option>)}</select></label>
   <label>{hotel?'Check-in':'Visit date'}<input type="date" value={date} onChange={e=>patch({date:e.target.value})}/></label>
   {hotel&&<label>Check-out<input type="date" value={until} min={date?shift(date,1):undefined} onChange={e=>patch({until:e.target.value})}/></label>}
   <label>Cost ({unit})<input type="number" value={cost} min="0" step="0.01" placeholder="Optional" onChange={e=>patch({cost:e.target.value})}/></label>
  </div>
  {hotel&&until&&(!date||until<=date)&&<small role="alert">Choose check-in before check-out.</small>}
  {!!outside&&<small>This date is outside your current match timeline.</small>}
  <label>Notes<textarea maxLength={600} value={notes} placeholder="Booking details or plans" onChange={e=>patch({notes:e.target.value})}/></label>
  <div className="placeActions"><button type="button" onClick={()=>setDraft(null)}>Cancel</button><button className="solid" disabled={!name.trim()||!!invalid}>Save place</button></div>
 </form>
}

export function Places({places,placeFilter,setPlaceFilter,draft,setDraft,save,unit,locate,days,edit,remove,reorder,selected,hidden,hide,nearby,explore,focusPlace,current}){
 const [query,search]=useState('')
 const [pending,confirm]=useState(null)
 const matches=p=>(!placeFilter||p.category===placeFilter)&&p.name.toLowerCase().includes(query.trim().toLowerCase())
 const sorted=places.filter(matches).sort((a,b)=>(a.date||'z').localeCompare(b.date||'z'))
 const local=explore?nearby.filter(matches).slice(0,12):[]
 if(draft)return <Editor {...{draft,setDraft,unit,locate,days}} save={place=>{search('');save(place)}}/>
 return <div className="places">
  <div className="placesTop">
   <button className="solid" onClick={()=>edit()}><Plus/>Add place</button>
   <select aria-label="Filter places" value={placeFilter} onChange={e=>setPlaceFilter(e.target.value)}><option value="">All categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
  </div>
  <input type="search" aria-label="Search places" placeholder="Search saved places and this map area" value={query} onChange={e=>search(e.target.value)}/>
  <div className="placeHeading"><strong>Saved places · {sorted.length}</strong>
   <button onClick={()=>hide(!hidden)}>{hidden?<EyeOff/>:<Eye/>}{hidden?'Show pins':'Hide pins'}</button>
  </div>
  {!sorted.length&&<p>{places.length?'No saved places match.':'Save hotels, restaurants and stops with this route. You can also paste a Google Maps link.'}</p>}
  {sorted.map(p=>{
    const same=places.filter(a=>a.date===p.date)
    const i=same.indexOf(p)
    return <section key={p.id} className={'placeCard '+(current===p.id?'currentPlace':'')}>
      <button className="placeFocus" onClick={()=>p.point?focusPlace(p):edit(p)}>
       <SymbolPin category={p.category}/><span><b>{p.name}</b>
       <small>{p.category} · {p.status}{!p.point?' · Add pin':''}</small></span>
      </button>
      <div className="placeMeta">
       {p.date&&<b>{short(p.date)}{p.until?' – '+short(p.until):''}</b>}
       {p.cost&&<b>{unit} {Number(p.cost).toLocaleString()}</b>}
       <LocationInfo point={p.point}/>
       {p.notes&&<p>{p.notes}</p>}
      </div>
      <ExternalLinks place={p}/>
      <div className="placeActions">
       <button onClick={()=>edit(p)}><Pencil/>Edit</button>
       {same.length>1&&<>
        <button title="Move earlier" disabled={!i} onClick={()=>reorder(p,same[i-1])}><ArrowUp/></button>
        <button title="Move later" disabled={i===same.length-1} onClick={()=>reorder(p,same[i+1])}><ArrowDown/></button>
       </>}
       {pending===p.id?<><button onClick={()=>confirm(null)}>Cancel</button><button onClick={()=>{remove(p);confirm(null)}}>Delete place?</button></>:<button aria-label={'Delete '+p.name} onClick={()=>confirm(p.id)}><Trash2/></button>}
      </div>
    </section>
  })}
  <div className="placeHeading"><strong>In this map area</strong></div>
  {!local.length&&<p>{explore?'Zoom in near a stadium to search named places on the visible map.':'Switch to Explore to find places on the street map.'}</p>}
  {explore&&local.map(p=><button className="nearby" key={p.name+p.coords} onClick={()=>edit({...p,date:selected||''})}>
    <SymbolPin category={p.category}/>{p.name}<Plus/>
  </button>)}
 </div>
}
