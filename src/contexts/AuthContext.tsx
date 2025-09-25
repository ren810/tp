import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setCredentials, clearCredentials, setLoading, updateTokens } from '@/store/slices/authSlice';
import { RootState } from '@/store';
import { useToast } from '@/hooks/use-toast';
import { sampleUser, sampleAdminUser } from '@/data/staticData';
import { mockNetflixApiService } from '@/lib/mockApiService';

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

  // Auto-login with mock user on mount (bypass authentication)
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    dispatch(setLoading(true));
    
    // Always authenticate with mock user - no actual authentication required
    setTimeout(() => {
      const mockUser = sampleUser;
      
      dispatch(setCredentials({
        user: mockUser,
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      }));
      
      dispatch(setLoading(false));
      setInitialized(true);
    }, 100); // Small delay to simulate loading
  };

  const login = async (email: string, password: string, rememberMe = false): Promise<boolean> => {
    dispatch(setLoading(true));
    
    // Mock successful login - always succeeds
    setTimeout(() => {
      const mockUser = email.includes('admin') ? sampleAdminUser : sampleUser;
      
      dispatch(setCredentials({
        user: mockUser,
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      }));
      
      toast({
        title: 'Login Successful',
        description: `Welcome back, ${mockUser.firstName}!`,
      });
      
      dispatch(setLoading(false));
    }, 500);
    
    return true;
  };

  const register = async (userData: any): Promise<boolean> => {
    dispatch(setLoading(true));
    
    // Mock successful registration - always succeeds
    setTimeout(() => {
      const mockUser = { ...sampleUser, ...userData };
      
      dispatch(setCredentials({
        user: mockUser,
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
      }));
      
      toast({
        title: 'Registration Successful',
        description: `Welcome to StreamWatch, ${mockUser.firstName}!`,
      });
      
      dispatch(setLoading(false));
    }, 500);
    
    return true;
  };

  const refreshAuth = async (): Promise<boolean> => {
    // Mock successful token refresh
    return true;
  };

  const logout = () => {
    // Don't actually log out - just show a message and stay authenticated
    toast({
      title: 'Logout',
      description: 'In demo mode, you remain logged in to explore all features.',
    });
  };

  const clearAuthData = () => {
    // Do nothing in demo mode - keep user authenticated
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

  // Show minimal loading in demo mode
  if (!initialized) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-background">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading StreamWatch...</p>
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