import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../assets/logo2.png";

export default function PlaylistView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [playlist, setPlaylist] = useState(null);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuOpenFor, setMenuOpenFor] = useState(null); // song.id for which menu is open

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('access');
        const res = await axios.get(`http://127.0.0.1:8000/app/playlists/${id}/`, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(async () => {
          // fallback if detail route isn't available, get all and find
          const list = await axios.get(`http://127.0.0.1:8000/app/playlists/`, { headers: { Authorization: `Bearer ${token}` }});
          const found = (list.data || []).find(p => String(p.id) === String(id));
          return { data: found };
        });
        const pl = res.data || {};
        setPlaylist(pl);
        const allSongsRes = await axios.get(`http://127.0.0.1:8000/app/songs/`);
        const mapById = new Map((allSongsRes.data || []).map(s => [s.id, s]));
        const items = (pl.items || []).map(it => mapById.get(it.song)).filter(Boolean);
        setSongs(items);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const removeSongFromThisPlaylist = async (songId) => {
    try {
      const token = localStorage.getItem('access');
      await axios.post(`http://127.0.0.1:8000/app/playlists/${id}/remove_song/`, { song: songId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Optimistically update UI
      setSongs(prev => prev.filter(s => s.id !== songId));
      setPlaylist(prev => ({
        ...(prev || {}),
        items: (prev?.items || []).filter(it => it.song !== songId)
      }));
      setMenuOpenFor(null);
    } catch (e) {
      // ignore errors in UI; could add toast if desired
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading playlist...</p>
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
          PL
        </div>
        <div>
          <div className="text-sm text-gray-400">Playlist</div>
          <h1 className="text-4xl md:text-6xl font-extrabold">{playlist?.name || 'Playlist'}</h1>
          <div className="text-gray-400 mt-2">
            {(playlist?.items || []).length} songs
          </div>
        </div>
      </section>

      <div className="px-4 md:px-8">
        <div className="grid grid-cols-[40px_1fr_120px_120px] md:grid-cols-[40px_1fr_160px_140px] text-gray-400 text-sm border-b border-gray-800 pb-2">
          <div>#</div>
          <div>Title</div>
          <div className="hidden md:block">Plays</div>
          <div className="text-right">Actions</div>
        </div>
        <div className="divide-y divide-gray-800">
          {songs.map((s, idx) => (
            <div key={s.id || idx} className="grid grid-cols-[40px_1fr_120px_120px] md:grid-cols-[40px_1fr_160px_140px] items-center py-3 hover:bg-[#121212]">
              <div className="text-gray-400">{idx+1}</div>
              <div>
                <div className="font-semibold truncate">{s.title}</div>
                <div className="text-xs text-gray-400 truncate">{s.artist?.artist_name}</div>
              </div>
              <div className="hidden md:block text-gray-400">{s.play_count ?? 0}</div>
              <div className="relative text-right">
                <button
                  onClick={() => setMenuOpenFor(menuOpenFor === s.id ? null : s.id)}
                  className="px-2 py-1 rounded hover:bg-[#1e1e1e]"
                  aria-haspopup="menu"
                  aria-expanded={menuOpenFor === s.id}
                  title="More"
                >
                  ⋮
                </button>
                {menuOpenFor === s.id && (
                  <div className="absolute right-0 mt-2 w-40 bg-[#181818] border border-gray-700 rounded shadow-lg z-10">
                    <button
                      onClick={() => removeSongFromThisPlaylist(s.id)}
                      className="w-full text-left px-3 py-2 text-red-400 hover:bg-[#222] rounded"
                    >
                      Remove from playlist
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
