// AdminDashboard.jsx
import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { Search, Download, Users, Music, Disc3, LogOut, Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo2.png";
import ArtistCard from "./ArtistCard";
import AlbumCard from "./AlbumCard";
import SongCard from "./SongCard";

export default function AdminDashboard({onLogout}) {
  const navigate = useNavigate();
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [artistRequests, setArtistRequests] = useState([]);
  const [showRequestsPanel, setShowRequestsPanel] = useState(false);
  const [requestsFilter, setRequestsFilter] = useState('all'); // all|pending|approved|rejected
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createType, setCreateType] = useState("");
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    artists: false,
    albums: false,
    songs: false
  });
  const [confirmDelete, setConfirmDelete] = useState({ open: false, type: null, id: null });
  const [deleteReason, setDeleteReason] = useState("");
  const [logoutConfirm, setLogoutConfirm] = useState(false);
  const [rejectModal, setRejectModal] = useState({ open: false, id: null, username: '', reason: '' });

  // Fetch all data
  useEffect(() => {
    fetchData();
  }, []);

  // When opening the requests panel, refresh requests to ensure latest
  useEffect(() => {
    const fetchOnlyRequests = async () => {
      try {
        const token = localStorage.getItem("access");
        const res = await axios.get("http://127.0.0.1:8000/api/artist-requests/", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setArtistRequests(res.data || []);
      } catch {}
    };
    if (showRequestsPanel) fetchOnlyRequests();
  }, [showRequestsPanel]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("access");
      const [artistsRes, albumsRes, songsRes, requestsRes] = await Promise.all([
        axios.get("http://127.0.0.1:8000/app/artists/"),
        axios.get("http://127.0.0.1:8000/app/albums/"),
        axios.get("http://127.0.0.1:8000/app/songs/"),
        axios.get("http://127.0.0.1:8000/api/artist-requests/", {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => ({ data: [] }))
      ]);
      setArtists(artistsRes.data);
      setAlbums(albumsRes.data);
      setSongs(songsRes.data);
      setArtistRequests(requestsRes.data || []);
    } catch (err) {
      console.error("Error fetching data:", err);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

const handleDelete = async (type, id) => {
  // Ask for confirmation in a modal (no password)
  setConfirmDelete({ open: true, type, id });
};

  const handleCreate = (type) => {
    setCreateType(type);
    setShowCreateForm(true);
  };

  const handleRequestAction = async (id, status, reason = "") => {
    try {
      const token = localStorage.getItem("access");
      const res = await axios.patch(`http://127.0.0.1:8000/api/artist-requests/${id}/`, { status, reason }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const who = res.data?.username ? ` (${res.data.username})` : '';
      toast.success(`Request ${status}${who}`);
      // refresh requests and artists list so counts and selects are up to date
      await fetchData();
      // auto-close panel after action
      setShowRequestsPanel(false);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update request");
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleCreateSubmit = async (formData) => {
    try {
      let payload = { ...formData };
      if (createType === 'artists') {
        payload = {
          artist_name: formData.artist_name,
          bio: formData.bio || '',
          image_url: formData.image_url || '',
          email: formData.email || ''
        };
      }

      if (createType === 'albums') {
        // backend expects artist_id
        if (formData.artist_id) {
          payload.artist_id = formData.artist_id;
        }
      }

      if (createType === 'songs') {
        // Ensure optional numeric/date fields are sent as-is
        if (payload.duration_ms === '') delete payload.duration_ms;
        if (payload.preview_url === '') delete payload.preview_url;
        if (payload.release_date === '') delete payload.release_date;
        if (payload.album === '') delete payload.album;
      }

      await axios.post(`http://127.0.0.1:8000/app/${createType}/`, payload, {
        headers: { 
          Authorization: `Bearer ${localStorage.getItem("access")}`,
          'Content-Type': 'application/json'
        }
      });
      
      toast.success(`${createType.slice(0, -1)} created successfully!`);
      setShowCreateForm(false);
      setCreateType("");
      fetchData(); // Refresh data
    } catch (err) {
      console.error(`Error creating ${createType}:`, err.response?.data || err.message);
      toast.error("❌ Failed to create");
    }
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
      {/* Sidebar */}
      <div className="hidden md:flex fixed left-0 top-0 h-full w-64 bg-[#000000] p-6 flex-col">
        <div className="flex items-center space-x-3 mb-8 cursor-pointer" onClick={() => navigate('/') }>
          <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
          <h1 className="text-xl font-bold">Moona</h1>
        </div>

        <nav className="space-y-2 flex-1">
          <button className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all duration-200">
            <Music size={20} />
            <span>Home</span>
          </button>
        </nav>

        <div className="space-y-2">
          <button
            onClick={() => setLogoutConfirm(true)}
            className="w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-400 hover:text-white hover:bg-[#1a1a1a] transition-all duration-200"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="md:ml-64 ml-0 p-4 md:p-8">
      {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold mb-2">Music Library Management</h2>
            <p className="text-gray-400">Manage your entire music library</p>
          </div>
          <div className="flex space-x-4">
            <button
              onClick={() => navigate('/admin-manage')}
              className="bg-[#1a1a1a] hover:bg-[#222] text-white px-4 py-2 rounded-full font-semibold flex items-center space-x-2 border border-gray-700 transition-all duration-200 hover:scale-105"
              title="Manage"
            >
              <span>Manage</span>
            </button>
            <button
              onClick={() => setShowRequestsPanel(true)}
              className="bg-[#1a1a1a] hover:bg-[#222] text-white px-4 py-2 rounded-full font-semibold flex items-center space-x-2 border border-gray-700 transition-all duration-200 hover:scale-105"
              title="View Requests"
            >
              <Bell size={16} />
              <span>Requests</span>
              {artistRequests.filter(r => r.status === 'pending').length > 0 && (
                <span className="ml-2 bg-red-500 text-black text-xs rounded-full px-2 py-0.5">
                  {artistRequests.filter(r => r.status === 'pending').length}
                </span>
              )}
            </button>
            {/* Removed Add Album/Song actions for admins */}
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
        <div id="dashboard-content" className="space-y-8">
          <section>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-[#1a1a1a] rounded-2xl p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                    <Users size={24} className="text-black" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{artists.length}</h3>
                    <p className="text-gray-400">Artists</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-[#1a1a1a] rounded-2xl p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center">
                    <Disc3 size={24} className="text-black" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{albums.length}</h3>
                    <p className="text-gray-400">Albums</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-[#1a1a1a] rounded-2xl p-6">
                <div className="flex items-center space-x-4">
                  <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center">
                    <Music size={24} className="text-black" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold">{songs.length}</h3>
                    <p className="text-gray-400">Songs</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Artists Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Artists</h3>
              <button 
                onClick={() => toggleSection("artists")}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.artists ? "Collapse" : "Expand"}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {(expandedSections.artists ? filteredArtists : filteredArtists.slice(0,5)).map(artist => (
                <ArtistCard key={artist.id} artist={artist} onDelete={handleDelete} deleteLabel="Remove Access"
                  onSelect={(a) => navigate(`/artist/${a.id}`)}
                />
              ))}
            </div>
          </section>

          {/* Albums Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Albums</h3>
              <button 
                onClick={() => toggleSection("albums")}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.albums ? "Collapse" : "Expand"}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {(expandedSections.albums ? filteredAlbums : filteredAlbums.slice(0,6)).map(album => (
                <AlbumCard key={album.id} album={album} onDelete={handleDelete}
                  onSelect={(al) => navigate(`/album/${al.id}`)}
                />
              ))}
            </div>
          </section>

          {/* Songs Section */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold">Songs</h3>
              <button 
                onClick={() => toggleSection("songs")}
                className="text-gray-400 hover:text-white transition"
              >
                {expandedSections.songs ? "Collapse" : "Expand"}
              </button>
            </div>
            <div className="space-y-4">
              {(expandedSections.songs ? filteredSongs : filteredSongs.slice(0,15)).map(song => (
                <SongCard key={song.id} song={song} onDelete={handleDelete} />
              ))}
            </div>
          </section>
        </div>

        {showCreateForm && (
          <CreateForm
            type={createType}
            onClose={() => setShowCreateForm(false)}
            onSubmit={handleCreateSubmit}
            artists={artists}
            albums={albums}
          />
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

        {/* Reject request confirmation modal */}
        {rejectModal.open && (
          <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-[70]">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
              <h3 className="text-2xl font-bold mb-2">Reject Artist Request</h3>
              {rejectModal.username && (
                <p className="text-gray-300 mb-2">User: <span className="font-semibold">{rejectModal.username}</span></p>
              )}
              <label className="block text-sm text-gray-400 mb-2">Reason (optional)</label>
              <textarea
                rows={3}
                value={rejectModal.reason}
                onChange={(e) => setRejectModal(prev => ({ ...prev, reason: e.target.value }))}
                className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none mb-4"
                placeholder="Provide a reason for rejection (optional)"
              />
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    await handleRequestAction(rejectModal.id, 'rejected', rejectModal.reason || '');
                    setRejectModal({ open: false, id: null, username: '', reason: '' });
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Confirm Reject
                </button>
                <button
                  onClick={() => setRejectModal({ open: false, id: null, username: '', reason: '' })}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deletion/Remove Access confirmation modal (admin only) */}
        {confirmDelete.open && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
              <h3 className="text-2xl font-bold mb-2">{confirmDelete.type === 'artists' ? 'Confirm Remove Access' : 'Confirm Deletion'}</h3>
              <p className="text-gray-300 mb-2">
                {confirmDelete.type === 'artists'
                  ? 'Are you sure you want to remove artist access? Their artist profile, albums and songs will be deleted, and the account will be converted to a regular user.'
                  : `Are you sure you want to delete this ${confirmDelete.type?.slice(0, -1)}? This action cannot be undone.`}
              </p>
              {confirmDelete.type !== 'users' && (
                <>
                  <label className="block text-sm text-gray-400 mb-2">Reason (required)</label>
                  <textarea
                    rows={3}
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none mb-4"
                    placeholder="Provide a reason"
                  />
                </>
              )}
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem('access');
                      if (confirmDelete.type === 'artists') {
                        const endpoint = `http://127.0.0.1:8000/app/artists/${confirmDelete.id}/remove_access/`;
                        await axios.post(endpoint, { reason: deleteReason }, { headers: { Authorization: `Bearer ${token}` } });
                        toast.success('Artist access removed successfully!');
                      } else {
                        const endpoint = `http://127.0.0.1:8000/app/${confirmDelete.type}/${confirmDelete.id}/admin_delete/`;
                        await axios.post(endpoint, { reason: deleteReason }, {
                          headers: { Authorization: `Bearer ${token}` }
                        });
                        toast.success(`${confirmDelete.type?.slice(0, -1)} deleted successfully!`);
                      }
                      setConfirmDelete({ open: false, type: null, id: null });
                      setDeleteReason("");
                      // Refresh lists
                      fetchData();
                    } catch (err) {
                      toast.error('Failed to delete');
                    }
                  }}
                  disabled={!deleteReason.trim()}
                  className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  {confirmDelete.type === 'artists' ? 'Confirm Remove' : 'Confirm Delete'}
                </button>
                <button
                  onClick={() => { setConfirmDelete({ open: false, type: null, id: null }); setDeleteReason(""); }}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-3 rounded-lg font-semibold transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {showRequestsPanel && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60]">
            <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-2xl border border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold">Artist Requests</h3>
                <button onClick={() => setShowRequestsPanel(false)} className="px-3 py-1 rounded bg-gray-700 hover:bg-gray-600">Close</button>
              </div>
              {/* Filter controls */}
              <div className="flex gap-2 mb-4">
                {['all','pending','approved','rejected'].map(f => (
                  <button
                    key={f}
                    onClick={() => setRequestsFilter(f)}
                    className={`px-3 py-1 rounded-full border ${requestsFilter===f? 'bg-green-500 text-black border-green-500' : 'bg-[#0f0f0f] text-gray-300 border-gray-700 hover:bg-[#1f1f1f]'}`}
                  >{f[0].toUpperCase()+f.slice(1)}</button>
                ))}
              </div>
              {artistRequests.length === 0 ? (
                <p className="text-gray-400">No requests</p>
              ) : (
                <div className="space-y-3 max-h-96 overflow-auto">
                  {artistRequests
                    .filter(r => requestsFilter==='all' ? true : r.status===requestsFilter)
                    .map(req => (
                    <div key={req.id} className="flex items-center justify-between bg-[#0f0f0f] rounded-lg p-4 border border-gray-800">
                      <div>
                        <p className="font-semibold">{req.username} <span className="text-gray-400 text-sm">({req.email})</span></p>
                        <p className="text-sm text-gray-400">Status: <span className="uppercase">{req.status}</span>{req.reason ? ` • ${req.reason}` : ''}</p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleRequestAction(req.id, 'approved')}
                          disabled={req.status !== 'pending'}
                          className="px-3 py-2 rounded bg-green-500 text-black disabled:opacity-50"
                        >Approve</button>
                        <button
                          onClick={() => setRejectModal({ open: true, id: req.id, username: req.username || '', reason: '' })}
                          disabled={req.status !== 'pending'}
                          className="px-3 py-2 rounded bg-red-500 text-white disabled:opacity-50"
                        >Reject</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CreateForm({ type, onClose, onSubmit, artists, albums }) {
  const [formData, setFormData] = useState({});
  const today = new Date().toISOString().split('T')[0];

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
        <h3 className="text-2xl font-bold mb-6">Create {type.slice(0, -1)}</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {type === "artists" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Artist Name</label>
                <input
                  type="text"
                  name="artist_name"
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
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Bio</label>
                <textarea
                  name="bio"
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
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Artist</label>
                <select
                  name="artist_id"
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                >
                  <option value="">Select an artist</option>
                  {(artists || []).map(artist => (
                    <option key={artist.id} value={artist.id}>
                      {artist.artist_name}
                    </option>
                  ))}
                </select>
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
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Preview URL</label>
                <input
                  type="url"
                  name="preview_url"
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Release Date</label>
                <input
                  type="date"
                  name="release_date"
                  onChange={handleChange}
                  max={today}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Artist</label>
                <select
                  name="artist"
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                  required
                >
                  <option value="">Select an artist</option>
                  {artists.map(artist => (
                    <option key={artist.id} value={artist.id}>
                      {artist.artist_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">Album (Optional)</label>
                <select
                  name="album"
                  onChange={handleChange}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                >
                  <option value="">No album (Single)</option>
                  {albums.map(album => (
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
              Create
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