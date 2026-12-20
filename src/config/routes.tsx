import React, { Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/components/layouts/MainLayout';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { AdminRouteWrapper } from '@/components/routing/AdminRouteWrapper';
import { lazyWithRetry } from '@/lib/lazy-with-retry';

// Eager: the public initial path — the routes a first-time visitor lands on.
// Privacy/Terms/Directives stay eager too: they are tiny, and the Dec 2026
// dead-link regression guards pin their exact route elements.
import Home from '@/pages/Home';
import RHCA from '@/pages/RHCA';
import IGM from '@/pages/IGM';
import ADC from '@/pages/ADC';
import Adhesion from '@/pages/Adhesion';
import Privacy from '@/pages/Privacy';
import Terms from '@/pages/Terms';
import Directives from '@/pages/Directives';
import NotFound from '@/pages/NotFound';
import ArticleDetail from '@/pages/articles/ArticleDetail';
import RhcaArticleDetail from '@/pages/rhca/RhcaArticleDetail';

// Lazy: secondary public pages, split out of the initial bundle.
const About = lazyWithRetry(() => import('@/pages/About'));
const IndexMedicus = lazyWithRetry(() => import('@/pages/IndexMedicus'));
const Annuaire = lazyWithRetry(() => import('@/pages/Annuaire'));
const EditorialCommittee = lazyWithRetry(() => import('@/pages/EditorialCommittee'));
const Submission = lazyWithRetry(() => import('@/pages/Submission'));
const Donate = lazyWithRetry(() => import('@/pages/Donate'));
const Opportunities = lazyWithRetry(() => import('@/pages/Opportunities'));
const TriggerUploads = lazyWithRetry(() => import('@/pages/TriggerUploads'));
const NewsletterUnsubscribe = lazyWithRetry(() => import('@/pages/NewsletterUnsubscribe'));

// Lazy: the whole admin section — public visitors never load it.
const AdminLayout = lazyWithRetry(() =>
  import('@/components/layouts/AdminLayout').then((m) => ({ default: m.AdminLayout }))
);
const AdminLogin = lazyWithRetry(() => import('@/pages/admin/Login'));
const Overview = lazyWithRetry(() => import('@/pages/admin/Overview'));
const ArticleList = lazyWithRetry(() => import('@/pages/admin/ArticleList'));
const ArticleCreate = lazyWithRetry(() => import('@/pages/admin/ArticleCreate'));
const ArticleEdit = lazyWithRetry(() => import('@/pages/admin/ArticleEdit'));
const ArticlePublish = lazyWithRetry(() => import('@/pages/admin/ArticlePublish'));
const FileManagement = lazyWithRetry(() => import('@/pages/admin/FileManagement'));
const AdminUsers = lazyWithRetry(() => import('@/pages/admin/Users'));
const AdminAnalytics = lazyWithRetry(() => import('@/pages/admin/Analytics'));
const IndexMedicusAdmin = lazyWithRetry(() => import('@/pages/admin/IndexMedicusAdmin'));
const AdminSettings = lazyWithRetry(() => import('@/pages/admin/Settings'));
const AdminEmailSettings = lazyWithRetry(() => import('@/pages/admin/EmailSettings'));

const RouteFallback = () => (
  <div className="flex min-h-[40vh] items-center justify-center">
    <LoadingSpinner size="lg" />
  </div>
);

// Wrap a lazy route element in its own Suspense boundary.
const L = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<RouteFallback />}>{children}</Suspense>
);

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes wrapped in MainLayout */}
      <Route path="/" element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<L><About /></L>} />
        <Route path="rhca" element={<RHCA />} />
        <Route path="igm" element={<IGM />} />
        <Route path="adc" element={<ADC />} />
        {/* Natural-name aliases for the Atlas page — /atlas is the word
            everyone uses, /adch is the acronym on the documents. */}
        <Route path="atlas" element={<ADC />} />
        <Route path="adch" element={<ADC />} />
        <Route path="index-medicus" element={<L><IndexMedicus /></L>} />
        <Route path="annuaire" element={<L><Annuaire /></L>} />
        <Route path="directives" element={<Directives />} />
        {/* Aliases for the per-publication directives URLs that sidebars
            linked to for years — they must never land on the 404 page. */}
        <Route path="rhca/directives" element={<Directives />} />
        <Route path="igm/directives" element={<Directives />} />
        <Route path="atlas/directives" element={<Directives />} />
        <Route path="editorial-committee" element={<L><EditorialCommittee /></L>} />
        <Route path="submission" element={<L><Submission /></L>} />
        <Route path="donate" element={<L><Donate /></L>} />
        <Route path="adhesion" element={<Adhesion />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="opportunities" element={<L><Opportunities /></L>} />
        <Route path="trigger-uploads" element={<L><TriggerUploads /></L>} />
        <Route path="articles/:id" element={<ArticleDetail />} />
        {/* Shareable deep links for each publication type */}
        <Route path="rhca/articles/:id" element={<RhcaArticleDetail />} />
        <Route path="rhca/volumes/:id" element={<RhcaArticleDetail />} />
        <Route path="igm/issues/:id" element={<ArticleDetail />} />
        <Route path="adc/chapters/:id" element={<ArticleDetail />} />
        <Route path="atlas/chapters/:id" element={<ArticleDetail />} />
        <Route path="index-medicus/articles/:id" element={<ArticleDetail />} />
        <Route path="newsletter/unsubscribe" element={<L><NewsletterUnsubscribe /></L>} />
      </Route>

      {/* Admin Login Route (no sidebar) */}
      <Route path="/admin/login" element={<L><AdminLogin /></L>} />

      {/* Admin Routes with AdminLayout (includes sidebar).
          AdminRouteWrapper already provides a Suspense boundary inside. */}
      <Route path="/admin/*" element={
        <AdminRouteWrapper component={AdminLayout as React.ComponentType}>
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
