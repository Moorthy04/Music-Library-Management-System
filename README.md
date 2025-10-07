# Music Library Management System

A modern, Spotify-inspired music library management system built with Django REST Framework and React. This application provides different dashboards for administrators, artists, and users with role-based access control.

## Features

### 🎵 Admin Dashboard
- **Full CRUD Operations**: Create, read, update, and delete artists, albums, and songs
- **PDF Export**: Download comprehensive reports of the music library
- **Search Functionality**: Real-time search across all content
- **Spotify-style UI**: Modern, dark theme with smooth animations

### 🎤 Artist Dashboard
- **Profile Management**: Edit artist profile information
- **Content Management**: Create and manage own albums and songs
- **Restricted Access**: Artists can only edit their own content
- **Search & Filter**: Find and manage personal content easily

### 👤 User Dashboard
- **Browse Library**: View all available artists, albums, and songs
- **Favorites System**: Save favorite content for quick access
- **Search & Discovery**: Find new music and artists
- **Responsive Design**: Optimized for all device sizes

## Technology Stack

### Backend
- **Django 5.2.6**: Web framework
- **Django REST Framework**: API development
- **PostgreSQL**: Database (with SQLite for development)
- **JWT Authentication**: Secure user authentication
- **CORS Headers**: Cross-origin resource sharing

### Frontend
- **React 19.1.1**: User interface library
- **Vite**: Build tool and development server
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library
- **Axios**: HTTP client
- **React Hot Toast**: Notifications
- **jsPDF & html2canvas**: PDF generation

## Installation & Setup

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/login/` - User login
- `POST /api/auth/register/` - User registration
- `POST /api/auth/refresh/` - Token refresh

### Music Library
- `GET /app/artists/` - List all artists
- `POST /app/artists/` - Create artist
- `GET /app/artists/{id}/` - Get artist details
- `PUT /app/artists/{id}/` - Update artist
- `DELETE /app/artists/{id}/` - Delete artist

Similar endpoints for albums and songs.

## User Roles

### Admin
- Full access to all CRUD operations
- Can manage all artists, albums, and songs
- PDF export functionality
- User management capabilities

### Artist
- Can create and manage own profile
- Can create and manage own albums and songs
- Cannot access other artists' content
- Read-only access to other artists' public information

### User
- Read-only access to all content
- Can favorite artists, albums, and songs
- Search and discovery features
- No modification permissions

## Design Features

### Spotify-inspired UI
- Dark theme with green accent colors
- Smooth animations and transitions
- Responsive grid layouts
- Hover effects and micro-interactions
- Custom scrollbars and loading states

### Search & Filter
- Real-time search across all content
- Filter by artist, album, or song
- Animated search bar with focus states

### PDF Export
- Comprehensive library reports
- High-quality image rendering
- Multi-page support for large datasets

## Development

### Running Tests
```bash
cd backend
python manage.py test
```

### Building for Production
```bash
cd frontend
npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Screenshots

The application features a modern, Spotify-inspired interface with:
- Dark theme with green accents
- Smooth animations and transitions
- Responsive design for all devices
- Intuitive navigation and user experience
- Real-time search and filtering
- PDF export functionality

## Future Enhancements

- Audio playback integration
- Playlist creation and management
- Social features (sharing, following)
- Advanced analytics and reporting
- Mobile app development
- Real-time notifications
