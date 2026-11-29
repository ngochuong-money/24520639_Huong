import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { AuthContext } from './authContext.js'
import { firebaseConfigured, getFirebaseAuth } from '../lib/firebase.js'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(firebaseConfigured)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(
    firebaseConfigured ? '' : 'Configure Firebase in .env.local to sign in.',
  )

  const operationRef = useRef(false)

  useEffect(() => {
    if (!firebaseConfigured) return

    const lifetime = new AbortController()
    let unsubscribe
    // Initialize the external session asynchronously; cleanup can cancel setup.
    void Promise.resolve().then(() => {
      if (lifetime.signal.aborted) return
      try {
        unsubscribe = onAuthStateChanged(
          getFirebaseAuth(),
          (nextUser) => {
            if (lifetime.signal.aborted) return
            setUser(nextUser)
            setLoading(false)
          },
          () => {
            if (lifetime.signal.aborted) return
            setError('Unable to read your authentication session.')
            setLoading(false)
          },
        )
      } catch {
        setError('Unable to initialize Firebase Authentication.')
        setLoading(false)
      }
    })

    return () => {
      lifetime.abort()
      unsubscribe?.()
    }
  }, [])

  const login = useCallback(async () => {
    if (operationRef.current || !firebaseConfigured) return

    operationRef.current = true
    setPending(true)
    setError('')

    try {
      await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider())
    } catch (error) {
      setError(
        error.code === 'auth/popup-closed-by-user'
          ? 'Sign-in was cancelled.'
          : 'Sign-in failed. Check Firebase configuration and popup permissions.',
      )
    } finally {
      operationRef.current = false
      setPending(false)
    }
  }, [])

  const logout = useCallback(async () => {
    if (operationRef.current) return

    operationRef.current = true
    setPending(true)
    setError('')

    try {
      await signOut(getFirebaseAuth())
    } catch {
      setError('Unable to sign out. Please try again.')
    } finally {
      operationRef.current = false
      setPending(false)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      pending,
      error,
      configured: firebaseConfigured,
      login,
      logout,
    }),
    [user, loading, pending, error, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
