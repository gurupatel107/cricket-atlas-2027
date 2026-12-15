import {test} from 'node:test'
import assert from 'node:assert/strict'
import {itinerary} from './planner.js'
import {games} from './data.js'

test('a flight shifted to match day updates stays across the month boundary',()=>{
 const plan=itinerary({ids:[24,7,4],dates:{'flight2027.4.7':'2027-10-14'}})
 assert.deepEqual(plan.stays.map(s=>s.count),[3,1,17])
 assert.equal(plan.days.at(-1).date,'2027-11-01')
 const day=plan.days.find(d=>d.date==='2027-10-14')
 assert.equal(day.moves.length,1)
 assert.equal(day.matches.length,1)
 assert.equal(day.stay.v,1)
})
test('consecutive fixtures at the same stadium share a stay',()=>{
 const plan=itinerary({ids:[0,2],early:3,late:2})
 assert.equal(plan.stays.length,1)
 assert.equal(plan.nights,7)
 assert.equal(plan.days.flatMap(d=>d.moves).length,0)
})
test('two same-day matches share a date and account for a day visit',()=>{
 const plan=itinerary({ids:[4,5],early:0,late:0})
 assert.equal(plan.days.length,1)
 assert.equal(plan.days[0].matches.length,2)
 assert.equal(plan.nights,0)
})
test('every fixture pair has chronological stops and consistent nights',()=>{
 for(const a of games)for(const b of games){
   const p=itinerary({ids:[b.id,a.id]})
   assert.ok(p.route[0].id<=p.route.at(-1).id)
   assert.equal(p.nights,p.stays.reduce((n,s)=>n+s.count,0))
   assert.ok(p.stays.every(s=>s.count>=0))
 }
})
