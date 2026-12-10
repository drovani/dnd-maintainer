import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Menu, RefreshCw } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { useTheme } from '@/components/ThemeProvider';
import { Skeleton } from './ui/skeleton';
import { Button } from './ui/button';
import { useCampaigns } from '@/hooks/useCampaigns';
import { isThemeId } from '@/lib/theme';
import { useIsCharacterJsonView } from '@/lib/character-json';

export function Layout() {
  const { campaignSlug } = useParams<{ campaignSlug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  // On mobile, isCollapsed=false means the nav drawer is open and overlays the page. Start
  // collapsed (closed) at mobile widths so the builder isn't covered on load (#243.2); desktop
  // keeps the sidebar expanded. The resize handler below re-expands when crossing to desktop.
  const [isCollapsed, setIsCollapsed] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  const [pageTitle, setPageTitleState] = useState<string>('');

  // Stable setter — pages call this via outlet context inside useEffect
  const setPageTitle = useCallback((title: string) => setPageTitleState(title), []);

  const { t } = useTranslation('common');
  const { data: campaigns = [], isLoading, isError, error, refetch } = useCampaigns();
  const { setCampaignThemeOverride } = useTheme();
  const isCharacterJsonView = useIsCharacterJsonView();

  // Find the current campaign by current or previous slug
  const currentCampaign = campaigns?.find(
    (c) => c.slug === campaignSlug || c.previous_slugs?.includes(campaignSlug ?? '')
  );

  // Redirect from previous slug to canonical slug, preserving the path suffix
  useEffect(() => {
    if (currentCampaign && campaignSlug && currentCampaign.slug !== campaignSlug) {
      const canonicalPath = location.pathname.replace(`/campaign/${campaignSlug}`, `/campaign/${currentCampaign.slug}`);
      navigate(canonicalPath, { replace: true });
    }
  }, [currentCampaign, campaignSlug, navigate, location.pathname]);

  // Find the current campaign's theme from the already-loaded campaigns list
  const currentCampaignTheme = currentCampaign?.theme;

  useEffect(() => {
    if (currentCampaignTheme && isThemeId(currentCampaignTheme)) {
      setCampaignThemeOverride(currentCampaignTheme);
    } else {
      setCampaignThemeOverride(null);
    }
    return () => setCampaignThemeOverride(null);
  }, [currentCampaignTheme, setCampaignThemeOverride]);

  const handleSelectCampaign = (slug: string) => {
    navigate(`/campaign/${slug}`);
  };

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsCollapsed(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Hidden character .json debug view (#321): once the campaign is loaded and found, render only
  // the page, without sidebar or header, so select-all copies just the JSON. Loading and
  // campaign errors still show in the normal layout below.
  if (isCharacterJsonView && currentCampaign) {
    return (
      <Outlet
        context={
          {
            campaignSlug,
            campaignId: currentCampaign.id,
            setPageTitle,
          } as import('@/hooks/useCampaignContext').CampaignContext
        }
      />
    );
  }

  return (
    <div className="flex h-screen bg-background text-foreground">
      <Sidebar
        campaigns={campaigns}
        selectedCampaignSlug={campaignSlug}
        onSelectCampaign={handleSelectCampaign}
        isCollapsed={isCollapsed}
        onToggleCollapse={setIsCollapsed}
      />

      <main className="flex-1 overflow-auto flex flex-col">
        {/* Mobile-only top bar: hamburger + page title */}
        <header className="md:hidden sticky top-0 z-30 flex items-center gap-2 h-14 px-3 bg-background/95 backdrop-blur border-b border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(false)}
            className="p-2 shrink-0"
            aria-label={t('nav.openMenu')}
          >
            <Menu className="size-6" />
          </Button>
          <h1 className="text-xl font-bold text-primary truncate min-w-0">{pageTitle}</h1>
        </header>

        <div className="w-full flex-1">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="space-y-3 w-64">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <p className="text-muted-foreground text-sm">{t('campaign.loading')}</p>
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center h-full">
              <div className="max-w-md mx-auto p-6 rounded-lg border bg-card text-center space-y-4">
                <AlertTriangle className="size-12 text-destructive mx-auto" />
                <h2 className="text-xl font-bold text-foreground">{t('errors.loadingCampaigns')}</h2>
                <p className="text-muted-foreground text-sm">{t('errors.loadingCampaignsDescription')}</p>
                <ul className="text-left text-foreground text-sm space-y-2 list-disc list-inside">
                  <li>{t('errors.supabaseRunning')}</li>
                  <li>{t('errors.envVars')}</li>
                  <li>{t('errors.networkConnection')}</li>
                  <li>{t('errors.supabaseStatus')}</li>
                </ul>
                {error && (
                  <p className="text-xs text-muted-foreground break-all">
                    {t('errors.errorPrefix', { message: error.message })}
                  </p>
                )}
                <Button onClick={() => refetch()}>
                  <RefreshCw className="size-4" />
                  {t('buttons.tryAgain')}
                </Button>
              </div>
            </div>
          ) : campaignSlug && !currentCampaign ? (
            <div className="flex items-center justify-center h-full">
              <div className="max-w-md mx-auto p-6 rounded-lg border bg-card text-center space-y-4">
                <AlertTriangle className="size-12 text-destructive mx-auto" />
                <h2 className="text-xl font-bold text-foreground">{t('campaign.notFound')}</h2>
                <p className="text-muted-foreground text-sm">{t('campaign.notFoundDescription')}</p>
                <Button onClick={() => navigate('/')}>{t('campaign.backToCampaigns')}</Button>
              </div>
            </div>
          ) : (
            <Outlet
              context={
                {
                  campaignSlug,
                  campaignId: currentCampaign?.id,
                  setPageTitle,
                } as import('@/hooks/useCampaignContext').CampaignContext
              }
            />
          )}
        </div>
      </main>
    </div>
  );
}
