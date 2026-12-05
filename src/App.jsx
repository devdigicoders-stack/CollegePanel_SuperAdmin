import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SocketProvider } from './context/SocketContext';
import Layout from './components/Layout';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './pages/Login';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const CreateCollege = lazy(() => import('./pages/CreateCollege'));
const EditCollege = lazy(() => import('./pages/EditCollege'));
const AllColleges = lazy(() => import('./pages/AllColleges'));
const CollegeDetails = lazy(() => import('./pages/CollegeDetails'));
const Profile = lazy(() => import('./pages/Profile'));
const Reports = lazy(() => import('./pages/Reports'));
const AllAdmins = lazy(() => import('./pages/AllAdmins'));
const MasterAcademics = lazy(() => import('./pages/MasterAcademics'));
const UpgradeRequests = lazy(() => import('./pages/UpgradeRequests'));
const Enquiries = lazy(() => import('./pages/Enquiries'));

const PageLoader = () => (
  <div className="flex items-center justify-center h-64">
    <div className="w-7 h-7 border-3 border-[#008744] border-t-transparent rounded-full animate-spin" />
  </div>
);

function App() {
  return (
    <Router>
      <Toaster position="top-right" />
      <Routes>
        {/* Login - outside SocketProvider and Layout */}
        <Route path="/login" element={<Login />} />

        {/* Protected Routes - inside SocketProvider and Layout */}
        <Route path="/*" element={
          <PrivateRoute>
            <SocketProvider>
              <Layout>
                <ErrorBoundary>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/enquiries" element={<Enquiries />} />
                      <Route path="/create-college" element={<CreateCollege />} />
                      <Route path="/edit-college/:id" element={<EditCollege />} />
                      <Route path="/all-colleges" element={<AllColleges />} />
                      <Route path="/college-details/:id" element={<CollegeDetails />} />
                      <Route path="/upgrade-requests" element={<UpgradeRequests />} />
                      <Route path="/profile" element={<Profile />} />
                      <Route path="/reports" element={<Reports />} />
                      <Route path="/all-admins" element={<AllAdmins />} />
                      <Route path="/master-academics" element={<MasterAcademics />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              </Layout>
            </SocketProvider>
          </PrivateRoute>
        } />
      </Routes>
    </Router>
  );
}

export default App;
