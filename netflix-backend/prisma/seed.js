const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean existing data
  console.log('🧹 Cleaning existing data...');
  await prisma.like.deleteMany();
  await prisma.myList.deleteMany();
  await prisma.watchHistory.deleteMany();
  await prisma.episode.deleteMany();
  await prisma.season.deleteMany();
  await prisma.series.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.profile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.genre.deleteMany();

  // Create genres
  console.log('🎭 Creating genres...');
  const genres = [
    'Action', 'Comedy', 'Drama', 'Horror', 'Thriller', 
    'Romance', 'Documentary', 'Kids', 'Sci-Fi', 'Fantasy'
  ];
  
  const createdGenres = [];
  for (const genreName of genres) {
    const genre = await prisma.genre.create({
      data: { name: genreName }
    });
    createdGenres.push(genre);
  }

  // Create admin user
  console.log('👤 Creating admin user...');
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@netflix.com',
      password: adminPassword,
      isAdmin: true,
      profiles: {
        create: {
          name: 'Admin',
          avatar: null,
          isKid: false
        }
      }
    }
  });

  // Create test users
  console.log('👥 Creating test users...');
  const testUsers = [];
  
  for (let i = 1; i <= 3; i++) {
    const userPassword = await bcrypt.hash(`user${i}123`, 12);
    const user = await prisma.user.create({
      data: {
        email: `user${i}@test.com`,
        password: userPassword,
        isAdmin: false,
        profiles: {
          create: [
            {
              name: `User ${i}`,
              avatar: null,
              isKid: false
            },
            {
              name: `Kids ${i}`,
              avatar: null,
              isKid: true
            }
          ]
        }
      },
      include: {
        profiles: true
      }
    });
    testUsers.push(user);
  }

  // Create sample movies
  console.log('🎬 Creating sample movies...');
  const sampleMovies = [
    {
      title: "Breaking Bad: El Camino",
      description: "In the wake of his dramatic escape from captivity, Jesse Pinkman must come to terms with his past in order to forge some kind of future.",
      duration: 122,
      genre: "Drama",
      year: 2019,
      ageRating: "R",
      cast: ["Aaron Paul", "Jonathan Banks", "Matt Jones"],
      director: "Vince Gilligan",
      videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/breaking-bad-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/breaking-bad-banner.jpg"
    },
    {
      title: "Stranger Things: The Movie",
      description: "The kids from Hawkins face their biggest challenge yet in this thrilling movie continuation.",
      duration: 142,
      genre: "Sci-Fi",
      year: 2023,
      ageRating: "PG-13",
      cast: ["Millie Bobby Brown", "Finn Wolfhard", "Gaten Matarazzo"],
      director: "The Duffer Brothers",
      videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/stranger-things-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/stranger-things-banner.jpg"
    },
    {
      title: "The Walking Dead: Origins",
      description: "The story of how the zombie apocalypse began, told from multiple perspectives.",
      duration: 118,
      genre: "Horror",
      year: 2022,
      ageRating: "R",
      cast: ["Andrew Lincoln", "Norman Reedus", "Lauren Cohan"],
      director: "Frank Darabont",
      videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/walking-dead-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/walking-dead-banner.jpg"
    },
    {
      title: "Finding Dory 2",
      description: "Dory embarks on another underwater adventure with her friends Marlin and Nemo.",
      duration: 97,
      genre: "Kids",
      year: 2023,
      ageRating: "G",
      cast: ["Ellen DeGeneres", "Albert Brooks", "Ed O'Neill"],
      director: "Andrew Stanton",
      videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/finding-dory-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/finding-dory-banner.jpg"
    },
    {
      title: "Mission Impossible 8",
      description: "Ethan Hunt faces his most dangerous mission yet with impossible stakes.",
      duration: 147,
      genre: "Action",
      year: 2024,
      ageRating: "PG-13",
      cast: ["Tom Cruise", "Rebecca Ferguson", "Hayley Atwell"],
      director: "Christopher McQuarrie",
      videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/mission-impossible-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/mission-impossible-banner.jpg"
    }
  ];

  const createdMovies = [];
  for (const movieData of sampleMovies) {
    const movie = await prisma.movie.create({
      data: {
        ...movieData,
        cast: JSON.stringify(movieData.cast),
        views: Math.floor(Math.random() * 10000)
      }
    });
    createdMovies.push(movie);
  }

  // Create sample series
  console.log('📺 Creating sample series...');
  const sampleSeries = [
    {
      title: "The Crown: Final Season",
      description: "The final chapter of Queen Elizabeth II's reign and the modern royal family.",
      genre: "Drama",
      year: 2023,
      ageRating: "PG-13",
      cast: ["Claire Foy", "Olivia Colman", "Imelda Staunton"],
      creator: "Peter Morgan",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/crown-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/crown-banner.jpg",
      seasons: 2
    },
    {
      title: "Money Heist: Korea",
      description: "Korean adaptation of the hit Spanish series about the perfect heist.",
      genre: "Thriller",
      year: 2022,
      ageRating: "R",
      cast: ["Yoo Ji-tae", "Park Hae-soo", "Jeon Jong-seo"],
      creator: "Kim Hong-sun",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/money-heist-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/money-heist-banner.jpg",
      seasons: 1
    },
    {
      title: "Peppa Pig Adventures",
      description: "Join Peppa and her family on fun-filled adventures perfect for young viewers.",
      genre: "Kids",
      year: 2023,
      ageRating: "G",
      cast: ["Harley Bird", "Richard Ridings", "Morwenna Banks"],
      creator: "Neville Astley",
      thumbnailUrl: "https://res.cloudinary.com/demo/image/upload/peppa-pig-thumbnail.jpg",
      bannerUrl: "https://res.cloudinary.com/demo/image/upload/peppa-pig-banner.jpg",
      seasons: 3
    }
  ];

  for (const seriesData of sampleSeries) {
    const { seasons: seasonCount, ...seriesInfo } = seriesData;
    
    const series = await prisma.series.create({
      data: {
        ...seriesInfo,
        cast: JSON.stringify(seriesInfo.cast)
      }
    });

    // Create seasons for each series
    for (let s = 1; s <= seasonCount; s++) {
      const season = await prisma.season.create({
        data: {
          seriesId: series.id,
          seasonNumber: s,
          title: `Season ${s}`,
          year: seriesInfo.year
        }
      });

      // Create episodes for each season (5 episodes per season)
      for (let e = 1; e <= 5; e++) {
        await prisma.episode.create({
          data: {
            seasonId: season.id,
            episodeNumber: e,
            title: `Episode ${e}`,
            description: `${series.title} Season ${s} Episode ${e} - An exciting episode full of drama and surprises.`,
            videoUrl: "https://res.cloudinary.com/demo/video/upload/sample.mp4",
            thumbnailUrl: `https://res.cloudinary.com/demo/image/upload/${series.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}-s${s}e${e}-thumbnail.jpg`,
            duration: Math.floor(Math.random() * 30) + 30, // 30-60 minutes
            views: Math.floor(Math.random() * 5000)
          }
        });
      }
    }
  }

  // Add some sample watch history and my list data
  console.log('📊 Adding sample user data...');
  const allProfiles = await prisma.profile.findMany();
  const allMovies = await prisma.movie.findMany();
  const allEpisodes = await prisma.episode.findMany();

  for (const profile of allProfiles.slice(0, 4)) { // Only for first 4 profiles
    // Add some movies to My List
    const moviesToAdd = allMovies.slice(0, Math.floor(Math.random() * 3) + 1);
    for (const movie of moviesToAdd) {
      await prisma.myList.create({
        data: {
          profileId: profile.id,
          movieId: movie.id
        }
      });
    }

    // Add some watch history
    const moviesToWatch = allMovies.slice(0, Math.floor(Math.random() * 2) + 1);
    for (const movie of moviesToWatch) {
      const progress = Math.floor(Math.random() * movie.duration * 60); // Random progress
      const completed = progress >= (movie.duration * 60 * 0.9);
      
      await prisma.watchHistory.create({
        data: {
          profileId: profile.id,
          movieId: movie.id,
          progress,
          duration: movie.duration * 60,
          completed
        }
      });
    }

    // Add some episode watch history
    const episodesToWatch = allEpisodes.slice(0, Math.floor(Math.random() * 3) + 1);
    for (const episode of episodesToWatch) {
      const progress = Math.floor(Math.random() * episode.duration * 60);
      const completed = progress >= (episode.duration * 60 * 0.9);
      
      await prisma.watchHistory.create({
        data: {
          profileId: profile.id,
          episodeId: episode.id,
          progress,
          duration: episode.duration * 60,
          completed
        }
      });
    }

    // Add some likes
    const moviesToLike = allMovies.slice(0, Math.floor(Math.random() * 2) + 1);
    for (const movie of moviesToLike) {
      await prisma.like.create({
        data: {
          profileId: profile.id,
          movieId: movie.id,
          isLike: Math.random() > 0.3 // 70% likes, 30% dislikes
        }
      });
    }
  }

  console.log('✅ Database seeding completed successfully!');
  console.log(`
📊 Seeded:
   👤 ${await prisma.user.count()} users
   🎭 ${await prisma.profile.count()} profiles  
   🎬 ${await prisma.movie.count()} movies
   📺 ${await prisma.series.count()} series
   📅 ${await prisma.season.count()} seasons
   🎞️ ${await prisma.episode.count()} episodes
   🎭 ${await prisma.genre.count()} genres
   📝 ${await prisma.myList.count()} My List entries
   ⏯️ ${await prisma.watchHistory.count()} watch history entries
   👍 ${await prisma.like.count()} likes/dislikes

🔑 Admin Login:
   Email: admin@netflix.com
   Password: admin123

🧪 Test User Logins:
   Email: user1@test.com - Password: user1123
   Email: user2@test.com - Password: user2123
   Email: user3@test.com - Password: user3123
  `);
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });