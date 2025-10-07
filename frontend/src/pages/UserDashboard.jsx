import { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Search, Music, Disc3, Users, LogOut, Play, Heart, Plus, Edit, User, Bell } from "lucide-react";
import logo from "../assets/logo2.png";
import { useNavigate } from "react-router-dom";

export default function UserDashboard({onLogout}) {
  const navigate = useNavigate();
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [favorites, setFavorites] = useState({
    artists: [],
    albums: [],
    songs: []
  });
  const [favoritesBackend, setFavoritesBackend] = useState([]); // [{id, user, song}]
  const [playlists, setPlaylists] = useState([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    artists: false,
    albums: false,
    songs: false,
    favorites: false
  });
  const [artistRequest, setArtistRequest] = useState(null);
  const role = typeof window !== 'undefined' ? localStorage.getItem('role') : 'user';
  const [playlistPicker, setPlaylistPicker] = useState({ open: false, song: null });
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [artistRequestConfirm, setArtistRequestConfirm] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  useEffect(() => {
    fetchData();
    fetchArtistRequest();
    fetchFavorites();
    fetchPlaylists();
    fetchNotifications();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [artistsRes, albumsRes, songsRes] = await Promise.all([
        axios.get("http://127.0.0.1:8000/app/artists/"),
        axios.get("http://127.0.0.1:8000/app/albums/"),
        axios.get("http://127.0.0.1:8000/app/songs/"),
      ]);
      setArtists(artistsRes.data);
      setAlbums(albumsRes.data);
      setSongs(songsRes.data);
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("Failed to load music library");
    } finally {
      setLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      const res = await axios.get('http://127.0.0.1:8000/app/notifications/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  const markAllNotificationsRead = async () => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      await axios.post('http://127.0.0.1:8000/app/notifications/mark_all_read/', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchNotifications();
    } catch {}
  };

  const fetchPlaylists = async () => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      const res = await axios.get('http://127.0.0.1:8000/app/playlists/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlaylists(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  const createPlaylist = async (e) => {
    e.preventDefault();
    try {
      const name = newPlaylistName.trim();
      if (!name) return;
      const token = localStorage.getItem('access');
      const res = await axios.post('http://127.0.0.1:8000/app/playlists/', { name }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPlaylists(prev => [res.data, ...prev]);
      setNewPlaylistName("");
      toast.success('Playlist created');
    } catch {
      toast.error('Failed to create playlist');
    }
  };

  const addSongToPlaylist = async (playlistId, songId) => {
    try {
      const token = localStorage.getItem('access');
      await axios.post(`http://127.0.0.1:8000/app/playlists/${playlistId}/add_song/`, { song: songId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchPlaylists();
      toast.success('Added to playlist');
    } catch {
      toast.error('Failed to add to playlist');
    }
  };

  const removeSongFromPlaylist = async (playlistId, songId) => {
    try {
      const token = localStorage.getItem('access');
      await axios.post(`http://127.0.0.1:8000/app/playlists/${playlistId}/remove_song/`, { song: songId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchPlaylists();
      toast.success('Removed from playlist');
    } catch {
      toast.error('Failed to remove from playlist');
    }
  };

  const deletePlaylist = async (playlistId) => {
    try {
      const token = localStorage.getItem('access');
      if (!token) { toast.error('Login required'); return; }
      await axios.delete(`http://127.0.0.1:8000/app/playlists/${playlistId}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await fetchPlaylists();
      toast.success('Playlist deleted');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Failed to delete playlist');
    }
  };

  const handleAddToPlaylist = (song) => {
    if (!song?.id) return toast.error('Only songs from the library can be added');
    if (!playlists.length) return toast.error('Create a playlist first');
    setPlaylistPicker({ open: true, song });
  };

  const fetchFavorites = async () => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      const res = await axios.get('http://127.0.0.1:8000/app/favorites/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFavoritesBackend(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      // ignore if not logged in
    }
  };

  const toggleFavorite = async (type, item) => {
    const token = localStorage.getItem('access');
    if (type === 'songs' && item?.id && token) {
      try {
        const existing = favoritesBackend.find(f => f.song === item.id);
        if (existing) {
          await axios.delete(`http://127.0.0.1:8000/app/favorites/${existing.id}/`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setFavoritesBackend(prev => prev.filter(f => f.id !== existing.id));
          toast.success('Removed from favorites');
        } else {
          const res = await axios.post('http://127.0.0.1:8000/app/favorites/', { song: item.id }, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setFavoritesBackend(prev => [...prev, res.data]);
          toast.success('Added to favorites');
        }
      } catch (e) {
        toast.error('Failed to update favorite');
      }
      // also keep local UI state in sync
      setFavorites(prev => {
        const isFav = prev.songs.some(s => s.id === item.id);
        return {
          ...prev,
          songs: isFav ? prev.songs.filter(s => s.id !== item.id) : [...prev.songs, item]
        };
      });
      return;
    }

    // fallback local-only for artists/albums or when not logged-in / external items
    setFavorites(prev => {
      const isFav = prev[type].some(f => f.id === item.id);
      const updated = isFav ? prev[type].filter(f => f.id !== item.id) : [...prev[type], item];
      toast.success(isFav ? 'Removed from favorites' : 'Added to favorites');
      return { ...prev, [type]: updated };
    });
  };

  const handleSongPlayed = async (song) => {
    try {
      if (!song?.id) return; // only backend songs
      const token = localStorage.getItem('access');
      if (!token) return;
      const res = await axios.post(`http://127.0.0.1:8000/app/songs/${song.id}/play/`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // update play_count locally
      setSongs(prev => prev.map(s => (s.id === song.id ? { ...s, play_count: res.data.play_count } : s)));
    } catch {}
  };

  const fetchArtistRequest = async () => {
    try {
      const token = localStorage.getItem('access');
      const res = await axios.get('http://127.0.0.1:8000/api/artist-requests/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const list = Array.isArray(res.data) ? res.data : [];
      setArtistRequest(list[0] || null);
    } catch (e) {
      // ignore if unauthenticated
    }
  };

  const requestArtist = async () => {
    try {
      const token = localStorage.getItem('access');
      const res = await axios.post('http://127.0.0.1:8000/api/artist-requests/', {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setArtistRequest(res.data);
      toast.success('Artist request submitted');
    } catch (e) {
      toast.error('Failed to submit request');
    }
  };


  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };


  const filteredArtists = artists.filter(artist => 
    artist.artist_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    artist.bio?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAlbums = albums.filter(album => 
    album.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    album.artist?.artist_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSongs = songs.filter(song => 
    song.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.artist?.artist_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.album?.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your music library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white transition-all duration-300">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-[#101010]/80 backdrop-blur border-b border-gray-800">
        <div className="px-4 md:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/') }>
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <h1 className="text-xl font-bold">Moona</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                // Open panel first so content is visible
                setShowNotifPanel(true);
                await fetchNotifications();
                await markAllNotificationsRead();
                await fetchNotifications();
              }}
              className="relative p-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] transition"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={18} />
              {notifications.some(n => !n.read) && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-black text-xs rounded-full px-2 py-0.5">
                  {notifications.filter(n => !n.read).length}
                </span>
              )}
            </button>
            {role !== 'artist' && (
              <button
                onClick={artistRequest?.status === 'pending' ? undefined : () => setArtistRequestConfirm(true)}
                className={`hidden sm:flex px-4 py-2 rounded-full border border-gray-700 ${artistRequest?.status === 'pending' ? 'text-gray-400' : 'text-white hover:bg[#222]'} transition`}
                disabled={artistRequest?.status === 'pending'}
              >
                {artistRequest?.status === 'pending' ? 'Artist Request Pending' : 'Request Artist'}
              </button>
            )}
            <button onClick={() => navigate('/profile')} className="px-4 py-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] transition">Profile</button>
            <button onClick={() => setLogoutConfirm(true)} className="px-4 py-2 rounded-full bg-red-600 hover:bg-red-700 transition">Logout</button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-4 md:p-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Welcome to Music Library</h2>
            <p className="text-gray-400">Your personal music discovery platform</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search artists, albums, songs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1a1a1a] text-white pl-12 pr-4 py-4 rounded-full border border-gray-700 focus:border-green-500 focus:outline-none transition-all duration-200"
          />
        </div>

        {/* Content - Spotify Style Single Page Layout */}
        <div className="space-y-8">

          {/* Featured Artists Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Featured Artists</h3>
              <button 
                onClick={() => toggleSection('artists')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {expandedSections.artists ? 'Show less' : 'Show all'}
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredArtists.slice(0, expandedSections.artists ? filteredArtists.length : 5).map(artist => (
                <div key={artist.id} onClick={() => navigate(`/artist/${artist.id}`)} className="cursor-pointer">
                  <ArtistCard artist={artist} />
                </div>
              ))}
            </div>
          </section>

          {/* Recent Albums Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Recent Albums</h3>
              <button 
                onClick={() => toggleSection('albums')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {expandedSections.albums ? 'Show less' : 'Show all'}
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {filteredAlbums.slice(0, expandedSections.albums ? filteredAlbums.length : 6).map(album => (
                <div key={album.id} onClick={() => navigate(`/album/${album.id}`)} className="cursor-pointer">
                  <AlbumCard album={album} />
                </div>
              ))}
            </div>
          </section>

          {/* Tamil Hits - horizontal song list */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Trending Songs</h3>
            </div>
            <div className="overflow-x-auto no-scrollbar">
              <div className="flex gap-4 min-w-max">
                {filteredSongs.slice(0, 20).map((song, index) => (
                  <SongCard
                    key={song.id || index}
                    song={song}
                    index={index}
                    isFavorite={favorites.songs.some(fav => fav.id === song.id) || favoritesBackend.some(f => f.song === song.id)}
                    onToggleFavorite={() => toggleFavorite('songs', song)}
                    onPlayed={() => handleSongPlayed(song)}
                    onAddToPlaylist={() => handleAddToPlaylist(song)}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* My Favorites Section (Songs) */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">My Favorites</h3>
              <button onClick={() => navigate('/favorites')} className="text-sm text-gray-400 hover:text-white">View all</button>
            </div>
            <div className="space-y-2">
              {songs.filter(s => favoritesBackend.some(f => f.song === s.id)).length === 0 ? (
                <p className="text-gray-400">No favorite songs yet</p>
              ) : (
                songs.filter(s => favoritesBackend.some(f => f.song === s.id)).map((song, index) => (
                  <SongCard
                    key={`fav-${song.id}`}
                    song={song}
                    index={index}
                    isFavorite={true}
                    onToggleFavorite={() => toggleFavorite('songs', song)}
                    onPlayed={() => handleSongPlayed(song)}
                    onAddToPlaylist={() => handleAddToPlaylist(song)}
                  />
                ))
              )}
            </div>
          </section>

          {/* Playlists Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Playlists</h3>
            </div>
            <div className="bg-[#1a1a1a] rounded-2xl p-6">
              <form onSubmit={createPlaylist} className="flex gap-3 mb-4">
                <input
                  type="text"
                  value={newPlaylistName}
                  onChange={(e) => setNewPlaylistName(e.target.value)}
                  placeholder="New playlist name"
                  className="flex-1 bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
                <button type="submit" className="px-4 py-3 rounded-lg bg-green-500 text-black font-semibold">Create</button>
              </form>

              {playlists.length === 0 ? (
                <p className="text-gray-400">No playlists yet</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {playlists.map(pl => (
                    <div key={pl.id} className="bg-[#0f0f0f] rounded-lg p-4 border border-gray-800 hover:bg-[#161616] transition">
                      <div className="flex items-center justify-between mb-2">
                        <button onClick={() => navigate(`/playlist/${pl.id}`)} className="font-semibold text-left hover:underline">
                          {pl.name}
                        </button>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-400">{(pl.items || []).length} songs</span>
                          <button
                            onClick={() => deletePlaylist(pl.id)}
                            className="text-red-400 hover:text-red-300 text-xs border border-red-600 rounded px-2 py-0.5"
                            title="Delete playlist"
                          >Delete</button>
                        </div>
                      </div>
                      {/* Songs are not rendered here. Click the playlist name to view and manage songs. */}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* More Artists Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">More Artists</h3>
              <button 
                onClick={() => toggleSection('artists')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {expandedSections.artists ? 'Show less' : 'Show all'}
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {filteredArtists.slice(8, expandedSections.artists ? filteredArtists.length : 13).map(artist => (
                <div key={artist.id} onClick={() => navigate(`/artist/${artist.id}`)} className="cursor-pointer">
                  <ArtistCard artist={artist} />
                </div>
              ))}
            </div>
          </section>

          {/* More Albums Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">More Albums</h3>
              <button 
                onClick={() => toggleSection('albums')}
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                {expandedSections.albums ? 'Show less' : 'Show all'}
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {filteredAlbums.slice(8, expandedSections.albums ? filteredAlbums.length : 14).map(album => (
                <div key={album.id} onClick={() => navigate(`/album/${album.id}`)} className="cursor-pointer">
                  <AlbumCard album={album} />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Edit Profile Modal -- no longer used but kept if triggered elsewhere */}
        {showEditProfile && (
          <EditProfileModal onClose={() => setShowEditProfile(false)} />
        )}

        {/* Select Playlist Modal */}
        {playlistPicker.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-lg w-full max-w-md">
              <h2 className="text-xl font-bold text-white mb-4">Add to Playlist</h2>
              <div className="space-y-2 max-h-64 overflow-auto">
                {playlists.map(pl => (
                  <button
                    key={pl.id}
                    onClick={async () => {
                      await addSongToPlaylist(pl.id, playlistPicker.song.id);
                      setPlaylistPicker({ open: false, song: null });
                    }}
                    className="w-full text-left bg-[#2d2d2d] hover:bg-[#333] text-white px-4 py-3 rounded-lg border border-gray-600"
                  >
                    {pl.name} <span className="text-xs text-gray-400">({(pl.items||[]).length} songs)</span>
                  </button>
                ))}
              </div>
              <div className="flex gap-3 pt-4">
                <button onClick={() => setPlaylistPicker({ open: false, song: null })} className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200">Cancel</button>
              </div>
            </div>
          </div>
        )}

        {/* Notifications panel */}
        {showNotifPanel && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-lg border border-gray-700">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-2xl font-bold">Notifications</h3>
                <div className="flex gap-2">
                  <button onClick={markAllNotificationsRead} className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-sm">Mark all read</button>
                  <button onClick={() => setShowNotifPanel(false)} className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600 text-sm">Close</button>
                </div>
              </div>
              {notifications.length === 0 ? (
                <p className="text-gray-400">No notifications</p>
              ) : (
                <div className="space-y-3 max-h-80 overflow-auto">
                  {notifications.map(n => (
                    <div key={n.id} className={`border rounded-lg p-3 ${n.read ? 'border-gray-800 bg-[#0f0f0f]' : 'border-gray-700 bg-[#121212]'}`}>
                      <div className="flex items-center justify-between">
                        <div className="font-semibold">{n.title}</div>
                        <div className="text-xs text-gray-500">{new Date(n.created_at).toLocaleString()}</div>
                      </div>
                      <div className="text-sm text-gray-300 mt-1 whitespace-pre-wrap">{n.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Confirm Artist Request Modal */}
        {artistRequestConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
              <h3 className="text-2xl font-bold mb-2">Request Artist Access</h3>
              <p className="text-gray-300 mb-4">Do you want to send a request to become an artist? You will be able to create albums and songs after approval.</p>
              <div className="flex gap-3">
                <button
                  onClick={async () => { await requestArtist(); setArtistRequestConfirm(false); }}
                  className="flex-1 bg-green-500 hover:bg-green-600 text-black py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setArtistRequestConfirm(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Logout confirmation modal */}
        {logoutConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
              <h3 className="text-2xl font-bold mb-2">Confirm Logout</h3>
              <p className="text-gray-300 mb-4">Are you sure you want to logout?</p>
              <div className="flex gap-3">
                <button
                  onClick={() => { setLogoutConfirm(false); onLogout(); }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Logout
                </button>
                <button
                  onClick={() => setLogoutConfirm(false)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Spotify-style Artist Card Component for User Dashboard
function ArtistCard({ artist, isFavorite, onToggleFavorite }) {
  return (
    <div className="relative bg-[#181818] rounded p-4 hover:bg-[#282828] transition-all duration-300 group cursor-pointer w-full ">
      {/* Favorite button removed as requested */}

      <div className="text-center">
        <div className="w-32 h-32 rounded-full overflow-hidden mx-auto mb-4 group-hover:scale-105 transition-transform duration-300 shadow-md">
          <img
            src={artist.image_url || `https://picsum.photos/300?random=${artist.id || (Math.floor(Math.random()*9999)+1)}`}
            alt={artist.artist_name}
            className="w-full h-full object-cover"
          />
        </div>
        <h3 className="text-sm font-bold mb-1 truncate">{artist.artist_name}</h3>
        <p className="text-xs text-gray-400 truncate">{artist.bio || "Artist"}</p>
      </div>
    </div>
  );
}

// Spotify-style Album Card Component for User Dashboard
function AlbumCard({ album, isFavorite, onToggleFavorite }) {
  return (
    <div className="relative bg-[#181818] rounded-lg p-4 hover:bg-[#282828] transition-all duration-300 group cursor-pointer">
      {/* Favorite button removed as requested */}

      <div className="text-center">
        <div className="relative mb-4">
          <img
            src={album.cover_url || `https://picsum.photos/300?random=${album.id || (Math.floor(Math.random()*9999)+1)}`}
            alt={album.title}
            className="w-40 h-40 object-cover rounded-lg mx-auto shadow-md group-hover:scale-105 transition-transform duration-300"
          />
          <button className="absolute bottom-2 right-2 bg-green-500 text-black p-2 rounded-full hover:scale-110 transition opacity-0 group-hover:opacity-100">
            <Play size={16} />
          </button>
        </div>
        <h3 className="text-sm font-bold mb-1 truncate">{album.title}</h3>
        <p className="text-xs text-gray-400 truncate">{album.artist?.artist_name || "Unknown Artist"}</p>
      </div>
    </div>
  );
}

// Spotify-style Song Card Component for User Dashboard
function SongCard({ song, index, isFavorite, onToggleFavorite, onAddToPlaylist, onPlayed }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioId = `audio-${(song.id ?? song.trackId ?? song.collectionId ?? index)}`;

  const title = song.title || song.trackName || song.collectionName || "Untitled";
  const artistName = (song.artist?.artist_name) || song.artistName || "Unknown Artist";
  const cover = (song.album?.cover_url) || song.artworkUrl100 || song.artworkUrl60 || `https://picsum.photos/80?random=${song.album?.id || song.id || (Math.floor(Math.random()*9999)+1)}`;
  const preview = song.preview_url || song.previewUrl || null;
  const durationMs = song.duration_ms || song.trackTimeMillis || 0;

  const togglePlay = () => {
    if (!preview) return;
    const el = document.getElementById(audioId);
    if (!el) return;
    if (el.paused) {
      if (window.__currentAudio && window.__currentAudio !== el) {
        try { window.__currentAudio.pause(); } catch {}
      }
      el.play();
      window.__currentAudio = el;
      setIsPlaying(true);
      el.onended = () => setIsPlaying(false);
      if (typeof onPlayed === 'function' && song?.id) {
        try { onPlayed(); } catch {}
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative bg-[#181818] rounded-lg p-3 hover:bg-[#282828] transition-all duration-300 flex items-center space-x-4 group min-w-[280px]">
      {/* Track Number */}
      <div className="w-8 text-center text-gray-400 group-hover:hidden">
        {(index ?? 0) + 1}
      </div>
      
      {/* Play Button (hidden by default, shown on hover) */}
      <div className="w-8 text-center hidden group-hover:block">
        <button onClick={togglePlay} className="bg-green-500 text-black p-1 rounded-full hover:scale-110 transition">
          <Play size={16} />
        </button>
      </div>

      {/* Album Cover */}
      <div className="relative">
        <img src={cover} alt={title} className="w-10 h-10 object-cover rounded" />
      </div>

      {/* Song Info */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold truncate">{title}</h3>
        <p className="text-xs text-gray-400 truncate">{artistName}</p>
      </div>

      {/* Actions: Duration, Favorite & Add to Playlist */}
      <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100">
        <span className="text-xs text-gray-400 whitespace-nowrap">
          {durationMs ? 
            `${Math.floor(durationMs/60000)}:${Math.floor((durationMs%60000)/1000).toString().padStart(2,"0")}` : 
            "0:30"}
        </span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className={`p-2 rounded-full transition-all duration-200 ${
            isFavorite 
              ? "bg-green-500 text-black" 
              : "bg-gray-700 text-gray-400 hover:bg-gray-600"
          }`}
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
        {typeof onAddToPlaylist === 'function' && (
          <button
            onClick={(e) => { e.stopPropagation(); onAddToPlaylist(); }}
            title="Add to playlist"
            className="p-2 rounded-full transition-all duration-200 bg-gray-700 text-gray-300 hover:bg-gray-600"
          >
            <Plus size={16} />
          </button>
        )}
      </div>

      {preview && (
        <audio id={audioId} src={preview} preload="none" />
      )}
    </div>
  );
}

// Edit Profile Modal Component
function EditProfileModal({ onClose }) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    username: localStorage.getItem('username') || '',
    email: localStorage.getItem('email') || '',
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await axios.patch('http://127.0.0.1:8000/api/user/', formData, {
        headers: { Authorization: `Bearer ${localStorage.getItem('access')}` }
      });
      if (formData.username) localStorage.setItem('username', formData.username);
      if (formData.email) localStorage.setItem('email', formData.email);
      toast.success("Profile updated successfully!");
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] p-8 rounded-2xl w-full max-w-md">
        <h3 className="text-2xl font-bold mb-6">Edit Profile</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Username</label>
            <input
              type="text"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
              required
            />
          </div>

          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-green-500 hover:bg-green-600 disabled:opacity-60 text-black py-3 rounded-lg font-semibold transition-all duration-200"
            >
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
