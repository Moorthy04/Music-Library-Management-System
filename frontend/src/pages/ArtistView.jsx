import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../assets/logo2.png";

export default function ArtistView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [artist, setArtist] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [playlists, setPlaylists] = useState([]);
  const [menuOpenFor, setMenuOpenFor] = useState(null); // song.id for menu
  const [playlistPicker, setPlaylistPicker] = useState({ open: false, song: null });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        // Fetch artist, albums, songs
        let a = null;
        try {
          const res = await axios.get(`http://127.0.0.1:8000/app/artists/${id}/`);
          a = res.data;
        } catch {
          const res = await axios.get(`http://127.0.0.1:8000/app/artists/`);
          a = (res.data || []).find(x => String(x.id) === String(id)) || null;
        }
        setArtist(a);
        const [alRes, soRes] = await Promise.all([
          axios.get(`http://127.0.0.1:8000/app/albums/`),
          axios.get(`http://127.0.0.1:8000/app/songs/`),
        ]);
        setAlbums((alRes.data || []).filter(al => al.artist?.id === (a?.id || Number(id))));
        setSongs((soRes.data || []).filter(s => s.artist?.id === (a?.id || Number(id))));
        // Fetch current user's playlists for Add-to-Playlist
        const token = localStorage.getItem('access');
        if (token) {
          const pls = await axios.get('http://127.0.0.1:8000/app/playlists/', {
            headers: { Authorization: `Bearer ${token}` }
          });
          setPlaylists(Array.isArray(pls.data) ? pls.data : []);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const addSongToPlaylist = async (playlistId, songId) => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      await axios.post(`http://127.0.0.1:8000/app/playlists/${playlistId}/add_song/`, { song: songId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // refresh playlists count
      const pls = await axios.get('http://127.0.0.1:8000/app/playlists/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlaylists(Array.isArray(pls.data) ? pls.data : []);
      setPlaylistPicker({ open: false, song: null });
    } catch {}
  };

  const handleAddToPlaylist = (song) => {
    if (!song?.id) return;
    if (!playlists.length) {
      // Open anyway to indicate no playlists
      setPlaylistPicker({ open: true, song });
      return;
    }
    setPlaylistPicker({ open: true, song });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading artist...</p>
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
        <div className="w-36 h-36 md:w-44 md:h-44 rounded-full overflow-hidden shadow-lg">
          <img
            src={artist?.image_url || `https://picsum.photos/300?random=${artist?.id || id || (Math.floor(Math.random()*9999)+1)}`}
            alt={artist?.artist_name}
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <div className="text-sm text-gray-400">Artist</div>
          <h1 className="text-4xl md:text-6xl font-extrabold">{artist?.artist_name || 'Artist'}</h1>
          <div className="text-gray-400 mt-2">
            {albums.length} albums • {songs.length} songs
          </div>
        </div>
      </section>

      {/* Albums grid */}
      <div className="px-4 md:px-8 mb-8">
        <h2 className="text-lg font-bold mb-3">Albums</h2>
        {albums.length === 0 ? (
          <p className="text-gray-400">No albums</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {albums.map(al => (
              <div key={al.id} onClick={() => navigate(`/album/${al.id}`)} className="bg-[#151515] p-3 rounded-lg hover:bg-[#1b1b1b] transition cursor-pointer">
                <img src={al.cover_url || `https://picsum.photos/300?random=${al.id}`} alt={al.title} className="w-full aspect-square object-cover rounded mb-2" />
                <div className="font-semibold text-sm truncate">{al.title}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Songs table */}
      <div className="px-4 md:px-8">
        <h2 className="text-lg font-bold mb-3">Songs</h2>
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
                <div className="text-xs text-gray-400 truncate">{artist?.artist_name}</div>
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
                  <div className="absolute right-0 mt-2 w-48 bg-[#181818] border border-gray-700 rounded shadow-lg z-10">
                    <button
                      onClick={() => handleAddToPlaylist(s)}
                      className="w-full text-left px-3 py-2 hover:bg-[#222] rounded"
                    >
                      Add to playlist
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Select Playlist Modal */}
      {playlistPicker.open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-white mb-4">Add to Playlist</h2>
            <div className="space-y-2 max-h-64 overflow-auto">
              {playlists.length === 0 ? (
                <div className="text-gray-400 text-sm">No playlists yet. Create one from your dashboard.</div>
              ) : (
                playlists.map(pl => (
                  <button
                    key={pl.id}
                    onClick={async () => {
                      await addSongToPlaylist(pl.id, playlistPicker.song.id);
                    }}
                    className="w-full text-left bg-[#2d2d2d] hover:bg-[#333] text-white px-4 py-3 rounded-lg border border-gray-600"
                  >
                    {pl.name} <span className="text-xs text-gray-400">({(pl.items||[]).length} songs)</span>
                  </button>
                ))
              )}
            </div>
            <div className="flex gap-3 pt-4">
              <button onClick={() => setPlaylistPicker({ open: false, song: null })} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
