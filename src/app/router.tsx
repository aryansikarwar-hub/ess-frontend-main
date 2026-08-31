import { lazy } from 'react';
import {
  createBrowserRouter,
  createHashRouter,
  Navigate,
  type RouteObject,
} from 'react-router-dom';
import { env } from '@/config/environment';
import { AppLayout } from '@/components/layout/AppLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { RequireAnonymous, RequireAuth, RequirePermission } from './guards';

/**
 * Every page is code-split.
 *
 * The initial bundle carries only the shell, the design system and the login
 * screen; Analytics, MLOps and the rest arrive when a user actually navigates
 * to them. On a lab terminal over a congested network this is the difference
 * between a two-second sign-in and a twelve-second one.
 */
const Login = lazy(() => import('@/pages/auth/Login'));
const Signup = lazy(() => import('@/pages/auth/Signup'));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'));

const Dashboard = lazy(() => import('@/pages/dashboard/Dashboard'));
const DataIngestion = lazy(() => import('@/pages/ingestion/DataIngestion'));
const Lots = lazy(() => import('@/pages/lots/Lots'));
const LotDetails = lazy(() => import('@/pages/lots/LotDetails'));
const Components = lazy(() => import('@/pages/components/Components'));
const ComponentDetails = lazy(() => import('@/pages/components/ComponentDetails'));
const Predictions = lazy(() => import('@/pages/predictions/Predictions'));
const Anomalies = lazy(() => import('@/pages/anomalies/Anomalies'));
const AnomalyDetails = lazy(() => import('@/pages/anomalies/AnomalyDetails'));
const RiskAlerts = lazy(() => import('@/pages/risk/RiskAlerts'));
const Investigations = lazy(() => import('@/pages/investigations/Investigations'));
const Analytics = lazy(() => import('@/pages/analytics/Analytics'));
const Reports = lazy(() => import('@/pages/reports/Reports'));
const Notifications = lazy(() => import('@/pages/notifications/Notifications'));
const ModelRegistry = lazy(() => import('@/pages/mlops/ModelRegistry'));

const Users = lazy(() => import('@/pages/admin/Users'));
const Settings = lazy(() => import('@/pages/admin/Settings'));
const SystemHealth = lazy(() => import('@/pages/admin/SystemHealth'));

const NotFound = lazy(() => import('@/pages/misc/NotFound'));
const Forbidden = lazy(() => import('@/pages/misc/Forbidden'));

const routes: RouteObject[] = [
  {
    element: <RequireAnonymous />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <Login /> },
          { path: '/signup', element: <Signup /> },
          { path: '/forgot-password', element: <ForgotPassword /> },
        ],
      },
    ],
  },

  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },

          {
            element: <RequirePermission permission="dashboard:read" />,
            children: [{ path: '/dashboard', element: <Dashboard /> }],
          },
          {
            element: <RequirePermission permission="ingestion:read" />,
            children: [{ path: '/data-ingestion', element: <DataIngestion /> }],
          },
          {
            element: <RequirePermission permission="lot:read" />,
            children: [
              { path: '/lots', element: <Lots /> },
              { path: '/lots/:lotId', element: <LotDetails /> },
            ],
          },
          {
            element: <RequirePermission permission="component:read" />,
            children: [
              { path: '/components', element: <Components /> },
              { path: '/components/:componentId', element: <ComponentDetails /> },
            ],
          },
          {
            element: <RequirePermission permission="prediction:read" />,
            children: [{ path: '/predictions', element: <Predictions /> }],
          },
          {
            element: <RequirePermission permission="anomaly:read" />,
            children: [
              { path: '/anomalies', element: <Anomalies /> },
              { path: '/anomalies/:anomalyId', element: <AnomalyDetails /> },
            ],
          },
          {
            element: <RequirePermission permission="risk:read" />,
            children: [{ path: '/risk-alerts', element: <RiskAlerts /> }],
          },
          {
            element: <RequirePermission permission="investigation:read" />,
            children: [{ path: '/investigations', element: <Investigations /> }],
          },
          {
            element: <RequirePermission permission="analytics:read" />,
            children: [{ path: '/analytics', element: <Analytics /> }],
          },
          {
            element: <RequirePermission permission="report:read" />,
            children: [{ path: '/reports', element: <Reports /> }],
          },
          { path: '/notifications', element: <Notifications /> },
          {
            element: <RequirePermission permission="mlops:read" />,
            children: [{ path: '/mlops', element: <ModelRegistry /> }],
          },

          {
            element: <RequirePermission permission="admin:users" />,
            children: [{ path: '/admin/users', element: <Users /> }],
          },
          {
            element: <RequirePermission permission="admin:settings" />,
            children: [{ path: '/admin/settings', element: <Settings /> }],
          },
          {
            element: <RequirePermission permission="admin:system" />,
            children: [{ path: '/admin/system-health', element: <SystemHealth /> }],
          },

          { path: '/forbidden', element: <Forbidden /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];

/**
 * Hash routing is available for static hosting where a server-side rewrite to
 * `index.html` is not possible; browser routing is the default.
 */
export const router =
  env.routerMode === 'hash' ? createHashRouter(routes) : createBrowserRouter(routes);
