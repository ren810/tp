// Simplified API hooks - placeholder implementation// Simplified API hooks - placeholder implementation// Simplified API hooks - placeholder implementation

import { useToast } from '@/hooks/use-toast';

import { useToast } from '@/hooks/use-toast';import { useToast } from '@/hooks/use-toast';

// Simple placeholder hooks for now

export const useLogin = () => {

  const { toast } = useToast();

  // Simple placeholder hooks for now// Simple placeholder hooks for now

  return {

    mutate: () => {export const useLogin = () => {export const useLogin = () => {

      toast({

        title: "Login feature",  const { toast } = useToast();  const { toast } = useToast();

        description: "Login functionality coming soon"

      });    

    },

    isLoading: false,  return {  return {

    error: null

  };    mutate: () => {    mutate: () => {

};

      toast({      toast({

export const useRegister = () => {

  const { toast } = useToast();        title: "Login feature",        title: "Login feature",

  

  return {        description: "Login functionality coming soon"        description: "Login functionality coming soon"

    mutate: () => {

      toast({      });      });

        title: "Register feature", 

        description: "Registration functionality coming soon"    },    },

      });

    },    isLoading: false,    isLoading: false,

    isLoading: false,

    error: null    error: null    error: null

  };

};  };  };



export const useLogout = () => {};};

  const { toast } = useToast();

  

  return {

    mutate: () => {export const useRegister = () => {export const useRegister = () => {

      toast({

        title: "Logout",  const { toast } = useToast();  const { toast } = useToast();

        description: "Logged out successfully"

      });    

    },

    isLoading: false,  return {  return {

    error: null

  };    mutate: () => {    mutate: () => {

};

      toast({      toast({

export const useCurrentUser = () => {

  return {        title: "Register feature",        title: "Register feature",

    data: null,

    isLoading: false,        description: "Registration functionality coming soon"        description: "Registration functionality coming soon"

    error: null

  };      });      });

};

    },    },

// Content hooks

export const useContentSearch = () => {    isLoading: false,    isLoading: false,

  return {

    data: null,    error: null    error: null

    isLoading: false,

    error: null  };  };

  };

};};};



export const useTrendingContent = () => {

  return {

    data: null,export const useLogout = () => {// Add more hooks as needed...

    isLoading: false,

    error: null  const { toast } = useToast();

  };

};    return useMutation({



export const useFeaturedContent = () => {  return {    mutationFn: authService.login,

  return {

    data: null,    mutate: () => {    onSuccess: (data, variables) => {

    isLoading: false,

    error: null      toast({      // Invalidate and refetch user data

  };

};        title: "Logout",      queryClient.setQueryData([QUERY_KEYS.USER_PROFILE], data.user);



export const useContentRecommendations = () => {        description: "Logged out successfully"      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER_PROFILE] });

  return {

    data: null,      });      

    isLoading: false,

    error: null    },      toast({

  };

};    isLoading: false,        title: 'Welcome back!',

    error: null        description: `Hello ${data.user.firstName}, you're successfully logged in.`,

  };      });

};      

      options?.onSuccess?.(data, variables);

export const useCurrentUser = () => {    },

  return {    onError: (error, variables) => {

    data: null,      toast({

    isLoading: false,        variant: 'destructive',

    error: null        title: 'Login Failed',

  };        description: error.message,

};      });

      

// Content hooks      options?.onError?.(error, variables);

export const useContentSearch = () => {    },

  return {    ...options,

    data: null,  });

    isLoading: false,};

    error: null

  };export const useRegister = (options?: UseMutationOptions<{ user: User; tokens: any }, RegisterForm>) => {

};  const { toast } = useToast();

  const queryClient = useQueryClient();

export const useTrendingContent = () => {

  return {  return useMutation({

    data: null,    mutationFn: authService.register,

    isLoading: false,    onSuccess: (data, variables) => {

    error: null      // Set user data in cache

  };      queryClient.setQueryData([QUERY_KEYS.USER_PROFILE], data.user);

};      

      toast({

export const useFeaturedContent = () => {        title: 'Welcome to StreamWatch!',

  return {        description: `Account created successfully. Welcome, ${data.user.firstName}!`,

    data: null,      });

    isLoading: false,      

    error: null      options?.onSuccess?.(data, variables);

  };    },

};    onError: (error, variables) => {

      toast({

export const useContentRecommendations = () => {        variant: 'destructive',

  return {        title: 'Registration Failed',

    data: null,        description: error.message,

    isLoading: false,      });

    error: null      

  };      options?.onError?.(error, variables);

};    },

    ...options,

// Add more hooks as needed...  });
};

export const useLogout = (options?: UseMutationOptions<void, void>) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: (data, variables) => {
      // Clear all cached data
      queryClient.clear();
      
      toast({
        title: 'Logged out',
        description: 'You have been successfully logged out.',
      });
      
      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      // Still clear cache even on error
      queryClient.clear();
      
      toast({
        variant: 'destructive',
        title: 'Logout Error',
        description: error.message,
      });
      
      options?.onError?.(error, variables);
    },
    ...options,
  });
};

// User Data Hooks
export const useCurrentUser = (options?: UseApiOptions<User>) => {
  return useQuery({
    queryKey: [QUERY_KEYS.USER_PROFILE],
    queryFn: authService.getCurrentUser,
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    retry: (failureCount, error: any) => {
      // Don't retry on auth errors
      if (error?.code === 'UNAUTHORIZED') return false;
      return failureCount < 3;
    },
    ...options,
  });
};

export const useUpdateProfile = (options?: UseMutationOptions<User, ProfileForm>) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: userService.updateProfile,
    onSuccess: (data, variables) => {
      // Update user data in cache
      queryClient.setQueryData([QUERY_KEYS.USER_PROFILE], data);
      
      toast({
        title: 'Profile Updated',
        description: 'Your profile has been successfully updated.',
      });
      
      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: error.message,
      });
      
      options?.onError?.(error, variables);
    },
    ...options,
  });
};

export const useUserFavorites = (
  page = 1,
  limit = 20,
  options?: UseApiOptions<PaginatedResponse<Content>>
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.USER_FAVORITES, page, limit],
    queryFn: () => userService.getFavorites(page, limit),
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 5 * 60 * 1000, // 5 minutes
    keepPreviousData: true, // For pagination
    ...options,
  });
};

export const useToggleFavorite = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: userService.addToFavorites,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER_FAVORITES] });
      toast({
        title: 'Added to favorites',
        description: 'Content added to your list.',
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: userService.removeFromFavorites,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER_FAVORITES] });
      toast({
        title: 'Removed from favorites',
        description: 'Content removed from your list.',
      });
    },
  });

  const toggleFavorite = useCallback(
    (contentId: string, isFavorite: boolean) => {
      if (isFavorite) {
        removeMutation.mutate(contentId);
      } else {
        addMutation.mutate(contentId);
      }
    },
    [addMutation, removeMutation]
  );

  return {
    toggleFavorite,
    isLoading: addMutation.isPending || removeMutation.isPending,
    error: addMutation.error || removeMutation.error,
  };
};

// Content Hooks
export const useContentSearch = (
  filters: ContentFilters,
  options?: UseApiOptions<PaginatedResponse<Content>>
) => {
  const queryKey = useMemo(
    () => [QUERY_KEYS.CONTENT_SEARCH, filters],
    [filters]
  );

  return useQuery({
    queryKey,
    queryFn: () => contentService.search(filters),
    staleTime: 1 * 60 * 1000, // 1 minute
    cacheTime: 5 * 60 * 1000, // 5 minutes
    keepPreviousData: true,
    enabled: !!filters.q || Object.keys(filters).length > 1, // Only run if there's a search query or filters
    ...options,
  });
};

export const useContentBrowse = (
  filters: ContentFilters,
  options?: UseApiOptions<PaginatedResponse<Content>>
) => {
  const queryKey = useMemo(
    () => [QUERY_KEYS.CONTENT_BROWSE, filters],
    [filters]
  );

  return useQuery({
    queryKey,
    queryFn: () => contentService.browse(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    keepPreviousData: true,
    ...options,
  });
};

export const useTrendingContent = (
  timeframe = '7d',
  limit = 20,
  options?: UseApiOptions<{ content: Content[] }>
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CONTENT_TRENDING, timeframe, limit],
    queryFn: () => contentService.getTrending(timeframe, limit),
    staleTime: 15 * 60 * 1000, // 15 minutes
    cacheTime: 30 * 60 * 1000, // 30 minutes
    ...options,
  });
};

export const useFeaturedContent = (
  limit = 10,
  includeHero = true,
  options?: UseApiOptions<{ content: Content[]; hero?: Content }>
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CONTENT_FEATURED, limit, includeHero],
    queryFn: () => contentService.getFeatured(limit, includeHero),
    staleTime: 30 * 60 * 1000, // 30 minutes
    cacheTime: 60 * 60 * 1000, // 1 hour
    ...options,
  });
};

export const useContentRecommendations = (
  limit = 20,
  type?: string,
  options?: UseApiOptions<{ recommendations: Content[] }>
) => {
  return useQuery({
    queryKey: [QUERY_KEYS.CONTENT_RECOMMENDATIONS, limit, type],
    queryFn: () => contentService.getRecommendations(limit, type),
    staleTime: 10 * 60 * 1000, // 10 minutes
    cacheTime: 20 * 60 * 1000, // 20 minutes
    enabled: authService.isAuthenticated(), // Only for authenticated users
    ...options,
  });
};

export const useContentById = (
  id: string,
  options?: UseApiOptions<Content>
) => {
  return useQuery({
    queryKey: ['content', id],
    queryFn: () => contentService.getById(id),
    staleTime: 5 * 60 * 1000, // 5 minutes
    cacheTime: 10 * 60 * 1000, // 10 minutes
    enabled: !!id,
    ...options,
  });
};

// Streaming Hooks
export const useStreamingSessions = (options?: UseApiOptions<StreamingSession[]>) => {
  return useQuery({
    queryKey: [QUERY_KEYS.STREAMING_SESSIONS],
    queryFn: streamingService.getSessions,
    staleTime: 1 * 60 * 1000, // 1 minute
    cacheTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 30 * 1000, // Refetch every 30 seconds for active sessions
    enabled: authService.isAuthenticated(),
    ...options,
  });
};

export const useStartStreaming = (
  options?: UseMutationOptions<StreamingSession, {
    contentId?: string;
    episodeId?: string;
    quality?: string;
  }>
) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { contentId?: string; episodeId?: string; quality?: string }) => {
      const deviceInfo = {
        deviceName: navigator.userAgent.includes('Mobile') ? 'Mobile Device' : 'Desktop',
        userAgent: navigator.userAgent,
        platform: navigator.platform,
      };
      
      return streamingService.startStreaming({ ...data, deviceInfo });
    },
    onSuccess: (data, variables) => {
      // Invalidate streaming sessions
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.STREAMING_SESSIONS] });
      
      toast({
        title: 'Streaming Started',
        description: 'Enjoy your content!',
      });
      
      options?.onSuccess?.(data, variables);
    },
    onError: (error, variables) => {
      toast({
        variant: 'destructive',
        title: 'Streaming Error',
        description: error.message,
      });
      
      options?.onError?.(error, variables);
    },
    ...options,
  });
};

// Custom hook for debounced search
export const useDebouncedContentSearch = (
  searchQuery: string,
  filters: Omit<ContentFilters, 'q'>,
  debounceMs = 300
) => {
  const [debouncedQuery, setDebouncedQuery] = React.useState(searchQuery);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [searchQuery, debounceMs]);

  return useContentSearch(
    { ...filters, q: debouncedQuery },
    { enabled: !!debouncedQuery.trim() }
  );
};

// Optimistic updates hook
export const useOptimisticFavorite = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const toggleFavoriteOptimistic = useCallback(
    async (contentId: string, isFavorite: boolean) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: [QUERY_KEYS.USER_FAVORITES] });

      // Snapshot the previous value
      const previousFavorites = queryClient.getQueryData([QUERY_KEYS.USER_FAVORITES]);

      // Optimistically update to the new value
      queryClient.setQueryData([QUERY_KEYS.USER_FAVORITES], (old: any) => {
        if (!old) return old;
        
        return {
          ...old,
          content: isFavorite
            ? old.content.filter((item: Content) => item.id !== contentId)
            : [...old.content, { id: contentId }], // Simplified for demo
        };
      });

      // Return a context object with the snapshotted value
      return { previousFavorites };
    },
    [queryClient]
  );

  const mutation = useMutation({
    mutationFn: ({ contentId, isFavorite }: { contentId: string; isFavorite: boolean }) => {
      return isFavorite
        ? userService.removeFromFavorites(contentId)
        : userService.addToFavorites(contentId);
    },
    // When the mutation is about to run, optimistically update
    onMutate: async ({ contentId, isFavorite }) => {
      return toggleFavoriteOptimistic(contentId, isFavorite);
    },
    // If the mutation succeeds, we don't need to do anything since we already updated optimistically
    onSuccess: (data, { isFavorite }) => {
      toast({
        title: isFavorite ? 'Removed from favorites' : 'Added to favorites',
        description: isFavorite
          ? 'Content removed from your list.'
          : 'Content added to your list.',
      });
    },
    // If the mutation fails, use the context returned from onMutate to roll back
    onError: (err, variables, context) => {
      queryClient.setQueryData([QUERY_KEYS.USER_FAVORITES], context?.previousFavorites);
      
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update favorites. Please try again.',
      });
    },
    // Always refetch after error or success:
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.USER_FAVORITES] });
    },
  });

  return mutation;
};

// Infinite scroll hook for content
export const useInfiniteContent = (
  baseFilters: ContentFilters,
  options?: UseApiOptions<PaginatedResponse<Content>>
) => {
  return useInfiniteQuery({
    queryKey: [QUERY_KEYS.CONTENT_BROWSE, 'infinite', baseFilters],
    queryFn: ({ pageParam = 1 }) =>
      contentService.browse({ ...baseFilters, page: pageParam }),
    getNextPageParam: (lastPage) => {
      const { pagination } = lastPage;
      return pagination.hasNextPage ? pagination.page + 1 : undefined;
    },
    staleTime: 5 * 60 * 1000,
    cacheTime: 10 * 60 * 1000,
    ...options,
  });
};

// Export React import for components that need it
import React from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';