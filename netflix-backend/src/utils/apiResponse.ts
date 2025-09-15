/**
 * Standardized API Response class for consistent response formatting
 * 
 * This class provides a uniform structure for all API responses in the Netflix backend,
 * making it easier for frontend clients to handle responses consistently.
 */
export class ApiResponse<T = any> {
  public success: boolean;
  public statusCode: number;
  public message: string;
  public data: T | null;
  public meta?: any;
  public errors?: any;
  public timestamp: string;
  
  /**
   * Constructor for ApiResponse
   * 
   * @param statusCode - HTTP status code
   * @param data - Response data (can be any type)
   * @param message - Human-readable message describing the response
   * @param meta - Additional metadata (pagination, etc.)
   */
  constructor(
    statusCode: number,
    data: T | null = null,
    message: string = 'Success',
    meta?: any
  ) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.meta = meta;
    this.timestamp = new Date().toISOString();
  }
  
  /**
   * Static method to create a successful response (200)
   */
  static success<T>(data: T, message: string = 'Operation successful'): ApiResponse<T> {
    return new ApiResponse(200, data, message);
  }
  
  /**
   * Static method to create a created response (201)
   */
  static created<T>(data: T, message: string = 'Resource created successfully'): ApiResponse<T> {
    return new ApiResponse(201, data, message);
  }
  
  /**
   * Static method to create an accepted response (202)
   */
  static accepted<T>(data: T | null = null, message: string = 'Request accepted'): ApiResponse<T> {
    return new ApiResponse(202, data, message);
  }
  
  /**
   * Static method to create a no content response (204)
   */
  static noContent(message: string = 'Operation completed'): ApiResponse<null> {
    return new ApiResponse(204, null, message);
  }
  
  /**
   * Static method to create a bad request response (400)
   */
  static badRequest(message: string = 'Bad request', errors?: any): ApiResponse<null> {
    const response = new ApiResponse(400, null, message);
    if (errors) response.errors = errors;
    return response;
  }
  
  /**
   * Static method to create an unauthorized response (401)
   */
  static unauthorized(message: string = 'Unauthorized'): ApiResponse<null> {
    return new ApiResponse(401, null, message);
  }
  
  /**
   * Static method to create a forbidden response (403)
   */
  static forbidden(message: string = 'Forbidden'): ApiResponse<null> {
    return new ApiResponse(403, null, message);
  }
  
  /**
   * Static method to create a not found response (404)
   */
  static notFound(message: string = 'Resource not found'): ApiResponse<null> {
    return new ApiResponse(404, null, message);
  }
  
  /**
   * Static method to create an internal server error response (500)
   */
  static internal(message: string = 'Internal server error'): ApiResponse<null> {
    return new ApiResponse(500, null, message);
  }
}

/**
 * Netflix-specific API Response utilities
 */
export class NetflixApiResponse {
  /**
   * Paginated response for content lists, search results, etc.
   */
  static paginated<T>(
    data: T[],
    page: number,
    limit: number,
    total: number,
    message: string = 'Data retrieved successfully'
  ): ApiResponse<T[]> {
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;
    
    return new ApiResponse(200, data, message, {
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage,
        hasPrevPage,
        nextPage: hasNextPage ? page + 1 : null,
        prevPage: hasPrevPage ? page - 1 : null
      }
    });
  }
  
  /**
   * Content streaming response with playback information
   */
  static streaming<T>(
    data: T,
    streamingInfo: {
      streamUrl: string;
      quality: string;
      subtitles?: Array<{ language: string; url: string }>;
      duration: number;
      resumePosition?: number;
    },
    message: string = 'Stream ready'
  ): ApiResponse<T> {
    return new ApiResponse(200, data, message, {
      streaming: streamingInfo,
      timestamp: new Date().toISOString()
    });
  }
  
  /**
   * Authentication response with tokens and user info
   */
  static authenticated<T>(
    user: T,
    tokens: {
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    },
    message: string = 'Authentication successful'
  ): ApiResponse<T> {
    return new ApiResponse(200, user, message, {
      auth: {
        ...tokens,
        tokenType: 'Bearer',
        issuedAt: new Date().toISOString()
      }
    });
  }
  
  /**
   * Content recommendation response
   */
  static recommendations<T>(
    recommendations: T[],
    algorithm: string,
    reason?: string,
    message: string = 'Recommendations generated'
  ): ApiResponse<T[]> {
    return new ApiResponse(200, recommendations, message, {
      recommendation: {
        algorithm,
        reason,
        generatedAt: new Date().toISOString(),
        count: recommendations.length
      }
    });
  }
  
  /**
   * Analytics response with metrics
   */
  static analytics<T>(
    data: T,
    metrics: {
      period: string;
      startDate: string;
      endDate: string;
      [key: string]: any;
    },
    message: string = 'Analytics data retrieved'
  ): ApiResponse<T> {
    return new ApiResponse(200, data, message, {
      analytics: {
        ...metrics,
        generatedAt: new Date().toISOString()
      }
    });
  }
  
  /**
   * Upload response with file information
   */
  static uploaded<T>(
    data: T,
    fileInfo: {
      filename: string;
      size: number;
      mimetype: string;
      url: string;
    },
    message: string = 'File uploaded successfully'
  ): ApiResponse<T> {
    return new ApiResponse(201, data, message, {
      upload: {
        ...fileInfo,
        uploadedAt: new Date().toISOString()
      }
    });
  }
  
  /**
   * Search response with results and search metadata
   */
  static searchResults<T>(
    results: T[],
    query: string,
    filters?: any,
    page?: number,
    limit?: number,
    total?: number,
    message: string = 'Search completed'
  ): ApiResponse<T[]> {
    const meta: any = {
      search: {
        query,
        filters,
        resultCount: results.length,
        searchTime: new Date().toISOString()
      }
    };
    
    if (page !== undefined && limit !== undefined && total !== undefined) {
      meta.pagination = {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit,
        hasNextPage: page < Math.ceil(total / limit),
        hasPrevPage: page > 1
      };
    }
    
    return new ApiResponse(200, results, message, meta);
  }
  
  /**
   * Validation error response with detailed field errors
   */
  static validationError(
    fieldErrors: Array<{
      field: string;
      message: string;
      value?: any;
    }>,
    message: string = 'Validation failed'
  ): ApiResponse<null> {
    const response = new ApiResponse(400, null, message);
    response.errors = {
      validation: fieldErrors,
      errorCount: fieldErrors.length
    };
    return response;
  }
  
  /**
   * Rate limit exceeded response
   */
  static rateLimited(
    retryAfter: number,
    message: string = 'Rate limit exceeded'
  ): ApiResponse<null> {
    return new ApiResponse(429, null, message, {
      rateLimit: {
        retryAfter,
        retryAfterDate: new Date(Date.now() + retryAfter * 1000).toISOString()
      }
    });
  }
  
  /**
   * Subscription required response
   */
  static subscriptionRequired(
    availablePlans?: Array<{
      id: string;
      name: string;
      price: number;
      features: string[];
    }>,
    message: string = 'Subscription required'
  ): ApiResponse<null> {
    return new ApiResponse(402, null, message, {
      subscription: {
        required: true,
        availablePlans: availablePlans || [],
        upgradeUrl: '/subscription/upgrade'
      }
    });
  }
}

export default ApiResponse;