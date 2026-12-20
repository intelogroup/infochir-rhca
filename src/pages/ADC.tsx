
import React, { useState, useEffect } from 'react';
import { lazyWithRetry } from '@/lib/lazy-with-retry';
import { MainLayout } from "@/components/layouts/MainLayout";
import { ErrorBoundary } from '@/components/error-boundary/ErrorBoundary';
import { useNavigate } from 'react-router-dom';
import { useIsMobile } from '@/hooks/use-mobile';
import { trackView } from '@/lib/analytics/track';
import { DocumentType } from '@/lib/analytics/download/statistics/types';
import { createLogger } from '@/lib/error-logger';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from '@/components/ui/breadcrumb';
import { Home, BookOpen } from 'lucide-react';
import { ADCHeader } from '@/components/adc/ADCHeader';
import { MembershipBanner } from "@/components/shared/MembershipBanner";
import { ADCAddendum } from '@/components/adc/ADCAddendum';
import { ADCMission } from '@/components/adc/ADCMission';
import { ADCSubmission } from '@/components/adc/ADCSubmission';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

// The atlas chapter machinery is the heavy part of this page — split it out
// of the initial bundle; the page shell (header, mission, submission) stays.
const ChaptersGrid = lazyWithRetry(() => import('@/components/atlas/ChaptersGrid'));
const AtlasTableOfContents = lazyWithRetry(() => import('@/components/atlas/AtlasTableOfContents'));
import { SEO, collectionPageSchema } from "@/components/seo/SEO";

const logger = createLogger('ADCPage');

const ADC = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [pageLoaded, setPageLoaded] = useState(false);
  const [tableOfContentsOpen, setTableOfContentsOpen] = useState(false);

  useEffect(() => {
    const trackPageView = async () => {
      try {
        await trackView('adc-page', DocumentType.ADC);
        logger.log('Tracked ADC page view');
      } catch (error) {
        logger.error('Failed to track ADC page view:', error);
      }
    };

    trackPageView();
    setPageLoaded(true);
  }, []);

  return (
    <MainLayout>
      <SEO
        title="Atlas de Diagnostic Chirurgical en Haïti (ADCH) | Info CHIR"
        description="Atlas de diagnostic chirurgical en Haïti (ADCH) : cas cliniques illustrés et chapitres de référence pour les professionnels de santé."
        path="/adc"
      jsonLd={collectionPageSchema("Atlas de Diagnostic Chirurgical en Haïti (ADCH)", "Chapitres et cas cliniques illustrés de l'Atlas de Diagnostic Chirurgical en Haïti (ADCH).", "/adc")}
      />
      <div className="min-h-screen bg-background pt-[15px]">
        <MembershipBanner />
        <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 lg:py-8">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">
                    <Home className="h-4 w-4" />
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Atlas</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="flex items-center gap-2">
              <Dialog open={tableOfContentsOpen} onOpenChange={setTableOfContentsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    Table des matières
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Table des matières - Atlas ADCH
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mt-4">
                    <React.Suspense fallback={<LoadingSpinner size="md" />}>
                      <AtlasTableOfContents />
                    </React.Suspense>
                  </div>
                </DialogContent>
              </Dialog>

            </div>
          </div>

          <ADCHeader />

          <section id="adc-content" className="mt-12">
            <ErrorBoundary name="AtlasChaptersGrid">
              <React.Suspense fallback={<LoadingSpinner size="lg" />}>
                <ChaptersGrid />
              </React.Suspense>
            </ErrorBoundary>
          </section>

          <ADCAddendum />
          <ADCMission />
          <ADCSubmission />
        </div>
      </div>
    </MainLayout>
  );
};

export default ADC;
