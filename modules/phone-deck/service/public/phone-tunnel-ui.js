(() => {
'use strict';
const $=id=>document.getElementById(id);let request,current,dirty=false,busy=false;
function render(value){current=value;$('phone-tunnel-target').textContent=value.target;$('phone-tunnel-status').textContent=value.error||(value.available?'Public connection ready on this PC. Pair your phone using the HTTPS link below.':'Public connection is off. Your local phone connection is unchanged.');
 if(!dirty){$('phone-tunnel-enabled').checked=value.enabled;$('phone-tunnel-url').value=value.url;$('phone-tunnel-access').checked=value.accessProtected;}
 if(value.available)$('phone-network-warning').hidden=true;
}
async function refresh(){render(await request('tunnel'));}
window.PhoneTunnelUI={enabled:()=>current?.available===true,mount(options){request=options.request;
 for(const id of ['phone-tunnel-enabled','phone-tunnel-url','phone-tunnel-access'])$(id).oninput=()=>{dirty=true;};
 $('phone-tunnel-form').onsubmit=async event=>{event.preventDefault();if(busy||!current)return;busy=true;for(const e of $('phone-tunnel-form').elements)e.disabled=true;
  try{const value=await request('tunnel','PUT',{revision:current.revision,enabled:$('phone-tunnel-enabled').checked,url:$('phone-tunnel-url').value.trim(),accessProtected:$('phone-tunnel-access').checked});dirty=false;render(value);const phone=await request('phone');$('phone-address-status').textContent=phone.url;$('pairing-result').classList.add('hidden');if(value.available)$('phone-address-settings').open=false;options.toast(value.available?'Public connection saved. Generate a new pairing code for this address.':'Public connection disabled. Local HTTPS settings are preserved.');await window.PhoneNetworkUI?.refresh?.();}
  catch(error){$('phone-tunnel-status').textContent=error.message;}finally{busy=false;for(const e of $('phone-tunnel-form').elements)e.disabled=false;}
 };
 $('phone-tunnel-copy').onclick=()=>navigator.clipboard.writeText($('phone-tunnel-target').textContent).then(()=>options.toast('Tunnel target copied.')).catch(()=>options.toast('Select and copy the tunnel target.'));
 refresh().catch(error=>{$('phone-tunnel-status').textContent=error.message;});
}};
})();
