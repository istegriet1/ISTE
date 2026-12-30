import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { roleHasPermission } from '../lib/permissions.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [authError, setAuthError] = useState('');

  const clearAuthState = useCallback(() => {
    setSession(null);
    setUser(null);
    setAdminProfile(null);
  }, []);

  /**
   * Fetch admin profile directly from PostgreSQL (never trust user_metadata!).
   * Verifies `is_active === true`. If missing or deactivated, signs out immediately.
   */
  const loadAdminProfile = useCallback(
    async (authUser) => {
      if (!supabase || !authUser) {
        setAdminProfile(null);
        return { profile: null, error: null, reason: 'no_user' };
      }

      const { data, error } = await supabase
        .from('admin_profiles')
        .select('id, email, full_name, role, is_active, last_login_at, created_at')
        .eq('id', authUser.id)
        .maybeSingle();

      if (error) {
        const message =
          'Unable to verify administrator profile due to a server or permission error. Please try again.';
        setAuthError(message);
        await supabase.auth.signOut();
        clearAuthState();
        return { profile: null, error, reason: 'query_error', message };
      }

      if (!data) {
        const message = 'This account is not authorized as an ISTE GRIET administrator.';
        setAuthError(message);
        await supabase.auth.signOut();
        clearAuthState();
        return { profile: null, error: null, reason: 'not_found', message };
      }

      if (!data.is_active) {
        const message = 'Your administrator account has been deactivated. Contact a Super Admin.';
        setAuthError(message);
        await supabase.auth.signOut();
        clearAuthState();
        return { profile: null, error: null, reason: 'inactive', message };
      }

      setAuthError('');
      setAdminProfile(data);
      return { profile: data, error: null, reason: null };
    },
    [clearAuthState]
  );

  // Initialize session & subscribe to auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    const init = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();

        if (!isMounted) return;

        if (currentSession?.user) {
          setSession(currentSession);
          setUser(currentSession.user);
          await loadAdminProfile(currentSession.user);
        } else {
          clearAuthState();
        }
      } catch {
        if (isMounted) clearAuthState();
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    init();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!isMounted) return;

      if (event === 'SIGNED_OUT' || !nextSession?.user) {
        clearAuthState();
        return;
      }

      setSession(nextSession);
      setUser(nextSession.user);

      // Avoid blocking PASSWORD_RECOVERY flow before user sets a new password
      if (event !== 'PASSWORD_RECOVERY') {
        await loadAdminProfile(nextSession.user);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [clearAuthState, loadAdminProfile]);

  const signIn = useCallback(
    async (email, password) => {
      if (!isSupabaseConfigured || !supabase) {
        throw new Error('Supabase is not configured yet. Add your project keys to .env.local.');
      }

      setAuthError('');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        throw error;
      }

      const result = await loadAdminProfile(data.user);
      if (!result?.profile) {
        throw new Error(
          result?.message || 'Access denied. This account is not an active administrator.'
        );
      }

      // Record last login safely via RPC (non-fatal if RPC isn't migrated yet)
      try {
        await supabase.rpc('record_admin_login');
      } catch {
        // Ignore non-critical login timestamp failure
      }

      setSession(data.session);
      setUser(data.user);
      return result.profile;
    },
    [loadAdminProfile]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthError('');
    clearAuthState();
  }, [clearAuthState]);

  const requestPasswordReset = useCallback(async (email) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured yet. Add your project keys to .env.local.');
    }

    const redirectTo = `${window.location.origin}/admin/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase is not configured yet.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) {
      const result = await loadAdminProfile(user);
      return result?.profile || null;
    }
    return null;
  }, [loadAdminProfile, user]);

  const hasPermission = useCallback(
    (permission) => {
      if (!adminProfile?.is_active) return false;
      return roleHasPermission(adminProfile.role, permission);
    },
    [adminProfile]
  );

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!adminProfile?.is_active) return false;
      const list = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];
      return list.includes(adminProfile.role);
    },
    [adminProfile]
  );

  const value = {
    session,
    user,
    adminProfile,
    isAuthenticated: Boolean(user && adminProfile?.is_active),
    loading,
    authError,
    setAuthError,
    signIn,
    signOut,
    requestPasswordReset,
    updatePassword,
    refreshProfile,
    hasPermission,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
