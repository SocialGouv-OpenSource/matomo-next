import type { PushArgs } from "./types";

/**
 * Check if a string matches any of the provided regex patterns
 */
export const matchesAnyPattern = (str: string, patterns: RegExp[]): boolean => {
  // Unlike `test()`, `search()` ignores the state kept by `g` and `y` patterns.
  return patterns.some((pattern) => str.search(pattern) !== -1);
};

/**
 * Check if a URL belongs to a search route: the route itself or a sub-path
 */
export const isSearchRoute = (url: string, searchRoutes: string[]): boolean => {
  return searchRoutes.some((route) => {
    const base = route.replace(/\/+$/, "");
    return (
      url.startsWith(base) &&
      ["", "/", "?", "#"].includes(url.charAt(base.length))
    );
  });
};

/**
 * Check if the document was opened from an excluded page of the same site
 */
export const isReferrerExcluded = (patterns: RegExp[]): boolean => {
  if (!document.referrer) return false;
  const { origin, pathname, search } = new URL(document.referrer);
  return (
    origin === window.location.origin &&
    (matchesAnyPattern(pathname, patterns) ||
      matchesAnyPattern(`${pathname}${search}`, patterns))
  );
};

/**
 * Clean URL by removing query params and hash fragments
 */
export const cleanUrlPath = (url: string): string => {
  // Remove query params (everything after ?)
  let cleaned = url.split("?")[0];
  // Remove hash fragments (everything after #)
  cleaned = cleaned.replace(/#.*/, "");
  return cleaned;
};

/**
 * Trusted policy hooks for Trusted Types API
 */
export const trustedPolicyHooks: TrustedTypePolicyOptions = {
  createScript: (s) => s,
  createScriptURL: (s) => s,
};

const trustedPolicies = new Map<string, TrustedTypePolicy>();

/**
 * Get the Trusted Types policy for this name, created on first use: browsers
 * refuse to create the same policy twice.
 */
export const createSanitizer = (
  trustedPolicyName: string,
): TrustedTypePolicy | TrustedTypePolicyOptions => {
  if (!window.trustedTypes) return trustedPolicyHooks;

  const policy =
    trustedPolicies.get(trustedPolicyName) ??
    window.trustedTypes.createPolicy(trustedPolicyName, trustedPolicyHooks);
  trustedPolicies.set(trustedPolicyName, policy);
  return policy;
};

/**
 * Safely push commands to Matomo tracker with error handling
 * Some Matomo methods may not be available immediately after script load
 */
export const safePush = (
  pushFn: (args: PushArgs) => void,
  command: PushArgs,
  debug = false,
): void => {
  try {
    pushFn(command);
  } catch (error) {
    if (debug) {
      console.warn(
        `Matomo: Method "${command[0]}" may not be available yet. Command queued.`,
        error,
      );
    }
    // Silently fail - command will be in queue for when method becomes available
  }
};
