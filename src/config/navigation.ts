import {
  Activity,
  BrainCircuit,
  ClipboardList,
  Cpu,
  Database,
  FileBarChart2,
  FlaskConical,
  Gauge,
  LayoutDashboard,
  Bell,
  Settings,
  ShieldAlert,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Permission } from '@/types/user';

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  /** Hidden entirely when the user lacks this permission. */
  permission: Permission;
  /** Short description used by the command palette and sidebar tooltips. */
  description: string;
  /** Match child routes for the active state (e.g. /lots/lot-004). */
  matchPrefix?: boolean;
  badgeKey?: 'notifications' | 'alerts';
}

export interface NavSection {
  id: string;
  /** Omitted for the primary section, which needs no heading. */
  label?: string;
  items: NavItem[];
}

/**
 * The navigation model.
 *
 * Sidebar, mobile drawer, command palette and breadcrumbs all derive from this
 * one structure, so a route can never appear in one place and be missing from
 * another.
 */
export const navigation: NavSection[] = [
  {
    id: 'primary',
    items: [
      {
        id: 'overview',
        label: 'Overview',
        to: '/dashboard',
        icon: LayoutDashboard,
        permission: 'dashboard:read',
        description: 'Health, risk and predictive analytics across ESS operations',
      },
      {
        id: 'ingestion',
        label: 'Data Ingestion',
        to: '/data-ingestion',
        icon: Upload,
        permission: 'ingestion:read',
        description: 'Upload, validate and process ESS measurement data',
      },
      {
        id: 'lots',
        label: 'Lots',
        to: '/lots',
        icon: Database,
        permission: 'lot:read',
        description: 'Screening lots, batches and test outcomes',
        matchPrefix: true,
      },
      {
        id: 'components',
        label: 'Components',
        to: '/components',
        icon: Cpu,
        permission: 'component:read',
        description: 'Individual components, health and degradation',
        matchPrefix: true,
      },
      {
        id: 'predictions',
        label: 'Predictions',
        to: '/predictions',
        icon: TrendingUp,
        permission: 'prediction:read',
        description: 'Degradation forecasts and failure windows',
      },
      {
        id: 'anomalies',
        label: 'Anomaly Detection',
        to: '/anomalies',
        icon: Activity,
        permission: 'anomaly:read',
        description: 'Detections from the isolation forest, LOF and autoencoder',
        matchPrefix: true,
      },
      {
        id: 'risk',
        label: 'Risk & Alerts',
        to: '/risk-alerts',
        icon: ShieldAlert,
        permission: 'risk:read',
        description: 'Risk matrix, heatmap and critical alerts',
        badgeKey: 'alerts',
      },
      {
        id: 'investigations',
        label: 'Investigations',
        to: '/investigations',
        icon: ClipboardList,
        permission: 'investigation:read',
        description: 'Case management for critical findings',
        matchPrefix: true,
      },
      {
        id: 'analytics',
        label: 'Analytics',
        to: '/analytics',
        icon: FlaskConical,
        permission: 'analytics:read',
        description: 'Trends, parametric and correlation analysis',
      },
      {
        id: 'reports',
        label: 'Reports',
        to: '/reports',
        icon: FileBarChart2,
        permission: 'report:read',
        description: 'Generate and download engineering reports',
      },
      {
        id: 'notifications',
        label: 'Notifications',
        to: '/notifications',
        icon: Bell,
        permission: 'dashboard:read',
        description: 'Critical, warning, information and system notices',
        badgeKey: 'notifications',
      },
    ],
  },
  {
    id: 'mlops',
    label: 'Model Operations',
    items: [
      {
        id: 'models',
        label: 'Model Registry',
        to: '/mlops',
        icon: BrainCircuit,
        permission: 'mlops:read',
        description: 'Versions, performance, drift and training runs',
      },
    ],
  },
  {
    id: 'administration',
    label: 'Administration',
    items: [
      {
        id: 'users',
        label: 'Users',
        to: '/admin/users',
        icon: Users,
        permission: 'admin:users',
        description: 'Accounts, roles and access',
      },
      {
        id: 'settings',
        label: 'Settings',
        to: '/admin/settings',
        icon: Settings,
        permission: 'admin:settings',
        description: 'Thresholds, AI behaviour, data and security',
      },
      {
        id: 'system-health',
        label: 'System Health',
        to: '/admin/system-health',
        icon: Gauge,
        permission: 'admin:system',
        description: 'Service status, latency and resource usage',
      },
    ],
  },
];

/** Flat list, for the command palette and breadcrumb resolution. */
export const allNavItems: NavItem[] = navigation.flatMap((section) => section.items);

/**
 * Human labels for path segments that are not navigation items — detail pages
 * and nested tabs. Anything not listed falls back to the raw segment, which is
 * correct for identifiers like `COMP-TEMP-1024`.
 */
export const BREADCRUMB_LABELS: Record<string, string> = {
  dashboard: 'Overview',
  'data-ingestion': 'Data Ingestion',
  lots: 'Lots',
  components: 'Components',
  predictions: 'Predictions',
  anomalies: 'Anomaly Detection',
  'risk-alerts': 'Risk & Alerts',
  investigations: 'Investigations',
  analytics: 'Analytics',
  reports: 'Reports',
  notifications: 'Notifications',
  mlops: 'Model Registry',
  admin: 'Administration',
  users: 'Users',
  settings: 'Settings',
  'system-health': 'System Health',
};
