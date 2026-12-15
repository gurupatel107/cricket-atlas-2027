import * as T from 'three'
import geo from './geo.json'
import {flight} from './planner.js'
import {venues} from './data'
export const project=([lon,lat])=>[(lon-24.55)*46,(-lat-28.55)*52]
export const points=venues.map(v=>project(v.slice(2)))
const countries=geo.filter(([id,p])=>id!=='ZA'&&(id!=='LS'||p[0][0].length>50)).map(([id,p])=>{
 const path=new Path2D()
 for(const polygon of p)for(const ring of polygon){
 ring.forEach((pt,i)=>path[i?'lineTo':'moveTo'](...project(pt)))
 path.closePath()
 }
 return [id,path]
})
// Shaded paper texture. Noise is decorative and does not represent elevation.
let paper
function base(){
 if(paper)return paper
 paper=document.createElement('canvas')
 paper.width=3600;paper.height=2600
 const c=paper.getContext('2d')
 c.translate(1800,1300);c.scale(2,2)
 c.fillStyle='#0b303d';c.fillRect(-900,-650,1800,1300)
 function paint(path,fill,stroke,w){
 if(fill){c.fillStyle=fill;c.fill(path,'evenodd')}
 c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)
 }
 const sa=countries.filter(([id])=>id.startsWith('ZA-'))
 c.lineJoin='round'
 for(const w of [100,76,54,34,17,5]){
 const all=new Path2D()
 for(const [,p] of countries)all.addPath(p)
 paint(all,null,'#21505a',w)
 paint(all,null,'#0d3542',w-1.6)
 }
 for(const [id,path] of countries)if(!id.startsWith('ZA-'))paint(path,'#1c4142','#44605b',1)
 for(const [,path] of sa)paint(path,'#639983','#9dc8a7',3)
 const colors=['#629a82','#74a98b','#558f7a','#76a88a','#649a80','#76aa8a','#548d77','#6ca286','#609881']
 sa.forEach(([,path],i)=>paint(path,colors[i],'#acd1ad',1))
 c.fillStyle='#e2f1dd13'
 for(let x=-900;x<900;x+=92)c.fillRect(x,-650,.6,1300)
 for(let y=-650;y<650;y+=104)c.fillRect(-900,y,1800,.6)
 const rand=new Float32Array(512*512).map(()=>Math.random()-.5)
 const val=(x,y)=>rand[(x&511)+((y&511)<<9)]
 function noise(x,y){
 let a=x|0,b=y|0,u=x-a,v=y-b
 return (val(a,b)*(1-u)+val(a+1,b)*u)*(1-v)+(val(a,b+1)*(1-u)+val(a+1,b+1)*u)*v
 }
 const im=c.getImageData(0,0,3600,2600),buf=im.data
 for(let y=0;y<2600;y++)for(let x=0;x<3600;x++){
 const k=(3600*y+x)*4
 let r=(Math.random()-.5)*6
 if(buf[k]>65){
 const u=x+y*.65,v=y+x*.12
 r+=noise(u/130,v/80)*24+noise(u/32,v/16)*19+noise(u/11,v/6)*16+noise(u/4,v/3)*14
 }
 for(let j=0;j<3;j++)buf[k+j]+=r
 }
 c.putImageData(im,0,0)
 return paper
}
export function atlas(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})
 const renderer=gl&&new T.WebGLRenderer({canvas,context:gl,antialias:true})
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,2000)
 camera.position.z=1000
 const scene=new T.Scene()
 scene.background=new T.Color('#0b303d')
 const map=new T.CanvasTexture(base())
 map.colorSpace=T.SRGBColorSpace
 const ground=new T.Mesh(new T.PlaneGeometry(1800,1300),new T.MeshBasicMaterial({map}))
 scene.add(ground)
 const arcs=new T.Group()
 scene.add(arcs)
 function clear(){arcs.children.forEach(m=>{m.geometry.dispose();m.material.dispose()});arcs.clear()}
 return {
 draw({w,h,x,y,s,tilt},route,legs,layers,travel){
 const cos=Math.cos(tilt),sin=Math.sin(tilt)
 scene.rotation.x=-tilt
 const ratio=Math.min(devicePixelRatio,2)
 clear()
 const ctx=!gl&&canvas.getContext('2d')
 if(ctx){
 canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio)
 ctx.fillStyle='#0b303d';ctx.fillRect(0,0,w,h)
 ctx.translate(x,y);ctx.scale(s,s);ctx.scale(1,cos);ctx.drawImage(paper,-900,-650,1800,1300)
 }else{
 renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
 Object.assign(camera,{left:-x/s,right:(w-x)/s,top:y/s,bottom:(y-h)/s})
 camera.updateProjectionMatrix()
 }
 route.slice(1).forEach(({v},i)=>{
 if(!layers.route||!layers[flight(legs[i].type)?'flights':'roads'])return
 const center=j=>{
 const [u,t]=points[j],[,,,,a,b]=venues[j]
 return a*b?[u+a*(w<600?8:13)/s,t+b*(w<600?13:17)/(s*cos)]:[u,t]
 }
 const [a,b]=center(route[i].v),[d,e]=center(v)
 if(a===d&&b===e)return
 const air=travel&&flight(legs[i].type)
 const height=air?Math.hypot(d-a,e-b)*.3:0
 const cx=(a+d)/2+(e-b)*.22,cy=(b+e)/2-(d-a)*.22
 const curve=new T.QuadraticBezierCurve3(new T.Vector3(a,-b,0),new T.Vector3(cx,-cy,height),new T.Vector3(d,-e,0))
 for(const [width,color] of [[6,'#163f42'],[3.5,air?'#e2ffff':'#ffcf47']]){
 if(ctx){ctx.setLineDash(air?[9/s,5/s]:[]);ctx.beginPath();ctx.moveTo(a,b);ctx.quadraticCurveTo(cx,cy-height*sin/cos,d,e);ctx.strokeStyle=color;ctx.lineWidth=width/s;ctx.stroke()}
 else {
 const tube=new T.TubeGeometry(curve,64,width/2/s,8)
 const material=new T.MeshBasicMaterial({color,depthTest:false})
 if(air){
 // Tube UVs run from 0 to 1 along the curve. Keep dashes constant in screen pixels.
 const uv=tube.getAttribute('uv')
 const length=curve.getLength()*s
 for(let n=0;n<uv.count;n++)uv.setX(n,uv.getX(n)*length)
 material.onBeforeCompile=shader=>{
 shader.defines={...shader.defines,USE_UV:''}
 shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',
  'if (mod(vUv.x,14.0)>9.0) discard;')
 }
 }
 const mesh=new T.Mesh(tube,material)
 mesh.renderOrder=width===6?1:2
 arcs.add(mesh)
 }
 }
 })
 if(gl)renderer.render(scene,camera)
 },
 dispose(){clear();map.dispose();ground.geometry.dispose();ground.material.dispose();renderer?.dispose()}
 }
}
