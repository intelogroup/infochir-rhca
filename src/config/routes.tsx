
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import Home from '@/pages/Home';
import About from '@/pages/About';
import RHCA from '@/pages/RHCA';
import IGM from '@/pages/IGM';
import ADC from '@/pages/ADC';
import IndexMedicus from '@/pages/IndexMedicus';
import Annuaire from '@/pages/Annuaire';
import Directives from '@/pages/Directives';
import EditorialCommittee from '@/pages/EditorialCommittee';
import Submission from '@/pages/Submission';
import Donate from '@/pages/Donate';
import Adhesion from '@/pages/Adhesion';
import Privacy from '@/pages/Privacy';
import Terms from '@/pages/Terms';
import Opportunities from '@/pages/Opportunities';
import NotFound from '@/pages/NotFound';
import TriggerUploads from '@/pages/TriggerUploads';
import ArticleDetail from '@/pages/articles/ArticleDetail';
import RhcaArticleDetail from '@/pages/rhca/RhcaArticleDetail';
import NewsletterUnsubscribe from '@/pages/NewsletterUnsubscribe';

// Admin components
import { AdminRouteWrapper } from '@/components/routing/AdminRouteWrapper';
import AdminUsers from '@/pages/admin/Users';
import AdminSettings from '@/pages/admin/Settings';
import AdminAnalytics from '@/pages/admin/Analytics';
import IndexMedicusAdmin from '@/pages/admin/IndexMedicusAdmin';
import AdminEmailSettings from '@/pages/admin/EmailSettings';
import AdminLogin from '@/pages/admin/Login';
import ArticleCreate from '@/pages/admin/ArticleCreate';
import ArticleList from '@/pages/admin/ArticleList';
import ArticleEdit from '@/pages/admin/ArticleEdit';
import ArticlePublish from '@/pages/admin/ArticlePublish';
import FileManagement from '@/pages/admin/FileManagement';
import Overview from '@/pages/admin/Overview';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes wrapped in MainLayout */}
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="rhca" element={<RHCA />} />
        <Route path="igm" element={<IGM />} />
        <Route path="adc" element={<ADC />} />
        {/* Natural-name aliases for the Atlas page — /atlas is the word
            everyone uses, /adch is the acronym on the documents. */}
        <Route path="atlas" element={<ADC />} />
        <Route path="adch" element={<ADC />} />
        <Route path="index-medicus" element={<IndexMedicus />} />
        <Route path="annuaire" element={<Annuaire />} />
        <Route path="directives" element={<Directives />} />
        {/* Aliases for the per-publication directives URLs that sidebars
            linked to for years — they must never land on the 404 page. */}
        <Route path="rhca/directives" element={<Directives />} />
        <Route path="igm/directives" element={<Directives />} />
        <Route path="atlas/directives" element={<Directives />} />
        <Route path="editorial-committee" element={<EditorialCommittee />} />
        <Route path="submission" element={<Submission />} />
        <Route path="donate" element={<Donate />} />
        <Route path="adhesion" element={<Adhesion />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="opportunities" element={<Opportunities />} />
        <Route path="trigger-uploads" element={<TriggerUploads />} />
        <Route path="articles/:id" element={<ArticleDetail />} />
        {/* Shareable deep links for each publication type */}
        <Route path="rhca/articles/:id" element={<RhcaArticleDetail />} />
        <Route path="rhca/volumes/:id" element={<RhcaArticleDetail />} />
        <Route path="igm/issues/:id" element={<ArticleDetail />} />
        <Route path="adc/chapters/:id" element={<ArticleDetail />} />
        <Route path="atlas/chapters/:id" element={<ArticleDetail />} />
        <Route path="index-medicus/articles/:id" element={<ArticleDetail />} />
        <Route path="newsletter/unsubscribe" element={<NewsletterUnsubscribe />} />
      </Route>

      {/* Admin Login Route (no sidebar) */}
      <Route path="/admin/login" element={<AdminLogin />} />

      {/* Admin Routes with AdminLayout (includes sidebar) */}
      <Route path="/admin/*" element={
        <AdminRouteWrapper component={AdminLayout}>
          <AdminLayout />
        </AdminRouteWrapper>
      }>
        <Route index element={<Overview />} />
        <Route path="dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="content" element={<Navigate to="/admin/articles" replace />} />
        <Route path="articles" element={<ArticleList />} />
        <Route path="articles/new" element={<ArticleCreate />} />
        <Route path="articles/publish" element={<ArticlePublish />} />
        <Route path="articles/edit/:id" element={<ArticleEdit />} />
        <Route path="files" element={<FileManagement />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="index-medicus" element={<IndexMedicusAdmin />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="email-settings" element={<AdminEmailSettings />} />
        {/* Debug folded into Santé du site as a collapsed diagnostics section */}
        <Route path="debug" element={<Navigate to="/admin/analytics" replace />} />
      </Route>

      {/* Catch all route */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
