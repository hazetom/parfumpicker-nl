const root=process.argv[2],fs=require('fs');const E=require(root+'/src/assets/js/engine.js');const j=f=>JSON.parse(fs.readFileSync(root+'/data/'+f,'utf8'));
const parfums=fs.readFileSync(root+'/data/parfums.jsonl','utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));
const B={parfums,aanbod:j('aanbod.json'),accordMap:j('accord-map.json'),kloonmerken:j('kloonmerken.json')};
let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,k=a=>a[Math.floor(r()*a.length)];
const KAR=['zelfverzekerd','elegant','fris','warm','modern','gedurfd','verfijnd','speels','klassiek','mysterieus','sportief','stoer'];
const uit={metGeur:[],zonderGeur:[]};const winnaars={};let hoger=0,n=0;
for(let i=0;i<600;i++){const g=k(['dames','heren']);const met=i%2===0;const kar=[k(KAR),k(KAR)].filter((x,i,a)=>a.indexOf(x)===i);
 const a={voorWie:g,bekendeGeurIds:met?[k(parfums.filter(p=>p.geslacht===g)).id]:[],richting:met?null:k(['fris','bloemig','warm','houtig']),karakter:kar,sterkte:k(['subtiel','gemiddeld','opvallend']),moment:[k(['dagelijks','kantoor','avond','uitgaan'])],seizoen:[k(['lente_zomer','herfst_winter'])],budgetMax:k([80,150,null]),cadeau:true};
 const u=E.explain(B,a);if(!u.top.length)continue;n++;uit[met?'metGeur':'zonderGeur'].push(u.top[0].percentage);winnaars[u.top[0].id]=(winnaars[u.top[0].id]||0)+1;if(u.zonderPrijs.length&&u.zonderPrijs[0].punten>u.top[0].punten)hoger++;}
for(const x in uit){const l=uit[x].sort((a,b)=>a-b);console.log(x,l.length,'mediaan',l[l.length>>1],'onder 50:',Math.round(l.filter(v=>v<50).length/l.length*100)+'%','onder 70:',Math.round(l.filter(v=>v<70).length/l.length*100)+'%');}
console.log('parfum zonder prijs scoort hoger:',Math.round(hoger/n*100)+'%','verschillende winnaars',Object.keys(winnaars).length);
const a={voorWie:'heren',bekendeGeurIds:['dior-homme-intense'],karakter:['gedurfd','klassiek'],sterkte:'opvallend',moment:['avond','kantoor'],seizoen:['herfst_winter'],budgetMax:80,cadeau:true};
const id=parfums.find(p=>/homme intense/i.test(p.naam)&&p.merk==='Dior');a.bekendeGeurIds=[id.id];
const naam=i=>{const p=parfums.find(p=>p.id===i);return p.merk+' '+p.naam};
console.log('Toms geval',JSON.stringify([id.accords,id.noten_top,id.noten_hart,id.noten_basis]));
for(const b of [80,null]){const u=E.explain(B,{...a,budgetMax:b});console.log('budget',b,u.top.slice(0,5).map(t=>naam(t.id)+' '+t.percentage),'| zonder prijs',u.zonderPrijs.slice(0,4).map(t=>naam(t.id)+' '+t.percentage));}
const only=E.explain(B,{voorWie:'heren',bekendeGeurIds:[id.id],karakter:[],moment:[],seizoen:[],budgetMax:null,cadeau:true});console.log('puur gelijkenis te koop',only.top.slice(0,5).map(t=>naam(t.id)+' '+t.percentage));
const L=parfums.filter(p=>B.aanbod.parfums[p.id]);const len=L.map(p=>p.beschrijving.split(' ').length).sort((a,b)=>a-b);console.log('omschrijvingen te koop',L.length,'mediaan woorden',len[len.length>>1],'min',len[0],'max',len[len.length-1]);
console.log(L.filter((_,i)=>i%15===0).map(p=>p.naam+': '+p.beschrijving).join('\n'));
