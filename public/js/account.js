let loader;
function loadGoogle(){
  if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
  if(!loader)loader=new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src='https://accounts.google.com/gsi/client';
    s.async=true;
    s.onload=()=>resolve(window.google.accounts.id);
    s.onerror=()=>{loader=null;reject(Error('Google could not load. Check the connection and retry.'));};
    document.head.append(s);
  });
  return loader;
}
export async function accountPanel(root,profile,notice){
  root.replaceChildren();
  const label=document.createElement('strong');
  label.textContent=profile.registered?'Google account linked':'Guest profile';
  root.append(label);
  async function action(op,credential){
    const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json','X-Eden-Account':'1'},
      body:JSON.stringify({owner:profile.id,op,credential})});
    const result=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(result.error||'Please try again later.');
    return result;
  }
  const button=document.createElement('button');
  button.type='button';
  if(!profile.google&&!profile.registered)return;
  root.append(button);
  button.textContent=profile.registered?'Sign out':'Sign in with Google';
  button.onclick=async()=>{
    try{
      if(profile.registered){
        if(!confirm('Sign out here? Sync any unsaved worlds first. Your local slots will be hidden until you sign back in.'))return;
        await action('logout');
        location.reload();return;
      }
      const note=document.createElement('p');
      note.textContent='First sign-in links this guest. If your Google account already has a cat, you’ll switch to that profile. Keep a recovery key for this guest before switching.';
      const target=document.createElement('div');
      button.replaceWith(note,target);
      target.textContent='Opening Google…';
      const [id,{clientId,nonce}]=await Promise.all([loadGoogle(),action('challenge')]);
      if(!target.isConnected)return;
      id.initialize({client_id:clientId,nonce,auto_select:false,callback:async response=>{
        if(!target.isConnected||!response.credential)return;
        try{
          target.textContent='Signing in…';
          await action('google',response.credential);
          location.reload();
        }catch(e){target.replaceWith(button);note.remove();notice.textContent=e.message;}
      }});
      target.replaceChildren();
      id.renderButton(target,{type:'standard',theme:'outline',shape:'pill',size:'large',text:'continue_with'});
    }catch(e){notice.textContent=e.message;accountPanel(root,profile,notice);}
  };
}
