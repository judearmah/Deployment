import axios from 'axios'

const TOKEN_KEY = 'susu_auth_token'
const USER_KEY = 'susu_auth_user'

export function getStoredAuth() {
  const token = localStorage.getItem(TOKEN_KEY)
  const rawUser = localStorage.getItem(USER_KEY)
  if (!token || !rawUser) return null
  try {
    return { token, user: JSON.parse(rawUser) }
  } catch {
    return null
  }
}

export function setStoredAuth({ token, user }) {
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearStoredAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

// One axios instance for the whole app. Every request is relative to this baseURL,
// so pages only write api.get('/groups'), api.post('/members', ...), and so on.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000',
  timeout: 8000,
})

// Attach the saved JWT token to every outgoing Axios request when logged in.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Turns any axios error into one short sentence a person can read.
export function getErrorMessage(error) {
  if (error.response) {
    return error.response.data?.error ?? `The server answered with status ${error.response.status}.`
  }
  if (error.code === 'ECONNABORTED') {
    return 'The server took too long to answer. Please try again.'
  }
  if (error.request) {
    return 'Could not reach the server. Is susu-circle-api running? (npm run dev in susu-circle-api)'
  }
  return error.message
}

export default api
