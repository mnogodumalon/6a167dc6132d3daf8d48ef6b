import '@/lib/sentry';
import { lazy, Suspense } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { ActionsProvider } from '@/context/ActionsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { ErrorBusProvider } from '@/components/ErrorBus';
import { Layout } from '@/components/Layout';
import DashboardOverview from '@/pages/DashboardOverview';
import { WorkflowPlaceholders } from '@/components/WorkflowPlaceholders';
import AdminPage from '@/pages/AdminPage';
import FilialenPage from '@/pages/FilialenPage';
import MitarbeiterPage from '@/pages/MitarbeiterPage';
import OeffnungszeitenPage from '@/pages/OeffnungszeitenPage';
import PublicFormFilialen from '@/pages/public/PublicForm_Filialen';
import PublicFormMitarbeiter from '@/pages/public/PublicForm_Mitarbeiter';
import PublicFormOeffnungszeiten from '@/pages/public/PublicForm_Oeffnungszeiten';
// <public:imports>
// </public:imports>
// <custom:imports>
// </custom:imports>

export default function App() {
  return (
    <ErrorBoundary>
      <ErrorBusProvider>
        <HashRouter>
          <ActionsProvider>
            <Routes>
              <Route path="public/6a167daa67eee9fc8b5ab214" element={<PublicFormFilialen />} />
              <Route path="public/6a167daebcf278e8725b4811" element={<PublicFormMitarbeiter />} />
              <Route path="public/6a167daf9b23f828f782c121" element={<PublicFormOeffnungszeiten />} />
              {/* <public:routes> */}
              {/* </public:routes> */}
              <Route element={<Layout />}>
                <Route index element={<><div className="mb-8"><WorkflowPlaceholders /></div><DashboardOverview /></>} />
                <Route path="filialen" element={<FilialenPage />} />
                <Route path="mitarbeiter" element={<MitarbeiterPage />} />
                <Route path="oeffnungszeiten" element={<OeffnungszeitenPage />} />
                <Route path="admin" element={<AdminPage />} />
                {/* <custom:routes> */}
                {/* </custom:routes> */}
              </Route>
            </Routes>
          </ActionsProvider>
        </HashRouter>
      </ErrorBusProvider>
    </ErrorBoundary>
  );
}
