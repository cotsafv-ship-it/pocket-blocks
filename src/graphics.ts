// Each cell holds transparent (0), ink (1) or paper (2). Only visible cells
// are visited, even for lines crossing the stage from extreme coordinates.
const glyphs:Record<string,string>={
  A:"25755",B:"65656",C:"34443",D:"65556",E:"74647",F:"74644",G:"34553",
  H:"55755",I:"72227",J:"11152",K:"55655",L:"44447",M:"57755",N:"57555",
  O:"25552",P:"65644",Q:"25573",R:"65655",S:"34216",T:"72222",U:"55557",
  V:"55552",W:"55775",X:"55255",Y:"55222",Z:"71247",
  0:"75557",1:"26227",2:"71747",3:"71717",4:"55711",5:"74717",6:"74757",7:"71111",8:"75757",9:"75717",
  " ":"00000","!":"22202","?":"61202","+":"02720","-":"00700",".":"00002",":":"02020",
  "/":"11244","%":"51245","=":"07070",",":"00024","<":"12421",">":"42124","'":"22000","_":"00007"
};
const clamp=(x:number,max:number)=>Math.max(0,Math.min(x,max));
type Particle={x:number;y:number;dx:number;dy:number;t:number};
export class Graphics {
  front=new Uint8Array(8192);
  back=new Uint8Array(8192);
  layer=this.front;
  ink="ink"; shading="solid"; world=false;
  cameraX=0;cameraY=0;
  particles:Particle[]=[];
  effect="";remaining=0;duration=1;
  x(n:number){return Math.round(n)-(this.world?this.cameraX:0);}
  y(n:number){return Math.round(n)-(this.world?this.cameraY:0);}
  read(x:number,y:number){
    return x>=0&&x<128&&y>=0&&y<64&&this.layer[y*128+x]===1;
  }
  point(x:number,y:number){
    if(x<0||x>127||y<0||y>63||this.shading==="checker"&&((x+y)&1)||this.shading==="sparse"&&((x|y)&1))return;
    const i=y*128+x;
    this.layer[i]=this.ink==="transparent"?0:this.ink==="paper"||this.ink==="invert"&&this.layer[i]===1?2:1;
  }
  line(x:number,y:number,u:number,v:number,open=false){
    const steep=Math.abs(v-y)>Math.abs(u-x);
    if(steep){[x,y]=[y,x];[u,v]=[v,u];}
    for(let i=Math.max(0,Math.min(x,u));i<=Math.min(steep?63:127,Math.max(x,u));i++){
      if(open&&i===u)continue;
      const j=u===x?y:Math.round(y+(v-y)*(i-x)/(u-x));
      if(steep)this.point(j,i);else this.point(i,j);
    }
  }
  rect(x:number,y:number,w:number,h:number,fill:boolean){
    for(let j=Math.max(0,y);j<Math.min(y+h,64);j++){
      if(!fill&&j!==y&&j!==y+h-1){
        if(w>0)this.point(x,j);
        if(w>1)this.point(x+w-1,j);
      }else for(let i=Math.max(0,x);i<Math.min(x+w,128);i++)this.point(i,j);
    }
  }
  circle(x:number,y:number,r:number,fill:boolean){
    for(let j=Math.max(0,y-r);j<=Math.min(63,y+r);j++)
      for(let i=Math.max(0,x-r);i<=Math.min(127,x+r);i++){
        const d=(i-x)**2+(j-y)**2;
        if(d<(r+0.5)**2&&(fill||r===0||d>=(r-0.5)**2))this.point(i,j);
      }
  }
  bitmap(x:number,y:number,rows:readonly number[],w:number){
    rows.forEach((row,j)=>{
      for(let i=0;i<w;i++)if(row&(1<<(w-i-1)))this.point(x+i,y+j);
    });
  }
  print(x:number,y:number,text:string){
    for(const c of text.toUpperCase()){
      if(x>=128)break;
      if(x>=-2)this.bitmap(x,y,[...(glyphs[c]??glyphs["?"])].map(Number),3);
      x+=4;
    }
  }
  bar(health:boolean,value:number,total:number,x:number,y:number,w:number){
    if(w<3)return;
    const n=Math.round((w-2)*(total<=0?0:clamp(value/total,1)));
    this.rect(x,y,w,7,false);
    for(let i=Math.max(0,-x-1);i<n&&x+i<127;i++)
      if(!health||i%5!==4)this.rect(x+i+1,y+2,1,3,true);
  }
  burst(n:number,x:number,y:number){
    for(let i=0;i<n&&this.particles.length<64;i++){
      const a=i*2.4;
      this.particles.push({x,y,dx:Math.cos(a)*1.5,dy:Math.sin(a)*1.5-0.6,t:16});
    }
  }
  tick(){
    if(this.remaining>0)this.remaining--;
    if(this.particles.length)this.particles=this.particles.filter(p=>{p.x+=p.dx;p.y+=p.dy;p.dy+=0.1;return --p.t>0;});
  }
  paint(layer:Uint8Array,box:(x:number,y:number,w:number,h:number)=>void,set:(ink:boolean)=>void){
    for(let i=0;i<8192;){
      const c=layer[i],start=i++;
      if(!c)continue;
      while(i%128&&layer[i]===c)i++;
      set(c===1);box(start%128,start>>7,i-start,1);
    }
    set(true);
  }
}
