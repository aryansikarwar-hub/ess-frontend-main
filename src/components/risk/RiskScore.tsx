/**
 * `RiskScore` and `MatrixCellLink` live alongside `RiskMatrix` because they
 * share its level-derivation logic. Re-exported here so the import path matches
 * the component name — nothing is defined twice.
 */
export { RiskScore, MatrixCellLink } from './RiskMatrix';
