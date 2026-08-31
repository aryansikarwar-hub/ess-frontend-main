/**
 * The dashboard and the Risk & Alerts page show the same distribution panel.
 * It is implemented once, under `components/risk`, and re-exported here so both
 * import paths in the architecture resolve to a single component.
 */
export { RiskDistribution } from '@/components/risk/RiskDistribution';
export type { RiskDistributionProps } from '@/components/risk/RiskDistribution';
