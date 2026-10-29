import { Routes, Route } from 'react-router'
import { QueryClientProvider, QueryClient } from '@tanstack/react-query'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Routes>
        <Route path="/" element={<h1 className="text-2xl font-bold">fairpoint</h1>} />
      </Routes>
    </QueryClientProvider>
  )
}

export default App
