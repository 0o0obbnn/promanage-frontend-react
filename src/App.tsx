import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { router } from './routes'
import { Toaster } from 'sonner'
import { createAppQueryClient } from './lib/query-client'
import { ErrorBoundary } from './pages/error/ErrorBoundary'

const queryClient = createAppQueryClient()

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <Toaster dark closeButton richColors position="top-right" />
      </QueryClientProvider>
    </ErrorBoundary>
  )
}

export default App
