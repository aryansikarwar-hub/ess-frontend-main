/**
 * Every server path the frontend knows about, in one place.
 *
 * Services never build a URL inline. When the gateway renames a route, this
 * file is the only edit, and a typo is caught at the call site rather than at
 * runtime in production.
 */
export const endpoints = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    signup: '/auth/signup',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    me: '/auth/me',
  },

  users: {
    list: '/users',
    detail: (id: string) => `/users/${id}`,
    role: (id: string) => `/users/${id}/role`,
    status: (id: string) => `/users/${id}/status`,
    invite: '/users/invite',
  },

  lots: {
    list: '/lots',
    detail: (id: string) => `/lots/${id}`,
    summary: (id: string) => `/lots/${id}/summary`,
    components: (id: string) => `/lots/${id}/components`,
    measurements: (id: string) => `/lots/${id}/measurements`,
    timeline: (id: string) => `/lots/${id}/timeline`,
    riskAnalysis: (id: string) => `/lots/${id}/risk`,
  },

  components: {
    list: '/components',
    detail: (id: string) => `/components/${id}`,
    measurements: (id: string) => `/components/${id}/measurements`,
    series: (id: string) => `/components/${id}/series`,
    degradation: (id: string) => `/components/${id}/degradation`,
    explainability: (id: string) => `/components/${id}/explainability`,
    rootCause: (id: string) => `/components/${id}/root-cause`,
  },

  measurements: {
    list: '/measurements',
    series: '/measurements/series',
    distribution: '/measurements/distribution',
  },

  predictions: {
    list: '/predictions',
    detail: (componentId: string) => `/predictions/${componentId}`,
    recommendations: '/predictions/recommendations',
    acknowledgeRecommendation: (id: string) => `/predictions/recommendations/${id}/acknowledge`,
  },

  anomalies: {
    list: '/anomalies',
    detail: (id: string) => `/anomalies/${id}`,
    stats: '/anomalies/stats',
    status: (id: string) => `/anomalies/${id}/status`,
  },

  risk: {
    overview: '/risk/overview',
    distribution: '/risk/distribution',
    trend: '/risk/trend',
    matrix: '/risk/matrix',
    heatmap: '/risk/heatmap',
    alerts: '/risk/alerts',
    acknowledgeAlert: (id: string) => `/risk/alerts/${id}/acknowledge`,
    assignAlert: (id: string) => `/risk/alerts/${id}/assign`,
  },

  investigations: {
    list: '/investigations',
    detail: (id: string) => `/investigations/${id}`,
    create: '/investigations',
    status: (id: string) => `/investigations/${id}/status`,
    notes: (id: string) => `/investigations/${id}/notes`,
  },

  ingestion: {
    uploads: '/ingestion/uploads',
    upload: '/ingestion/uploads',
    uploadDetail: (id: string) => `/ingestion/uploads/${id}`,
    validation: (id: string) => `/ingestion/uploads/${id}/validation`,
    retry: (id: string) => `/ingestion/uploads/${id}/retry`,
    cancel: (id: string) => `/ingestion/uploads/${id}/cancel`,
    errorReport: (id: string) => `/ingestion/uploads/${id}/error-report`,
  },

  analytics: {
    bundle: '/analytics',
    trend: '/analytics/trend',
    componentPerformance: '/analytics/component-performance',
    lotComparison: '/analytics/lot-comparison',
    failurePatterns: '/analytics/failure-patterns',
    parametric: '/analytics/parametric',
    correlation: '/analytics/correlation',
  },

  reports: {
    list: '/reports',
    detail: (id: string) => `/reports/${id}`,
    generate: '/reports',
    download: (id: string, format: string) => `/reports/${id}/download?format=${format}`,
  },

  notifications: {
    list: '/notifications',
    counts: '/notifications/counts',
    markRead: (id: string) => `/notifications/${id}/read`,
    markAllRead: '/notifications/read-all',
  },

  mlops: {
    models: '/mlops/models',
    modelDetail: (id: string) => `/mlops/models/${id}`,
    promote: (id: string, version: string) => `/mlops/models/${id}/versions/${version}/promote`,
    drift: '/mlops/drift',
    trainingRuns: '/mlops/training-runs',
  },

  audit: {
    list: '/audit',
    forResource: (resourceId: string) => `/audit?resourceId=${encodeURIComponent(resourceId)}`,
  },

  system: {
    health: '/system/health',
    settings: '/system/settings',
    search: '/system/search',
  },
} as const;
