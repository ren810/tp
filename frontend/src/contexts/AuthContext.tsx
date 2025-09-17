import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { netflixApiService } from '@/lib/netflixApiService';
import { setCredentials, clearCredentials, setLoading, updateTokens } from '@/store/slices/authSlice';
import { RootState } from '@/store';
import { useToast } from '@/hooks/use-toast';
import Cookies from 'js-cookie';

interface AuthContextType {
  user: any | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<boolean>;
  logout: () => void;
  register: (userData: any) => Promise<boolean>;
  refreshAuth: () => Promise<boolean>;
  checkAuthStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const { user, isAuthenticated, isLoading, accessToken, refreshToken } = useSelector(
    (state: RootState) => state.auth
  );

  const [initialized, setInitialized] = useState(false);

  // Check authentication status on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  // Set up axios interceptor for token refresh
  useEffect(() => {
    if (accessToken) {
      // Add token to default headers
      netflixApiService.setAuthToken(accessToken);
      
      // Set up response interceptor for token refresh
      const interceptor = netflixApiService.addResponseInterceptor(
        (response) => response,
        async (error) => {
          if (error.response?.status === 401 && refreshToken && !error.config._retry) {
            error.config._retry = true;
            
            const success = await refreshAuth();
            if (success) {
              // Retry the original request with new token
              return netflixApiService.request(error.config);
            } else {
              logout();
              return Promise.reject(error);
            }
          }
          return Promise.reject(error);
        }
      );

      return () => {
        netflixApiService.removeInterceptor(interceptor);
      };
    }
  }, [accessToken, refreshToken]);

  const checkAuthStatus = async () => {
    dispatch(setLoading(true));
    
    try {
      const token = Cookies.get('accessToken');
      const storedUser = localStorage.getItem('user');
      
      if (token && storedUser) {
        const userData = JSON.parse(storedUser);
        
        // Verify token is still valid
        try {
          netflixApiService.setAuthToken(token);
          const response = await netflixApiService.user.getProfile();
          
          if (response.data?.success) {
            dispatch(setCredentials({
              user: response.data.data,
              accessToken: token,
              refreshToken: Cookies.get('refreshToken') || '',
            }));
          } else {
            // Token invalid, clear auth
            clearAuthData();
          }
        } catch (error) {
          // If profile fetch fails, try to refresh token
          if (Cookies.get('refreshToken')) {
            const refreshSuccess = await refreshAuth();
            if (!refreshSuccess) {
              clearAuthData();
            }
          } else {
            clearAuthData();
          }
        }
      } else {
        clearAuthData();
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      clearAuthData();
    } finally {
      dispatch(setLoading(false));
      setInitialized(true);
    }
  };

  const login = async (email: string, password: string, rememberMe = false): Promise<boolean> => {
    dispatch(setLoading(true));
    
    try {
      const response = await netflixApiService.auth.login({ email, password });
      
      if (response.data?.success) {
        const { user, tokens } = response.data.data;
        
        dispatch(setCredentials({
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }));
        
        // Store tokens in cookies
        Cookies.set('accessToken', tokens.accessToken, { expires: 1/24 }); // 1 hour
        Cookies.set('refreshToken', tokens.refreshToken, { expires: 7 }); // 7 days
        
        // Store user data in localStorage
        localStorage.setItem('user', JSON.stringify(user));
        
        // Handle remember me
        if (rememberMe) {
          localStorage.setItem('rememberMe', 'true');
        }
        
        toast({
          title: 'Login Successful',
          description: `Welcome back, ${user.profiles?.[0]?.name || user.email}!`,
        });
        
        return true;
      } else {
        toast({
          title: 'Login Failed',
          description: response.data?.message || 'Invalid credentials',
          variant: 'destructive',
        });
        return false;
      }
    } catch (error: any) {
      console.error('Login error:', error);
      toast({
        title: 'Login Error',
        description: error.response?.data?.message || 'Network error. Please try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const register = async (userData: any): Promise<boolean> => {
    dispatch(setLoading(true));
    
    try {
      const response = await netflixApiService.auth.register(userData);
      
      if (response.data?.success) {
        const { user, tokens } = response.data.data;
        
        dispatch(setCredentials({
          user,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
        }));
        
        // Store tokens in cookies
        Cookies.set('accessToken', tokens.accessToken, { expires: 1/24 }); // 1 hour
        Cookies.set('refreshToken', tokens.refreshToken, { expires: 7 }); // 7 days
        
        localStorage.setItem('user', JSON.stringify(user));
        
        toast({
          title: 'Registration Successful',
          description: `Welcome to StreamWatch, ${user.profiles?.[0]?.name || user.email}!`,
        });
        
        return true;
      } else {
        toast({
          title: 'Registration Failed',
          description: response.data?.message || 'Registration failed',
          variant: 'destructive',
        });
        return false;
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast({
        title: 'Registration Error',
        description: error.response?.data?.message || 'Network error. Please try again.',
        variant: 'destructive',
      });
      return false;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const refreshAuth = async (): Promise<boolean> => {
    const refreshToken = Cookies.get('refreshToken');
    if (!refreshToken) return false;
    
    try {
      const response = await netflixApiService.auth.refreshToken(refreshToken);
      
      if (response.data?.success) {
        const { accessToken, refreshToken: newRefreshToken } = response.data.data;
        
        dispatch(updateTokens({
          accessToken,
          refreshToken: newRefreshToken,
        }));
        
        return true;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
    
    return false;
  };

  const logout = () => {
    clearAuthData();
    toast({
      title: 'Logged Out',
      description: 'You have been successfully logged out.',
    });
    navigate('/login');
  };

  const clearAuthData = () => {
    dispatch(clearCredentials());
    localStorage.removeItem('user');
    localStorage.removeItem('rememberMe');
    Cookies.remove('accessToken');
    Cookies.remove('refreshToken');
    netflixApiService.clearAuthToken();
  };

  const contextValue: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    logout,
    register,
    refreshAuth,
    checkAuthStatus,
  };

  // Don't render children until auth is initialized
  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}