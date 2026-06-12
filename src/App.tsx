import { RouterProvider } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { router } from './routes'
import { Toaster } from 'sonner'
import { createAppQueryClient } from './lib/query-client'

const queryClient = createAppQueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster dark closeButton richColors position="top-right" />
    </QueryClientProvider>
  )
}

export default App
