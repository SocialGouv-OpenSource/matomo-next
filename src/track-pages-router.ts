// The `.js` extension is required by native Node.js ESM: `next` has no `exports` map.
import Router from "next/router.js";
import type { InitSettings } from "./types";
import {
  matchesAnyPattern,
  createSanitizer,
  cleanUrlPath,
  isReferrerExcluded,
  isSearchRoute,
} from "./utils";
import { getProxyPath, getProxyUrl } from "./server-proxy";
import {
  push,
  loadMatomoScript,
  configureMatomoTracker,
  configureHeartBeatTimer,
} from "./tracker";
import { loadHeatmapSessionRecording } from "./heatmap";
import { initABTesting } from "./ab-testing";

/**
 * Track page views with Matomo for Next.js Pages Router
 * This function should be called in a useEffect hook that runs on mount.
 * It sets up tracking for route changes using Next.js Router events.
 */
export const trackPagesRouter = (settings: InitSettings): void => {
  const {
    url,
    useProxy = true,
    siteId,
    jsTrackerFile,
    phpTrackerFile,
    excludeUrlsPatterns = [],
    disableCookies = false,
    onRouteChangeStart,
    onRouteChangeComplete,
    onInitialization,
    onScriptLoadingError,
    nonce,
    trustedPolicyName = "matomo-next",
    debug = false,
    searchKeyword = "q",
    searchRoutes = ["/recherche", "/search"],
    enableHeatmapSessionRecording = false,
    enableHeartBeatTimer = false,
    heartBeatTimerInterval,
    heatmapConfig = {},
    cleanUrl = false,
    abTests,
  } = settings;

  // Prefer the proxy *path* (relative URL) so we don't have to embed the current
  // domain anywhere — the browser will resolve it against the current origin.
  const proxyBaseUrl = useProxy ? (getProxyPath() ?? getProxyUrl()) : null;
  const baseUrl = proxyBaseUrl ?? url;

  const resolvedJsTrackerFile =
    jsTrackerFile ??
    (useProxy
      ? process.env.NEXT_PUBLIC_MATOMO_PROXY_JS_TRACKER_FILE
      : undefined) ??
    "matomo.js";
  const resolvedPhpTrackerFile =
    phpTrackerFile ??
    (useProxy
      ? process.env.NEXT_PUBLIC_MATOMO_PROXY_PHP_TRACKER_FILE
      : undefined) ??
    "matomo.php";

  if (!baseUrl) {
    if (debug) {
      console.warn(
        "Matomo disabled, please provide `url` or configure the server-side proxy via withMatomoProxy().",
      );
    }
    return;
  }

  const resolvedUrl = baseUrl.replace(/\/+$/, "");

  window._paq = window._paq ?? [];

  const sanitizer = createSanitizer(trustedPolicyName);

  // Order is important -_- so campaign are detected
  const { pathname, search, hash } = window.location;
  const excludedUrl =
    matchesAnyPattern(pathname, excludeUrlsPatterns) ||
    matchesAnyPattern(`${pathname}${search}${hash}`, excludeUrlsPatterns);

  if (onInitialization) {
    onInitialization();
  }

  if (isReferrerExcluded(excludeUrlsPatterns)) {
    push(["setReferrerUrl", ""]);
  }

  // Register A/B tests on the first page that is not excluded. Their requests
  // carry the current URL, so call this after `setCustomUrl`.
  let abTestsInitialized = false;
  const registerABTests = (): void => {
    if (abTestsInitialized || !abTests?.length) return;
    abTestsInitialized = true;
    initABTesting({
      enabled: true,
      pathname: window.location.pathname,
      tests: abTests,
    });
  };

  if (excludedUrl) {
    if (debug) {
      console.log(`matomo: exclude track ${pathname}`);
    }
  } else {
    // Apply cleanUrl on the initial pageview too, so a landing URL with query
    // params / hash fragments isn't tracked "dirty". Search routes keep their
    // params to preserve trackSiteSearch.
    if (cleanUrl && !isSearchRoute(pathname, searchRoutes)) {
      push(["setCustomUrl", pathname]);
    }
    registerABTests();
    push(["trackPageView"]);
  }

  configureMatomoTracker(
    resolvedUrl,
    siteId,
    resolvedPhpTrackerFile,
    disableCookies,
  );
  loadMatomoScript(
    resolvedUrl,
    resolvedJsTrackerFile,
    sanitizer,
    nonce,
    onScriptLoadingError,
  );

  // Enable Heatmap & Session Recording if requested
  if (enableHeatmapSessionRecording) {
    loadHeatmapSessionRecording(
      resolvedUrl,
      heatmapConfig,
      nonce,
      onScriptLoadingError,
      debug,
      trustedPolicyName,
    );
  }

  // Enable HeartBeat Timer if requested
  configureHeartBeatTimer(enableHeartBeatTimer, heartBeatTimerInterval);

  /**
   * For initial loading we use the location.pathname
   * as the first url visited.
   * Once user navigate across the site,
   * we rely on Router.pathname
   */
  let previousPath = excludedUrl ? "" : pathname;

  const defaultOnRouteChangeStart = (path: string): void => {
    if (matchesAnyPattern(path, excludeUrlsPatterns)) return;

    // Clean URL if cleanUrl option is enabled, but keep query params for search routes
    // to preserve search parameters for trackSiteSearch
    const urlToTrack =
      cleanUrl && !isSearchRoute(path, searchRoutes)
        ? cleanUrlPath(path)
        : path;

    if (previousPath) {
      push(["setReferrerUrl", `${previousPath}`]);
    }
    push(["setCustomUrl", urlToTrack]);
    push(["deleteCustomVariables", "page"]);
    previousPath = urlToTrack;

    if (onRouteChangeStart) {
      onRouteChangeStart(path);
    }
  };

  Router.events.on("routeChangeStart", defaultOnRouteChangeStart);

  const defaultOnRouteChangeComplete = (path: string): void => {
    if (matchesAnyPattern(path, excludeUrlsPatterns)) {
      return;
    }

    registerABTests();

    // In order to ensure that the page title had been updated,
    // we delayed pushing the tracking to the next tick.
    setTimeout(() => {
      const queryValue = Router.query[searchKeyword];
      const searchQuery = typeof queryValue === "string" ? queryValue : "";
      push(["setDocumentTitle", document.title]);

      if (isSearchRoute(path, searchRoutes)) {
        push(["trackSiteSearch", searchQuery]);
      } else {
        push(["trackPageView"]);
      }
    }, 0);

    if (onRouteChangeComplete) {
      onRouteChangeComplete(path);
    }
  };

  Router.events.on("routeChangeComplete", defaultOnRouteChangeComplete);
};
