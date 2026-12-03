import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { ErrorScreen } from './components/ErrorScreen'
import { AuthProvider } from './features/auth/AuthProvider'
import { UpdateBanner } from './features/pwa/UpdateBanner'
import { AppRoutes } from './routes/AppRoutes'

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
})

export default function App() {
  return (
    <ErrorScreen>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <UpdateBanner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorScreen>
  )
}
