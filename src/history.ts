import {decode,type Game,type Stack} from "./model.ts";

// Replace just this sprite's positions in dispatch order. An interleaved
// A1, B1, A2 must not turn into A1, A2, B1 after a field edit.
export function replaceStacks(stacks:Stack[],owner:string,next:Stack[]){
  const result:Stack[]=[];
  let cursor=0,last=stacks.length;
  for(const stack of stacks){
    if((stack.actor??"Pilot")!==owner)result.push(stack);
    else{
      if(cursor<next.length)result.push(next[cursor++]);
      last=result.length;
    }
  }
  result.splice(last,0,...next.slice(cursor));
  return result;
}

type Entry={actor:number; source:string};
function capture(game:Game,actor:number):Entry {
  return {actor,source:JSON.stringify(decode(game))};
}
// Keep small projects responsive and avoid holding many large SVG trees.
// Source data only. Project identity and timestamps live outside Undo.
export class History {
  private past:Entry[]=[];
  private future:Entry[]=[];
  remember(game:Game,actor:number){
    const entry=capture(game,actor);
    if(this.past.at(-1)?.source!==entry.source)this.past.push(entry);
    this.future=[];
    let total=this.past.reduce((n,e)=>n+e.source.length,0);
    while(this.past.length>1&&(this.past.length>80||total>2_000_000))
      total-=this.past.shift()!.source.length;
  }
  restore(game:Game,actor:number,redo:boolean){
    const from=redo?this.future:this.past,to=redo?this.past:this.future;
    const now=capture(game,actor);
    while(from.length){
      const target=from.pop()!;
      if(target.source===now.source)continue;
      to.push(now);
      return {game:decode(JSON.parse(target.source)),actor:target.actor};
    }
  }
}
