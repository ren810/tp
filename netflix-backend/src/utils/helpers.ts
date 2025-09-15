/**
 * Helper Utilities for Netflix-like Streaming Platform
 * 
 * This module contains utility functions used throughout the application:
 * - String manipulation and formatting
 * - Date and time utilities
 * - Array and object helpers
 * - Pagination utilities
 * - Slug generation
 * - Data transformation helpers
 * - File and media utilities
 */

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';
import { SECURITY, PAGINATION } from './constants';

// ================================================================================================
// STRING UTILITIES
// ================================================================================================

/**
 * Generate a URL-friendly slug from a string
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/[\s_-]+/g, '-') // Replace spaces and underscores with hyphens
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}

/**
 * Truncate text to specified length with ellipsis
 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
}

/**
 * Capitalize first letter of each word
 */
export function titleCase(text: string): string {
  return text.replace(/\w\S*/g, (txt) =>
    txt.charAt(0).toUpperCase() + txt.substring(1).toLowerCase()
  );
}

/**
 * Generate a random string of specified length
 */
export function generateRandomString(length: number): string {
  return crypto.randomBytes(length).toString('hex').substring(0, length);
}

/**
 * Generate a secure token for email verification, password reset, etc.
 */
export function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Mask sensitive information (email, payment methods, etc.)
 */
export function maskString(str: string, visibleChars: number = 4): string {
  if (str.length <= visibleChars * 2) return str;
  const start = str.substring(0, visibleChars);
  const end = str.substring(str.length - visibleChars);
  const masked = '*'.repeat(str.length - visibleChars * 2);
  return start + masked + end;
}

/**
 * Extract domain from email address
 */
export function extractEmailDomain(email: string): string {
  return email.split('@')[1] || '';
}

// ================================================================================================
// DATE AND TIME UTILITIES
// ================================================================================================

/**
 * Format date for display
 */
export function formatDate(date: Date | string, format: 'short' | 'long' | 'iso' = 'short'): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  switch (format) {
    case 'short':
      return dateObj.toLocaleDateString();
    case 'long':
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    case 'iso':
      return dateObj.toISOString();
    default:
      return dateObj.toLocaleDateString();
  }
}

/**
 * Calculate age from date of birth
 */
export function calculateAge(dateOfBirth: Date | string): number {
  const birthDate = typeof dateOfBirth === 'string' ? new Date(dateOfBirth) : dateOfBirth;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

/**
 * Format duration in seconds to human-readable format
 */
export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
}

/**
 * Format duration for movie/episode runtime
 */
export function formatRuntime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  } else {
    return `${remainingMinutes}m`;
  }
}

/**
 * Check if date is in the past
 */
export function isDateInPast(date: Date | string): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj < new Date();
}

/**
 * Get relative time (e.g., "2 hours ago", "in 3 days")
 */
export function getRelativeTime(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) {
    return 'Just now';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  } else if (diffDays < 30) {
    return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  } else {
    return formatDate(dateObj, 'short');
  }
}

// ================================================================================================
// ARRAY AND OBJECT UTILITIES
// ================================================================================================

/**
 * Remove duplicates from array
 */
export function removeDuplicates<T>(array: T[]): T[] {
  return [...new Set(array)];
}

/**
 * Shuffle array randomly
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Group array items by a key
 */
export function groupBy<T, K extends keyof T>(array: T[], key: K): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const groupKey = String(item[key]);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

/**
 * Pick specific properties from an object
 */
export function pick<T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach((key) => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
}

/**
 * Omit specific properties from an object
 */
export function omit<T, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const result = { ...obj };
  keys.forEach((key) => {
    delete result[key];
  });
  return result;
}

/**
 * Deep clone an object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if object is empty
 */
export function isEmpty(obj: any): boolean {
  return Object.keys(obj).length === 0;
}

// ================================================================================================
// PAGINATION UTILITIES
// ================================================================================================

/**
 * Calculate pagination metadata
 */
export function calculatePagination(page: number, limit: number, total: number) {
  const totalPages = Math.ceil(total / limit);
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;
  const offset = (page - 1) * limit;

  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage,
    hasPreviousPage,
    offset,
  };
}

/**
 * Validate and normalize pagination parameters
 */
export function normalizePagination(page?: number, limit?: number) {
  const normalizedPage = Math.max(1, page || PAGINATION.DEFAULT_PAGE);
  const normalizedLimit = Math.min(
    Math.max(PAGINATION.MIN_LIMIT, limit || PAGINATION.DEFAULT_LIMIT),
    PAGINATION.MAX_LIMIT
  );

  return {
    page: normalizedPage,
    limit: normalizedLimit,
    offset: (normalizedPage - 1) * normalizedLimit,
  };
}

// ================================================================================================
// CRYPTOGRAPHIC UTILITIES
// ================================================================================================

/**
 * Hash password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SECURITY.BCRYPT.SALT_ROUNDS);
}

/**
 * Verify password against hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate a UUID
 */
export function generateUUID(): string {
  return uuidv4();
}

/**
 * Create MD5 hash of a string
 */
export function createMD5Hash(input: string): string {
  return crypto.createHash('md5').update(input).digest('hex');
}

/**
 * Create SHA-256 hash of a string
 */
export function createSHA256Hash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

// ================================================================================================
// FILE AND MEDIA UTILITIES
// ================================================================================================

/**
 * Get file extension from filename or URL
 */
export function getFileExtension(filename: string): string {
  return filename.split('.').pop()?.toLowerCase() || '';
}

/**
 * Check if file is an image
 */
export function isImageFile(filename: string): boolean {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
  return imageExtensions.includes(getFileExtension(filename));
}

/**
 * Check if file is a video
 */
export function isVideoFile(filename: string): boolean {
  const videoExtensions = ['mp4', 'avi', 'mkv', 'webm', 'mov', 'wmv', 'flv'];
  return videoExtensions.includes(getFileExtension(filename));
}

/**
 * Format file size to human-readable format
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Generate thumbnail URL from video URL
 */
export function generateThumbnailUrl(videoUrl: string, timestamp: number = 0): string {
  // This would typically integrate with a video processing service
  // For now, return a placeholder implementation
  const baseUrl = videoUrl.replace(/\.[^/.]+$/, '');
  return `${baseUrl}_thumb_${timestamp}.jpg`;
}

// ================================================================================================
// VALIDATION UTILITIES
// ================================================================================================

/**
 * Check if string is a valid email
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Check if string is a valid URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if string contains only alphanumeric characters
 */
export function isAlphanumeric(str: string): boolean {
  return /^[a-zA-Z0-9]+$/.test(str);
}

/**
 * Validate credit card number using Luhn algorithm
 */
export function isValidCreditCard(cardNumber: string): boolean {
  const cleanedNumber = cardNumber.replace(/\D/g, '');
  if (cleanedNumber.length < 13 || cleanedNumber.length > 19) return false;

  let sum = 0;
  let isEven = false;

  for (let i = cleanedNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cleanedNumber[i]);

    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

// ================================================================================================
// DATA TRANSFORMATION UTILITIES
// ================================================================================================

/**
 * Convert string to boolean
 */
export function stringToBoolean(str: string): boolean {
  return ['true', '1', 'yes', 'on'].includes(str.toLowerCase());
}

/**
 * Convert snake_case to camelCase
 */
export function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Convert camelCase to snake_case
 */
export function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * Convert object keys from snake_case to camelCase
 */
export function objectKeysToCamel(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(objectKeysToCamel);
  } else if (obj !== null && typeof obj === 'object') {
    const result: any = {};
    Object.keys(obj).forEach((key) => {
      const camelKey = snakeToCamel(key);
      result[camelKey] = objectKeysToCamel(obj[key]);
    });
    return result;
  }
  return obj;
}

/**
 * Convert object keys from camelCase to snake_case
 */
export function objectKeysToSnake(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(objectKeysToSnake);
  } else if (obj !== null && typeof obj === 'object') {
    const result: any = {};
    Object.keys(obj).forEach((key) => {
      const snakeKey = camelToSnake(key);
      result[snakeKey] = objectKeysToSnake(obj[key]);
    });
    return result;
  }
  return obj;
}

// ================================================================================================
// SEARCH AND FILTERING UTILITIES
// ================================================================================================

/**
 * Create a search index from text fields
 */
export function createSearchIndex(texts: string[]): string {
  return texts
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculate search relevance score
 */
export function calculateSearchRelevance(searchIndex: string, query: string): number {
  const queryWords = query.toLowerCase().split(/\s+/);
  const indexWords = searchIndex.split(/\s+/);
  
  let score = 0;
  queryWords.forEach((queryWord) => {
    indexWords.forEach((indexWord) => {
      if (indexWord.includes(queryWord)) {
        score += queryWord.length === indexWord.length ? 2 : 1;
      }
    });
  });

  return score;
}

/**
 * Apply multiple filters to an array
 */
export function applyFilters<T>(
  items: T[],
  filters: Array<(item: T) => boolean>
): T[] {
  return items.filter((item) => filters.every((filter) => filter(item)));
}

// ================================================================================================
// RECOMMENDATION UTILITIES
// ================================================================================================

/**
 * Calculate similarity between two arrays (Jaccard similarity)
 */
export function calculateJaccardSimilarity<T>(arr1: T[], arr2: T[]): number {
  const set1 = new Set(arr1);
  const set2 = new Set(arr2);
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return union.size === 0 ? 0 : intersection.size / union.size;
}

/**
 * Calculate cosine similarity between two vectors
 */
export function calculateCosineSimilarity(vector1: number[], vector2: number[]): number {
  if (vector1.length !== vector2.length) return 0;

  let dotProduct = 0;
  let magnitude1 = 0;
  let magnitude2 = 0;

  for (let i = 0; i < vector1.length; i++) {
    dotProduct += vector1[i] * vector2[i];
    magnitude1 += vector1[i] * vector1[i];
    magnitude2 += vector2[i] * vector2[i];
  }

  const magnitude = Math.sqrt(magnitude1) * Math.sqrt(magnitude2);
  return magnitude === 0 ? 0 : dotProduct / magnitude;
}

/**
 * Weighted random selection
 */
export function weightedRandomSelect<T>(items: T[], weights: number[]): T | null {
  if (items.length !== weights.length || items.length === 0) return null;

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let randomValue = Math.random() * totalWeight;

  for (let i = 0; i < items.length; i++) {
    randomValue -= weights[i];
    if (randomValue <= 0) {
      return items[i];
    }
  }

  return items[items.length - 1];
}

// ================================================================================================
// PERFORMANCE UTILITIES
// ================================================================================================

/**
 * Debounce function execution
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(null, args), delay);
  };
}

/**
 * Throttle function execution
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;
  
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      func.apply(null, args);
    }
  };
}

/**
 * Measure execution time of a function
 */
export async function measureExecutionTime<T>(
  label: string,
  fn: () => Promise<T>
): Promise<T> {
  const start = process.hrtime();
  const result = await fn();
  const [seconds, nanoseconds] = process.hrtime(start);
  const milliseconds = seconds * 1000 + nanoseconds / 1000000;
  
  console.log(`${label}: ${milliseconds.toFixed(2)}ms`);
  return result;
}