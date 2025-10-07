import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../assets/logo2.png";
import { Play } from "lucide-react";

export default function Landing() {
  const navigate = useNavigate();
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [a1, a2, a3] = await Promise.all([
          axios.get("http://127.0.0.1:8000/app/artists/"),
          axios.get("http://127.0.0.1:8000/app/albums/"),
          axios.get("http://127.0.0.1:8000/app/songs/"),
        ]);
        setArtists(a1.data || []);
        setAlbums(a2.data || []);
        setSongs(a3.data || []);
      } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0b0b] to-[#1a1a1a] text-white transition-all duration-300">
      {/* Fixed Navbar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/70 backdrop-blur border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 hover:opacity-90 transition-opacity">
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <span className="text-xl font-bold">Moona</span>
          </button>
          <nav className="flex items-center gap-4">
            <button onClick={() => navigate('/auth')} className="px-4 py-2 rounded-full bg-green-500 text-black font-semibold hover:bg-green-400 transition-colors">Login</button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="pt-24">
        <section className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Stream, Manage, and Explore Music with Moona</h1>
            <p className="text-gray-400 max-w-2xl mx-auto">Welcome to our community-driven music library. Discover new artists, explore curated albums, and play trending songs in a clean, modern interface. Sign in to create and manage your own albums and songs as an artist, or simply build playlists and favorite tracks as a listener.</p>
            <div className="mt-6">
              <button onClick={() => navigate('/auth?mode=register')} className="px-6 py-3 rounded-full bg-green-500 text-black font-bold hover:bg-green-400">Get Started</button>
            </div>
          </div>

          {/* Stylish CTA Banner */}
          <div className="mb-12">
            <div className="bg-gradient-to-r from-green-600/20 via-blue-600/20 to-purple-600/20 border border-gray-800 rounded-2xl p-6 md:p-8 backdrop-blur">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="text-center md:text-left">
                  <div className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-white/5 border border-gray-700 mb-3">New</div>
                  <h2 className="text-2xl md:text-3xl font-extrabold">Discover music your way</h2>
                  <p className="text-gray-300 mt-2 max-w-xl">Dive into artists, albums and songs with a smooth, modern experience. Sign in to start listening and managing your music.</p>
                </div>
                {/* Buttons removed as requested */}
              </div>
            </div>
          </div>

          {/* Some Data */}
          {loading ? (
            <p className="text-center text-gray-400">Loading showcase...</p>
          ) : (
            <>
              <Showcase title="Popular Artists" items={(artists||[]).slice(0,5)} render={(a)=> (
                <div
                  onClick={() => navigate('/auth')}
                  className="group cursor-pointer bg-[#151515] rounded-xl p-4 text-center hover:bg-[#1b1b1b] hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="w-24 h-24 rounded-full overflow-hidden mx-auto mb-3 shadow-md">
                    <img
                      src={a.image_url || `https://picsum.photos/300?random=${a.id || (Math.floor(Math.random()*9999)+1)}`}
                      alt={a.artist_name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="font-semibold truncate">{a.artist_name}</div>
                </div>
              )} />

              <Showcase title="Recent Albums" items={(albums||[]).slice(0,6)} render={(al)=> (
                <div
                  onClick={() => navigate('/auth')}
                  className="group cursor-pointer bg-[#151515] rounded-xl p-4 text-center hover:bg-[#1b1b1b] hover:shadow-lg transform hover:-translate-y-1 transition-all duration-300"
                >
                  <img
                    src={al.cover_url || `https://picsum.photos/300?random=${al.id || (Math.floor(Math.random()*9999)+1)}`}
                    alt={al.title}
                    className="w-28 h-28 object-cover rounded-lg mx-auto mb-3 transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="font-semibold truncate">{al.title}</div>
                  <div className="text-xs text-gray-400 truncate">{al.artist?.artist_name}</div>
                </div>
              )} />

              <Showcase title="Trending Songs" items={(songs||[]).slice(0,10)} render={(s)=> (
                <div
                  onClick={() => navigate('/auth')}
                  className="group relative cursor-pointer bg-[#151515] rounded-lg p-3 flex items-center gap-3 hover:bg-[#1b1b1b] hover:shadow-md transform hover:-translate-y-0.5 transition-all duration-300"
                >
                  <img
                    src={s.album?.cover_url || `https://picsum.photos/80?random=${s.album?.id || s.id || (Math.floor(Math.random()*9999)+1)}`}
                    alt={s.title}
                    className="w-10 h-10 object-cover rounded transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="truncate">
                    <div className="text-sm font-semibold truncate">{s.title}</div>
                    <div className="text-xs text-gray-400 truncate">{s.artist?.artist_name}</div>
                  </div>
                  {/* Hover Play Button */}
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate('/auth'); }}
                    title="Play"
                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-green-500 text-black p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Play size={14} />
                  </button>
                </div>
              )} />
            </>
          )}
        </section>
      </main>

      <footer className="mt-16 py-8 border-t border-gray-800 text-center text-gray-500">© {new Date().getFullYear()} Moona</footer>
    </div>
  );
}

function Feature({ title, desc }) {
  return (
    <div className="bg-[#121212] rounded-2xl p-6 border border-gray-800">
      <h3 className="text-lg font-bold mb-2">{title}</h3>
      <p className="text-gray-400 text-sm">{desc}</p>
    </div>
  );
}

function Showcase({ title, items, render }) {
  return (
    <div className="mb-10">
      <h3 className="text-xl font-bold mb-4">{title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {items.map((it, idx) => (
          <div key={idx}>{render(it)}</div>
        ))}
      </div>
    </div>
  );
}
