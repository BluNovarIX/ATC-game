// Build airport movement-area geometry from OpenStreetMap's aeroway features.
// Data is generated at deploy time so the published game carries a static snapshot.
import { writeFile } from "node:fs/promises";

const airports=[["EGHI","Southampton",50.9503,-1.3567],["EGGD","Bristol",51.3827,-2.7191],["EGCC","Manchester",53.3537,-2.275],["EGPH","Edinburgh",55.95,-3.3725],["EIDW","Dublin",53.4213,-6.2701],["EGAA","Belfast International",54.6575,-6.2158],["EGLL","London Heathrow",51.47,-0.4543],["EGKK","London Gatwick",51.1537,-0.1821],["EGSS","London Stansted",51.885,0.235],["EGGW","London Luton",51.8747,-0.3683],["EGNX","East Midlands",52.8311,-1.3281],["EGNM","Leeds Bradford",53.8659,-1.6606],["EGNT","Newcastle",55.0375,-1.6917],["EGPF","Glasgow",55.8719,-4.4331],["EGPD","Aberdeen",57.2019,-2.1978],["EGFF","Cardiff",51.3967,-3.3433],["EGTE","Exeter",50.7344,-3.4139],["EGHQ","Newquay",50.4406,-4.9954],["EGJJ","Jersey",49.2079,-2.1955],["LFPG","Paris Charles de Gaulle",49.0097,2.5479],["EHAM","Amsterdam Schiphol",52.3086,4.7639],["EDDF","Frankfurt",50.0379,8.5622],["LEMD","Madrid Barajas",40.4983,-3.5676],["LEBL","Barcelona El Prat",41.2974,2.0833]];
const tags="^(runway|taxiway|taxilane|apron|terminal|gate|parking_position|holding_position)$";
const blocks=airports.map(([,name,lat,lon])=>`way["aeroway"~"${tags}"](around:5000,${lat},${lon});node["aeroway"~"^(gate|parking_position|holding_position)$"](around:5000,${lat},${lon});`);
const query=`[out:json][timeout:240];(\n${blocks.join("\n")}\n);out tags geom;`;
const endpoints=["https://overpass.kumi.systems/api/interpreter","https://overpass-api.de/api/interpreter","https://overpass.private.coffee/api/interpreter"];
let payload=null,lastError=null;
for(const endpoint of endpoints){
  try{
    const response=await fetch(endpoint,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded;charset=UTF-8","user-agent":"ATC-Game-Airport-Layout-Builder/1.0 (OpenStreetMap data)"} ,body:"data="+encodeURIComponent(query),signal:AbortSignal.timeout(60000)});
    if(!response.ok)throw new Error(`${endpoint}: HTTP ${response.status}`);
    payload=await response.json();
    if(!Array.isArray(payload.elements))throw new Error("Overpass returned no elements array");
    break;
  }catch(error){lastError=error;console.warn(String(error));}
}
if(!payload)console.warn("Overpass unavailable; continuing with surveyed runway data and schematic taxiways:",String(lastError));
const result={source:"© OpenStreetMap contributors; OurAirports",license:"Open Database License (ODbL) for OSM geometry; public domain for OurAirports runway data",generatedAt:new Date().toISOString(),airports:{}};
for(const [code,name,lat,lon] of airports)result.airports[code]={name,center:[lat,lon],features:[],runways:[]};
const seen=new Set();
const distance=(a,b,c,d)=>{const x=(d-b)*Math.cos((a+c)*Math.PI/360),y=c-a;return Math.hypot(x,y)*111.32};
for(const el of payload?.elements||[]){
  if(!el.tags?.aeroway)continue;
  const key=el.type+"/"+el.id;if(seen.has(key))continue;seen.add(key);
  let coords=[];
  if(el.type==="node"&&Number.isFinite(el.lat)&&Number.isFinite(el.lon))coords=[[el.lon,el.lat]];
  else if(Array.isArray(el.geometry))coords=el.geometry.filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon)).map(p=>[p.lon,p.lat]);
  if(!coords.length)continue;
  const mid=coords.reduce((a,p)=>[a[0]+p[0]/coords.length,a[1]+p[1]/coords.length],[0,0]);
  let best=null,bestDistance=Infinity;
  for(const [code,name,alat,alon] of airports){const d=distance(alat,alon,mid[1],mid[0]);if(d<bestDistance){bestDistance=d;best=code;}}
  if(bestDistance<=5.5)result.airports[best].features.push({type:el.type,tags:el.tags,geometry:coords});
}
try{
 const response=await fetch("https://raw.githubusercontent.com/davidmegginson/ourairports-data/main/runways.csv",{signal:AbortSignal.timeout(45000)});
 if(!response.ok)throw new Error("OurAirports runway CSV HTTP "+response.status);
 const csv=await response.text(),rows=csv.split(/\r?\n/),parse=line=>{const out=[];let field="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(quoted&&line[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(ch===","&&!quoted){out.push(field);field=""}else field+=ch}out.push(field);return out};
 const headers=parse(rows.shift());for(const line of rows){if(!line)continue;const cols=parse(line),r=Object.fromEntries(headers.map((h,i)=>[h,cols[i]??""])),airport=result.airports[r.airport_ident];if(!airport||r.closed==="1"||!r.le_ident||!r.he_ident)continue;airport.runways.push({le_ident:r.le_ident,he_ident:r.he_ident,le_latitude_deg:Number(r.le_latitude_deg)||null,le_longitude_deg:Number(r.le_longitude_deg)||null,he_latitude_deg:Number(r.he_latitude_deg)||null,he_longitude_deg:Number(r.he_longitude_deg)||null,le_heading_degT:Number(r.le_heading_degT)||null,he_heading_degT:Number(r.he_heading_degT)||null,length_ft:Number(r.length_ft)||null,width_ft:Number(r.width_ft)||null})}
 console.log("OurAirports runway records:",JSON.stringify(Object.fromEntries(Object.entries(result.airports).map(([k,v])=>[k,v.runways.length]))));
}catch(error){console.warn("OurAirports runway supplement unavailable:",String(error))}
const counts=Object.fromEntries(Object.entries(result.airports).map(([k,v])=>[k,v.features.length]));const tagCounts=Object.fromEntries(Object.entries(result.airports).map(([k,v])=>[k,Object.fromEntries([...new Set(v.features.map(f=>f.tags.aeroway))].map(tag=>[tag,v.features.filter(f=>f.tags.aeroway===tag).length]))]));
const populated=Object.values(counts).filter(n=>n>=3).length;
console.log("OSM feature counts:",JSON.stringify(counts));console.log("OSM aeroway tag breakdown:",JSON.stringify(tagCounts));const taxiLineCounts=Object.fromEntries(Object.entries(result.airports).map(([k,v])=>[k,v.features.filter(f=>["taxiway","taxilane"].includes(f.tags.aeroway)&&f.geometry.length>1&&Math.hypot(f.geometry[0][0]-f.geometry.at(-1)[0],f.geometry[0][1]-f.geometry.at(-1)[1])>.00002).length]));console.log("Open taxiway/taxilane line counts:",JSON.stringify(taxiLineCounts));
if(populated<Math.ceil(airports.length*.85))console.warn(`Only ${populated}/${airports.length} airports returned OSM features; runway-only maps will be used where possible.`);
await writeFile("airport-data.json",JSON.stringify(result));
console.log(`Wrote airport-data.json (${populated}/${airports.length} airports populated).`);
