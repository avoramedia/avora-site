import { expect, test, type Locator, type Page } from "@playwright/test";

const pages = ["/", "/book", "/portal", "/portal/login", "/portal/projects/demo-1", "/admin"];

async function noSideScroll(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(over, "page scrolls sideways").toBeLessThanOrEqual(1);
}

/** Branded dropdowns: open by label, then click the option. */
async function pick(scope: Page | Locator, label: string, option: string | RegExp) {
  await scope.getByLabel(label, { exact: true }).click();
  await scope.getByRole("option", { name: option }).click();
}

for (const path of pages) {
  test(`${path} loads cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    await noSideScroll(page);
    expect(errors).toEqual([]);
  });
}

test("every internal link resolves", async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    for (const href of await page.$$eval("a[href^='/']", (as) => as.map((a) => a.getAttribute("href")!))) seen.add(href.split("#")[0] || "/");
  }
  for (const href of seen) expect((await request.get(href)).status(), href).toBe(200);
});

test("home shows the real price sheet and brand", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toContainText(/visuals that/i);
  const panel = page.getByRole("tabpanel");
  for (const p of ["$325", "$475"]) await expect(panel.getByText(p, { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: /Monthly Content/ }).click();
  await expect(panel.getByText("$1,000/mo", { exact: true })).toBeVisible();
  await expect(panel.getByText("$750/mo")).toHaveCount(0);
  await panel.getByRole("link", { name: "Let's talk" }).click();
  await expect(page).toHaveURL(/\/book\?type=plans/);
  await expect(page.getByRole("radio", { name: /Monthly Content/ })).toBeChecked();
  await expect(page.getByRole("button", { name: "Send request" })).toBeVisible();
  await expect(page.getByText(/DRAFT/)).toHaveCount(0);
});

test("Pricing in the menu goes to the services tabs", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page).toHaveURL(/\/#services$/);
  await expect(page.getByRole("tab", { name: /Real Estate/ })).toBeVisible();
});

test("a client can book a shoot end to end (preview mode)", async ({ page }) => {
  await page.goto("/book");
  const submit = page.getByRole("button", { name: /choose a type|pick a time|confirm booking/i });
  await expect(submit).toBeDisabled();
  await page.getByText("Real Estate", { exact: true }).click();
  await pick(page, "House tour", /^Walkthrough \+ Agent \+ Drone\s*\$/);
  await expect(page.locator("p", { hasText: /^\$475$/ })).toBeVisible();
  await expect(page.getByText(/Enter the address above/)).toBeVisible();
  await page.getByLabel("Property address").fill("123 Test Ln, Bel Air, MD");
  await page.locator("button:not([disabled])", { hasText: /^\d{1,2}:\d{2} [AP]M$/ }).first().click();
  await page.getByLabel("Your name").fill("Test Agent");
  await page.getByLabel("Email").fill("test@example.com");
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole("heading", { name: /booked/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "View my portal" })).toHaveAttribute("href", "/portal");
  const g = page.getByRole("link", { name: "Add to Google Calendar" });
  await expect(g).toHaveAttribute("href", /calendar\.google\.com\/calendar\/render\?action=TEMPLATE.*dates=\d{8}T\d{6}Z%2F\d{8}T\d{6}Z/);
  await expect(page.getByRole("link", { name: /Apple \/ Outlook/ })).toHaveAttribute("href", /^data:text\/calendar/);
});

test("every content type can be chosen, each with its own options", async ({ page }) => {
  await page.goto("/book");
  for (const [type, label, option] of [["Brand Content", "Option", "Signature Reel + Drone"], ["Monthly Content", "Plan", "Monthly content"], ["Brand Content", "Option", "Try-it Video (new businesses)"]] as const) {
    await page.getByText(type, { exact: true }).click();
    const sel = page.getByLabel(label, { exact: true });
    await expect(sel).toBeVisible();
    await pick(page, label, new RegExp(`^${option.replace(/[+()]/g, "\\$&")}\\s*(\\$|Starting|Contact)`));
    await expect(sel).toContainText(option);
  }
});

test("booking rejects a bad email", async ({ page }) => {
  await page.goto("/book?type=real-estate");
  await page.getByLabel("Property address").fill("123 Test Ln");
  await page.locator("button:not([disabled])", { hasText: /^\d{1,2}:\d{2} [AP]M$/ }).first().click();
  await page.getByLabel("Your name").fill("Test");
  await page.getByLabel("Email").evaluate((el: HTMLInputElement) => { el.type = "text"; el.value = "not-an-email"; });
  await page.getByRole("button", { name: /confirm booking/i }).click();
  await expect(page.locator("p[role=alert]")).toContainText(/valid email/i);
});

test("portal gallery: lightbox opens, steps and closes", async ({ page }) => {
  await page.goto("/portal/projects/demo-1");
  await expect(page.getByText(/Photos · 12/)).toBeVisible();
  await page.getByRole("button", { name: /Open .*01\.jpg/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("1 / 12");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toContainText("2 / 12");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  // The viewer's own buttons must be on top (not covered by the site header) and clickable.
  await page.getByRole("button", { name: /Open .*01\.jpg/ }).click();
  const close = dialog.getByRole("button", { name: "Close" });
  const box = (await close.boundingBox())!;
  const topmost = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.textContent, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(topmost).toBe("Close");
  await close.click();
  await expect(dialog).toHaveCount(0);
});

test("portal: clients can search and filter their listings", async ({ page }) => {
  await page.goto("/portal");
  await expect(page.getByText("Up next")).toBeVisible();
  const cards = page.locator("main ul > li");
  await expect(cards).toHaveCount(3);
  // 217 Steed Ln has a change request since delivery, so it shows as Revision and counts as in progress.
  await expect(page.getByRole("button", { name: /Ready · 0/ })).toBeVisible();
  await page.getByRole("button", { name: /In progress · 3/ }).click();
  await expect(cards.filter({ hasText: "217 Steed Ln" })).toContainText("Revision");
  await page.getByRole("button", { name: /All · 3/ }).click();
  await page.getByLabel("Search listings").fill("harbor");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("14 Harbor View Ct");
  await page.getByLabel("Search listings").fill("zzz");
  await expect(page.getByText(/No listings match/)).toBeVisible();
});

test("file download route refuses unknown projects", async ({ request }) => {
  expect((await request.get("/api/files/not-a-project/abc")).status()).toBe(404);
  expect((await request.get("/api/thumb/not-a-project/abc")).status()).toBe(404);
  expect((await request.get("/api/cover/not-a-project")).status()).toBe(404);
});

test("admin can open and save a project (preview mode)", async ({ page }) => {
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "14 Harbor View Ct" });
  await expect(row.getByRole("button", { name: "Save" })).toHaveCount(0); // nothing changed yet
  await row.getByLabel("Drive folder link").fill("not a link");
  await row.getByRole("button", { name: "Save" }).click();
  await expect(row.getByRole("status")).toBeVisible();
});

test("services: each option books straight into the right choice", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("tab", { name: /Brand Content/ }).click();
  await page.getByRole("tabpanel").locator("li", { hasText: "Signature Reel + Drone" }).getByRole("link", { name: "Book" }).click();
  await expect(page).toHaveURL(/\/book/);
  await expect(page.getByRole("radio", { name: /Brand Content/ })).toBeChecked();
  await expect(page.getByLabel("Option", { exact: true })).toContainText("Signature Reel + Drone");
});

test("work films are vertical, loop silently, and unmute in place (no full screen)", async ({ page }) => {
  await page.goto("/");
  const card = page.locator("article", { hasText: "217 Steed Ln" });
  const box = await card.locator("div").first().boundingBox();
  expect(box!.height / box!.width).toBeGreaterThan(1.7);
  const video = card.locator("video");
  expect(await video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(true);
  // Bring the films on screen and let smooth scrolling settle (sound turns off when a film leaves the screen).
  await page.evaluate(() => document.getElementById("work")?.scrollIntoView());
  await expect(card).toBeInViewport();
  await page.waitForTimeout(1200);
  await card.getByRole("button", { name: /with sound/ }).click();
  await expect(card.getByRole("button", { name: /Mute 217 Steed Ln/ })).toBeVisible();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.muted)).toBe(false);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // Turning on another film's sound mutes the first.
  const other = page.locator("article", { hasText: "5944 Tomahawk St" });
  await other.getByRole("button", { name: /with sound/ }).click({ force: true });
  await expect(card.getByRole("button", { name: /with sound/ })).toBeVisible();
});

test("logo strip is wide enough to loop without a gap", async ({ page }) => {
  await page.goto("/");
  const w = await page.locator(".marquee").evaluate((el) => el.scrollWidth / 2);
  expect(w).toBeGreaterThan(await page.evaluate(() => window.innerWidth));
});

test("admin can sign in with a password from the login page", async ({ page }) => {
  await page.goto("/portal/login");
  await page.getByRole("button", { name: "Admin sign-in with password" }).click();
  await page.getByLabel("Admin email").fill("drew@avoramedia.co");
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await page.getByText("Set or change your admin password").click();
  await page.getByLabel("New password").fill("short");
  await page.getByLabel("Confirm password").fill("short");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByLabel("New password")).toBeVisible();
});

test("admin sees the client's change requests on a project, not the request form", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "1 change request" })).toBeVisible();
  await page.goto("/portal/projects/demo-1");
  await expect(page.getByRole("heading", { name: /Change requests · 1/ })).toBeVisible();
  await expect(page.getByText("Swap the kitchen shot for the wider angle.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play from 0:42" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Add a note/ })).toHaveCount(0);
  await expect(page.getByText("Need a change?")).toHaveCount(0);
});

test("clients can pause a film and pin a note to that moment", async ({ page }) => {
  await page.goto("/portal/projects/demo-1?as=client");
  await expect(page.getByText("Need a change?")).toBeVisible();
  const film = page.locator("figure", { hasText: "Listing Film 16x9" });
  await film.getByRole("button", { name: /Add a note at \d+:\d{2}/ }).click();
  const box = film.getByRole("textbox");
  await expect(box).toBeFocused();
  await box.fill("Brighten this shot a little");
  await film.getByRole("button", { name: "Save note" }).click();
  await expect(film.getByRole("status")).toHaveText("Note added (demo).");
  await expect(film.getByRole("textbox")).toHaveCount(0);
});

test("recent work moves with arrow buttons, not page scrolling", async ({ page }) => {
  await page.goto("/");
  const rail = page.locator("#work div.snap-x");
  await page.evaluate(() => document.getElementById("work")?.scrollIntoView());
  const before = await rail.evaluate((el) => el.scrollLeft);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(600);
  expect(await rail.evaluate((el) => el.scrollLeft)).toBe(before);
  const next = page.getByRole("button", { name: "More films" }).locator("visible=true");
  await next.click();
  await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before + 100);
  await expect(page.getByRole("button", { name: "Previous films" }).locator("visible=true")).toBeEnabled();
});

test("admin shows the shoot date as text and only edits it after Change", async ({ page }) => {
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "14 Harbor View Ct" });
  await expect(row.getByText("Shoot date")).toBeVisible();
  await expect(row.getByRole("combobox", { name: "Shoot day" })).toHaveCount(0);
  await row.getByRole("button", { name: "Change" }).click();
  const hidden = row.locator('input[name="shoot_at"]');
  await expect(hidden).toHaveValue(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  await pick(row, "Shoot time", /^2:30 PM/);
  await expect(hidden).toHaveValue(/T14:30$/);
  await row.getByRole("combobox", { name: "Shoot day" }).click();
  await row.getByRole("option").nth(3).click();
  await expect(row.getByRole("link", { name: /in Google Calendar/ })).toHaveAttribute("href", /calendar\.google\.com\/calendar\/r\/day\/\d{4}\/\d{2}\/\d{2}/);
  await expect(row.getByRole("button", { name: "Save" })).toBeVisible();
});

test("old Drive folders can be linked to a client from Admin", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText(/Old projects in Drive · 3 not linked yet/)).toBeVisible();
  const batch = page.locator("form", { hasText: "Link all 2" });
  await expect(batch.getByLabel("Client email for Jody Buck")).not.toHaveAttribute("required", /.*/);
  await batch.getByRole("button", { name: "Link all 2" }).click();
  await expect(page.getByText("Linked 2 (preview mode, nothing stored).")).toBeVisible();
});

test("admin can add a client's email later, Save shows only after typing", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText(/Clients · 2 · 1 without an email/)).toBeVisible();
  const row = page.locator("form", { has: page.getByLabel("Email for Jody Buck", { exact: true }) });
  await expect(row.getByRole("button", { name: "Save" })).toHaveCount(0);
  await row.getByLabel("Email for Jody Buck", { exact: true }).fill("jody@example.com");
  await row.getByRole("button", { name: "Save" }).click();
  await expect(row.getByText("Saved (preview mode, nothing stored).")).toBeVisible();
});

test("booking address suggests matches while typing", async ({ page }) => {
  await page.route("**/api/address?*", (r) => r.fulfill({ json: [{ label: "123 Main St, Bel Air, MD 21014", lat: 39.53, lon: -76.35 }, { label: "123 Main St, Towson, MD 21204", lat: 39.4, lon: -76.6 }] }));
  let slotsUrl = "";
  page.on("request", (r) => { if (r.url().includes("/api/slots")) slotsUrl = r.url(); });
  await page.goto("/book");
  await page.getByText("Real Estate", { exact: true }).click();
  await page.getByLabel("Property address").pressSequentially("123 Main", { delay: 20 });
  const opt = page.getByRole("option", { name: "123 Main St, Bel Air, MD 21014" });
  await expect(opt).toBeVisible();
  await page.getByLabel("Property address").press("ArrowDown");
  await page.getByLabel("Property address").press("Enter");
  await expect(page.getByLabel("Property address")).toHaveValue("123 Main St, Bel Air, MD 21014");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect.poll(() => slotsUrl).toContain("lat=39.53");
});

test("admin folds delivered projects by client, change requests stay up top", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: /Revision · 1/ })).toBeVisible();
  const jody = page.getByRole("button", { name: /Jody Buck 3 delivered projects/ });
  await expect(jody).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("127 Cresston Rd")).toHaveCount(0);
  await jody.click();
  await expect(page.getByText("127 Cresston Rd")).toBeVisible();
});

test("admin can put a booked shoot on the calendar", async ({ page }) => {
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "14 Harbor View Ct" });
  await row.getByRole("button", { name: /Add to my calendar/ }).click();
  await expect(row.getByText("Added to your calendar (preview mode, nothing stored).")).toBeVisible();
});

test("a change request puts the project in Revision until Drew re-delivers", async ({ page }) => {
  await page.goto("/portal/projects/demo-1?as=client");
  await expect(page.getByText(/Revision in progress/)).toBeVisible();
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "217 Steed Ln" });
  await expect(row.getByText("Revision", { exact: true })).toBeVisible();
  await expect(row.getByLabel("Status")).toHaveText(/revision/i);
  await expect(page.getByRole("tab", { name: /Revision/ })).toContainText("1");
  await expect(page.getByRole("tab", { name: /Requests|New requests/ })).toHaveCount(0);
  await row.getByRole("button", { name: /Revision delivered/ }).click();
  await expect(row.getByText("Revision delivered (preview mode, nothing stored).")).toBeVisible();
});

test("admin can open any client's portal as they see it", async ({ page }) => {
  await page.goto("/admin");
  await page.locator("div", { has: page.getByLabel("Email for Jody Buck", { exact: true }) }).getByRole("link", { name: "View as client" }).last().click();
  await expect(page.getByText(/exactly what/)).toContainText("Jody Buck");
  await expect(page.getByRole("heading", { name: /Hi, Jody/ })).toBeVisible();
  await expect(page.locator("main ul > li")).toHaveCount(3);
  await page.goto("/admin");
  await page.locator("form", { hasText: "14 Harbor View Ct" }).getByRole("link", { name: "Client view" }).click();
  await expect(page.getByText(/Client view\. This is what your client sees/)).toBeVisible();
});

test("status list has no requested/cancelled; Cancel shoot asks once, then cancels", async ({ page }) => {
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "14 Harbor View Ct" });
  await row.getByLabel("Status").click();
  await expect(row.getByRole("option")).toHaveText(["scheduled", "shot", "editing", "delivered"]);
  await page.keyboard.press("Escape");
  await row.getByRole("button", { name: "Cancel shoot" }).click();
  await row.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(row.getByText("Cancelled (preview mode, nothing stored).")).toBeVisible();
});

test("monthly plan: Admin sets reels per month, client sees what's left this month", async ({ page }) => {
  await page.goto("/portal");
  const plan = page.getByRole("region", { name: "Your monthly plan" });
  await expect(plan).toContainText(/3 reels left this month/);
  await expect(plan).toContainText("1/4");
  await page.goto("/admin");
  await expect(page.getByText("Monthly clients")).toBeVisible();
  await expect(page.getByText(/1 of 4 reels this/).first()).toBeVisible();
  const reels = page.getByLabel("Reels per month for Jody Buck");
  await reels.fill("6");
  const form = page.locator("form", { has: reels });
  await form.getByRole("button", { name: "Save plan" }).click();
  await expect(form.getByRole("status")).toHaveText(/6-reel monthly plan/);
});

test("Add a project: pick a current client or add a new one, with monthly packages", async ({ page }) => {
  await page.goto("/admin");
  await page.getByText(/Add a project for a client/).click();
  await pick(page, "Client", /^Jody Buck/);
  await expect(page.getByLabel("New client's name")).toHaveCount(0);
  await page.getByLabel("Address", { exact: true }).fill("9 Test Ct");
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByText("Added (preview mode, nothing stored).")).toBeVisible();
  await pick(page, "Package", /^Monthly content \(this month\)/);
  await expect(page.getByLabel("Address", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByText("Started this month (preview mode, nothing stored).")).toBeVisible();
  await pick(page, "Client", /New client/);
  await expect(page.getByLabel("New client's name")).toBeVisible();
});

test("monthly: one project per month, reels move with + / −, kept apart from one-offs", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("tab", { name: /Monthly/ })).toContainText("1");
  const row = page.locator("form", { hasText: "Monthly content" }).filter({ has: page.getByRole("button", { name: "Next reel done" }) });
  await expect(row.getByText("1 of 4 done")).toBeVisible();
  await row.getByRole("button", { name: "Next reel done" }).click();
  await expect(row.getByText("2 of 4 done")).toBeVisible();
  // Extra reels for this month only
  await row.getByRole("button", { name: "+ Add a reel this month" }).click();
  await expect(row.getByText("2 of 5 done")).toBeVisible();
  await expect(row.getByText(/5 reels this month/)).toBeVisible();
  await row.getByRole("button", { name: "Remove one" }).click();
  await expect(row.getByText("2 of 4 done")).toBeVisible();
  await page.goto("/portal");
  await expect(page.getByRole("heading", { name: /Monthly content/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /One-off projects/ })).toBeVisible();
});

test("admin can delete a project after confirming", async ({ page }) => {
  await page.goto("/admin");
  const row = page.locator("form", { hasText: "5944 Tomahawk St" });
  await row.getByRole("button", { name: "Delete 5944 Tomahawk St" }).click();
  await row.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByText(/5944 Tomahawk St: Deleted/)).toBeVisible();
});

test("scripts: Drew writes each reel's script, the client approves or asks for changes", async ({ page }) => {
  await page.goto("/portal/projects/demo-m1");
  const s = page.locator("#scripts");
  await expect(s.getByRole("tab", { name: /Reel 1 ✓/ })).toBeVisible();
  await expect(s.getByRole("tab", { name: "Reel 2", selected: true })).toBeVisible();
  const save = s.getByRole("button", { name: "Save Reel 2 script" });
  await expect(save).toBeDisabled();
  await s.getByLabel("Script").fill("HOOK: New hook");
  await save.click();
  await expect(s.getByRole("status")).toHaveText(/saved/);
  await s.getByRole("tab", { name: "Reel 3" }).click();
  await expect(s.getByText("Not written yet")).toBeVisible();

  await page.goto("/portal/projects/demo-m1?as=client");
  await expect(s.getByText("Market update: December")).toBeVisible();
  await s.getByRole("button", { name: "Request changes" }).click();
  await s.getByLabel("What should we change?").fill("Mention the open house");
  await s.getByRole("button", { name: "Send changes" }).click();
  await expect(s.getByRole("status")).toHaveText(/Sent/);
  await s.getByRole("tab", { name: /Reel 1/ }).click();
  await expect(s.getByText("Approved ✓")).toBeVisible();
  await expect(s.getByRole("button", { name: "Approve script" })).toHaveCount(0);
});

test("booking fills in a signed-in client's details", async ({ page }) => {
  await page.goto("/book?type=brand&as=client");
  await expect(page.getByText("Filled in from your client account")).toBeVisible();
  await expect(page.getByLabel("Your name")).not.toHaveValue("");
  await expect(page.getByLabel("Email")).toHaveValue(/@/);
  await page.goto("/book?type=brand");
  await expect(page.getByLabel("Your name")).toHaveValue("");
  await page.goto("/book?type=plans");
  await expect(page.getByText("Starting at", { exact: true })).toBeVisible();
  await expect(page.getByText("$1,000", { exact: true })).toBeVisible();
});
