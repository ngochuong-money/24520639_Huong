export const initialState = {
  theme: 'dark',
}

export function appReducer(state, action) {
  switch (action.type) {
    case 'theme/toggled':
      return {
        ...state,
        theme: state.theme === 'dark' ? 'light' : 'dark',
      }

    default:
      return state
  }
}
