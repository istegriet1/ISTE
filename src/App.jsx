import { Routes, Route } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import ProtectedAdminRoute from './components/auth/ProtectedAdminRoute.jsx';
import { PERMISSIONS } from './lib/permissions.js';

import HomePage from './pages/public/HomePage.jsx';
import AboutPage from './pages/public/AboutPage.jsx';
import EventsPage from './pages/public/EventsPage.jsx';
import EventDetailsPage from './pages/public/EventDetailsPage.jsx';
import TeamPage from './pages/public/TeamPage.jsx';
import GalleryPage from './pages/public/GalleryPage.jsx';
import AchievementsPage from './pages/public/AchievementsPage.jsx';
import ContactPage from './pages/public/ContactPage.jsx';
import MembershipPage from './pages/public/MembershipPage.jsx';
import CertificatesPage from './pages/public/CertificatesPage.jsx';
import PlaceholderPage from './pages/public/PlaceholderPage.jsx';

import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminResetPasswordPage from './pages/admin/AdminResetPasswordPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import EventsManagementPage from './pages/admin/EventsManagementPage.jsx';
import TeamManagementPage from './pages/admin/TeamManagementPage.jsx';
import GalleryManagementPage from './pages/admin/GalleryManagementPage.jsx';
import AnnouncementsManagementPage from './pages/admin/AnnouncementsManagementPage.jsx';
import AchievementsManagementPage from './pages/admin/AchievementsManagementPage.jsx';
import AdminsManagementPage from './pages/admin/AdminsManagementPage.jsx';
import RegistrationsManagementPage from './pages/admin/RegistrationsManagementPage.jsx';
import MembershipsManagementPage from './pages/admin/MembershipsManagementPage.jsx';
import ContactMessagesPage from './pages/admin/ContactMessagesPage.jsx';
import AttendanceManagementPage from './pages/admin/AttendanceManagementPage.jsx';
import CertificatesManagementPage from './pages/admin/CertificatesManagementPage.jsx';
import AuditLogsPage from './pages/admin/AuditLogsPage.jsx';
import SettingsManagementPage from './pages/admin/SettingsManagementPage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public Website Routes (Dark futuristic theme) */}
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId" element={<EventDetailsPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route
          path="/announcements"
          element={
            <PlaceholderPage
              title="Announcements"
              description="Official notices, deadlines, and updates published by chapter administrators will load here from Supabase."
            />
          }
        />
        <Route path="/certificates" element={<CertificatesPage />} />
        <Route path="/membership" element={<MembershipPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/privacy-policy"
          element={
            <PlaceholderPage
              title="Privacy Policy"
              description="How ISTE GRIET Chapter collects, stores, and protects registration, membership, and contact information."
            />
          }
        />
        <Route
          path="*"
          element={
            <PlaceholderPage
              title="Page Not Found"
              description="The page you are looking for does not exist or has been moved."
              phase="404"
            />
          }
        />
      </Route>

      {/* Admin Authentication (No public signup!) */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin/reset-password" element={<AdminResetPasswordPage />} />

      {/* Protected Admin CMS Routes (Light minimal theme + navy sidebar) */}
      <Route
        path="/admin"
        element={
          <ProtectedAdminRoute>
            <AdminLayout />
          </ProtectedAdminRoute>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route
          path="events"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.EVENTS}>
              <EventsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="registrations"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.REGISTRATIONS}>
              <RegistrationsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="attendance"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.ATTENDANCE}>
              <AttendanceManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="certificates"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.CERTIFICATES}>
              <CertificatesManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="team"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.TEAM}>
              <TeamManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="gallery"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.GALLERY}>
              <GalleryManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="announcements"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.ANNOUNCEMENTS}>
              <AnnouncementsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="achievements"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.ACHIEVEMENTS}>
              <AchievementsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="memberships"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.MEMBERSHIPS}>
              <MembershipsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="messages"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.MESSAGES}>
              <ContactMessagesPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="admins"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.ADMINS}>
              <AdminsManagementPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="audit-logs"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.AUDIT_LOGS}>
              <AuditLogsPage />
            </ProtectedAdminRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedAdminRoute requiredPermission={PERMISSIONS.SETTINGS}>
              <SettingsManagementPage />
            </ProtectedAdminRoute>
          }
        />
      </Route>
    </Routes>
  );
}
