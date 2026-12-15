// Prefer the original label position. When space is tight, try adjacent
// positions and reserve the chosen rectangle for the rest of the labels.
export function layoutLabels(pins,distances,w,h,mobile,preview){
 const radius=mobile?14:21
 const occupied=pins.map(({x,y})=>[x-radius,y-radius,radius*2,radius*2])
 occupied.push([w-(mobile?48:70),0,mobile?48:70,mobile?155:226],
   [0,0,preview?Math.min(w-100,390):mobile?150:270,preview?86:mobile?53:94],
   [0,h-(mobile?37:58),mobile?240:370,mobile?37:58])
 const place=labelPlacer(w,h,occupied,radius)
 for(const pin of pins){
   const {x,y,a,b,width,height}=pin
   const dir=mobile&&pin.i===0?0:a
   const left=x+(dir===0?-width/2:dir>0?radius:-width-radius)
   const top=y+(dir?b*(radius+2)-(mobile?7:10):radius)
   ;[pin.left,pin.top]=place(x,y,width,height,[left,top])
 }
 for(const d of distances){
   const width=mobile?49:62,height=mobile?20:24
   const [left,top]=place(d.x,d.y,width,height,[d.x-width/2,d.y-height/2])
   d.left=left+width/2
   d.top=top+height/2
 }
}

export function labelPlacer(w,h,occupied,radius){
 return function place(x,y,width,height,preferred){
   const options=[preferred,[x+radius,y-height/2],[x-radius-width,y-height/2],
    [x-width/2,y+radius],[x-width/2,y-radius-height]]
   for(const dx of [radius,-radius-width]){
     for(const dy of [-height,0,-height-radius,radius])options.push([x+dx,y+dy])
   }
   let score=Infinity,position
   for(const [left,top] of options){
     let penalty=Math.hypot(left-preferred[0],top-preferred[1])
     if(left<2||left+width>w-2||top<2||top+height>h-2)penalty+=10000
     for(const [a,b,c,d] of occupied){
       const overlapX=Math.min(left+width,a+c)-Math.max(left,a)
       const overlapY=Math.min(top+height,b+d)-Math.max(top,b)
       if(overlapX>0&&overlapY>0)penalty+=100+overlapX*overlapY
     }
     if(penalty<score){position=[left,top];score=penalty}
     if(!penalty)break
   }
   occupied.push([...position,width,height])
   return position
 }
}
