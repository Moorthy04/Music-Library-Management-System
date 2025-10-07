import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../assets/logo2.png";

export default function AlbumView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [album, setAlbum] = useState(null);
  const [songs, setSongs] = useState([]);
  const [allSongs, setAllSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const userId = typeof window !== 'undefined' ? parseInt(localStorage.getItem('user_id') || '0') : 0;
  const token = typeof window !== 'undefined' ? localStorage.getItem('access') : null;
  const [songToAdd, setSongToAdd] = useState("");
  const [adding, setAdding] = useState(false);
  const [removingId, setRemovingId] = useState(null);
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [menuOpenFor, setMenuOpenFor] = useState(null); // song.id with open menu

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        // Try direct album detail; fallback to list
        let alb = null;
        try {
          const res = await axios.get(`http://127.0.0.1:8000/app/albums/${id}/`);
          alb = res.data;
        } catch {
          const res = await axios.get(`http://127.0.0.1:8000/app/albums/`);
          alb = (res.data || []).find(a => String(a.id) === String(id)) || null;
        }
        setAlbum(alb);
        // Fetch songs and filter by album id
        const sres = await axios.get(`http://127.0.0.1:8000/app/songs/`);
        const list = Array.isArray(sres.data) ? sres.data : [];
        setAllSongs(list);
        setSongs(list.filter(s => s.album?.id === (alb?.id || Number(id))));
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const isOwner = useMemo(() => {
    if (!album || !album.artist) return false;
    // ArtistSerializer exposes artist.user as the user's id
    return Number(album.artist.user) === Number(userId);
  }, [album, userId]);

  const ownedUnassignedSongs = useMemo(() => {
    if (!isOwner) return [];
    return (allSongs || []).filter(s => (s?.artist?.id === album?.artist?.id) && (s.album?.id !== album?.id));
  }, [allSongs, album, isOwner]);

  const addSongToAlbum = async () => {
    try {
      if (adding) return;
      setAdding(true);
      const sid = parseInt(songToAdd || '0');
      if (!sid || !token) return;
      await axios.patch(`http://127.0.0.1:8000/app/songs/${sid}/`, { album: album.id }, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      // refresh songs
      const sres = await axios.get(`http://127.0.0.1:8000/app/songs/`);
      const list = Array.isArray(sres.data) ? sres.data : [];
      setAllSongs(list);
      setSongs(list.filter(s => s.album?.id === album.id));
      setSongToAdd("");
    } catch (e) {
      // noop; could add toast
    } finally {
      setAdding(false);
    }
  };

  const removeSongFromAlbum = async (sid) => {
    try {
      if (removingId) return;
      setRemovingId(sid);
      if (!sid || !token) return;
      await axios.patch(`http://127.0.0.1:8000/app/songs/${sid}/`, { album: null }, {
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      // refresh songs and allSongs to keep dropdown in sync
      const sres = await axios.get(`http://127.0.0.1:8000/app/songs/`);
      const list = Array.isArray(sres.data) ? sres.data : [];
      setAllSongs(list);
      setSongs(list.filter(s => s.album?.id === album.id));
    } catch (e) {
      // noop; could add toast
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading album...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#101010] to-[#1a1a1a] text-white">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#101010]/80 backdrop-blur border-b border-gray-800">
        <div className="px-4 md:px-8 py-4 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="px-4 py-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] transition">Back</button>
          <button onClick={() => navigate('/')} className="flex items-center gap-2">
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <span className="text-xl font-bold">Moona</span>
          </button>
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 md:px-8 pt-8 pb-6 flex gap-6 items-center">
        <img
          src={album?.cover_url || `https://picsum.photos/300?random=${album?.id || id || (Math.floor(Math.random()*9999)+1)}`}
          alt={album?.title}
          className="w-36 h-36 md:w-44 md:h-44 object-cover rounded-lg shadow-lg"
        />
        <div>
          <div className="text-sm text-gray-400">Album</div>
          <h1 className="text-4xl md:text-6xl font-extrabold">{album?.title || 'Album'}</h1>
          <div className="text-gray-400 mt-2">
            {album?.artist?.artist_name || 'Unknown'}
            {songs?.length ? ` • ${songs.length} songs` : ''}
          </div>
        </div>
      </section>

      {/* Owner Add Songs Toggle + Panel */}
      {isOwner && (
        <div className="px-4 md:px-8 pb-4">
          <button
            onClick={() => setShowAddPanel(v => !v)}
            className="mb-3 bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] text-white px-4 py-2 rounded-lg"
          >
            {showAddPanel ? 'Hide add songs' : 'Add songs'}
          </button>
          {showAddPanel && (
            <div className="bg-[#141414] border border-gray-800 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <div className="flex-1">
                <label className="block text-sm text-gray-400 mb-1">Add your song to this album</label>
                <select
                  value={songToAdd}
                  onChange={(e) => setSongToAdd(e.target.value)}
                  className="w-full bg-[#1e1e1e] text-white px-3 py-2 rounded-lg border border-gray-700 focus:border-green-500 focus:outline-none"
                >
                  <option value="">Select a song</option>
                  {ownedUnassignedSongs.map(s => (
                    <option key={s.id} value={s.id}>{s.title}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={addSongToAlbum}
                disabled={!songToAdd || adding}
                className="md:w-40 bg-green-500 disabled:opacity-60 text-black px-4 py-2 rounded-lg font-semibold"
              >
                {adding ? 'Adding...' : 'Add Song'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Table header */}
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
                {isOwner && (
                  <>
                    <button
                      onClick={() => setMenuOpenFor(menuOpenFor === s.id ? null : s.id)}
                      className="px-2 py-1 rounded hover:bg-[#1e1e1e]"
                      aria-haspopup="menu"
                      aria-expanded={menuOpenFor === s.id}
                      title="More"
                      disabled={removingId === s.id}
                    >
                      ⋮
                    </button>
                    {menuOpenFor === s.id && (
                      <div className="absolute right-0 mt-2 w-48 bg-[#181818] border border-gray-700 rounded shadow-lg z-10">
                        <button
                          onClick={() => removeSongFromAlbum(s.id)}
                          className="w-full text-left px-3 py-2 text-red-400 hover:bg-[#222] rounded"
                          disabled={removingId === s.id}
                        >
                          {removingId === s.id ? 'Removing...' : 'Remove from album'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
