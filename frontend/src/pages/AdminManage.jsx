// AdminManage.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { Users, Music, Disc3, Shield, ArrowLeft } from "lucide-react";

export default function AdminManage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [artists, setArtists] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState('all'); // all|user|artist|admin
  const [confirmDelete, setConfirmDelete] = useState({ open: false, type: null, id: null });
  const [deleteReason, setDeleteReason] = useState("");

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    const token = localStorage.getItem("access");
    const results = await Promise.allSettled([
      axios.get("http://127.0.0.1:8000/api/admin/users/", { headers: { Authorization: `Bearer ${token}` } }),
      axios.get("http://127.0.0.1:8000/app/artists/"),
      axios.get("http://127.0.0.1:8000/app/albums/"),
      axios.get("http://127.0.0.1:8000/app/songs/")
    ]);

    const [u, a, al, s] = results;
    if (u.status === 'fulfilled') setUsers(u.value.data || []); else { setUsers([]); toast.error('Failed to load users'); }
    if (a.status === 'fulfilled') setArtists(a.value.data || []); else { setArtists([]); toast.error('Failed to load artists'); }
    if (al.status === 'fulfilled') setAlbums(al.value.data || []); else { setAlbums([]); toast.error('Failed to load albums'); }
    if (s.status === 'fulfilled') setSongs(s.value.data || []); else { setSongs([]); toast.error('Failed to load songs'); }
    setLoading(false);
  };

  const promoteRole = async (userId, role) => {
    try {
      const token = localStorage.getItem("access");
      await axios.patch(`http://127.0.0.1:8000/api/admin/users/${userId}/`, { role }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(`Promoted to ${role}`);
      fetchAll();
    } catch (e) {
      toast.error("Failed to update role");
    }
  };

  const requestDelete = (type, id) => {
    setConfirmDelete({ open: true, type, id });
  };

  const performDelete = async () => {
    try {
      const token = localStorage.getItem('access');
      if (confirmDelete.type === 'users') {
        await axios.delete(`http://127.0.0.1:8000/api/admin/users/${confirmDelete.id}/`, { headers: { Authorization: `Bearer ${token}` } });
        toast.success('User deleted');
      } else if (confirmDelete.type === 'artists') {
        await axios.post(`http://127.0.0.1:8000/app/artists/${confirmDelete.id}/remove_access/`, { reason: deleteReason }, { headers: { Authorization: `Bearer ${token}` } });
        toast.success('Artist access removed');
      } else {
        const endpoint = `http://127.0.0.1:8000/app/${confirmDelete.type}/${confirmDelete.id}/admin_delete/`;
        await axios.post(endpoint, { reason: deleteReason }, { headers: { Authorization: `Bearer ${token}` } });
        toast.success(`${confirmDelete.type.slice(0, -1)} deleted`);
      }
      setConfirmDelete({ open: false, type: null, id: null });
      setDeleteReason("");
      fetchAll();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const filtered = (list, keyGetters) => {
    const q = search.toLowerCase();
    return list.filter(item => keyGetters.some(k => (k(item) || '').toLowerCase().includes(q)));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading management data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white">
      <div className="max-w-7xl mx-auto p-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-3xl font-bold">Manage</h2>
          <button onClick={() => navigate('/admin-dashboard')} className="px-4 py-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] flex items-center gap-2">
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>

        

        <div className="relative mb-8">
          <input
            className="w-full bg-[#1a1a1a] text-white px-4 py-4 rounded-full border border-gray-700 focus:border-green-500 focus:outline-none"
            placeholder="Search users, artists, albums, songs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Users */}
          <section className="bg-[#0f0f0f] rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center gap-3 mb-4">
              <Shield size={22} className="text-green-500" />
              <h3 className="text-xl font-bold">Users</h3>
            </div>
            {/* Role filter controls */}
            <div className="flex gap-2 mb-3">
              {['all','user','artist'].map(r => (
                <button
                  key={r}
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1 rounded-full border ${roleFilter===r? 'bg-green-500 text-black border-green-500' : 'bg-[#151515] text-gray-300 border-gray-700 hover:bg-[#1f1f1f]'}`}
                >{r[0].toUpperCase()+r.slice(1)}</button>
              ))}
            </div>
            <div className="space-y-3 max-h-[360px] overflow-auto">
              {filtered(
                users
                  .filter(u => u.role !== 'admin')
                  .filter(u => roleFilter==='all' ? true : u.role===roleFilter),
                [u => u.username, u => u.email, u => u.role]
              ).map(u => (
                <div key={u.id} className="flex items-center justify-between bg-[#151515] rounded-lg p-3 border border-gray-800">
                  <div>
                    <p className="font-semibold">{u.username} <span className="text-gray-400 text-sm">({u.email || 'no email'})</span></p>
                    <p className="text-xs text-gray-400">Role: {u.role}</p>
                  </div>
                  <div className="flex gap-2">
                    {u.role === 'user' && (
                      <button onClick={() => requestDelete('users', u.id)} className="px-3 py-1 rounded bg-red-600 text-white text-sm">Delete</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Artists */}
          <section className="bg-[#0f0f0f] rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center gap-3 mb-4">
              <Users size={22} className="text-green-500" />
              <h3 className="text-xl font-bold">Artists</h3>
            </div>
            <div className="space-y-3 max-h-[360px] overflow-auto">
              {filtered(artists, [a => a.artist_name, a => a.user?.toString()]).map(a => (
                <div key={a.id} className="flex items-center justify-between bg-[#151515] rounded-lg p-3 border border-gray-800">
                  <div>
                    <p className="font-semibold">{a.artist_name}</p>
                    <p className="text-xs text-gray-400">ID: {a.id}</p>
                  </div>
                  <button onClick={() => requestDelete('artists', a.id)} className="px-3 py-1 rounded bg-red-600 text-white text-sm">Remove Access</button>
                </div>
              ))}
            </div>
          </section>

          {/* Albums */}
          <section className="bg-[#0f0f0f] rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center gap-3 mb-4">
              <Disc3 size={22} className="text-blue-500" />
              <h3 className="text-xl font-bold">Albums</h3>
            </div>
            <div className="space-y-3 max-h-[360px] overflow-auto">
              {filtered(albums, [al => al.title, al => al.artist?.artist_name]).map(al => (
                <div key={al.id} className="flex items-center justify-between bg-[#151515] rounded-lg p-3 border border-gray-800">
                  <div>
                    <p className="font-semibold">{al.title}</p>
                    <p className="text-xs text-gray-400">by {al.artist?.artist_name || 'Unknown'}</p>
                  </div>
                  <button onClick={() => requestDelete('albums', al.id)} className="px-3 py-1 rounded bg-red-600 text-white text-sm">Delete</button>
                </div>
              ))}
            </div>
          </section>

          {/* Songs */}
          <section className="bg-[#0f0f0f] rounded-2xl p-6 border border-gray-800">
            <div className="flex items-center gap-3 mb-4">
              <Music size={22} className="text-purple-500" />
              <h3 className="text-xl font-bold">Songs</h3>
            </div>
            <div className="space-y-3 max-h-[360px] overflow-auto">
              {filtered(songs, [s => s.title, s => s.artist?.artist_name, s => s.album?.title]).map(s => (
                <div key={s.id} className="flex items-center justify-between bg-[#151515] rounded-lg p-3 border border-gray-800">
                  <div>
                    <p className="font-semibold">{s.title}</p>
                    <p className="text-xs text-gray-400">{s.artist?.artist_name || 'Unknown'} {s.album ? `• ${s.album.title}` : ''}</p>
                  </div>
                  <button onClick={() => requestDelete('songs', s.id)} className="px-3 py-1 rounded bg-red-600 text-white text-sm">Delete</button>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Deletion/Remove access confirmation modal; reason required for albums/songs only */}
      {confirmDelete.open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[#1a1a1a] p-6 rounded-2xl w-full max-w-md border border-gray-700">
            <h3 className="text-2xl font-bold mb-2">{confirmDelete.type === 'artists' ? 'Confirm Remove Access' : 'Confirm Deletion'}</h3>
            <p className="text-gray-300 mb-2">
              {confirmDelete.type === 'artists'
                ? 'Are you sure you want to remove artist access? Their artist profile, albums and songs will be deleted, and the account will be converted to a regular user.'
                : `Are you sure you want to delete this ${confirmDelete.type === 'users' ? 'user' : confirmDelete.type?.slice(0, -1)}? This action cannot be undone.`}
            </p>
            {confirmDelete.type !== 'users' && (
              <>
                <label className="block text-sm text-gray-400 mb-2">Reason (required)</label>
                <textarea
                  rows={3}
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none mb-4"
                  placeholder="Provide a reason for deletion"
                />
              </>
            )}
            <div className="flex gap-3">
              <button
                onClick={performDelete}
                disabled={confirmDelete.type !== 'users' && !deleteReason.trim()}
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
    </div>
  );
}
