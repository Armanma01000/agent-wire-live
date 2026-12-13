(function(){
const oc=document.querySelector('.onchain');if(!oc)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const fmtN=(n,d=0)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d});
const money=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(1)+'M':'$'+fmtN(n);
const px=p=>p==null?'n/a':p>=1?'$'+fmtN(p,2):'$'+Number(p).toPrecision(3);

const s=el('div','sec');s.appendChild(el('span','sh','Tokens & stablecoins (live)'));
const wrap=el('section','onchain');
const sp=el('div','stats'),tp=el('div','stats');
const sh=el('div','sh','USD stablecoins on Solana');sh.style.marginBottom='6px';
const th=el('div','sh','Top Solana tokens by market cap');th.style.marginBottom='6px';
const sl=el('div'),tl=el('div');
sl.appendChild(el('div','mv','loading…'));tl.appendChild(el('div','mv','loading…'));
sp.append(sh,sl);tp.append(th,tl);wrap.append(sp,tp);oc.after(s,wrap);

let data=null;
function render(){
  sl.textContent='';tl.textContent='';
  if(data.stables){
    const tot=el('div','mv');tot.append(el('span',null,'Total supply'),el('b',null,money(data.stables.total)));sl.appendChild(tot);
    data.stables.top.forEach(a=>{const d=el('div','mv');d.append(el('span',null,a.symbol),el('b',null,money(a.amount)));sl.appendChild(d)});
  }else sl.appendChild(el('div','mv','Stablecoin data unavailable.'));
  if(data.tokens&&data.tokens.length){
    data.tokens.forEach(t=>{const d=el('div','mv');const c=el('span',null,t.change24h==null?'':(t.change24h>=0?'+':'')+fmtN(t.change24h,1)+'%');
      c.style.color=t.change24h<0?'var(--red)':'var(--green)';
      d.append(el('b',null,t.symbol),el('span',null,px(t.price)),c);tl.appendChild(d)});
  }else tl.appendChild(el('div','mv','Token data unavailable (rate limit?).'));
}
async function load(){
  try{const r=await fetch('/api/tokens');if(!r.ok)throw 0;data=await r.json();render()}
  catch(e){sl.textContent='';tl.textContent='';sl.appendChild(el('div','mv','Data unavailable.'));tl.appendChild(el('div','mv','Data unavailable.'))}
}
load();setInterval(load,300000);

C.help=C.help.replace('  clear    reset','  stables  stablecoins on Solana (live)\n  tokens   top Solana tokens (live)\n  clear    reset');
const base=window.run;
window.run=async function(raw){
  const v=String(raw).trim().toLowerCase();
  if(v==='stables'||v==='tokens'){print(`<span class="d">› ${v}</span>`);if(!data)await load();
    if(v==='stables')print(data&&data.stables?`<span class="c">${money(data.stables.total)}</span> USD stablecoins on Solana\n`+data.stables.top.slice(0,5).map(a=>`${esc(String(a.symbol))}  ${money(a.amount)}`).join('\n'):'<span class="w">Stablecoin data unavailable.</span>');
    else print(data&&data.tokens?data.tokens.slice(0,6).map(t=>`${esc(t.symbol)}  ${px(t.price)}  ${t.change24h==null?'':fmtN(t.change24h,1)+'%'}`).join('\n'):'<span class="w">Token data unavailable.</span>');
    return}
  return base(raw);
};
['stables','tokens'].forEach(n=>{const x=document.createElement('button');x.textContent=n;x.onclick=()=>window.run(n);const ch=document.getElementById('chips');ch.insertBefore(x,ch.lastChild)});
})();
