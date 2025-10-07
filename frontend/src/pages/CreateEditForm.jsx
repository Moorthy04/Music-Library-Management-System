import { useState } from "react";

export default function CreateEditForm({ type, data, albums, onSubmit, onClose }) {
  console.log("CreateEditForm props:", { type, data, albums }); // Debug log
  const [formData, setFormData] = useState(data || {});
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    // Clamp release_date to today to avoid future dates in UI
    if (name === 'release_date' && value) {
      if (value > today) value = today;
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-[#1a1a1a] p-6 rounded-lg w-full max-w-md">
        <h2 className="text-xl font-bold text-white mb-4">
          {data?.id ? `Edit ${type.slice(0, -1)}` : `Create ${type.slice(0, -1)}`}
        </h2>
        <form onSubmit={handleSubmit}>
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