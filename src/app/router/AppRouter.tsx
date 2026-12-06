import { Route, Routes } from 'react-router-dom';
import { AdminPage } from '@/pages/admin';
import { BannersPage } from '@/pages/banners';
import { ErrorPage } from '@/pages/error';
import { ExercisePage } from '@/pages/exercise';
import { ExercisesPage } from '@/pages/exercises';
import { HomePage } from '@/pages/home';
import { LegalPage } from '@/pages/legal';
import { LoadingPage } from '@/pages/loading';
import { LoginPage } from '@/pages/login';
import { MaintenancePage } from '@/pages/maintenance';
import { OnboardingPage } from '@/pages/onboarding';
import { ProfilePage } from '@/pages/profile';
import { ProgressPage } from '@/pages/progress';
import { RatePage } from '@/pages/rate';
import { RegisterPage } from '@/pages/register';
import { VenuePage } from '@/pages/venue';
import { VenuesPage } from '@/pages/venues';
import { WelcomePage } from '@/pages/welcome';
import { WorkoutPage } from '@/pages/workout';
import { BareLayout } from '@/widgets/bareFrame';
import { ShellLayout } from '@/widgets/appShell';
import { routePatterns as P } from '@/shared/config';
import { StartPage } from './StartPage';

export function AppRouter() {
  return (
    <Routes>
      <Route element={<ShellLayout />}>
        <Route path={P.home} element={<HomePage />} />
        <Route path={P.venues} element={<VenuesPage />} />
        <Route path={P.venue} element={<VenuePage />} />
        <Route path={P.exercises} element={<ExercisesPage />} />
        <Route path={P.exercise} element={<ExercisePage />} />
        <Route path={P.workout} element={<WorkoutPage />} />
        <Route path={P.rate} element={<RatePage />} />
        <Route path={P.progress} element={<ProgressPage />} />
        <Route path={P.profile} element={<ProfilePage />} />
        <Route path={P.admin} element={<AdminPage />} />
        <Route path={P.banners} element={<BannersPage />} />
      </Route>
      <Route element={<BareLayout />}>
        <Route index element={<StartPage />} />
        <Route path={P.loading} element={<LoadingPage />} />
        <Route path={P.welcome} element={<WelcomePage />} />
        <Route path={P.login} element={<LoginPage />} />
        <Route path={P.register} element={<RegisterPage />} />
        <Route path={P.legal} element={<LegalPage />} />
        <Route path={P.onboarding} element={<OnboardingPage />} />
        <Route path={P.error} element={<ErrorPage />} />
        <Route path={P.maintenance} element={<MaintenancePage />} />
        <Route path="*" element={<ErrorPage notFound />} />
      </Route>
    </Routes>
  );
}
