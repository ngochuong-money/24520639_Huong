import { useEffect, useReducer } from 'react'
import { AppStateContext, AppDispatchContext } from './appContexts.js'
import { appReducer, initialState } from './appReducer.js'

export default function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  useEffect(() => {
    const root = document.documentElement
    const previousTheme = root.dataset.theme

    root.dataset.theme = state.theme

    return () => {
      if (previousTheme === undefined) {
        delete root.dataset.theme
      } else {
        root.dataset.theme = previousTheme
      }
    }
  }, [state.theme])

  return (
    <AppStateContext.Provider value={state}>
      <AppDispatchContext.Provider value={dispatch}>
        {children}
      </AppDispatchContext.Provider>
    </AppStateContext.Provider>
  )
}
