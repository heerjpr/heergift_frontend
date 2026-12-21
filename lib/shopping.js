import {api} from './catalog';
export const validId=id=>/^[a-f0-9]{24}$/i.test(id);
export const cartPayload=cart=>cart.map(i=>{const c=i.customization||{};const selections=Array.isArray(c.selections)&&c.selections.length?c.selections.map(s=>({product:s.product,variant:s.variant||null,quantity:s.quantity})):undefined;return {product:i.id,variant:i.variant||null,quantity:i.quantity,customization:{...(c.occasion?{occasion:c.occasion}:{}),recipientName:c.name||'',message:c.message||'',...(selections?{selections}:{})}};});
export const json=(method,data)=>({method,body:JSON.stringify(data)});
const pendingSession={};
function sessionAccount(kind){if(!pendingSession[kind]){pendingSession[kind]=(async()=>{try{const r=await api(`/auth/${kind}/session`);if(r.data)return r.data;if(r.refreshable)return (await api(`/auth/${kind}/refresh`,json('POST',{}))).data;return null;}catch{return null;}finally{pendingSession[kind]=null;}})();}return pendingSession[kind];}
export const customer=()=>sessionAccount('customer');
export const admin=()=>sessionAccount('admin');
async function authApi(kind,path,options={}){try{return await api(path,options);}catch(err){if(err.status!==401)throw err;const s=await api(`/auth/${kind}/session`);if(!s.refreshable)throw err;await api(`/auth/${kind}/refresh`,json('POST',{}));return api(path,options);}}
export const adminApi=(path,options)=>authApi('admin',path,options);
export const customerApi=(path,options)=>authApi('customer',path,options);
