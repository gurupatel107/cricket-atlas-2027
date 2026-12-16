import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {venues} from './data.js'
import {prepareHotel,findHotels,emptySearch,hotelStay,booking,savedHotel} from './hotels.js'

test('local export includes all eight venues and only hotels within ten kilometres',()=>{
 const data=JSON.parse(readFileSync(new URL('./public/hotels.json',import.meta.url)))
 assert.match(data.date,/^\d{4}-\d{2}-\d{2}$/)
 const directory=data.hotels.map(prepareHotel)
 assert.equal(new Set(directory.map(h=>h.id)).size,directory.length)
 for(const h of directory){
   assert.match(h.id,/^(node|way|relation)\/\d+$/)
   assert.ok(h.km<=10&&h.km>=0)
   if(h.website)assert.match(h.website,/^https?:\/\//)
 }
 assert.equal(findHotels(directory,emptySearch).length,directory.length)
 for(let v=0;v<venues.length;v++){
   const matches=findHotels(directory,{...emptySearch,city:String(v)})
   assert.ok(matches.length>0,venues[v][0])
   assert.equal(matches.length,directory.filter(h=>h.v===v).length)
   assert.ok(matches.every((h,i)=>h.v===v&&(!i||matches[i-1].km<=h.km)))
 }
})

test('hotel search includes name, address, city and stadium, with optional visible bounds',()=>{
 const h=prepareHotel({name:'Hôtel Terrace',address:'Main Road',point:[18.468,-33.973]})
 const other=prepareHotel({name:'Harbour',point:[18.468,-33.99]})
 const find=filters=>findHotels([other,h],{...emptySearch,...filters},[18.46,-33.98,18.47,-33.97])
 assert.deepEqual(find({query:'hotel terrace newlands main cape'}),[h])
 assert.deepEqual(find({area:true}),[h])
 assert.deepEqual(find({radius:1}),[h])
 assert.deepEqual(find({radius:3}),[h,other])
 assert.deepEqual(find({city:'1'}),[])
 assert.deepEqual(find({query:'unknown'}),[])
 assert.equal(savedHotel(h,[{...h,category:'Hotel',id:'saved'}]).id,'saved')
 assert.equal(savedHotel(h,[{...h,category:'Restaurant'}]),undefined)
})

test('dates use the selected visit or custom hotel search and never another city',()=>{
 const stays=[{v:0,arrival:'2027-10-06',departure:'2027-10-08'},{v:0,arrival:'2027-11-01',departure:'2027-11-02'}]
 const two=hotelStay(0,stays,'2027-11-01')
 assert.equal(two.date,'2027-11-01')
 assert.deepEqual(hotelStay(2,stays),{})
 const custom={v:0,arrival:'2027-10-05',departure:'2027-10-08',adults:2}
 const hotel={name:'A & B',v:0}
 const params=new URL(booking(hotel,hotelStay(0,stays,null,custom))).searchParams
 assert.equal(params.get('ss'),'A & B, Cape Town, South Africa')
 assert.equal(params.get('checkin'),custom.arrival)
 assert.equal(params.get('checkout'),custom.departure)
 assert.equal(params.get('group_adults'),'2')
 assert.equal(new URL(booking(hotel,{})).searchParams.has('checkin'),false)
})
