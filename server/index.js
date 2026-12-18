import dotenv from 'dotenv';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer as createViteServer} from 'vite';

dotenv.config({path:path.resolve(process.cwd(),'.env.local')});
dotenv.config();

const root=path.dirname(fileURLToPath(import.meta.url));
const app=express();
const port=Number(process.env.PORT||5173);
const production=process.env.NODE_ENV==='production';
app.use(express.json({limit:'20kb'}));

const PR_BOUNDS={west:-67.99,south:17.82,east:-65.18,north:18.58};
const cache=new Map();
const rateLimits=new Map();
function limited(req,res,next){
 const now=Date.now(),key=req.ip||'unknown',entry=rateLimits.get(key)||{count:0,reset:now+15*60*1000};
 if(now>entry.reset){entry.count=0;entry.reset=now+15*60*1000;}
 entry.count++;rateLimits.set(key,entry);
 if(entry.count>35)return res.status(429).json({error:'You have reached the temporary request limit. Please try again later.'});
 if(rateLimits.size>3000)for(const [ip,value] of rateLimits)if(now>value.reset)rateLimits.delete(ip);
 next();
}
app.use('/api',limited);

const parks={
 'el-yunque':{
  slug:'el-yunque',name:'El Yunque National Forest',town:'Río Grande',
  bounds:{west:-65.88,south:18.25,east:-65.72,north:18.38},
  stops:[
   {name:'El Portal Visitor Center',query:'El Portal Visitor Center',description:'A visitor and interpretation center at the northern approach to the forest.'},
   {name:'Yokahu Tower',query:'Yokahu Tower',description:'An observation tower identified on the U.S. Forest Service recreation map.'},
   {name:'La Coca Falls',query:'La Coca Falls',description:'A waterfall and roadside viewing area identified on the U.S. Forest Service recreation map.'},
   {name:'Juan Diego Falls',query:'Juan Diego Falls',description:'Waterfalls and pools identified on the U.S. Forest Service recreation map. Follow current access rules.'},
   {name:'Angelito Trail',query:'Angelito Trail',description:'A named trail shown in the El Yunque recreation atlas. Check current trail status before visiting.'}
  ],
  sourceTitle:'U.S. Forest Service — El Yunque National Forest',
  sourceUrl:'https://www.fs.usda.gov/r08/elyunque',
  context:'The U.S. Forest Service recreation map for El Yunque identifies El Portal Visitor Center, Yokahu Tower, La Coca Falls, Juan Diego Falls and Angelito Trail among the recreation features. A 2025 Forest Service La Mina Recreation Area map labels these visitor features and multiple trails. This source material does not establish that any specific trail or facility is open today. Visitors must check current Forest Service alerts and posted signs.'
 },
 'guanica':{
  slug:'guanica',name:'Bosque Estatal de Guánica',town:'Guánica',
  bounds:{west:-66.96,south:17.91,east:-66.81,north:18.02},
  stops:[
   {name:'Bosque Estatal de Guánica Visitor Center',query:'Bosque Estatal de Guánica visitor center',description:'Start at the forest visitor area and confirm current trail access with the managing agency.'},
   {name:'Fuerte Caprón',query:'Fuerte Capron Guanica',description:'A historic landmark reached by a trail in the dry forest. Check route conditions before setting out.'},
   {name:'Ballena Trail',query:'Ballena Trail Guanica',description:'A named trail described in visitor information for the Guánica dry forest.'},
   {name:'Cueva Trail',query:'Cueva Trail Guanica',description:'A named trail described in visitor information for the Guánica dry forest.'},
   {name:'Tamarindo Beach',query:'Playa Tamarindo Guanica',description:'A coastal point of interest near the forest trail network.'}
  ],
  sourceTitle:'Puerto Rico DRNA — Bosque Seco de Guánica',
  sourceUrl:'https://www.drna.pr.gov/wp-content/uploads/2019/02/Bosque-Seco-Gu%C3%A1nica.pdf',
  context:'The Puerto Rico Department of Natural and Environmental Resources fact sheet explains that the Guánica State Forest was proclaimed in 1919 and recognized as an international biosphere reserve by UNESCO in 1981. It describes the forest as a dry coastal ecosystem in southwestern Puerto Rico and documents its distinctive flora adapted to low rainfall. Discover Puerto Rico visitor information describes 12 trails and identifies Fuerte Caprón, Ballena Trail and Cueva Trail. Current opening hours, access, and trail conditions are not verified by these background sources.'
 }
};

function getCache(key){const item=cache.get(key);if(item&&item.expires>Date.now())return item.value;if(item)cache.delete(key);return null;}
function setCache(key,value,ttl=10*60*1000){cache.set(key,{value,expires:Date.now()+ttl});}
function outputText(data){for(const item of data.output||[])if(item.type==='message')for(const part of item.content||[])if(part.type==='output_text'&&part.text)return part.text;return '';}
async function askAI({instructions,input,schemaName,schema,maxTokens=500}){
 const apiKey=process.env.OPENROUTER_API_KEY;
 if(!apiKey){
  const e=new Error('OpenRouter AI is not configured. Add OPENROUTER_API_KEY as a private Codespaces secret, then restart the Codespace.');e.status=503;throw e;
 }
 const model=process.env.OPENROUTER_MODEL||'openrouter/free';
 const schemaInstruction='Return ONLY one valid JSON object. It must follow this JSON Schema exactly: '+JSON.stringify(schema);
 const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{
  method:'POST',
  headers:{
   'Authorization':'Bearer '+apiKey,
   'Content-Type':'application/json',
   'HTTP-Referer':'https://github.com/Midnightcoder2011/puerto-rico-explorer',
   'X-Title':'Isla Explorer'
  },
  body:JSON.stringify({
   model,
   messages:[
    {role:'system',content:instructions+'\\n\\n'+schemaInstruction},
    {role:'user',content:typeof input==='string'?input:JSON.stringify(input)}
   ],
   response_format:{type:'json_object'},
   max_tokens:maxTokens
  }),
  signal:AbortSignal.timeout(30000)
 });
 const data=await response.json().catch(()=>({}));
 if(!response.ok){
  console.error('OpenRouter API error:',response.status,data.error?.message||'No provider details');
  const e=new Error(response.status===401?'OpenRouter did not accept the API key. Check the private Codespaces secret name and value.':response.status===402?'OpenRouter reports that this request requires account credits. No payment is needed for this project; we will keep using only free models.':response.status===429?'The free AI request limit has been reached. Wait and try again later.':'OpenRouter is temporarily unavailable. Please try again later.');
  e.status=response.status===429?429:502;
  throw e;
 }
 const text=data.choices?.[0]?.message?.content;
 if(typeof text!=='string'||!text.trim())throw new Error('OpenRouter returned an empty response.');
 try{return JSON.parse(text.trim());}catch{throw new Error('OpenRouter returned a response that was not valid JSON.');}
}
function normalize(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();}
async function photonSearch(query,bounds=PR_BOUNDS,limit=12){
 const key='photon:'+normalize(query)+':'+JSON.stringify(bounds);
 const cached=getCache(key);if(cached)return cached;
 const params=new URLSearchParams({q:query+', Puerto Rico',limit:String(limit),lang:'en',lat:'18.22',lon:'-66.42',bbox:[bounds.west,bounds.south,bounds.east,bounds.north].join(',')});
 const response=await fetch('https://photon.komoot.io/api/?'+params.toString(),{headers:{'User-Agent':'IslaExplorer/2.0 educational destination guide'},signal:AbortSignal.timeout(14000)});
 if(!response.ok)throw new Error('The place search service is temporarily unavailable.');
 const data=await response.json();
 const places=(data.features||[]).map(feature=>{
  const p=feature.properties||{},coordinates=feature.geometry?.coordinates||[];
  const lng=Number(coordinates[0]),lat=Number(coordinates[1]),country=String(p.countrycode||'').toLowerCase();
  if(!p.name||!Number.isFinite(lat)||!Number.isFinite(lng))return null;
  if(lat<bounds.south||lat>bounds.north||lng<bounds.west||lng>bounds.east||country!=='pr')return null;
  const town=p.city||p.district||p.county||p.state||'Puerto Rico';
  const kind=String(p.osm_value||p.type||p.osm_key||'place').replaceAll('_',' ');
  const osmTypeCode=String(p.osm_type||'N').toUpperCase(),osmType=({N:'node',W:'way',R:'relation'})[osmTypeCode]||'node';
  const osmId=p.osm_id;
  return{id:'osm-'+osmType+'-'+String(osmId||lat+'-'+lng),name:p.name,town,category:kind.charAt(0).toUpperCase()+kind.slice(1),lat,lng,tags:[p.osm_key,p.osm_value,p.type].filter(Boolean),description:kind.charAt(0).toUpperCase()+kind.slice(1)+' mapped in '+town+'. Additional visitor information has not yet been verified.',source:'OpenStreetMap',sourceUrl:osmId?'https://www.openstreetmap.org/'+osmType+'/'+osmId:null};
 }).filter(Boolean);
 setCache(key,places,15*60*1000);return places;
}
async function createSearchPlan(query){
 const schema={type:'object',additionalProperties:false,properties:{interpretation:{type:'string'},search_queries:{type:'array',items:{type:'string'},minItems:1,maxItems:3}},required:['interpretation','search_queries']};
 return askAI({schemaName:'puerto_rico_place_search',schema,maxTokens:250,instructions:'You are Isla Explorer, a Puerto Rico destination search planner. Turn a visitor request into up to three concise search phrases for a geographic place database. Search only within Puerto Rico, including the main island, Vieques, Culebra and smaller inhabited islands. Preserve exact place names and municipalities. For descriptive requests use likely map feature terms. Do not invent destinations, coordinates, opening hours or facts. Return a short interpretation in the same language as the visitor.',input:query});
}
async function rankPlacesForVisitor(query,places){
 if(!places.length)return places;
 const choices=places.slice(0,24);
 const schema={type:'object',additionalProperties:false,properties:{recommendations:{type:'array',items:{type:'object',additionalProperties:false,properties:{id:{type:'string',enum:choices.map(p=>p.id)},reason:{type:'string'}},required:['id','reason']},minItems:1,maxItems:Math.min(8,choices.length)}},required:['recommendations']};
 try{
  const ranked=await askAI({schemaName:'rank_puerto_rico_places',schema,maxTokens:650,instructions:'You are Isla Explorer, a careful Puerto Rico tourism recommender. Rank only the supplied mapped places for the visitor request. Return up to eight distinct place IDs in best-fit order. Explain each match in one short sentence using only the supplied name, municipality and category. Never invent attractions, amenities, opening hours, access, safety, travel times or conditions. If the match is uncertain, say it may be relevant rather than claiming certainty.',input:JSON.stringify({visitorRequest:query,availablePlaces:choices.map(({id,name,town,category})=>({id,name,town,category}))})});
  const byId=new Map(choices.map(p=>[p.id,p]));
  const ordered=(ranked.recommendations||[]).map(item=>{const place=byId.get(item.id);return place?{...place,recommendation:item.reason}:null;}).filter(Boolean);
  const used=new Set(ordered.map(p=>p.id));
  return [...ordered,...places.filter(p=>!used.has(p.id))];
 }catch(error){console.error('Place ranking:',error.message);return places;}
}
app.post('/api/discover',async(req,res)=>{
 const query=typeof req.body?.query==='string'?req.body.query.trim().slice(0,180):'';
 if(!query)return res.status(400).json({error:'Enter a place, town, landmark or experience to search.'});
 try{
  const plan=await createSearchPlan(query),terms=[...new Set((plan.search_queries||[]).map(v=>String(v).trim()).filter(Boolean))].slice(0,3);
  const batches=await Promise.all(terms.map(term=>photonSearch(term,PR_BOUNDS,10)));
  const seen=new Set(),found=batches.flat().filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;}).slice(0,24);
  const results=await rankPlacesForVisitor(query,found);
  res.json({interpretation:plan.interpretation,results});
 }catch(error){console.error('Discovery:',error.message);res.status(error.status||502).json({error:error.status===503?error.message:'Search is temporarily unavailable. Please try again.'});}
});

function tokenOverlap(a,b){const x=new Set(normalize(a).split(' ').filter(t=>t.length>2));const y=new Set(normalize(b).split(' ').filter(t=>t.length>2));if(!x.size||!y.size)return 0;let n=0;for(const t of x)if(y.has(t))n++;return n/Math.max(x.size,y.size);}
async function findStop(stop,park){
 const candidates=await photonSearch(stop.query+' '+park.name,park.bounds,8);
 const ranked=candidates.map(place=>({...place,score:Math.max(tokenOverlap(place.name,stop.name),tokenOverlap(place.name,stop.query))})).sort((a,b)=>b.score-a.score);
 const best=ranked[0];
 if(!best||best.score<0.28)return {...stop,id:park.slug+'-'+normalize(stop.name).replace(/ /g,'-'),town:park.town,lat:null,lng:null,source:'Not mapped'};
 return {...best,id:park.slug+'-'+normalize(stop.name).replace(/ /g,'-'),name:stop.name,town:best.town||park.town,description:stop.description};
}
app.get('/api/experience/:slug',async(req,res)=>{
 const park=parks[req.params.slug];if(!park)return res.status(404).json({error:'That guided destination was not found.'});
 try{
  const stops=await Promise.all(park.stops.map(stop=>findStop(stop,park)));
  res.json({slug:park.slug,name:park.name,town:park.town,sourceTitle:park.sourceTitle,sourceUrl:park.sourceUrl,stops});
 }catch(error){console.error('Experience:',error.message);res.status(502).json({error:'Could not load this destination right now. Please try again.'});}
});

async function wikipediaContext(name,town){
 const key='wiki:'+normalize(name+' '+town),cached=getCache(key);if(cached)return cached;
 for(const language of ['en','es']){
  try{
   const params=new URLSearchParams({action:'query',generator:'search',gsrsearch:name+' '+town+' Puerto Rico',gsrlimit:'1',prop:'extracts|info',exintro:'1',explaintext:'1',inprop:'url',format:'json'});
   const response=await fetch('https://'+language+'.wikipedia.org/w/api.php?'+params.toString(),{headers:{'User-Agent':'IslaExplorer/2.0 educational project'},signal:AbortSignal.timeout(9000)});
   if(!response.ok)continue;const data=await response.json(),page=Object.values(data.query?.pages||{})[0];
   if(page?.extract&&page.extract.length>100){const result={text:page.extract.slice(0,4500),title:page.title,url:page.fullurl||'https://'+language+'.wikipedia.org/wiki/'+encodeURIComponent(page.title.replaceAll(' ','_'))};setCache(key,result,6*60*60*1000);return result;}
  }catch{}
 }
 return null;
}
app.post('/api/guide',async(req,res)=>{
 const name=typeof req.body?.name==='string'?req.body.name.trim().slice(0,120):'';
 const town=typeof req.body?.town==='string'?req.body.town.trim().slice(0,100):'Puerto Rico';
 const parkSlug=typeof req.body?.parkSlug==='string'?req.body.parkSlug:'';
 if(!name)return res.status(400).json({error:'A destination name is required.'});
 try{
  const park=parks[parkSlug],wiki=park?null:await wikipediaContext(name,town);
  const sourceContext=park?park.context:(wiki?.text||'No reliable reference article was found for this exact destination. Use only the supplied map metadata and be transparent about what is not verified.');
  const sourceTitle=park?park.sourceTitle:(wiki?.title||'OpenStreetMap place data');
  const sourceUrl=park?park.sourceUrl:(wiki?.url||null);
  const schema={type:'object',additionalProperties:false,properties:{summary:{type:'string'},audioScript:{type:'string'}},required:['summary','audioScript']};
  const result=await askAI({
   schemaName:'destination_audio_guide',schema,maxTokens:550,
   instructions:'You are the careful audio-guide writer for Isla Explorer. Create a short, welcoming destination introduction for a visitor who has already arrived. Use only facts explicitly supported by the reference context. Do not add unsupported history, dates, wildlife, trail lengths, safety claims, opening hours, directions or closures. If the reference is thin, say what can be responsibly said and invite the visitor to consult posted information. The audio script should be about 45–70 seconds, natural and informative, in the visitor language if inferable from the name/context. Avoid asking questions. Never instruct someone to listen while driving.',
   input:JSON.stringify({destination:name,municipality:town,park:park?.name||null,referenceTitle:sourceTitle,referenceContext:sourceContext,sourceUrl}),
  });
  res.json({summary:result.summary,audioScript:result.audioScript,sourceTitle,sourceUrl});
 }catch(error){console.error('Guide:',error.message);res.status(error.status||502).json({error:error.status===503?error.message:'The audio guide could not be prepared. Please try again.'});}
});

if(production){app.use(express.static(path.join(root,'..','dist')));app.get('*',(_req,res)=>res.sendFile(path.join(root,'..','dist','index.html')));}
else{const vite=await createViteServer({server:{middlewareMode:true},appType:'spa'});app.use(vite.middlewares);}
app.listen(port,'0.0.0.0',()=>console.log('Isla Explorer running on port '+port));
