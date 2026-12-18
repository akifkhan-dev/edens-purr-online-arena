import {goods} from './haven-rules.js';
import {sites} from './explore.js';

export function circle({explore,socket,announce,clear,village,current,jump,cat,peers}){
  const ui=document.getElementById('circle'),body=ui.querySelector('section');
  let channel,invitation,stopped=false,busy=false;
  const pairs=new Map();
  const actions=['Sit','Nap','Hop'];
  function notice(msg){
    if(msg.op==='house')invitation=msg;
    if(msg.op==='play'){
      pairs.set(msg.code,msg);clear();
    }
    announce(msg.name+' · '+({ask:'Friend request',accept:'Now friends',house:'House invite · Open Friends',gift:'Sent '+goods[msg.item],quest:'Trail checkpoint',play:msg.move+' together'}[msg.op]||'Friends updated'));
  }
  function add(text,fn){
    const e=document.createElement(fn?'button':'p');e.textContent=text;
    if(fn)e.onclick=fn;body.append(e);return e;
  }
  async function menu(op='list',code,params={}){
    if(busy||stopped)return;
    clear();body.replaceChildren();ui.scrollTop=0;if(!ui.open)ui.showModal();
    if(!socket()?.connected)return add('Connect to the same regional server as your friend.');
    busy=true;let data;
    try{data=await socket().timeout(5000).emitWithAck('circle',{op,code,...params});}
    catch{data={error:'Friends unavailable. Try again.'};}
    finally{busy=false;}
    if(!ui.open||stopped)return;
    if(data.error){add(data.error);add('Refresh',()=>menu());return;}
    if(op==='play'){ui.close();return;}
    if(op==='ask'||op==='gift')add(op==='ask'?'Request sent':'Gift sent');
    if(invitation)add('Visit '+invitation.name+' now',()=>{ui.close();village.invite(null,invitation.invite);invitation=null;});
    add('Your friend code · '+data.code+'\nBoth cats must open Friends once in the same region.');
    const input=document.createElement('input');input.maxLength=15;input.placeholder='PURR-…';body.append(input);
    add('Send request',()=>menu('ask',input.value.trim().toUpperCase()));
    add('Refresh friends & invitations',()=>menu());
    for(const p of data.inbox){
      add('Accept '+p.name,()=>menu('accept',p.code));
      add('Decline',()=>menu('decline',p.code));
    }
    for(const f of data.friends){
      add(f.name+' · '+(f.online?'Online':'Offline')+' · Friendship '+(f.progress+1));
      const stock=document.createElement('select');stock.setAttribute('aria-label','Gift for '+f.name);
      data.stock.forEach((v,i)=>{if(v)stock.add(new Option(goods[i]+' ×'+v,String(i)));});
      if(stock.length){body.append(stock);add('Gift one crate',()=>menu('gift',f.code,{item:+stock.value}));}
      if(f.online){
        add('Invite home',()=>{ui.close();village.invite(f.code);});
        for(const move of actions)add(move+' together',()=>menu('play',f.code,{move}));
      }
      if(f.progress<3){
        const site=sites[[1,3,2][f.progress]];
        add('Friendship trail · Both reach '+site.name+' to earn the twin star halo and two lanterns after all three gates.');
        add('Travel to '+site.name,()=>{ui.close();jump({...site,yaw:0,heading:Math.PI,pitch:.45});});
        add('Check in together',()=>menu('quest',f.code));
      }else{
        add('Twin star halo unlocked · A lantern crate for each of you');
        if(!explore.state.story.halo)add('Wear twin stars',()=>{explore.state.story.halo=true;explore.commit();ui.close();});
      }
      add('Remove friend',()=>{if(confirm('Remove this friendship and its trail?'))menu('remove',f.code);});
    }
    if(explore.state.story.halo)add('Put away twin stars',()=>{explore.state.story.halo=false;explore.commit();ui.close();});
  }
  const button=document.getElementById('friends-open');button.onclick=()=>menu();
  function tick(){
    const net=socket();
    if(net!==channel){channel?.off('circle:notice',notice);channel=net;net?.on('circle:notice',notice);}
    for(const [id,m] of pairs){
      const t=(explore.serverTime-m.at)/1000;
      if(t>5||current()){pairs.delete(id);continue;}
      if(t<0)continue;
      const v=cat.visualGroup;
      if(m.move==='Hop')v.position.y+=Math.abs(Math.sin(t*Math.PI))*1.75;
      else{v.scale.y*=m.move==='Nap'?.52:.76;if(m.move==='Nap')cat.eyeGroup.scale.y=.05;}
      const peer=peers.get(m.peer);
      if(peer?.model.visible)for(const o of peer.model.children)if(o.isInstancedMesh || o.userData.peerBody){
        if(m.move==='Hop')o.position.y+=Math.abs(Math.sin(t*Math.PI))*1.75;
        else o.scale.y*=m.move==='Nap'?.52:.76;
      }
    }
  }
  return {tick,stop(){stopped=true;channel?.off('circle:notice',notice);button.onclick=null;ui.close();body.replaceChildren();}};
}
