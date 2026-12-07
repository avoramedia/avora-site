import { describe, expect, it } from "vitest";
import { bookingMenu, monthlyFrom, monthlyPlans, packages, singleVideos, largeHomeFee } from "@/content/site";

// Guards the price sheet Drew sent on 2026-12-04 (updated 2026-12-07: walkthrough $325, no agent-only, try-it by request) so a typo can't ship.
describe("price sheet", () => {
  it("house tours", () => {
    expect(Object.fromEntries(packages.map((p) => [p.name, p.price]))).toEqual({
      "Walkthrough": "$325", "Walkthrough + Drone": "$400", "Walkthrough + Agent + Drone": "$475",
    });
    expect(largeHomeFee.price).toBe("+$75");
  });
  it("single videos and plans", () => {
    expect(singleVideos.map((v) => v.price)).toEqual(["$325", "Contact us"]);
    expect(monthlyPlans.map((p) => p.price)).toEqual(["$750", "$1,350", "$2,100"]);
    expect(monthlyFrom.price).toBe("$1,000"); // what the site advertises
    expect(bookingMenu.find((c) => c.key === "plans")).toMatchObject({ inquiry: true, needsShoot: false });
  });
  it("booking menu offers every content type, with house tours under Real Estate", () => {
    expect(bookingMenu.map((c) => c.title)).toEqual(["Real Estate", "Brand Content", "Monthly Content"]);
    expect(JSON.stringify(bookingMenu)).not.toMatch(/Bundle|Editing/);
    expect(bookingMenu[0].options.map((o) => o.price)).toEqual(["$325", "$400", "$475"]);
  });
  it("no placeholder prices left", () => {
    const all = JSON.stringify({ packages, singleVideos, monthlyPlans, bookingMenu });
    expect(all).not.toMatch(/DRAFT/);
  });
});
