import { Routes, Route } from 'react-router-dom'
import { AuthProvider } from './lib/auth-context'
import AuthDialog from './components/AuthDialog'
import Navigation from './components/Navigation'
import LandingPage from './pages/LandingPage'
import ClientDashboard from './pages/ClientDashboard'
import FreelancerDashboard from './pages/FreelancerDashboard'
import FreelancerProfilePage from './pages/FreelancerProfilePage'
import CreateContractPage from './pages/CreateContractPage'
import ContractPage from './pages/ContractPage'
import PayoutDetailsPage from './pages/PayoutDetailsPage'
import AuthCallbackPage from './pages/AuthCallbackPage'
import ProtectedRoute from './components/ProtectedRoute'
import PostLoginRedirect from './components/PostLoginRedirect'

function App() {
  return (
    <AuthProvider>
      <PostLoginRedirect />
      <Navigation />
      <AuthDialog />
      <Routes>
        {/* Public */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/profile/:id" element={<FreelancerProfilePage />} />

        {/* Client-only */}
        <Route
          path="/dashboard/client"
          element={
            <ProtectedRoute requiredRole="client">
              <ClientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contracts/new"
          element={
            <ProtectedRoute requiredRole="client">
              <CreateContractPage />
            </ProtectedRoute>
          }
        />

        {/* Freelancer-only */}
        <Route
          path="/dashboard/freelancer"
          element={
            <ProtectedRoute requiredRole="freelancer">
              <FreelancerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payout-details"
          element={
            <ProtectedRoute requiredRole="freelancer">
              <PayoutDetailsPage />
            </ProtectedRoute>
          }
        />

        {/* Shared: both client and freelancer can view a contract they're a party to */}
        <Route
          path="/contracts/:id"
          element={
            <ProtectedRoute>
              <ContractPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AuthProvider>
  )
}

export default App
