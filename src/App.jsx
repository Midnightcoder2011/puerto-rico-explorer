import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Compass, Search, Heart, Sparkles, MapPin, Clock3, ArrowUpRight, X, SlidersHorizontal } from 'lucide-react';

const places = [
  { id: 1, name: 'Old San Juan', town: 'San Juan', category: 'History', lat: 18.4655, lng: -66.1057, time: '2–3 hours', description: 'Explore colorful colonial streets, historic forts, lively plazas, and ocean views.', tags: ['history','architecture','walkable','culture'] },
  { id: 2, name: 'El Yunque National Forest', town: 'Río Grande', category: 'Nature', lat: 18.2946, lng: -65.8007, time: 'Half day', description: 'Discover a tropical rainforest filled with mountain scenery, trails, and waterfalls.', tags: ['nature','hiking','waterfalls','adventure'] },
  { id: 3, name: 'Flamenco Beach', town: 'Culebra', category: 'Beach', lat: 18.3269, lng: -65.3163, time: 'Half day', description: 'A beautiful crescent-shaped beach known for clear water and a relaxed atmosphere.', tags: ['beach','swimming','relaxing','island'] },
  { id: 4, name: 'Cabo Rojo Lighthouse', town: 'Cabo Rojo', category: 'Views', lat: 17.9387, lng: -67.1875, time: '1–2 hours', description: 'Visit a historic lighthouse overlooking dramatic coastal cliffs and bright blue water.', tags: ['views','history','photography','west'] },
  { id: 5, name: 'Mosquito Bay', town: 'Vieques', category: 'Nature', lat: 18.0958, lng: -65.4321, time: 'Evening', description: 'Experience one of the island’s celebrated bioluminescent bays on a guided visit.', tags: ['nature','night','unique','island'] },
  { id: 6, name: 'Ponce Historic Center', town: 'Ponce', category: 'Culture', lat: 18.0111, lng: -66.6141, time: '2 hours', description: 'See distinctive architecture, museums, plazas, and the cultural character of southern Puerto Rico.', tags: ['culture','history','architecture','food'] },
  { id: 7, name: 'Crash Boat Beach', town: 'Aguadilla', category: 'Beach', lat: 18.4588, lng: -67.1657, time: '2–3 hours', description: 'A west-coast favorite with a colorful pier, clear water, and memorable sunsets.', tags: ['beach','snorkeling','sunset','west'] },
  { id: 8, name: 'Arecibo Karst Region', town: 'Arecibo', category: 'Science', lat: 18.3447, lng: -66.7528, time: '1–2 hours', description: 'Explore the island’s striking limestone landscape and its connection to science and astronomy.', tags: ['science','nature','views','education'] },
  { id: 9, name: 'La Parguera', town: 'Lajas', category: 'Coastal', lat: 17.9747, lng: -67.0460, time: '2–3 hours', description: 'A coastal village known for mangroves, boat excursions, and nearby small islands.', tags: ['coastal','boating','nature','west'] },
  { id: 10, name: 'Toro Verde', town: 'Orocovis', category: 'Adventure', lat: 18.2264, lng: -66.4382, time: 'Half day', description: 'Enjoy mountain landscapes and outdoor adventure experiences in the island’s central region.', tags: ['adventure','mountains','views','outdoors'] }
];

const categories = ['All places', 'Nature', 'Beach', 'History', 'Culture', 'Views', 'Adventure', 'Science', 'Coastal'];
const cartoApiKey = import.meta.env.VITE_CARTO_API_KEY;
const pin = L.divIcon({ className: 'pin-shell', html: '<span class="map-pin"></span>', iconSize: [26, 34], iconAnchor: [13, 32] });

function FlyTo({ place }) {
  const map = useMap();
  useEffect(() => { if (place) map.flyTo([place.lat, place.lng], 11, { duration: 0.8 }); }, [place, map]);
  return null;
}

function DiscoveryMap({ results, selected, onSelect }) {
  return <MapContainer center={[18.22, -66.42]} zoom={8} minZoom={7} maxZoom={17} zoomControl={false} scrollWheelZoom className="leaflet-map">
    {cartoApiKey ? <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, &copy; <a href="https://carto.com/attribution/">CARTO</a>'
      url={`https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=${cartoApiKey}`}
      maxNativeZoom={18}
      maxZoom={20}
    /> : null}
    {!cartoApiKey && <div className="map-setup-notice">Map setup required: add your CARTO key as VITE_CARTO_API_KEY.</div>}
    <ZoomControl position="bottomright" />
    {results.map(place => <Marker key={place.id} position={[place.lat, place.lng]} icon={pin} eventHandlers={{ click: () => onSelect(place) }}>
      <Popup><strong>{place.name}</strong><br />{place.town} · {place.category}</Popup>
    </Marker>)}
    <FlyTo place={selected} />
  </MapContainer>;
}

export default function App() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All places');
  const [selected, setSelected] = useState(null);
  const [saved, setSaved] = useState([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [discovery, setDiscovery] = useState('');

  const results = useMemo(() => places.filter(place => {
    const haystack = [place.name, place.town, place.category, place.description, ...place.tags].join(' ').toLowerCase();
    return (category === 'All places' || place.category === category || place.tags.includes(category.toLowerCase()))
      && haystack.includes(search.toLowerCase())
      && (!savedOnly || saved.includes(place.id));
  }), [search, category, savedOnly, saved]);

  function explore(event) {
    event.preventDefault();
    const words = prompt.toLowerCase().trim();
    if (!words) return;
    const matches = places.filter(place => words.split(/\s+/).some(word => word.length > 2 && ([place.name, place.town, place.category, ...place.tags].join(' ').toLowerCase().includes(word))));
    const suggestions = matches.length ? matches : places.filter(place => place.tags.some(tag => ['nature','beach','history','culture','views','adventure'].some(topic => words.includes(topic) && tag.includes(topic))));
    setDiscovery(suggestions.length ? suggestions.slice(0, 3).map(p => p.name).join(' · ') : 'Try a theme such as nature, beaches, history, culture, or adventure.');
    if (suggestions.length) {
      setCategory('All places');
      setSearch('');
      setSavedOnly(false);
      setSelected(suggestions[0]);
    }
  }

  function toggleSaved(id) {
    setSaved(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  }

  return <main className="app">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-icon"><Compass size={21}/></span><span>ISLA<span className="brand-muted"> EXPLORER</span></span></a>
      <div className="top-actions"><span className="live-indicator"/> <span className="top-caption">DISCOVER THE ISLAND</span><button className={savedOnly ? 'saved-toggle active' : 'saved-toggle'} onClick={() => setSavedOnly(v => !v)}><Heart size={16} fill={savedOnly ? 'currentColor' : 'none'}/> Saved <b>{saved.length}</b></button></div>
    </header>

    <section className="hero">
      <div className="hero-content">
        <div className="eyebrow"><span/> THE ISLAND OF ENCHANTMENT</div>
        <h1>Puerto Rico is<br/><em>waiting to be found.</em></h1>
        <p>Go beyond the usual. Find remarkable places, explore local culture, and uncover stories from across the island.</p>
        <form className="discovery-form" onSubmit={explore}>
          <Sparkles size={19}/>
          <input value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="What would you love to experience?" aria-label="Describe your ideal experience"/>
          <button type="submit">Discover <ArrowUpRight size={16}/></button>
        </form>
        <div className="hint"><span/> Try “nature”, “history”, “beach”, or a town name</div>
        {discovery && <div className="discovery-result"><Sparkles size={15}/><span>{discovery}</span></div>}
      </div>
      <div className="hero-aside"><strong>1,000+</strong><span>stories across<br/>one extraordinary island</span><i/> <small>EXPLORE PUERTO RICO</small></div>
    </section>

    <section className="explore">
      <div className="section-heading"><div><div className="eyebrow dark"><span/> YOUR NEXT DISCOVERY</div><h2>Explore the island</h2><p>Search destinations or select a marker to see more.</p></div><div className="map-key"><span><i/> Featured destinations</span><span><i className="island-key"/> Puerto Rico</span></div></div>
      <div className="workspace">
        <aside className="sidebar">
          <label className="search-field"><Search size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search places or towns..."/>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={15}/></button>}</label>
          <div className="filter-heading"><span><SlidersHorizontal size={14}/> EXPLORE BY INTEREST</span><button onClick={() => {setCategory('All places');setSearch('');setSavedOnly(false);}}>Reset</button></div>
          <div className="filters">{categories.map(item => <button key={item} onClick={() => setCategory(item)} className={category === item ? 'filter selected' : 'filter'}>{item}</button>)}</div>
          <div className="list-heading"><span>{savedOnly ? 'SAVED PLACES' : 'FEATURED PLACES'}</span><b>{results.length}</b></div>
          <div className="place-list">{results.map(place => <button key={place.id} className={selected?.id === place.id ? 'place-row chosen' : 'place-row'} onClick={() => setSelected(place)}>
            <span className="place-index">{String(place.id).padStart(2, '0')}</span><span className="place-copy"><strong>{place.name}</strong><small><MapPin size={12}/>{place.town} · {place.category}</small></span><ArrowUpRight size={15}/>
          </button>)}{!results.length && <p className="empty">No places match. Try another search or filter.</p>}</div>
          <div className="sidebar-footer"><span>✦ PUERTO RICO</span><span>18° 13′ N · 66° 25′ W</span></div>
        </aside>
        <section className="map-area" aria-label="Interactive map of Puerto Rico">
          <DiscoveryMap results={results} selected={selected} onSelect={setSelected}/>
          <div className="map-badge"><span/> LIVE MAP <small>· {results.length} PLACES</small></div>
          {selected && <article className="place-detail"><button className="close-detail" onClick={() => setSelected(null)} aria-label="Close place details"><X size={15}/></button><div className="detail-type">{selected.category} · {selected.town}</div><h3>{selected.name}</h3><p>{selected.description}</p><div className="detail-actions"><span><Clock3 size={14}/>{selected.time}</span><button className={saved.includes(selected.id) ? 'save-place is-saved' : 'save-place'} onClick={() => toggleSaved(selected.id)}><Heart size={14} fill={saved.includes(selected.id) ? 'currentColor' : 'none'}/>{saved.includes(selected.id) ? 'Saved' : 'Save place'}</button></div></article>}
        </section>
      </div>
    </section>
    <footer><b>ISLA EXPLORER</b><span>MADE TO DISCOVER PUERTO RICO <i>✦</i></span><span>AN INTERACTIVE EXPLORATION PROJECT</span></footer>
  </main>;
}