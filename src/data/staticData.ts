// Static data to replace API calls
import { Movie, Series, User, Profile, WatchHistory, MyListItem, Episode, Season } from '@/lib/netflixApiService';

// Sample Movies Data
export const sampleMovies: Movie[] = [
  {
    id: '1',
    title: 'The Matrix',
    description: 'A computer programmer discovers that reality as he knows it is a simulation and joins a rebellion against the machines.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=1200&h=600&fit=crop',
    duration: 136,
    genre: 'Action, Sci-Fi',
    year: 1999,
    ageRating: 'R',
    cast: ['Keanu Reeves', 'Laurence Fishburne', 'Carrie-Anne Moss'],
    director: 'The Wachowskis',
    views: 2500000,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: '2',
    title: 'Inception',
    description: 'A thief who enters the dreams of others to steal their secrets is given the task of planting an idea in someone\'s mind.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1200&h=600&fit=crop',
    duration: 148,
    genre: 'Action, Drama, Sci-Fi',
    year: 2010,
    ageRating: 'PG-13',
    cast: ['Leonardo DiCaprio', 'Marion Cotillard', 'Tom Hardy'],
    director: 'Christopher Nolan',
    views: 1800000,
    createdAt: '2024-01-02T00:00:00Z',
  },
  {
    id: '3',
    title: 'Interstellar',
    description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_5mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1446776653964-20c1d3a81b06?w=1200&h=600&fit=crop',
    duration: 169,
    genre: 'Adventure, Drama, Sci-Fi',
    year: 2014,
    ageRating: 'PG-13',
    cast: ['Matthew McConaughey', 'Anne Hathaway', 'Jessica Chastain'],
    director: 'Christopher Nolan',
    views: 2200000,
    createdAt: '2024-01-03T00:00:00Z',
  },
  {
    id: '4',
    title: 'The Dark Knight',
    description: 'Batman faces the Joker, a criminal mastermind who wants to plunge Gotham City into anarchy.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1509347528160-9329d01b90cc?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1509347528160-9329d01b90cc?w=1200&h=600&fit=crop',
    duration: 152,
    genre: 'Action, Crime, Drama',
    year: 2008,
    ageRating: 'PG-13',
    cast: ['Christian Bale', 'Heath Ledger', 'Aaron Eckhart'],
    director: 'Christopher Nolan',
    views: 3000000,
    createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: '5',
    title: 'Pulp Fiction',
    description: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1489599833698-8ca7f3b68baa?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1489599833698-8ca7f3b68baa?w=1200&h=600&fit=crop',
    duration: 154,
    genre: 'Crime, Drama',
    year: 1994,
    ageRating: 'R',
    cast: ['John Travolta', 'Samuel L. Jackson', 'Uma Thurman'],
    director: 'Quentin Tarantino',
    views: 2700000,
    createdAt: '2024-01-05T00:00:00Z',
  },
  {
    id: '6',
    title: 'Avatar',
    description: 'A paraplegic Marine dispatched to the moon Pandora on a unique mission becomes torn between following his orders and protecting the world he feels is his home.',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_5mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1200&h=600&fit=crop',
    duration: 162,
    genre: 'Action, Adventure, Fantasy',
    year: 2009,
    ageRating: 'PG-13',
    cast: ['Sam Worthington', 'Zoe Saldana', 'Sigourney Weaver'],
    director: 'James Cameron',
    views: 2900000,
    createdAt: '2024-01-06T00:00:00Z',
  }
];

// Sample Episodes Data
export const sampleEpisodes: Episode[] = [
  {
    id: 'ep1',
    seasonId: 'season1',
    episodeNumber: 1,
    title: 'Pilot',
    description: 'The beginning of an epic journey.',
    duration: 45,
    releaseDate: '2023-01-01',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=225&fit=crop',
    viewCount: 1500000,
    views: 1500000,
  },
  {
    id: 'ep2',
    seasonId: 'season1',
    episodeNumber: 2,
    title: 'The Mystery Deepens',
    description: 'New clues emerge that change everything.',
    duration: 42,
    releaseDate: '2023-01-08',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_2mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=225&fit=crop',
    viewCount: 1400000,
    views: 1400000,
  },
  {
    id: 'ep3',
    seasonId: 'season1',
    episodeNumber: 3,
    title: 'Revelations',
    description: 'The truth begins to surface.',
    duration: 44,
    releaseDate: '2023-01-15',
    videoUrl: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_5mb.mp4',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=225&fit=crop',
    viewCount: 1300000,
    views: 1300000,
  }
];

// Sample Seasons Data
export const sampleSeasons: Season[] = [
  {
    id: 'season1',
    contentId: 'series1',
    seriesId: 'series1',
    seasonNumber: 1,
    title: 'Season 1',
    description: 'The first season of our epic series.',
    releaseDate: '2023-01-01',
    year: 2023,
    posterUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop',
    episodes: sampleEpisodes,
  },
  {
    id: 'season2',
    contentId: 'series1',
    seriesId: 'series1',
    seasonNumber: 2,
    title: 'Season 2',
    description: 'The story continues with even more twists.',
    releaseDate: '2024-01-01',
    year: 2024,
    posterUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop',
    episodes: sampleEpisodes.map(ep => ({ ...ep, id: `s2${ep.id}`, seasonId: 'season2' })),
  }
];

// Sample Series Data
export const sampleSeries: Series[] = [
  {
    id: 'series1',
    title: 'Stranger Things',
    description: 'A group of young friends in a small town uncover supernatural mysteries.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=1200&h=600&fit=crop',
    genre: 'Drama, Fantasy, Horror',
    year: 2023,
    ageRating: 'TV-14',
    cast: ['Millie Bobby Brown', 'Finn Wolfhard', 'David Harbour'],
    creator: 'The Duffer Brothers',
    createdAt: '2023-01-01T00:00:00Z',
    seasons: sampleSeasons,
  },
  {
    id: 'series2',
    title: 'The Crown',
    description: 'The gripping, decades-spanning inside story of Her Majesty Queen Elizabeth II.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=1200&h=600&fit=crop',
    genre: 'Biography, Drama, History',
    year: 2023,
    ageRating: 'TV-MA',
    cast: ['Claire Foy', 'Olivia Colman', 'Imelda Staunton'],
    creator: 'Peter Morgan',
    createdAt: '2023-02-01T00:00:00Z',
    seasons: sampleSeasons.map(season => ({ ...season, id: `crown${season.id}`, contentId: 'series2', seriesId: 'series2' })),
  },
  {
    id: 'series3',
    title: 'Breaking Bad',
    description: 'A high school chemistry teacher turned methamphetamine producer partners with a former student.',
    thumbnailUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400&h=600&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=1200&h=600&fit=crop',
    genre: 'Crime, Drama, Thriller',
    year: 2023,
    ageRating: 'TV-MA',
    cast: ['Bryan Cranston', 'Aaron Paul', 'Anna Gunn'],
    creator: 'Vince Gilligan',
    createdAt: '2023-03-01T00:00:00Z',
    seasons: sampleSeasons.map(season => ({ ...season, id: `bb${season.id}`, contentId: 'series3', seriesId: 'series3' })),
  }
];

// Sample User Data
export const sampleUser: User = {
  id: 'user1',
  email: 'demo@streamwatch.com',
  firstName: 'Demo',
  lastName: 'User',
  role: 'user',
  emailVerified: true,
  isActive: true,
  createdAt: '2024-01-01T00:00:00Z',
  updatedAt: '2024-01-01T00:00:00Z',
  profile: {
    id: 'profile1',
    userId: 'user1',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    bio: 'Movie enthusiast and streaming connoisseur',
    dateOfBirth: '1990-01-01',
    country: 'US',
    language: 'en',
    preferredGenres: 'Action,Drama,Sci-Fi',
    contentRating: 'R',
    autoplayNext: true,
    autoplayPreviews: true,
    profilePrivacy: 'public',
  },
};

// Sample Admin User
export const sampleAdminUser: User = {
  ...sampleUser,
  id: 'admin1',
  email: 'admin@streamwatch.com',
  firstName: 'Admin',
  lastName: 'User',
  role: 'admin',
};

// Sample Profiles
export const sampleProfiles: Profile[] = [
  {
    id: 'profile1',
    userId: 'user1',
    name: 'Demo User',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    isKid: false,
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'profile2',
    userId: 'user1',
    name: 'Kids Profile',
    avatar: 'https://images.unsplash.com/photo-1503023345310-bd7c1de61c7d?w=100&h=100&fit=crop&crop=face',
    isKid: true,
    createdAt: '2024-01-02T00:00:00Z',
  }
];

// Sample Watch History
export const sampleWatchHistory: WatchHistory[] = [
  {
    id: 'watch1',
    profileId: 'profile1',
    movieId: '1',
    progress: 75,
    duration: 136,
    completed: false,
    watchedAt: '2024-01-15T20:00:00Z',
    movie: sampleMovies[0],
  },
  {
    id: 'watch2',
    profileId: 'profile1',
    episodeId: 'ep1',
    progress: 100,
    duration: 45,
    completed: true,
    watchedAt: '2024-01-14T19:30:00Z',
    episode: sampleEpisodes[0],
  },
  {
    id: 'watch3',
    profileId: 'profile1',
    movieId: '2',
    progress: 30,
    duration: 148,
    completed: false,
    watchedAt: '2024-01-13T21:00:00Z',
    movie: sampleMovies[1],
  }
];

// Sample My List Items
export const sampleMyList: MyListItem[] = [
  {
    id: 'list1',
    profileId: 'profile1',
    movieId: '1',
    addedAt: '2024-01-01T00:00:00Z',
    movie: sampleMovies[0],
  },
  {
    id: 'list2',
    profileId: 'profile1',
    seriesId: 'series1',
    addedAt: '2024-01-02T00:00:00Z',
    series: sampleSeries[0],
  },
  {
    id: 'list3',
    profileId: 'profile1',
    movieId: '3',
    addedAt: '2024-01-03T00:00:00Z',
    movie: sampleMovies[2],
  }
];

// Sample Genres
export const sampleGenres = [
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'History',
  'Horror',
  'Music',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Sport',
  'Thriller',
  'War',
  'Western'
];

// Combined Content (Movies + Series as Content)
export const sampleContent = [
  ...sampleMovies.map(movie => ({ ...movie, type: 'movie' as const })),
  ...sampleSeries.map(series => ({ 
    ...series, 
    type: 'series' as const,
    videoUrl: series.seasons?.[0]?.episodes?.[0]?.videoUrl || '',
    duration: series.seasons?.[0]?.episodes?.[0]?.duration || 45,
    views: series.seasons?.[0]?.episodes?.[0]?.viewCount || 0,
    director: series.creator,
  }))
];

// Featured Content
export const featuredContent = sampleContent.slice(0, 6);

// Trending Content
export const trendingContent = [...sampleContent].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8);

// New Releases
export const newReleases = [...sampleContent].sort((a, b) => 
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
).slice(0, 10);

// Mock API Response Helper
export const createMockResponse = <T>(data: T, success = true, message = 'Success') => ({
  success,
  message,
  data,
  error: success ? undefined : 'Mock error',
});

// Paginated Response Helper
export const createPaginatedResponse = <T>(
  items: T[], 
  page = 1, 
  limit = 20
) => {
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedItems = items.slice(startIndex, endIndex);
  
  return {
    content: paginatedItems,
    pagination: {
      page,
      limit,
      total: items.length,
      totalPages: Math.ceil(items.length / limit),
      hasNextPage: endIndex < items.length,
      hasPreviousPage: page > 1,
    },
  };
};

// Search function
export const searchContent = (query: string, type?: string) => {
  const searchTerm = query.toLowerCase();
  let results = sampleContent;
  
  if (type === 'movie') {
    results = results.filter(item => item.type === 'movie');
  } else if (type === 'series') {
    results = results.filter(item => item.type === 'series');
  }
  
  return results.filter(item => 
    item.title.toLowerCase().includes(searchTerm) ||
    item.description.toLowerCase().includes(searchTerm) ||
    item.genre.toLowerCase().includes(searchTerm) ||
    item.cast.some(actor => actor.toLowerCase().includes(searchTerm))
  );
};

// Filter content by genre
export const filterByGenre = (genre: string, type?: string) => {
  let results = sampleContent;
  
  if (type === 'movie') {
    results = results.filter(item => item.type === 'movie');
  } else if (type === 'series') {
    results = results.filter(item => item.type === 'series');
  }
  
  return results.filter(item => 
    item.genre.toLowerCase().includes(genre.toLowerCase())
  );
};

// Admin Stats Mock Data
export const adminStats = {
  totalUsers: 12543,
  totalMovies: 1240,
  totalSeries: 340,
  totalViews: 5600000,
  newUsersThisMonth: 1234,
  popularGenres: [
    { name: 'Action', count: 450 },
    { name: 'Drama', count: 380 },
    { name: 'Comedy', count: 320 },
    { name: 'Sci-Fi', count: 280 },
    { name: 'Horror', count: 220 }
  ],
  viewsOverTime: [
    { date: '2024-01-01', views: 120000 },
    { date: '2024-01-02', views: 135000 },
    { date: '2024-01-03', views: 142000 },
    { date: '2024-01-04', views: 158000 },
    { date: '2024-01-05', views: 163000 },
    { date: '2024-01-06', views: 171000 },
    { date: '2024-01-07', views: 185000 },
  ]
};

export default {
  movies: sampleMovies,
  series: sampleSeries,
  episodes: sampleEpisodes,
  seasons: sampleSeasons,
  content: sampleContent,
  user: sampleUser,
  adminUser: sampleAdminUser,
  profiles: sampleProfiles,
  watchHistory: sampleWatchHistory,
  myList: sampleMyList,
  genres: sampleGenres,
  featured: featuredContent,
  trending: trendingContent,
  newReleases,
  adminStats,
  createMockResponse,
  createPaginatedResponse,
  searchContent,
  filterByGenre,
};