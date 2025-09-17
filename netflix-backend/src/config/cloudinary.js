const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Video upload storage
const videoStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'netflix-clone/videos',
    resource_type: 'video',
    allowed_formats: ['mp4', 'mov', 'avi', 'mkv'],
    transformation: [
      { quality: 'auto:good' },
      { format: 'mp4' }
    ],
  },
});

// Image upload storage
const imageStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'netflix-clone/images',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { quality: 'auto:good' },
      { format: 'webp' }
    ],
  },
});

// Thumbnail/Banner specific storage
const thumbnailStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'netflix-clone/thumbnails',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 500, height: 750, crop: 'fill' },
      { quality: 'auto:good' },
      { format: 'webp' }
    ],
  },
});

const bannerStorage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'netflix-clone/banners',
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [
      { width: 1920, height: 1080, crop: 'fill' },
      { quality: 'auto:good' },
      { format: 'webp' }
    ],
  },
});

// Multer configurations
const uploadVideo = multer({ 
  storage: videoStorage,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024, // 2GB
  },
});

const uploadImage = multer({ 
  storage: imageStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

const uploadThumbnail = multer({ 
  storage: thumbnailStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

const uploadBanner = multer({ 
  storage: bannerStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

// Delete file from Cloudinary
const deleteFile = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType
    });
    return result;
  } catch (error) {
    console.error('Error deleting file from Cloudinary:', error);
    throw error;
  }
};

module.exports = {
  cloudinary,
  uploadVideo,
  uploadImage,
  uploadThumbnail,
  uploadBanner,
  deleteFile,
};