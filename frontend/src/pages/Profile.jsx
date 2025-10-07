import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import logo from "../assets/logo2.png";

export default function Profile() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState({ username: '', email: ''});
  const [savingUser, setSavingUser] = useState(false);

  const role = typeof window !== 'undefined' ? localStorage.getItem('role') : null;
  const userId = typeof window !== 'undefined' ? parseInt(localStorage.getItem('user_id') || '0') : 0;

  const [artistProfile, setArtistProfile] = useState(null);
  const [savingArtist, setSavingArtist] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', email: '', bio: '', image_url: '' });

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('access');
        // fetch user
        const userRes = await axios.get('http://127.0.0.1:8000/api/user/', {
          headers: { Authorization: `Bearer ${token}` }
        });
        setUser({ username: userRes.data.username || '', email: userRes.data.email || '' });

        // if artist, fetch artists and pick mine
        if (role === 'artist') {
          const artistsRes = await axios.get('http://127.0.0.1:8000/app/artists/', {
            headers: { Authorization: `Bearer ${token}` }
          });
          const mine = (artistsRes.data || []).find(a => a.user === userId) || null;
          setArtistProfile(mine);
          setEditForm({
            username: userRes.data.username || '',
            email: userRes.data.email || '',
            bio: (mine?.bio) || '',
            image_url: (mine?.image_url) || ''
          });
        } else {
          setEditForm({
            username: userRes.data.username || '',
            email: userRes.data.email || '',
            bio: '',
            image_url: ''
          });
        }
      } catch (e) {
        // not logged in or error
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const saveUser = async (e) => {
    e.preventDefault();
    try {
      setSavingUser(true);
      const token = localStorage.getItem('access');
      await axios.patch('http://127.0.0.1:8000/api/user/', user, {
        headers: { Authorization: `Bearer ${token}` }
      });
      localStorage.setItem('username', user.username);
      localStorage.setItem('email', user.email);
      toast.success('Account updated');
    } catch (e) {
      toast.error('Failed to update account');
    } finally {
      setSavingUser(false);
    }
  };

  const saveAll = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('access');
      // Update account
      await axios.patch('http://127.0.0.1:8000/api/user/', {
        username: editForm.username,
        email: editForm.email,
      }, { headers: { Authorization: `Bearer ${token}` } });
      setUser({ username: editForm.username, email: editForm.email });
      localStorage.setItem('username', editForm.username || '');
      localStorage.setItem('email', editForm.email || '');

      // Update artist details if applicable
      if (role === 'artist' && artistProfile?.id) {
        await axios.patch(`http://127.0.0.1:8000/app/artists/${artistProfile.id}/`, {
          artist_name: editForm.username,
          bio: editForm.bio,
          image_url: editForm.image_url,
        }, { headers: { Authorization: `Bearer ${token}` } });
        setArtistProfile(prev => ({ ...prev, artist_name: editForm.username, bio: editForm.bio, image_url: editForm.image_url }));
      }
      toast.success('Profile updated');
      setEditMode(false);
    } catch (e) {
      toast.error('Failed to update profile');
    }
  };

  const saveArtist = async (e) => {
    e.preventDefault();
    if (!artistProfile?.id) return;
    try {
      setSavingArtist(true);
      const token = localStorage.getItem('access');
      await axios.patch(`http://127.0.0.1:8000/app/artists/${artistProfile.id}/`, {
        artist_name: artistProfile.artist_name,
        bio: artistProfile.bio,
        image_url: artistProfile.image_url,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Artist profile updated');
    } catch (e) {
      toast.error('Failed to update artist profile');
    } finally {
      setSavingArtist(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a1a] to-[#2d2d2d] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b0b0b] to-[#1a1a1a] text-white">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-black/70 backdrop-blur border-b border-gray-800">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-2 hover:opacity-90 transition-opacity">
            <img src={logo} alt="Moona" className="w-8 h-8 rounded-full" />
            <span className="text-xl font-bold">Moona</span>
          </button>
          <button
            onClick={() => {
              try { navigate(-1); } catch { /* fallback */ }
            }}
            className="px-4 py-2 rounded-full bg-[#1a1a1a] border border-gray-700 hover:bg-[#222] transition"
            aria-label="Back"
          >
            Back
          </button>
        </div>
      </header>

      <main className="pt-24 pb-12">
        <div className="max-w-lg mx-auto px-6">
          {/* Profile Card */}
          <div className="bg-[#121212] rounded-2xl border border-gray-800 overflow-hidden">
            <div className="h-24 bg-gradient-to-r from-indigo-500/40 to-blue-500/40" />
            <div className="px-6 -mt-10 pb-6">
              <div className="w-20 h-20 rounded-full overflow-hidden ring-4 ring-[#121212] mx-auto mb-3">
                <img
                  src={artistProfile?.image_url || `https://picsum.photos/200?random=${userId || Math.floor(Math.random()*9999)+1}`}
                  alt={user.username}
                  className="w-full h-full object-cover"
                />
              </div>
              <h1 className="text-2xl font-bold text-center">{user.username || 'User'}</h1>
              <p className="text-center text-gray-400">{user.email || 'example@email.com'}</p>
              {role === 'artist' && artistProfile?.artist_name && (
                <p className="text-center text-sm text-gray-400 mt-1">Artist: <span className="text-white">{artistProfile.artist_name}</span></p>
              )}

              {/* Removed inline My account / Sign out links as requested */}

              {/* Action buttons */}
              <div className="mt-6">
                <button onClick={() => setEditMode(true)} className="w-full bg-[#1a1a1a] hover:bg-[#222] text-white py-3 rounded-xl border border-gray-700">Edit</button>
              </div>
            </div>
          </div>

          {/* Single Combined Edit Form */}
          {editMode && (
            <div className="mt-8">
              <section className="bg-[#121212] rounded-2xl p-6 border border-gray-800">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">Edit Profile</h2>
                  <button onClick={() => setEditMode(false)} className="text-gray-400 hover:text-white">Close</button>
                </div>
                <form onSubmit={saveAll} className="space-y-4">
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Name</label>
                    <input
                      type="text"
                      value={editForm.username}
                      onChange={(e) => setEditForm(f => ({ ...f, username: e.target.value }))}
                      className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-300 mb-2">Email</label>
                    <input
                      type="email"
                      value={editForm.email}
                      onChange={(e) => setEditForm(f => ({ ...f, email: e.target.value }))}
                      className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                    />
                  </div>
                  {role === 'artist' && (
                    <>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Bio</label>
                        <textarea
                          rows={4}
                          value={editForm.bio}
                          onChange={(e) => setEditForm(f => ({ ...f, bio: e.target.value }))}
                          className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-sm text-gray-300 mb-2">Image URL</label>
                        <input
                          type="url"
                          value={editForm.image_url}
                          onChange={(e) => setEditForm(f => ({ ...f, image_url: e.target.value }))}
                          className="w-full bg-[#2d2d2d] text-white px-4 py-3 rounded-lg border border-gray-600 focus:border-green-500 focus:outline-none"
                        />
                      </div>
                    </>
                  )}
                  <button type="submit" className="w-full bg-green-500 hover:bg-green-600 text-black py-3 rounded-lg font-semibold transition-all">Save</button>
                </form>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
