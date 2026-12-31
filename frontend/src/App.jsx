import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StallProvider } from './context/StallContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import OwnerLayout from './components/layout/OwnerLayout';
import WorkerLayout from './components/layout/WorkerLayout';
import LoginPage from './pages/LoginPage';
import AboutDeveloperPage from './pages/AboutDeveloperPage';
import OwnerDashboardPage from './pages/owner/OwnerDashboardPage';
import StallsPage from './pages/owner/StallsPage';
import WorkersPage from './pages/owner/WorkersPage';
import MenuManagementPage from './pages/owner/MenuManagementPage';
import PaymentsPage from './pages/owner/PaymentsPage';
import InventoryPage from './pages/owner/InventoryPage';
import ExpensesPage from './pages/owner/ExpensesPage';
import AnalyticsPage from './pages/owner/AnalyticsPage';
import WorkerHomePage from './pages/worker/WorkerHomePage';
import CustomerOrderPage from './pages/customer/CustomerOrderPage';
import OrderCheckoutPage from './pages/customer/OrderCheckoutPage';
import StallDisplayBoardPage from './pages/customer/StallDisplayBoardPage';

function App() {
  return (
    <AuthProvider>
      <StallProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/about" element={<AboutDeveloperPage />} />

            {/* Public Customer Ordering & Display Routes */}
            <Route
              path="/order/:stallSlug"
              element={<CustomerOrderPage mode="qr_mobile" />}
            />
            <Route
              path="/kiosk/:stallSlug"
              element={<CustomerOrderPage mode="touchscreen" />}
            />
            <Route
              path="/checkout/:orderNumber"
              element={<OrderCheckoutPage />}
            />
            <Route
              path="/display/:stallSlug"
              element={<StallDisplayBoardPage />}
            />

            {/* Owner Protected Routes */}
            <Route
              path="/owner"
              element={
                <ProtectedRoute allowedRoles={['owner']}>
                  <OwnerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<OwnerDashboardPage />} />
              <Route path="stalls" element={<StallsPage />} />
              <Route path="workers" element={<WorkersPage />} />
              <Route path="menu" element={<MenuManagementPage />} />
              <Route path="payments" element={<PaymentsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="expenses" element={<ExpensesPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="about" element={<AboutDeveloperPage embedded />} />
            </Route>

            {/* Worker Protected Routes */}
            <Route
              path="/worker"
              element={
                <ProtectedRoute allowedRoles={['worker']}>
                  <WorkerLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="home" replace />} />
              <Route path="home" element={<WorkerHomePage />} />
            </Route>

            {/* Default Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </StallProvider>
    </AuthProvider>
  );
}

export default App;