import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer as createViteServer} from 'vite';
const root=path.dirname(fileURLToPath(import.meta.url)),app=express(),port=Number(process.env.PORT||5173),production=process.env.NODE_ENV==='production';
app.use(express.json({limit:'20kb'}));
const bounds={west:-67.95,south:17.88,east:-65.22,north:18.52};
function outputText(data){for(const item of data.output||[])if(item.type==='message')for(const part of item.content||[])if(part.type==='output_text'&&part.text)return part.text;return '';}
async function makePlan(query){
 if(!process.env.OPENAI_API_KEY){const e=new Error('AI is not configured. Add OPENAI_API_KEY to your private .env.local file, then restart the server.');e.status=503;throw e;}
 const schema={type:'object',additionalProperties:false,properties:{interpretation:{type:'string'},search_queries:{type:'array',items:{type:'string'},minItems:1,maxItems:3}},required:['interpretation','search_queries']};
 const r=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',instructions:'You are Isla Explorer, a Puerto Rico geographic search planner. Convert the user request into one to three concise place-search phrases for a geographic search engine. Focus on Puerto Rico and preserve exact place names. For descriptive requests infer mapped feature terms such as waterfall, beach, museum, trail, lighthouse, plaza, river, cave, restaurant, or town. Do not invent places, coordinates, opening hours, or factual claims. Write the interpretation in the user’s language.',input:query,text:{format:{type:'json_schema',name:'puerto_rico_search',strict:true,schema}},max_output_tokens:220})});
 const data=await r.json();if(!r.ok){const e=new Error(data.error?.message||'AI service error');e.status=r.status===401?503:502;throw e;}const text=outputText(data);if(!text)throw new Error('AI returned an empty search plan.');return JSON.parse(text);
}
async function searchMap(q){
 const params=new URLSearchParams({q:q+', Puerto Rico',limit:'10',lang:'en',lat:'18.22',lon:'-66.42',bbox:[bounds.west,bounds.south,bounds.east,bounds.north].join(',')});
 const r=await fetch('https://photon.komoot.io/api/?'+params,{headers:{'User-Agent':'IslaExplorer/1.0 student project'},signal:AbortSignal.timeout(12000)});if(!r.ok)throw new Error('Geographic search temporarily unavailable.');
 const data=await r.json();return(data.features||[]).map(f=>{
  const p=f.properties||{},c=f.geometry?.coordinates||[],lng=Number(c[0]),lat=Number(c[1]),country=String(p.countrycode||'').toLowerCase();
  if(!p.name||!Number.isFinite(lat)||!Number.isFinite(lng)||lat<bounds.south||lat>bounds.north||lng<bounds.west||lng>bounds.east||(country&&country!=='pr'))return null;
  const town=p.city||p.district||p.county||p.state||'Puerto Rico',kind=String(p.osm_value||p.type||p.osm_key||'place').replaceAll('_',' '),osmType=String(p.osm_type||'node').toLowerCase(),osmId=p.osm_id;
  return{id:'osm-'+String(p.osm_type||'feature')+'-'+String(osmId||lat+'-'+lng),name:p.name,town,category:kind.charAt(0).toUpperCase()+kind.slice(1),lat,lng,description:'Mapped '+kind+' in '+town+'. Visitor information has not been independently verified.',source:'OpenStreetMap',url:osmId?'https://www.openstreetmap.org/'+osmType+'/'+osmId:null};
 }).filter(Boolean);
}
app.post('/api/discover',async(req,res)=>{
 const q=typeof req.body?.query==='string'?req.body.query.trim().slice(0,180):'';if(!q)return res.status(400).json({error:'Enter a place, municipality, landmark, or experience.'});
 try{const plan=await makePlan(q),queries=[...new Set((plan.search_queries||[]).map(x=>String(x).trim()).filter(Boolean))].slice(0,3),batches=await Promise.all(queries.map(searchMap)),seen=new Set(),results=batches.flat().filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;}).slice(0,24);res.json({query:q,interpretation:String(plan.interpretation||'AI prepared a geographic search.'),results});}
 catch(e){console.error('Discovery error:',e.message);res.status(e.status||502).json({error:e.status===503?e.message:'Search is temporarily unavailable. Please try again.'});}
});
if(production){app.use(express.static(path.join(root,'..','dist')));app.get('*',(_req,res)=>res.sendFile(path.join(root,'..','dist','index.html')));}
else{const vite=await createViteServer({server:{middlewareMode:true},appType:'spa'});app.use(vite.middlewares);}
app.listen(port,'0.0.0.0',()=>console.log('Isla Explorer running on port '+port));