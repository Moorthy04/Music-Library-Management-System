// ArtistDashboard.jsx
import { useState, useEffect } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Search, Plus, Music, Disc3, User, LogOut, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo2.png";
import ArtistCard from "./ArtistCard";
import AlbumCard from "./AlbumCard";
import SongCard from "./SongCard";

export default function ArtistDashboard({ onLogout }) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createType, setCreateType] = useState("");
  const [editData, setEditData] = useState(null);
  const [artistProfile, setArtistProfile] = useState(null);
  const [allArtists, setAllArtists] = useState([]);
  const [allAlbums, setAllAlbums] = useState([]);
  const [allSongs, setAllSongs] = useState([]);
  const [myAlbums, setMyAlbums] = useState([]);
  const [mySongs, setMySongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [favoritesBackend, setFavoritesBackend] = useState([]); // [{id, user, song}]
  const [playlistPicker, setPlaylistPicker] = useState({ open: false, song: null });
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    artists: false,
    albums: false,
    songs: false,
    myAlbums: false,
    mySongs: false,
    myFavorites: false,
    playlists: false
  });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, type: null, id: null });
  const [passwordInput, setPasswordInput] = useState("");
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  useEffect(() => {
    fetchAllData();
    fetchPlaylists();
    fetchFavorites();
    fetchNotifications();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("access");
      const [artistsRes, albumsRes, songsRes] = await Promise.all([
        axios.get("http://127.0.0.1:8000/app/artists/", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get("http://127.0.0.1:8000/app/albums/", {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get("http://127.0.0.1:8000/app/songs/", {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);
      
      setAllArtists(artistsRes.data);
      setAllAlbums(albumsRes.data);
      setAllSongs(songsRes.data);
      
      // Find current artist's profile
      const currentArtist = artistsRes.data.find(artist => 
        artist.user === parseInt(localStorage.getItem("user_id"))
      );
      
      if (currentArtist) {
        setArtistProfile(currentArtist);
        // ArtistSerializer does not return nested albums/songs; derive from fetched lists
        const mineAlbums = (albumsRes.data || []).filter(a => a?.artist?.id === currentArtist.id);
        const mineSongs = (songsRes.data || []).filter(s => s?.artist?.id === currentArtist.id);
        setMyAlbums(mineAlbums);
        setMySongs(mineSongs);
      }
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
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

  const handleAddToPlaylist = (song) => {
    if (!song?.id) return toast.error('Only songs from the library can be added');
    if (!playlists.length) return toast.error('Create a playlist first');
    setPlaylistPicker({ open: true, song });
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

  const fetchFavorites = async () => {
    try {
      const token = localStorage.getItem('access');
      if (!token) return;
      const res = await axios.get('http://127.0.0.1:8000/app/favorites/', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFavoritesBackend(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  const toggleFavorite = async (song) => {
    try {
      const token = localStorage.getItem('access');
      if (!token || !song?.id) return;
      const existing = favoritesBackend.find(f => f.song === song.id);
      if (existing) {
        await axios.delete(`http://127.0.0.1:8000/app/favorites/${existing.id}/`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFavoritesBackend(prev => prev.filter(f => f.id !== existing.id));
        toast.success('Removed from favorites');
      } else {
        const res = await axios.post('http://127.0.0.1:8000/app/favorites/', { song: song.id }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFavoritesBackend(prev => [...prev, res.data]);
        toast.success('Added to favorites');
      }
    } catch {
      toast.error('Failed to update favorite');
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

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleCreate = (type) => {
    // Reset any previous edit context so the form shows Create
    setEditData(null);
    setCreateType(type);
    setShowCreateForm(true);
  };

  const handleCreateSubmit = async (formData) => {
    try {
      const token = localStorage.getItem("access");
      let payload = { ...formData };
      if (createType === 'songs') {
        if (payload.duration_ms === '') delete payload.duration_ms;
        if (payload.preview_url === '') delete payload.preview_url;
        if (payload.release_date === '') delete payload.release_date;
        if (payload.album === '') delete payload.album;
        // Force songs to belong to the current artist
        if (artistProfile?.id) {
          payload.artist = artistProfile.id;
        }
      }
      // When creating albums from artist dashboard, assign to current artist
      if (createType === 'albums') {
        if (artistProfile?.id) {
          payload.artist_id = artistProfile.id;
        }
      }

      const isEdit = !!(editData && editData.id);
      const url = isEdit
        ? `http://127.0.0.1:8000/app/${createType}/${editData.id}/`
        : `http://127.0.0.1:8000/app/${createType}/`;
      const method = isEdit ? 'patch' : 'post';
      await axios({ url, method, data: payload, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
      
      toast.success(`${createType.slice(0, -1)} ${formData?.id ? 'updated' : 'created'} successfully!`);
      setShowCreateForm(false);
      setCreateType("");
      setEditData(null);
      fetchAllData(); // Refresh all data
    } catch (err) {
      console.error(`Error creating ${createType}:`, err.response?.data || err.message);
      toast.error("❌ Failed to create");
    }
  };

  const handleEdit = (type, data) => {
    setEditData({ type, ...data });
    setShowCreateForm(true);
    setCreateType(type);
  };

  const handleDelete = async (type, id) => {
    // Require password for deleting all content (albums, songs)
    setConfirmDelete({ open: true, type, id });
    return;
    try {
      const token = localStorage.getItem("access");
      await axios.delete(`http://127.0.0.1:8000/app/${type}/${id}/`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(`${type.slice(0, -1)} deleted successfully!`);
      fetchAllData(); // Refresh all data
    } catch (err) {
      console.error(`Error deleting ${type}:`, err.response?.data || err.message);
      toast.error("❌ Failed to delete");
    }
  };

  const filteredArtists = allArtists.filter(artist => 
    artist.artist_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    artist.bio?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAlbums = allAlbums.filter(album => 
    album.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    album.artist?.artist_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSongs = allSongs.filter(song => 
    song.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.artist?.artist_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    song.album?.title?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading your dashboard...</p>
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
            <button
              onClick={() => handleCreate("albums")}
              className="hidden sm:flex bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-full font-semibold items-center space-x-2 transition-all duration-200 hover:scale-105"
            >
              <Plus size={16} />
              <span>Add Album</span>
            </button>
            <button
              onClick={() => handleCreate("songs")}
              className="hidden sm:flex bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-full font-semibold items-center space-x-2 transition-all duration-200 hover:scale-105"
            >
              <Plus size={16} />
              <span>Add Song</span>
            </button>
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
            <h2 className="text-3xl font-bold mb-2">Your Music Studio</h2>
            <p className="text-gray-400">Manage your music and profile</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative mb-8">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Search all music..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#1a1a1a] text-white pl-12 pr-4 py-4 rounded-full border border-gray-700 focus:border-green-500 focus:outline-none transition-all duration-200"
          />
        </div>

        {/* Content - Spotify Style Single Page Layout */}
        <div className="space-y-8">
          {/* Artists Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Artists</h3>
              <button
                onClick={() => toggleSection('artists')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.artists ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(expandedSections.artists ? filteredArtists : filteredArtists.slice(0,5))
                .filter(a => a.id !== artistProfile?.id)
                .map(artist => (
                <ArtistCard
                  key={artist.id}
                  artist={artist}
                  onSelect={(a) => navigate(`/artist/${a.id}`)}
                  // No edit/delete for current artist here; use the sidebar "Edit Profile" instead
                />
              ))}
            </div>
          </section>

          {/* My Favorites Section (Songs) */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">My Favorites</h3>
              <button
                onClick={() => toggleSection('myFavorites')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.myFavorites ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="space-y-4">
              {allSongs.filter(s => favoritesBackend.some(f => f.song === s.id)).length === 0 ? (
                <p className="text-gray-400">No favorite songs yet</p>
              ) : (
                (expandedSections.myFavorites
                  ? allSongs.filter(s => favoritesBackend.some(f => f.song === s.id))
                  : allSongs.filter(s => favoritesBackend.some(f => f.song === s.id)).slice(0, 12)
                ).map(song => (
                  <SongCard
                    key={`fav-${song.id}`}
                    song={song}
                    isFavorite={true}
                    onToggleFavorite={() => toggleFavorite(song)}
                    onAddToPlaylist={() => handleAddToPlaylist(song)}
                  />
                ))
              )}
            </div>
          </section>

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

          {/* Albums Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Albums</h3>
              <button
                onClick={() => toggleSection('albums')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.albums ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(expandedSections.albums ? filteredAlbums : filteredAlbums.slice(0,6)).map(album => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  onSelect={(al) => navigate(`/album/${al.id}`)}
                  onEdit={album?.artist?.id === artistProfile?.id ? (() => handleEdit('albums', album)) : undefined}
                  onDelete={album?.artist?.id === artistProfile?.id ? handleDelete : undefined}
                />
              ))}
            </div>
          </section>

          {/* Songs Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Songs</h3>
              <button
                onClick={() => toggleSection('songs')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.songs ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="space-y-4">
              {(expandedSections.songs ? filteredSongs : filteredSongs.slice(0,12)).map(song => (
                <SongCard
                  key={song.id}
                  song={song}
                  onEdit={song?.artist?.id === artistProfile?.id ? (() => handleEdit('songs', song)) : undefined}
                  onDelete={song?.artist?.id === artistProfile?.id ? handleDelete : undefined}
                  isFavorite={favoritesBackend.some(f => f.song === song.id)}
                  onToggleFavorite={() => toggleFavorite(song)}
                  onAddToPlaylist={() => handleAddToPlaylist(song)}
                />
              ))}
            </div>
          </section>

          {/* My Albums Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">My Albums</h3>
              <button
                onClick={() => toggleSection('myAlbums')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.myAlbums ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {(expandedSections.myAlbums ? myAlbums : myAlbums.slice(0,5)).map(album => (
                <AlbumCard
                  key={album.id}
                  album={album}
                  onSelect={(al) => navigate(`/album/${al.id}`)}
                  onEdit={() => handleEdit('albums', album)}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </section>

          {/* My Songs Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">My Songs</h3>
              <button
                onClick={() => toggleSection('mySongs')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.mySongs ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="space-y-4">
              {(expandedSections.mySongs ? mySongs : mySongs.slice(0,12)).map(song => (
                <SongCard
                  key={song.id}
                  song={song}
                  onEdit={() => handleEdit('songs', song)}
                  onDelete={handleDelete}
                  isFavorite={favoritesBackend.some(f => f.song === song.id)}
                  onToggleFavorite={() => toggleFavorite(song)}
                  onAddToPlaylist={() => handleAddToPlaylist(song)}
                />
              ))}
            </div>
          </section>

          {/* Playlists Section (Artist can create/manage) */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Playlists</h3>
              <button
                onClick={() => toggleSection('playlists')}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.playlists ? 'Collapse' : 'Expand'}
              </button>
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
                      {/* Songs are not shown here; open the playlist to manage songs */}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {showCreateForm && (
          <CreateForm
            key={`${createType}-${editData?.id ?? 'new'}`}
            type={createType}
            onClose={() => setShowCreateForm(false)}
            onSubmit={handleCreateSubmit}
            data={editData}
            artists={allArtists}
            albums={myAlbums}
          />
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

        {/* Password confirmation modal for deleting content */}
        {confirmDelete.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
              <h3 className="text-2xl font-bold mb-4">Confirm Deletion</h3>
              <p className="text-gray-300 mb-4">Enter your account password to delete this {confirmDelete.type?.slice(0, -1)}.</p>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Password"
                className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none mb-4"
              />
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem('access');
                      await axios.post('http://127.0.0.1:8000/api/verify-password/', { password: passwordInput }, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      // proceed with deletion
                      await axios.delete(`http://127.0.0.1:8000/app/${confirmDelete.type}/${confirmDelete.id}/`, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                      toast.success(`${confirmDelete.type?.slice(0, -1)} deleted successfully!`);
                      setConfirmDelete({ open: false, type: null, id: null });
                      setPasswordInput('');
                      fetchAllData();
                    } catch (err) {
                      toast.error(err.response?.data?.detail || 'Password verification failed');
                    }
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Confirm Delete
                </button>
                <button
                  onClick={() => { setConfirmDelete({ open: false, type: null, id: null }); setPasswordInput(''); }}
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

function CreateForm({ type, onClose, onSubmit, data = {}, artists, albums }) {
  const [formData, setFormData] = useState(data || {});
  const today = new Date().toISOString().split('T')[0];

  // Keep local form state in sync when switching between create/edit
  useEffect(() => {
    setFormData(data || {});
  }, [data, type]);

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === 'release_date' && value) {
      if (value > today) value = today;
    }
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] p-8 rounded-2xl w-full max-w-md">
        <h3 className="text-2xl font-bold mb-6">{data?.id ? "Edit" : "Create"} {type.slice(0, -1)}</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {type === "artists" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Artist Name</label>
                <input
                  type="text"
                  name="artist_name"
                  value={formData.artist_name || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Bio</label>
                <textarea
                  name="bio"
                  value={formData.bio || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  rows="3"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Image URL</label>
                <input
                  type="url"
                  name="image_url"
                  value={formData.image_url || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {type === "albums" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Album Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Cover URL</label>
                <input
                  type="url"
                  name="cover_url"
                  value={formData.cover_url || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
            </>
          )}

          {type === "songs" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Song Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Duration (ms)</label>
                <input
                  type="number"
                  name="duration_ms"
                  value={formData.duration_ms || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Preview URL</label>
                <input
                  type="url"
                  name="preview_url"
                  value={formData.preview_url || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Release Date</label>
                <input
                  type="date"
                  name="release_date"
                  value={formData.release_date || ""}
                  onChange={handleChange}
                  max={today}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Album (Optional)</label>
                <select
                  name="album"
                  value={formData.album || ""}
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                >
                  <option value="">No album (Single)</option>
                  {(albums || []).map(album => (
                    <option key={album.id} value={album.id}>
                      {album.title} - {album.artist?.artist_name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              className="flex-1 bg-green-500 hover:bg-green-600 text-black py-3 rounded-lg font-semibold transition-all duration-200"
            >
              {data?.id ? "Update" : "Create"}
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