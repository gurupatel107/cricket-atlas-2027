import {test} from 'node:test'
import assert from 'node:assert/strict'
import {coordinates,position,googleLink,directions,nearest,placeTotal,onDate} from './places.js'
import {itinerary} from './planner.js'
import {venues} from './data.js'

test('pin entry uses latitude first and stores longitude first for MapLibre',()=>{
 const point=coordinates(' -33.973, 18.468 ')
 assert.deepEqual(point,[18.468,-33.973])
 assert.equal(position(point),'-33.973000, 18.468000')
 assert.equal(new URL(directions({point})).searchParams.get('destination'),position(point))
 for(const bad of ['91, 0','-31,181','-33.123','0x1,2','',undefined])assert.equal(coordinates(bad),null)
 assert.deepEqual(nearest(venues[0].slice(2,4)),{v:0,km:0})
})

test('only explicit Google Maps pins get imported, never the camera position',()=>{
 const place=googleLink('https://www.google.com/maps/place/Test+Hotel/@-30,15,12z/data=!3d-33.973!4d18.468')
 assert.equal(place.name,'Test Hotel')
 assert.deepEqual(place.point,[18.468,-33.973])
 assert.deepEqual(googleLink('https://maps.google.com/?q=-32%2C20').point,[20,-32])
 for(const link of ['https://maps.app.goo.gl/example','https://www.google.com/maps/place/Hotel/@-30,15,12z'])assert.equal(googleLink(link).point,null)
 for(const bad of ['javascript:alert(1)','https://maps.google.com.example.org/','https://evil.com@google.com/maps/','https://example.org/maps/'])assert.equal(googleLink(bad),null)
})

test('hotel nights end before checkout and a stay costs the same regardless of duration',()=>{
 const hotel={date:'2027-10-06',until:'2027-10-08',cost:'300.50'}
 const visit={date:'2027-10-07',cost:'12'}
 const places=[hotel,visit,{}]
 const trip=itinerary({ids:[0],places})
 assert.deepEqual(trip.days.map(d=>d.places),[[hotel],[hotel,visit],[]])
 assert.equal(onDate(hotel,hotel.until),false)
 assert.equal(onDate({},visit.date),false)
 assert.equal(placeTotal(places),312.5)
 assert.equal(placeTotal(),0)
})
