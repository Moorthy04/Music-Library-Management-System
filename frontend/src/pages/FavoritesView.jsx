import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../assets/logo2.png";

export default function FavoritesView() {
  const navigate = useNavigate();
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('access');
        const [favRes, songsRes] = await Promise.all([
          axios.get('http://127.0.0.1:8000/app/favorites/', { headers: { Authorization: `Bearer ${token}` } }).catch(() => ({ data: [] })),
          axios.get('http://127.0.0.1:8000/app/songs/').catch(() => ({ data: [] })),
        ]);
        const favs = Array.isArray(favRes.data) ? favRes.data : [];
        const songsAll = Array.isArray(songsRes.data) ? songsRes.data : [];
        const favSongIds = new Set(favs.map(f => f.song));
        setSongs(songsAll.filter(s => favSongIds.has(s.id)));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading favorites...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#101010] to-[#1a1a1a] text-white">
      <header className="sticky top-0 z-40 bg-[#101010]/80 backdrop-blur border-b border-gray-800">
        <div className="px-4 md:px-8 py-4 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] transition">Back</button>
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <span className="text-xl font-bold">Moona</span>
          </button>
        </div>
      </header>

      <section className="px-4 md:px-8 pt-8 pb-6 flex gap-6 items-center">
        <div className="w-36 h-36 md:w-44 md:h-44 rounded-lg overflow-hidden bg-[#151515] flex items-center justify-center text-gray-400 text-3xl font-bold">
          ❤
        </div>
        <div>
          <div className="text-sm text-gray-400">Collection</div>
          <h1 className="text-4xl md:text-6xl font-extrabold">Favorites</h1>
          <div className="text-gray-400 mt-2">
            {songs.length} songs
          </div>
        </div>
      </section>

      <div className="px-4 md:px-8">
        <div className="grid grid-cols-[40px_1fr_120px_80px] md:grid-cols-[40px_1fr_160px_120px] text-gray-400 text-sm border-b border-gray-800 pb-2">
          <div>#</div>
          <div>Title</div>
          <div className="hidden md:block">Plays</div>
          <div className="text-right">Time</div>
        </div>
        <div className="divide-y divide-gray-800">
          {songs.map((s, idx) => (
            <div key={s.id || idx} className="grid grid-cols-[40px_1fr_120px_80px] md:grid-cols-[40px_1fr_160px_120px] items-center py-3 hover:bg-[#121212]">
              <div className="text-gray-400">{idx+1}</div>
              <div>
                <div className="font-semibold truncate">{s.title}</div>
                <div className="text-xs text-gray-400 truncate">{s.artist?.artist_name}</div>
              </div>
              <div className="hidden md:block text-gray-400">{s.play_count ?? 0}</div>
              <div className="text-right text-gray-300">
                {s.duration_ms ? `${Math.floor(s.duration_ms/60000)}:${String(Math.floor((s.duration_ms%60000)/1000)).padStart(2,'0')}` : '--:--'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
