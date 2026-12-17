// Only bundled portraits can become image sources. Session identity stays separate.
export const avatarIds=Object.freeze(Array.from({length:20},(_,i)=>(i<10?'B':'G')+String(i%10+1).padStart(2,'0')));
export const validAvatar=id=>avatarIds.includes(id)?id:'';
export function profileFor(session,read){
  if(!session)return {name:''};
  const profile=session.profile;
  if(session.role!=='student')return profile;
  const local=read('profile',{});
  const name=typeof local.name==='string'?local.name.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40):'';
  if(local.email&&local.email!==profile.email)return profile;
  return {...profile,name:name||profile.name,avatarId:validAvatar(local.avatarId)};
}
export function avatarMarkup(profile,escape,large=false){
  const id=validAvatar(profile?.avatarId);
  const initial=escape(Array.from(String(profile?.name||'S').trim())[0]?.toUpperCase()||'S');
  const image=id?'<img class="portrait-img" alt="" src="./assets/avatars/'+id+(large?'-256':'-128')+'.webp" decoding="async">':'';
  return '<span class="portrait" aria-hidden="true" translate="no">'+initial+image+'</span>';
}
