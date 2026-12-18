import { useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Search, MapPin, Sparkles, Compass, Heart, Clock3, ArrowUpRight, SlidersHorizontal, Navigation, X } from 'lucide-react';

const places = [
  { id:1, name:'Old San Juan', town:'San Juan', category:'History', description:'Colorful colonial streets, historic forts, plazas, and ocean views.', lat:18.4655, lng:-66.1057, time:'2–3 hours', tags:['History','Architecture','Walkable'] },
  { id:2, name:'El Yunque National Forest', town:'Río Grande', category:'Nature', description:'A lush tropical rainforest with scenic trails, waterfalls, and mountain views.', lat:18.2946, lng:-65.8007, time:'Half day', tags:['Nature','Hiking','Waterfalls'] },
  { id:3, name:'Flamenco Beach', town:'Culebra', category:'Beaches', description:'A famous crescent-shaped beach with clear water and soft white sand.', lat:18.3269, lng:-65.3163, time:'Half day', tags:['Beach','Swimming','Relaxing'] },
  { id:4, name:'Cabo Rojo Lighthouse', town:'Cabo Rojo', category:'Views', description:'A historic lighthouse above dramatic coastal cliffs and turquoise water.', lat:17.9387, lng:-67.1875, time:'1–2 hours', tags:['Views','History','Photography'] },
  { id:5, name:'Mosquito Bay', town:'Vieques', category:'Nature', description:'A bioluminescent bay known for its glowing nighttime waters.', lat:18.0958, lng:-65.4321, time:'Evening', tags:['Nature','Nightlife','Unique'] },
  { id:6, name:'Ponce Historic Zone', town:'Ponce', category:'Culture', description:'A lively historic center with museums, architecture, and local culture.', lat:18.0111, lng:-66.6141, time:'2 hours', tags:['Culture','History','Food'] },
  { id:7, name:'Crash Boat Beach', town:'Aguadilla', category:'Beaches', description:'A popular west-coast beach with bright water, a pier, and sunset views.', lat:18.4588, lng:-67.1657, time:'2–3 hours', tags:['Beach','Snorkeling','Sunset'] },
  { id:8, name:'Arecibo Observatory area', town:'Arecibo', category:'Science', description:'Explore the region’s dramatic karst landscape and science heritage.', lat:18.3447, lng:-66.7528, time:'1–2 hours', tags:['Science','Nature','Views'] },
  { id:9, name:'La Parguera', town:'Lajas', category:'Coastal', description:'A coastal village known for boat trips, mangroves, and nearby cays.', lat:17.9747, lng:-67.0460, time:'2–3 hours', tags:['Coastal','Boating','Nature'] },
  { id:10, name:'Toro Verde Adventure Park', town:'Orocovis', category:'Adventure', description:'Mountain scenery and outdoor adventure experiences in central Puerto Rico.', lat:18.2264, lng:-66.4382, time:'Half day', tags:['Adventure','Mountains','Views'] }
];

const categories = ['All places','Nature','Beaches','History','Culture','Views','Adventure','Science','Coastal'];
const pinIcon = L.divIcon({
  className:'custom-pin-wrap',
  html:'<div class="custom-pin"><span></span></div>',
  iconSize:[28,36],
  iconAnchor:[14,34],
  popupAnchor:[0,-32]
});

function FlyToPlace({ place }) {
  const map = useMap();
  if (place) map.flyTo([place.lat, place.lng], 11, { duration: 1.1 });
  return null;
}

export default function App() {
  const [query,setQuery] = useState('');
  const [category,setCategory] = useState('All places');
  const [selected,setSelected] = useState(null);
  const [saved,setSaved] = useState([]);
  const [aiPrompt,setAiPrompt] = useState('');
  const [aiResult,setAiResult] = useState(false);
  const [showSaved,setShowSaved] = useState(false);

  const filtered = useMemo(() => places.filter(place => {
    const matchesCategory = category === 'All places' || place.category === category || place.tags.includes(category);
    const text = (place.name+' '+place.town+' '+place.description+' '+place.tags.join(' ')).toLowerCase();
    const matchesQuery = text.includes(query.toLowerCase());
    const matchesSaved = !showSaved || saved.includes(place.id);
    return matchesCategory && matchesQuery && matchesSaved;
  }),[query,category,showSaved,saved]);

  const toggleSaved = id => setSaved(current => current.includes(id) ? current.filter(x => x !== id) : [...current,id]);

  function askExplorer(e) {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    setAiResult(true);
    const words = aiPrompt.toLowerCase();
    const matched = places.filter(p => (words.includes('beach') && p.tags.includes('Beach')) || (words.includes('nature') && p.tags.includes('Nature')) || (words.includes('history') && p.tags.includes('History')) || (words.includes('west') && ['Aguadilla','Cabo Rojo','Lajas'].includes(p.town)));
    if (matched.length) {
      setCategory('All places');
      setQuery('');
      setShowSaved(false);
      setSelected(matched[0]);
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Puerto Rico Explorer home">
          <span className="brand-mark"><Compass size={21}/></span>
          <span>ISLA<span className="brand-light">EXPLORER</span></span>
        </a>
        <div className="topbar-right"><span className="live-dot"></span><span>YOUR ISLAND, DISCOVERED</span><button className="saved-top" onClick={()=>setShowSaved(v=>!v)}><Heart size={16} fill={showSaved?'currentColor':'none'}/> Saved <b>{saved.length}</b></button></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span></span> THE ISLAND OF ENCHANTMENT</div>
          <h1>Find your next<br/><em>island moment.</em></h1>
          <p>Explore Puerto Rico beyond the usual. Discover remarkable places, local culture, and experiences worth remembering.</p>
          <form className="ai-search" onSubmit={askExplorer}>
            <Sparkles size={19}/>
            <input value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)} placeholder="What kind of experience are you looking for?"/>
            <button type="submit">Explore <ArrowUpRight size={16}/></button>
          </form>
          <div className="ai-note"><span className="ai-pulse"></span> Explorer assistant · Try “quiet beaches” or “nature and waterfalls”</div>
          {aiResult && <div className="assistant-note"><Sparkles size={15}/> Suggestions are based on the places currently in this demo. Select a map pin to explore details.</div>}
        </div>
        <div className="hero-stat"><strong>100+</strong><span>ways to experience<br/>the island</span><div className="stat-line"></div><small>ONE ISLAND. ENDLESS STORIES.</small></div>
      </section>

      <section className="explore-section">
        <div className="section-heading">
          <div><div className="eyebrow dark"><span></span> START EXPLORING</div><h2>Explore the island</h2><p>Choose a place on the map or browse handpicked destinations.</p></div>
          <div className="map-legend"><span><i className="legend-pin"></i> Featured places</span><span><i className="legend-island"></i> Puerto Rico</span></div>
        </div>

        <div className="explore-layout">
          <aside className="sidebar">
            <div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search places, towns..."/>{query && <button onClick={()=>setQuery('')} aria-label="Clear search"><X size={15}/></button>}</div>
            <div className="filter-title"><span><SlidersHorizontal size={15}/> FILTER BY INTEREST</span><button onClick={()=>{setCategory('All places');setQuery('');setShowSaved(false)}}>Reset</button></div>
            <div className="category-list">{categories.map(item=><button key={item} className={category===item?'category active':'category'} onClick={()=>setCategory(item)}>{item}</button>)}</div>
            <div className="results-heading"><span>{showSaved?'YOUR SAVED PLACES':'FEATURED DESTINATIONS'}</span><b>{filtered.length}</b></div>
            <div className="place-list">
              {filtered.map(place=><button key={place.id} className={'place-card '+(selected?.id===place.id?'chosen':'')} onClick={()=>setSelected(place)}>
                <span className="place-number">{String(place.id).padStart(2,'0')}</span><span className="place-info"><strong>{place.name}</strong><small><MapPin size={12}/>{place.town} · {place.category}</small></span><ArrowUpRight size={16} className="place-arrow"/>
              </button>)}
              {filtered.length===0 && <div className="empty-state">No places found. Try another search or category.</div>}
            </div>
            <div className="sidebar-foot"><span><Navigation size={14}/> PUERTO RICO</span><span>18° 13′ N · 66° 25′ W</span></div>
          </aside>

          <div className="map-panel">
            <MapContainer center={[18.22,-66.42]} zoom={8} minZoom={7} maxZoom={17} zoomControl={false} scrollWheelZoom={true} className="leaflet-map">
              <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
              <ZoomControl position="bottomright"/>
              {filtered.map(place=><Marker key={place.id} position={[place.lat,place.lng]} icon={pinIcon} eventHandlers={{click:()=>setSelected(place)}}>
                <Popup><div className="popup-content"><b>{place.name}</b><span>{place.town} · {place.category}</span></div></Popup>
              </Marker>)}
              <FlyToPlace place={selected}/>
            </MapContainer>
            <div className="map-label"><span className="map-label-dot"></span> INTERACTIVE MAP <small>· {filtered.length} PLACES</small></div>
            {selected && <div className="detail-card">
              <button className="detail-close" onClick={()=>setSelected(null)} aria-label="Close details"><X size={16}/></button>
              <div className="detail-kicker">{selected.category} · {selected.town}</div>
              <h3>{selected.name}</h3><p>{selected.description}</p>
              <div className="detail-bottom"><span><Clock3 size={14}/>{selected.time}</span><button onClick={()=>toggleSaved(selected.id)} className={saved.includes(selected.id)?'save-button is-saved':'save-button'}><Heart size={15} fill={saved.includes(selected.id)?'currentColor':'none'}/>{saved.includes(selected.id)?'Saved':'Save place'}</button></div>
            </div>}
          </div>
        </div>
      </section>
      <footer><span>ISLAEXPLORER</span><span>MADE TO DISCOVER PUERTO RICO <b>✦</b></span><span>AN EXPLORATION PROJECT</span></footer>
    </main>
  );
}