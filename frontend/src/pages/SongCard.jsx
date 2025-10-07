// SongCard.jsx
import { useState } from "react";
import { Play, MoreVertical, Heart, Pause, Edit, Trash2, Plus } from "lucide-react";

const SongCard = ({ song, onDelete, onEdit, isFavorite = false, onToggleFavorite, onAddToPlaylist }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const togglePlay = () => {
    if (!song.preview_url) return;
    const el = document.getElementById(`audio-${song.id}`);
    if (!el) return;
    if (el.paused) {
      if (window.__currentAudio && window.__currentAudio !== el) {
        try { window.__currentAudio.pause(); } catch (e) {}
      }
      el.play().catch(e => console.error("Playback failed", e));
      window.__currentAudio = el;
      setIsPlaying(true);
      el.onended = () => setIsPlaying(false);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative bg-[#181818] text-white rounded-xl p-4 shadow-lg hover:bg-[#282828] transition-all duration-300 flex items-center space-x-4 group">
      {/* Album Cover */}
      <div className="relative">
        <img
          src={song.album?.cover_url || `https://picsum.photos/300?random=${song.album?.id || song.id || (Math.floor(Math.random()*9999)+1)}`}
          alt={song.title}
          className="w-16 h-16 object-cover rounded-lg shadow-md"
        />
        <button 
          onClick={togglePlay}
          className="absolute bottom-1 right-1 bg-green-500 text-black p-1 rounded-full hover:scale-110 transition opacity-0 group-hover:opacity-100"
        >
          {isPlaying ? <Pause size={12} /> : <Play size={12} />}
        </button>
      </div>

      {/* Song Info */}
      <div className="flex-1">
        <h2 className="text-base font-semibold">{song.title}</h2>
        <p className="text-sm text-gray-400">{song.artist?.artist_name || "Unknown Artist"}</p>
      </div>

      {/* Duration, Favorite, Add to Playlist and 3-dot Menu */}
      <div className="flex items-center space-x-3">
        <span className="text-xs text-gray-400 whitespace-nowrap">
          {song.duration_ms ? 
            `${Math.floor(song.duration_ms/60000)}:${Math.floor((song.duration_ms%60000)/1000).toString().padStart(2,"0")}` : 
            "--:--"}
        </span>
        {onToggleFavorite && (
          <button
            onClick={onToggleFavorite}
            className={`p-2 rounded-full ${isFavorite ? "bg-green-500 text-black" : "bg-gray-700 text-gray-400 hover:bg-gray-600"} transition`}
          >
            <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
          </button>
        )}
        {typeof onAddToPlaylist === 'function' && (
          <button
            onClick={(e) => { e.stopPropagation(); onAddToPlaylist(); }}
            title="Add to playlist"
            className="p-2 rounded-full transition-all duration-200 bg-gray-700 text-gray-300 hover:bg-gray-600"
          >
            <Plus size={16} />
          </button>
        )}
        {(onEdit || onDelete) && (
          <button
            className="p-2 rounded-full hover:bg-[#333] transition opacity-0 group-hover:opacity-100"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <MoreVertical size={16} />
          </button>
        )}
      </div>

      {menuOpen && (onEdit || onDelete) && (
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
                onDelete("songs", song.id);
                setMenuOpen(false);
              }}
              className="block w-full text-left px-3 py-2 text-sm text-red-500 hover:bg-[#383838] rounded-lg"
            >
              Delete
            </button>
          )}
        </div>
      )}

      {song.preview_url && (
        <audio id={`audio-${song.id}`} src={song.preview_url} preload="none" />
      )}
    </div>
  );
};

export default SongCard;