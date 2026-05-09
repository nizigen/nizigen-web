export type FeatureFlags = {
  dashboardLibraryDetail: boolean;
  discoverMultiSource: boolean;
  calendarDualAxis: boolean;
  mineSettings: boolean;
  albumPipeline: boolean;
  circleShare: boolean;
  publicShareLanding: boolean;
};

export const DEFAULT_FLAGS: FeatureFlags = {
  dashboardLibraryDetail: true,
  discoverMultiSource: false,
  calendarDualAxis: false,
  mineSettings: false,
  albumPipeline: false,
  circleShare: false,
  publicShareLanding: false
};
