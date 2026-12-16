import type { InitSettings } from "../types";

const settings: InitSettings = {
  siteId: "42",
  url: "https://yo",
  pathname: "/",
  enableHeatmapSessionRecording: true,
};
const tagManager = { url: "https://yo", containerId: "aBcDeF12" };

/** Like a browser with `trusted-types <name>`: a policy name can be used once. */
const createPolicy = vi.fn();
const createScriptURL = vi.fn((url: string) => url);

beforeEach(() => {
  const names = new Set<string>();
  createScriptURL.mockClear();
  createPolicy.mockReset().mockImplementation((name: string) => {
    if (names.has(name)) throw new TypeError(`Policy "${name}" already exists`);
    names.add(name);
    return { name, createScriptURL };
  });
  vi.stubGlobal("trustedTypes", { createPolicy });
  document.querySelectorAll("script").forEach((script) => script.remove());
  window._paq = [];
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Trusted Types", () => {
  it.each(["trackAppRouter", "trackPagesRouter"] as const)(
    "%s and the Tag Manager should share one policy for every script",
    async (tracker) => {
      const lib = await import("../index");

      lib[tracker](settings);
      lib.initTagManager(tagManager);

      expect(createPolicy).toHaveBeenCalledTimes(1);
      expect(createScriptURL.mock.calls.map(([url]) => url).sort()).toEqual([
        "https://yo/js/container_aBcDeF12.js",
        "https://yo/matomo.js",
        "https://yo/plugins/HeatmapSessionRecording/tracker.min.js",
      ]);
    },
  );

  it("should create one policy per name", async () => {
    const lib = await import("../index");

    lib.trackAppRouter({ ...settings, trustedPolicyName: "tracker" });
    lib.initTagManager({ ...tagManager, trustedPolicyName: "tag-manager" });

    expect(createPolicy.mock.calls.map(([name]) => name)).toEqual([
      "tracker",
      "tag-manager",
    ]);
  });
});
