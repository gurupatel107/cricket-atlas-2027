export const venues=[
 ['Cape Town','Newlands',18.468,-33.973,-1,1],
 ['Tshwane','SuperSport Park',28.186,-25.86,1,-1],
 ['Johannesburg','Wanderers Stadium',28.057,-26.132,-1,1],
 ['Paarl','Boland Park',18.981,-33.732,1,-1],
 ['KuGompo City','Buffalo Park',27.917,-33.006,1,0],
 ['Bloemfontein','Mangaung Oval',26.205,-29.116,-1,0],
 ['Durban','Kingsmead',31.023,-29.85,1,0],
 ['Gqeberha',"St George’s Park",25.61,-33.967,0,1]
]
export const teams={in:'India',au:'Australia',pk:'Pakistan',af:'Afghanistan',za:'South Africa',nz:'New Zealand',bd:'Bangladesh',lk:'Sri Lanka','gb-eng':'England',qa:'Qualifier A',qb:'Qualifier B'}
export const source='https://www.icc-cricket.com/tournaments/cricketworldcup/news/fixture-schedule-announced-for-icc-men-s-cricket-world-cup-2027'
export const games=`7 0 in au
8 1 pk af
9 0 za nz
10 2 in pk
12 3 au qa
12 4 nz bd
13 3 za qb
14 1 in af
15 5 pk qa
16 6 lk bd
16 7 za gb-eng
17 5 in qa
18 4 au af
19 6 za bd
20 2 nz lk
21 4 af qa
22 3 au pk
22 2 za lk
23 7 gb-eng nz
23 1 bd qb
25 2 au lk
26 7 nz pk
27 1 za gb-eng
29 4 nz lk
31 2 za in
2 0 lk gb-eng
3 6 za pk
4 3 in nz
5 6 au gb-eng
6 5 za lk
7 0 in pk
8 6 nz gb-eng
9 7 za au
10 5 pk lk
11 7 in gb-eng
12 0 za nz
13 5 au pk
14 6 in lk
17 0
18 1
21 2`.split('\n').map((line,id)=>{
 const [d,v,a,b]=line.split(' '), month=id>=25?'Nov':'Oct'
 const stage=id<20?'Group stage':id<38?'Super 7':'Knockouts'
 const title=a?teams[a]+' vs '+teams[b]:id===40?'Final':'Semi-final '+(id-37)
 return {id,d,month,date:d+' '+month,v:+v,a,b,stage,title}
})
