'use client';

import { createContext, useContext, useEffect, useReducer } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { user: action.payload, loading: false };
    case 'CLEAR_USER':
      return { user: null, loading: false };
    default:
      return state;
  }
}

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, { user: null, loading: true });

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => res.json())
      .then((data) => {
        if (data?.data) {
          dispatch({ type: 'SET_USER', payload: data.data });
        } else {
          dispatch({ type: 'CLEAR_USER' });
        }
      })
      .catch(() => dispatch({ type: 'CLEAR_USER' }));
  }, []);

  const router = useRouter();

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    dispatch({ type: 'CLEAR_USER' });
    router.replace('/login');
  }

  return (
    <AuthContext.Provider value={{ ...state, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
