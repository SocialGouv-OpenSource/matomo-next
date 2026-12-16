import { mockRouteChangeComplete, mockRouteChangeStart } from "./test-setup";
import { matchesAnyPattern } from "../utils";
import type { InitSettings } from "../types";

const settings: InitSettings = {
  siteId: "42",
  url: "https://YO",
  excludeUrlsPatterns: [/^\/admin/, /\?token=/],
};
const abTests = [
  { name: "hero", percentage: 100, variations: [{ name: "original" }] },
];

const nextTick = () => new Promise((resolve) => setTimeout(resolve, 0));
const commands = (name: string) =>
  (window._paq ?? []).filter(([command]) => command === name);
const pushed = () => JSON.stringify(window._paq);

const setReferrer = (referrer: string) =>
  Object.defineProperty(document, "referrer", {
    value: referrer,
    configurable: true,
  });

beforeEach(() => {
  window._paq = [];
  delete window.__MATOMO_AB_TEST__;
  setReferrer("");
  vi.resetModules();
});

describe("matchesAnyPattern", () => {
  it.each([/\?token=/g, /\/admin/y])("should match %s every time", (regex) => {
    const url = regex.sticky ? "/admin" : "/page?token=x";
    expect([1, 2, 3].map(() => matchesAnyPattern(url, [regex]))).toEqual([
      true,
      true,
      true,
    ]);
  });
});

describe("A/B testing exclusions", () => {
  it("should exclude every time with a global pattern", async () => {
    const { initABTesting } = await import("../index");
    const excludeUrlsPatterns = [/admin/g];
    for (let i = 0; i < 3; i++) {
      initABTesting({
        enabled: true,
        pathname: "/admin",
        excludeUrlsPatterns,
        tests: abTests,
      });
    }
    expect(commands("AbTesting::create")).toEqual([]);
  });
});

describe("App Router exclusions", () => {
  const visit = async (path: string, extra?: Partial<InitSettings>) => {
    const { trackAppRouter } = await import("../index");
    const [pathname, search] = path.split("?");
    const searchParams = new URLSearchParams(search);
    trackAppRouter({ ...settings, ...extra, pathname, searchParams });
    await nextTick();
  };

  it("should track the page that follows an excluded landing page", async () => {
    await visit("/login?token=secret");
    expect(commands("trackPageView")).toEqual([]);

    await visit("/home");
    expect(commands("setCustomUrl")).toEqual([["setCustomUrl", "/home"]]);
    expect(commands("setReferrerUrl")).toEqual([]);
    expect(commands("trackPageView")).toHaveLength(1);
    expect(pushed()).not.toContain("secret");
  });

  it("should use the last tracked page as the referrer", async () => {
    await visit("/home");
    await visit("/login?token=secret");
    await visit("/about");

    expect(commands("setReferrerUrl")).toEqual([["setReferrerUrl", "/home"]]);
    expect(commands("setCustomUrl")).toEqual([["setCustomUrl", "/about"]]);
    expect(pushed()).not.toContain("secret");
  });

  it("should track a page again when coming back from an excluded page", async () => {
    await visit("/home");
    await visit("/admin");
    await visit("/home");

    expect(commands("trackPageView")).toHaveLength(2);
  });

  it("should register A/B tests once, on the first page that is not excluded", async () => {
    await visit("/login?token=secret", { abTests });
    expect(commands("AbTesting::create")).toEqual([]);

    await visit("/home", { abTests });
    await visit("/about", { abTests });
    expect(commands("AbTesting::create")).toHaveLength(1);

    // The plugin sends requests with the current URL: it must be set first.
    const names = (window._paq ?? []).map(([command]) => command);
    expect(names.indexOf("setCustomUrl")).toBeLessThan(
      names.indexOf("AbTesting::create"),
    );
  });

  it("should not send an excluded page as the document referrer", async () => {
    setReferrer("http://localhost/login?token=secret");
    await visit("/home");
    expect(commands("setReferrerUrl")).toEqual([["setReferrerUrl", ""]]);
  });

  it("should keep any other document referrer", async () => {
    setReferrer("https://other.example/admin?token=x");
    await visit("/home");
    expect(commands("setReferrerUrl")).toEqual([]);
  });
});

describe("Pages Router exclusions", () => {
  const land = async (path: string, extra?: Partial<InitSettings>) => {
    const { trackPagesRouter } = await import("../index");
    window.history.pushState({}, "", path);
    trackPagesRouter({ ...settings, ...extra });
  };
  const navigate = async (path: string) => {
    mockRouteChangeStart(path);
    mockRouteChangeComplete(path);
    await nextTick();
  };

  it("should test the query string of the landing page", async () => {
    await land("/login?token=secret");
    expect(commands("trackPageView")).toEqual([]);
  });

  it("should still match a pattern that ends with the pathname", async () => {
    await land("/private?page=2", { excludeUrlsPatterns: [/^\/private$/] });
    expect(commands("trackPageView")).toEqual([]);
  });

  it("should not use an excluded landing page as the referrer", async () => {
    await land("/admin");
    await navigate("/home");

    expect(commands("setReferrerUrl")).toEqual([]);
    expect(commands("setCustomUrl")).toEqual([["setCustomUrl", "/home"]]);
    expect(commands("trackPageView")).toHaveLength(1);
  });

  it("should use the last tracked page as the referrer", async () => {
    await land("/home");
    await navigate("/login?token=secret");
    await navigate("/about");

    expect(commands("setReferrerUrl")).toEqual([["setReferrerUrl", "/home"]]);
    expect(pushed()).not.toContain("secret");
  });

  it("should register A/B tests once, on the first page that is not excluded", async () => {
    await land("/login?token=secret", { abTests });
    await navigate("/admin");
    expect(commands("AbTesting::create")).toEqual([]);

    await navigate("/home");
    await navigate("/about");
    expect(commands("AbTesting::create")).toHaveLength(1);
  });

  it("should not send an excluded page as the document referrer", async () => {
    setReferrer("http://localhost/login?token=secret");
    await land("/home");

    const names = (window._paq ?? []).map(([command]) => command);
    expect(commands("setReferrerUrl")).toEqual([["setReferrerUrl", ""]]);
    expect(names.indexOf("setReferrerUrl")).toBeLessThan(
      names.indexOf("trackPageView"),
    );
  });
});

describe("search routes", () => {
  const urls: [string, boolean][] = [
    ["/search", true],
    ["/search/x", true],
    ["/search?q=a", true],
    ["/search-guide", false],
    ["/searching?q=a", false],
  ];

  it.each(urls)("should handle %s in the App Router: %s", async (url, yes) => {
    const { trackAppRouter } = await import("../index");
    const [pathname, search] = url.split("?");
    const searchParams = new URLSearchParams(search);
    trackAppRouter({ ...settings, pathname, searchParams });

    expect(commands("trackSiteSearch")).toHaveLength(yes ? 1 : 0);
    expect(commands("trackPageView")).toHaveLength(yes ? 0 : 1);
  });

  it.each([...urls, ["/search#x", true] as const])(
    "should handle %s in the Pages Router: %s",
    async (url, yes) => {
      const { trackPagesRouter } = await import("../index");
      window.history.pushState({}, "", "/");
      trackPagesRouter(settings);
      window._paq = [];
      mockRouteChangeComplete(url);
      await nextTick();

      expect(commands("trackSiteSearch")).toHaveLength(yes ? 1 : 0);
      expect(commands("trackPageView")).toHaveLength(yes ? 0 : 1);
    },
  );

  it("should accept a search route with a trailing slash", async () => {
    const { trackAppRouter } = await import("../index");
    trackAppRouter({
      ...settings,
      pathname: "/find/all",
      searchRoutes: ["/find/"],
    });
    expect(commands("trackSiteSearch")).toHaveLength(1);
  });
});

describe("script loading", () => {
  const trackers = ["trackAppRouter", "trackPagesRouter"] as const;

  it.each(trackers)("%s should work without any script", async (name) => {
    const lib = await import("../index");
    document.querySelectorAll("script").forEach((script) => script.remove());

    lib[name]({ ...settings, pathname: "/" });

    expect(document.querySelector("script")?.src).toBe("https://yo/matomo.js");
  });

  it.each(trackers)("%s should accept a url ending with /", async (name) => {
    const lib = await import("../index");
    document.querySelectorAll("script").forEach((script) => script.remove());
    document.head.appendChild(document.createElement("script"));

    lib[name]({ ...settings, url: "https://YO/stats/", pathname: "/" });

    expect(document.querySelector("script")?.src).toBe(
      "https://yo/stats/matomo.js",
    );
    expect(commands("setTrackerUrl")).toEqual([
      ["setTrackerUrl", "https://YO/stats/matomo.php"],
    ]);
  });
});
