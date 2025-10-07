// ArtistCard.jsx
import { useState } from "react";
import { MoreVertical, Users, Heart, Edit, Trash2 } from "lucide-react";

const ArtistCard = ({ artist, onDelete, onEdit, isFavorite = false, onToggleFavorite, onSelect, deleteLabel = 'Delete' }) => {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleMainClick = () => {
    if (onSelect) return onSelect(artist);
    setExpanded(!expanded);
  };

  return (
    <div className="relative bg-[#181818] text-white rounded-2xl p-4 shadow-lg hover:bg-[#282828] transition-all duration-300 group">
      {/* Favorite button */}
      {onToggleFavorite && (
        <button
          onClick={onToggleFavorite}
          className={`absolute top-3 left-3 p-1 rounded-full ${isFavorite ? "bg-green-500 text-black" : "bg-gray-700 text-gray-400"} hover:scale-110 transition opacity-0 group-hover:opacity-100`}
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
      )}

      {/* 3-dot menu (only show if there are actions) */}
      {(onEdit || onDelete) && (
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            className="p-2 rounded-full hover:bg-[#333] transition"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <MoreVertical size={16} />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-1 w-28 bg-[#282828] border border-gray-700 rounded-lg shadow-md z-10">
              {onEdit && (
                <button
                  onClick={() => {
                    onEdit();
                    setMenuOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 text-sm text-blue-500 hover:bg-[#383838] rounded-lg"
                >
                  Edit
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => {
                    onDelete("artists", artist.id);
                    setMenuOpen(false);
                  }}
                  className="block w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-[#383838] rounded-lg"
                >
                  {deleteLabel}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Artist Info */}
      <div onClick={handleMainClick} className="cursor-pointer">
        <div className="w-40 h-40 rounded-full overflow-hidden mx-auto shadow-md mb-4 bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
          <img
            src={artist.image_url || `https://picsum.photos/300?random=${artist.id || (Math.floor(Math.random()*9999)+1)}`}
            alt={artist.artist_name}
            className="w-full h-full object-cover"
          />
        </div>
        <h2 className="text-lg font-bold text-center mb-2">{artist.artist_name}</h2>
        <p className="text-sm text-gray-400 text-center mb-2">{artist.bio || "No bio available"}</p>
        <div className="flex justify-center space-x-4 text-xs text-gray-500">
          <span>{artist.albums?.length || 0} Albums</span>
          <span>{artist.songs?.length || 0} Songs</span>
        </div>
      </div>

      {/* Expand Section */}
      {expanded && (
        <div className="mt-4 border-t border-gray-700 pt-3 space-y-3">
          <div>
            <h3 className="font-semibold text-green-400 mb-2">Albums</h3>
            <ul className="space-y-1 text-sm text-gray-300">
              {artist.albums?.slice(0, 3).map((album) => (
                <li key={album.id}>🎵 {album.title}</li>
              ))}
              {artist.albums?.length > 3 && (
                <li className="text-gray-500">... and {artist.albums.length - 3} more</li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-green-400 mb-2">Songs</h3>
            <ul className="space-y-1 text-sm text-gray-300">
              {artist.songs?.slice(0, 3).map((song) => (
                <li key={song.id}>▶️ {song.title}</li>
              ))}
              {artist.songs?.length > 3 && (
                <li className="text-gray-500">... and {artist.songs.length - 3} more</li>
              )}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default ArtistCard;