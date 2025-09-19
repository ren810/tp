import { ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: ReactNode;
  adminRequired?: boolean;
}

export function ProtectedRoute({ children, adminRequired = false }: ProtectedRouteProps) {
  const { isLoading } = useAuth();

  // Show minimal loading only during initial app load
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // In demo mode, all routes are accessible without authentication
  // No checks for authentication or admin status needed
  return <>{children}</>;
}

interface PublicRouteProps {
  children: ReactNode;
}

export function PublicRoute({ children }: PublicRouteProps) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-background">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // In demo mode, public routes are always accessible
  // No need to redirect authenticated users
  return <>{children}</>;
}
