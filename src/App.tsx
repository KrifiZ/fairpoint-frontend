import { Routes, Route } from 'react-router'
import { QueryCache, QueryClient, QueryClientProvider, MutationCache } from '@tanstack/react-query'
import { ApiError } from './shared/utils/api/client'
import { meKey } from './features/auth/useMe'
import { Layout, RequireAuth } from './shared/components/layout/Layout'
import HomePage from './pages/HomePage'
import TodoPage from './pages/TodoPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyPage from './pages/VerifyPage'
import NewArgumentPage from './pages/NewArgumentPage'
import VerdictPage from './pages/VerdictPage'
import ProcessingPage from './pages/ProcessingPage'
import ArgumentsPage from './pages/ArgumentsPage'

// A 401 from any call means the session is gone: drop the user, RequireAuth sends them to /login.
const onError = (e: Error) => {
  if (e instanceof ApiError && e.status === 401) queryClient.setQueryData(meKey, null)
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: { retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2 },
  },
})

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/court" element={<TodoPage title="Public court" issue={12} />} />
          <Route path="/court/:no" element={<TodoPage title="Court case" issue={12} />} />
          <Route path="/court/:no/result" element={<TodoPage title="Court result" issue={12} />} />
          <Route path="/court/shared/:token" element={<TodoPage title="Shared case" issue={13} />} />
          <Route path="/pricing" element={<TodoPage title="Pricing" issue={14} />} />
          <Route path="/terms" element={<TodoPage title="Terms of Service" />} />

          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<TodoPage title="Forgot password" issue={9} />} />
          <Route path="/reset-password" element={<TodoPage title="Reset password" issue={9} />} />

          <Route element={<RequireAuth />}>
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/arguments" element={<ArgumentsPage />} />
            <Route path="/arguments/:id" element={<VerdictPage />} />
            <Route path="/arguments/:id/processing" element={<ProcessingPage />} />
            <Route path="/court/:no/owner" element={<TodoPage title="Your case" issue={13} />} />
            <Route path="/notifications" element={<TodoPage title="Notifications" issue={10} />} />
            <Route path="/settings" element={<TodoPage title="Settings" issue={9} />} />
          </Route>

          <Route element={<RequireAuth verified />}>
            <Route path="/new" element={<NewArgumentPage />} />
            <Route path="/arguments/:id/court" element={<TodoPage title="Take it to the court" issue={11} />} />
          </Route>

          <Route path="*" element={<TodoPage title="Page not found" />} />
        </Route>
      </Routes>
    </QueryClientProvider>
  )
}

export default App
