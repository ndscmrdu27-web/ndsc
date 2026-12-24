import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { MemberLayout } from '../layouts/MemberLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';

import { HomePage } from '../pages/Home/HomePage';
import { AboutPage } from '../pages/About/AboutPage';
import { EventsPage } from '../pages/Events/EventsPage';
import { WorkshopsPage } from '../pages/Workshops/WorkshopsPage';
import { AlbumPage } from '../pages/Album/AlbumPage';
import { AlbumEventPage } from '../pages/Album/AlbumEventPage';
import { TeamPage } from '../pages/Team/TeamPage';
import { MemberPublicPortfolioPage } from '../pages/Team/MemberPublicPortfolioPage';
import { ContactPage } from '../pages/Contact/ContactPage';
import { NotFoundPage } from '../pages/NotFound/NotFoundPage';

import { LoginPage } from '../pages/Auth/LoginPage';
import { RegisterPage } from '../pages/Auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/Auth/ForgotPasswordPage';
import { ResetPasswordPage } from '../pages/Auth/ResetPasswordPage';
import { AdminLoginPage } from '../pages/Auth/AdminLoginPage';

import {
  MemberAchievementsPage,
  MemberAnnouncementsPage,
  MemberCertificatesPage,
  MemberDashboardPage,
  MemberEventsPage,
  MemberProfilePage,
  MemberProjectsPage,
  MemberRegistrationsPage,
  MemberSkillsPage,
  MemberTeamProfilePage,
  MemberWorkshopsPage,
} from '../pages/Member/MemberPages';
import { EditProfilePage } from '../pages/Member/EditProfilePage';

import {
  AdminAlbumPage,
  AdminContactPage,
  AdminContentPage,
  AdminEventsPage,
  AdminFacultyPage,
  AdminMembersPage,
  AdminOverviewPage,
  AdminRegistrationsPage,
  AdminReportsPage,
  AdminRolesPage,
  AdminSettingsPage,
  AdminTeamPage,
  AdminWorkshopsPage,
} from '../pages/Admin/AdminPages';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Website */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/workshops" element={<WorkshopsPage />} />
          <Route path="/album" element={<AlbumPage />} />
          <Route path="/album/:eventSlug" element={<AlbumEventPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/team/:memberId" element={<MemberPublicPortfolioPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Authentication Routes (Standalone NDSC Blue-Gradient Shell) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Member Portal (Protected) */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['member', 'admin']}
              redirectTo="/login"
            />
          }
        >
          <Route path="/member" element={<MemberLayout />}>
            <Route index element={<Navigate to="/member/dashboard" replace />} />
            <Route path="dashboard" element={<MemberDashboardPage />} />
            <Route path="profile" element={<MemberProfilePage />} />
            <Route path="profile/edit" element={<EditProfilePage />} />
            <Route path="team-profile" element={<MemberTeamProfilePage />} />
            <Route path="achievements" element={<MemberAchievementsPage />} />
            <Route path="projects" element={<MemberProjectsPage />} />
            <Route path="skills" element={<MemberSkillsPage />} />
            <Route path="events" element={<MemberEventsPage />} />
            <Route path="workshops" element={<MemberWorkshopsPage />} />
            <Route path="registrations" element={<MemberRegistrationsPage />} />
            <Route path="certificates" element={<MemberCertificatesPage />} />
            <Route path="announcements" element={<MemberAnnouncementsPage />} />
          </Route>
        </Route>

        {/* Nova Admin Portal (Protected & Role-Restricted) */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['admin']}
              redirectTo="/admin/login"
            />
          }
        >
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminOverviewPage />} />
            <Route path="members" element={<AdminMembersPage />} />
            <Route path="team" element={<AdminTeamPage />} />
            <Route path="faculty" element={<AdminFacultyPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="workshops" element={<AdminWorkshopsPage />} />
            <Route path="album" element={<AdminAlbumPage />} />
            <Route path="content" element={<AdminContentPage />} />
            <Route path="registrations" element={<AdminRegistrationsPage />} />
            <Route path="contact" element={<AdminContactPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="roles" element={<AdminRolesPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
