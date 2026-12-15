import {venues} from './data.js'

export const categories=['Hotel','Restaurant','Attraction','Airport','Transport','Shopping','Other']
export const colors=['#7847ad','#b64c21','#057065','#2464a7','#37506c','#ad3869','#126172']

export function coordinates(input){
 const match=input?.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
 if(!match)return null
 const [,lat,lon]=match.map(Number)
 if(Math.abs(lat)>90||Math.abs(lon)>180)return null
 return [lon,lat]
}

// Shared Google links can contain a viewport centre (@...) unrelated to the
// actual marker. Only accept explicit pins, never resolve redirects or scrape.
export function googleLink(value){
 try{
   const url=new URL(value)
   if(url.protocol!=='https:'||url.username||url.password||url.port)return null
   const domain=url.hostname
   const short=domain==='maps.app.goo.gl'||(domain==='goo.gl'&&url.pathname.startsWith('/maps/'))
   const google=/^(?:(?:www|maps)\.)?google\.(?:com|co\.in|co\.za|co\.uk)$/.test(domain)
   if(!short&&!(google&&(domain.startsWith('maps.')||/^\/maps(?:\/|$)/.test(url.pathname))))return null
   const path=decodeURIComponent(url.pathname)
   const pin=path.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)
   const place=path.match(/\/place\/([^/]+)/)?.[1]?.replaceAll('+',' ')
   const point=pin?coordinates(pin[1]+','+pin[2]):coordinates(url.searchParams.get('query')||url.searchParams.get('q')||place)
   return {url:url.href,point,name:coordinates(place)?'':place}
 }catch{return null}
}
export const position=point=>point?point[1].toFixed(6)+', '+point[0].toFixed(6):''
export const googleMap=place=>place.link||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(position(place.point))
export const directions=place=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(position(place.point))
export function kilometres([x,y],[u,v]){
 const r=Math.PI/180
 const h=Math.sin((y-v)*r/2)**2+Math.cos(y*r)*Math.cos(v*r)*Math.sin((x-u)*r/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)))
}
export function nearest(point){
 return venues.map((v,i)=>({v:i,km:kilometres(point,v.slice(2))})).sort((a,b)=>a.km-b.km)[0]
}
export function groupFor(text=''){
 if(/hotel|motel|guest_house|hostel|lodging|accommodation/i.test(text))return 'Hotel'
 if(/cafe|restaurant|\bbar\b|food|pub|bakery/i.test(text))return 'Restaurant'
 if(/airport|aerodrome/i.test(text))return 'Airport'
 if(/rail|station|bus|transport/i.test(text))return 'Transport'
 if(/shop|market|mall/i.test(text))return 'Shopping'
 if(/park|museum|tourism|attraction|monument|viewpoint/i.test(text))return 'Attraction'
 return 'Other'
}
export function placeTotal(places=[]){
 return places.reduce((n,p)=>n+(Number(p.cost)||0),0)
}
export function onDate(place,date){
 return !!place.date&&(place.date===date||(place.date<date&&date<place.until))
}
