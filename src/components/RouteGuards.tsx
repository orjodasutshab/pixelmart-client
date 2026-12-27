import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';
import { LoadingPage } from './StateViews';

export function RequireAuth({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: UserRole[];
}) {
  const { user, authLoading } = useApp();
  const location = useLocation();

  // Hold render while restoring HttpOnly session so reloading a private route never flashes /login.
  if (authLoading) {
    return <LoadingPage label="Verifying your session..." />;
  }

  if (!user) {
    const intended = `${location.pathname}${location.search}`;
    return <Navigate to="/login" replace state={{ from: intended }} />;
  }

  if (user.status === 'blocked') {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          error: 'Your account has been suspended by an administrator. Contact support for assistance.',
        }}
      />
    );
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
}
