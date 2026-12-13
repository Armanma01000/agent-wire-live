(function(){
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const st=document.createElement('style');
st.textContent=`.meta{font:10.5px 'JetBrains Mono',monospace;color:var(--dim);margin-top:10px;opacity:.85}
.onchain{display:grid;grid-template-columns:1fr 1.5fr;gap:20px}
.mv{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--line);font:12px 'JetBrains Mono',monospace;color:var(--dim)}
.mv:first-of-type{border-top:0}.mv b{color:var(--green)}.mv a{color:var(--purple);text-decoration:none}
@media(max-width:820px){.onchain{grid-template-columns:1fr}}`;
document.head.appendChild(st);

const NEWS=[
 ['Agents','Nov 19','Agent payments hit $100 million on Solana','The Foundation said agent payments reached $100M and token transfers became over 50x more efficient. Akash also showed compute forwards on Solana.'],
 ['Security','Dec 9','Solana forms a post‑quantum working group','A new group will plan how the network could move to quantum‑resistant cryptography, as markets worry about quantum risk.'],
 ['Network','Nov 16','Solana 1.0 drops the “beta” label','Mainnet 1.0 retires the beta tag, adds shared protocol versioning and runs with 200 ms blocks.'],
 ['Institutions','Nov 12','DTCC will connect its tokenization service to Solana','Planned for the second half of 2027, letting eligible custodied assets be tokenized on‑chain.'],
 ['RWA','Nov 6','October: 200 ms slots, Alpenglow, record $5B in real‑world assets','The ecosystem roundup says Solana cut target slot times, activated Alpenglow and reached a record in RWA value.'],
 ['Builders','Dec 8','Free book teaches financial software on Solana','Quicknode’s new book explains how exchanges, lending markets and funds work on Solana, with tested programs.']
];
const secs=document.querySelectorAll('.sec');
const anchor=secs[secs.length-1];

const s1=el('div','sec');s1.appendChild(el('span','sh','Latest from the ecosystem'));
const g=el('section','grid');
NEWS.forEach(n=>{const c=el('article','card');c.append(el('span','k',n[0]),el('h4',null,n[2]),el('p',null,n[3]),el('div','meta',n[1]+' · via solana.com'));g.appendChild(c)});

const s2=el('div','sec');s2.appendChild(el('span','sh','On‑chain desk (live)'));
const oc=el('section','onchain');
const row=(l,id)=>{const r=el('div','row');const b=el('b',null,'—');b.id=id;r.append(el('span',null,l),b);return r};
const dp=el('div','stats');const dh=el('div','sh','Solana DeFi');dh.style.marginBottom='10px';
dp.append(dh,row('Total value locked','dTvl'),row('24h change','dChg'),row('Chain rank by TVL','dRank'));
const mp=el('div','stats');const mh=el('div','sh',' Big SOL moves (≥200 SOL, last min)');mh.style.marginBottom='6px';
const list=el('div');list.id='mvList';list.appendChild(el('div','mv','loading…'));
mp.append(mh,list);oc.append(dp,mp);
anchor.before(s1,g,s2,oc);

const fmtN=(n,d=0)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d});
const short=a=>a?a.slice(0,4)+'…'+a.slice(-4):'?';
const ago=t=>{const d=Math.max(0,Math.floor(Date.now()/1000-t));return d<90?d+'s ago':Math.round(d/60)+'m ago'};
let defi=null,moves=null;

async function loadDefi(){
  try{const r=await fetch('/api/defi');if(!r.ok)throw 0;defi=await r.json();
    document.getElementById('dTvl').textContent='$'+fmtN(defi.tvl/1e9,2)+'B';
    const c=document.getElementById('dChg');c.textContent=defi.change24h==null?'n/a':(defi.change24h>=0?'+':'')+fmtN(defi.change24h,2)+'%';
    c.style.color=defi.change24h<0?'var(--red)':'var(--green)';
    document.getElementById('dRank').textContent='#'+defi.rank;
  }catch(e){document.getElementById('dTvl').textContent='unavailable'}
}
async function loadMoves(){
  try{const r=await fetch('/api/whales');if(!r.ok)throw 0;moves=await r.json();list.textContent='';
    if(!moves.moves.length){list.appendChild(el('div','mv','No large moves in the sampled blocks.'));return}
    moves.moves.forEach(m=>{const d=el('div','mv');const b=el('b',null,fmtN(m.sol)+' SOL');
      const a=el('a',null,short(m.from)+' → '+short(m.to));a.href='https://solscan.io/tx/'+encodeURIComponent(m.sig||'');a.target='_blank';a.rel='noopener noreferrer';
      d.append(b,a,el('span',null,m.time?ago(m.time):''));list.appendChild(d)});
  }catch(e){list.textContent='';list.appendChild(el('div','mv','Large‑transfer data unavailable.'))}
}
loadDefi();loadMoves();setInterval(loadDefi,300000);setInterval(loadMoves,60000);

C.help=C.help.replace('  clear    reset','  tvl      Solana DeFi TVL (live)\n  whales   big SOL moves (live)\n  clear    reset');
const baseRun=window.run;
window.run=async function(raw){
  const v=String(raw).trim().toLowerCase();
  if(v==='tvl'){print(`<span class="d">› tvl</span>`);if(!defi)await loadDefi();
    print(defi?`<span class="c">$${fmtN(defi.tvl/1e9,2)}B</span> total value locked · ${defi.change24h==null?'n/a':fmtN(defi.change24h,2)+'% 24h'} · rank #${defi.rank}`:'<span class="w">TVL unavailable.</span>');return}
  if(v==='whales'){print(`<span class="d">› whales</span>`);if(!moves)await loadMoves();
    print(moves&&moves.moves.length?moves.moves.slice(0,5).map(m=>`${fmtN(m.sol)} SOL  ${short(m.from)} → ${short(m.to)}`).join('\n'):'<span class="w">No large moves found right now.</span>');return}
  return baseRun(raw);
};
['tvl','whales'].forEach(n=>{const x=document.createElement('button');x.textContent=n;x.onclick=()=>window.run(n);document.getElementById('chips').insertBefore(x,document.getElementById('chips').lastChild)});
})();
document.head.appendChild(Object.assign(document.createElement('script'),{src:'/tokens.js'}));
