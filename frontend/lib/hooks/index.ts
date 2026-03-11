// Re-export all hooks
export { useSearchQuery } from "./useSearchQuery";
export { useNLSearch } from "./useNLSearch";
export { useNLSearchStream } from "./useNLSearchStream";
export { useAnalyzeQuerySpec } from "./useAnalyzeQuerySpec";
export { useZeroResultsAISearch } from "./useZeroResultsAISearch";
export { useQuickSearch, useDebounce } from "./useQuickSearch";
export { useFilterCategories } from "./useFilterCategories";
export { useExposureOptions } from "./useExposureOptions";
export { useColumnOptions } from "./useColumnOptions";
export { useGetFundsByIds } from "./useGetFundsByIds";

// Search session
export { useSearchSession } from "./useSearchSession";

// Home state hooks
export { useRecentlyViewed } from "./useRecentlyViewed";
export { useFeaturedFunds, useRecentlyViewedFunds } from "./useFeaturedFunds";
export { useHomeState } from "./useHomeState";

// Product detail hooks
export {
  useProductDetail,
  useProductPerformance,
  getDateRangeForPeriod,
} from "./useProductDetail";

// Auth hooks
export { useAuth, useLogin, useLogout, useChangePassword } from "./useAuth";
export { useAdminUsers, useCreateUser, useUpdateUser, useDeleteUser, useResetPassword } from "./useAdminUsers";
export {
  useAdminBrand, useSaveBrand, useUploadLogo, useUploadFavicon,
  useAdminProfiles, useCreateProfile, useUpdateProfile, useDeleteProfile,
  useActivateProfile, useUploadProfileLogo, useUploadProfileFavicon,
} from "./useAdminBrand";

// Focus Lists hooks
export {
  useFocusLists,
  useFocusListInstruments,
  useInstrumentFocusLists,
  useAddInstrumentsToFocusList,
  useRemoveInstrumentsFromFocusList,
  useRenameFocusList,
  useDeleteFocusList,
} from "./useFocusLists";

// Theme hooks
export { useTheme } from "./useTheme";

// Responsive hooks
export {
  useMediaQuery,
  useIsMobile,
  useIsTablet,
  useIsDesktop,
} from "./useMediaQuery";
