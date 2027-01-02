import { expect, test } from "@playwright/test";
import { addHome, checkPage, lastMail, linkIn, newEmail, password, quietLink, restFine, signIn, signUp } from "./helpers";

const picture = "src/product/sample/outlet.jpg";
// Each run has its own address, so the sign-up limit does not stop the tests.
let n = 0;
test.beforeEach(async ({ context }, info) => { await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.${info.project.name === "phone" ? 2 : 1}.${info.workerIndex % 250}.${++n}` }); });

test("walk a home with no signal, then hand over the repairs and get proof back", async ({ page, context, browser }) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await signUp(page);
  await expect(page.getByRole("heading", { name: "Add your first home" })).toBeVisible();
  await addHome(page);
  await checkPage(page);
  await page.getByRole("link", { name: "Walk this home" }).click();
  await expect(page.getByText("This phone is ready to work with no signal.")).toBeVisible({ timeout: 20_000 });
  await checkPage(page);

  // The signal goes, and the page is opened again from nothing.
  await context.setOffline(true);
  await page.goto("/walk");
  await page.getByRole("button", { name: /Maple Street/ }).click();
  await expect(page.getByText("No signal. Everything is saved on this phone.")).toBeVisible();
  await page.getByRole("button", { name: /^Kitchen/ }).click();
  const outlet = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /outlets, switches/i }) });
  await outlet.getByRole("button", { name: "Problem" }).click();
  await expect(outlet.getByText("Pick at least one.")).toBeVisible();
  await outlet.getByLabel("A cover is missing, a gap is wider than half an inch, or a wire shows").check();
  // Two quick taps before the phone has saved the first: both count.
  await outlet.evaluate((li) => { const b = li.querySelectorAll<HTMLInputElement>("input[type=checkbox]"); b[0]!.click(); b[2]!.click(); });
  await expect(outlet.getByRole("checkbox", { checked: true })).toHaveCount(3);
  await outlet.getByRole("checkbox").nth(0).uncheck(); await outlet.getByRole("checkbox").nth(2).uncheck();
  await outlet.getByLabel("Note, such as where").fill("Left of the sink");
  await outlet.getByLabel("Add a photo").setInputFiles(picture);
  await expect(outlet.getByRole("img")).toBeVisible();
  await checkPage(page);
  await restFine(page);
  await expect(page.getByText("1 photo waiting.")).toBeVisible();

  // Closing the page mid-walk loses nothing.
  await page.goto("/walk");
  await page.getByRole("button", { name: /Maple Street.*answered/ }).click();
  await expect(page.getByRole("button", { name: /^Kitchen.*All answered, 1 problem/ })).toBeVisible();
  for (const name of await page.locator(".rows .row strong").allInnerTexts()) {
    const row = page.getByRole("button", { name: new RegExp(`^${name}`) });
    if ((await row.innerText()).includes("All answered")) continue;
    await row.click(); await restFine(page); await page.getByRole("button", { name: "All rooms" }).click();
  }
  await page.getByRole("button", { name: "See what you found" }).click();
  await expect(page.getByRole("heading", { name: "1 thing likely to fail this home" })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: "Finish this walk" }).click();
  await expect(page.getByText("Finished and saved on this phone.")).toBeVisible();

  // The signal returns.
  await context.setOffline(false);
  await page.getByRole("link", { name: "Open the photo report" }).click({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Kitchen: Cover is missing or broken, or a wire shows" })).toBeVisible();
  await expect(page.getByText("Left of the sink")).toBeVisible();
  const img = page.getByRole("img", { name: /photo 1/ });
  await expect.poll(() => img.evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThan(100);
  await checkPage(page);
  const pdf = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download as PDF" }).click();
  expect((await pdf).suggestedFilename()).toMatch(/^Maple-Street-walk-.*\.pdf$/);

  // Hand it to someone without an account.
  await page.goto("/app/repairs");
  await expect(page.locator(".jobs > li")).toHaveCount(1);
  await page.locator(".jobs input[type=checkbox]").check();
  await page.getByLabel("Helper's name").fill("Sam");
  await page.getByRole("button", { name: "Make a link for them" }).click();
  const url = await page.locator("code").first().innerText();
  const other = await browser.newContext(), helper = await other.newPage();
  const res = await helper.goto(url);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex");
  await expect(helper.getByRole("heading", { name: "Repairs for Sam" })).toBeVisible();
  await expect.poll(() => helper.getByRole("img", { name: /^Before/ }).first().evaluate((x: HTMLImageElement) => { x.scrollIntoView(); return x.naturalWidth; })).toBeGreaterThan(100);
  await checkPage(helper); await quietLink(helper.request, url);
  expect(await (await helper.request.get(url)).text()).not.toMatch(/voucher|HUD|section 8|housing/i);
  await helper.getByLabel("Note for the owner").fill("New cover fitted");
  await helper.getByLabel("Add an after photo").setInputFiles(picture);
  await expect(helper.getByRole("heading", { name: "After" })).toBeVisible();
  await helper.getByRole("button", { name: "Mark as done" }).click();
  await expect(helper.getByText("All done. Thank you.")).toBeVisible();

  await page.goto("/app/repairs");
  await page.getByText("Done, 1").click();
  await expect(page.getByText(/Sam \(by link\)/)).toBeVisible();
  await expect(page.getByText("New cover fitted")).toBeVisible();
  await page.getByRole("button", { name: "Switch off" }).click();
  await expect(page.getByRole("button", { name: "Make a link" })).toBeVisible();
  expect((await helper.goto(url))!.status()).toBe(404);
  await other.close();
  expect(errors).toEqual([]);
});

test("a repair marked as done shows both photos in the Done list and in the report", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const loaded = (name: RegExp) => expect.poll(() => page.getByRole("img", { name }).first().evaluate((x: HTMLImageElement) => { x.scrollIntoView(); return x.naturalWidth; })).toBeGreaterThan(100);
  const pair = async () => {
    await loaded(/^Before: /); await loaded(/^After: /);
    const both = page.locator(".pair").filter({ has: page.getByRole("img", { name: /^After: / }) }).first();
    const a = (await both.getByRole("img", { name: /^Before: / }).first().boundingBox())!, b = (await both.getByRole("img", { name: /^After: / }).first().boundingBox())!;
    if (page.viewportSize()!.width > 700) { expect(b.x).toBeGreaterThan(a.x + a.width - 1); expect(Math.abs(b.y - a.y)).toBeLessThan(2); } else { expect(b.y).toBeGreaterThan(a.y + a.height); expect(Math.abs(b.x - a.x)).toBeLessThan(2); }
  };
  await page.goto("/");
  await page.getByRole("button", { name: "Try it with a sample home" }).first().click();
  await page.waitForURL("**/app");

  // The sample already has one finished repair with a drawing from before and after.
  await page.goto("/app/repairs");
  await page.getByText("Done, 1").click();
  const done = page.locator(".jobs.done > li");
  await expect(done).toContainText("Bedroom 1");
  await expect(done).toContainText("The latch is snapped off.");
  await expect(done.getByText(/^Walk of /)).toBeVisible();
  await expect(done.getByText(/^Added /)).toBeVisible();
  await pair(); await checkPage(page);

  // Picking repairs: the count and the form stand apart.
  await page.locator(".jobs input[type=checkbox]").first().check();
  const count = (await page.getByText("1 picked").boundingBox())!, label = (await page.getByText("Helper's name").boundingBox())!;
  expect(label.x >= count.x + count.width + 8 || label.y >= count.y + count.height).toBe(true);
  await checkPage(page);
  await page.locator(".jobs input[type=checkbox]").first().uncheck();

  // One without an after photo, then one with.
  const job = (name: string) => page.locator(".jobs:not(.done) > li").filter({ hasText: name });
  await job("Smoke alarm is missing").getByRole("button", { name: "Mark as done" }).click();
  await page.getByText("Done, 2").click();
  await expect(done.filter({ hasText: "Smoke alarm is missing" })).toContainText("No photo from after the repair.");
  await job("Handrail is loose").getByLabel("Add an after photo").setInputFiles(picture);
  await expect(job("Handrail is loose").getByRole("heading", { name: "After" })).toBeVisible();
  await job("Handrail is loose").getByRole("button", { name: "Mark as done" }).click();
  await page.getByText("Done, 3").click();
  const rail = done.filter({ hasText: "Handrail is loose" });
  await expect(rail).toContainText("Basement and utilities");
  await expect(rail.getByRole("img")).toHaveCount(2);
  // An owner can take one photo off for good. The page asks first, and history says who did it.
  await rail.getByRole("button", { name: "Remove after photo 1" }).click();
  await expect(rail.getByText("Remove this photo for good?")).toBeVisible(); await checkPage(page);
  await rail.getByRole("button", { name: "Keep it" }).click();
  await expect(rail.getByRole("img")).toHaveCount(2);

  await page.goto("/app");
  await page.getByRole("link", { name: "Maple Street", exact: true }).click();
  await page.getByRole("link", { name: "Photo report" }).click();
  await expect(page.getByRole("heading", { name: "4 things likely to fail this home" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Open: 5 (4 likely to fail, 1 note only)" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Marked as repaired: 3" })).toBeVisible();
  await expect(page.getByText("Nobody from the housing authority has checked them.")).toBeVisible();
  const story = page.getByRole("article").filter({ hasText: "Handrail is loose" });
  await expect(story).toContainText(/Repaired\. Marked as done on .+ by /);
  await expect(story.getByRole("img")).toHaveCount(2);
  await pair(); await checkPage(page);

  // Deleting the walk keeps the photos of finished repairs, and says so first.
  await page.goto("/app"); await page.getByRole("link", { name: "Maple Street", exact: true }).click();
  const walk = page.getByRole("listitem").filter({ has: page.getByRole("link", { name: "Photo report" }) });
  await walk.getByRole("button", { name: "Delete" }).click();
  await expect(walk).toContainText("3 repairs that were marked as done stay, with their photos from this walk. Those go when an owner deletes the repair, or this home.");
  await checkPage(page);
  await walk.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByText("No walks yet.")).toBeVisible();
  await page.getByText("Done, 3").click();
  await expect(rail.getByRole("img")).toHaveCount(2);
  await expect(rail.getByText(/^Walk of /)).toBeVisible();
  await pair();
  await rail.getByRole("button", { name: "Remove before photo 1" }).click();
  await rail.getByRole("button", { name: "Yes, remove before photo 1" }).click();
  await page.getByText("Done, 3").click();
  await expect(rail).toContainText("No photo from before the repair.");
  await expect(rail.getByRole("img")).toHaveCount(1);
  await page.goto("/app/history");
  await expect(page.getByText(/removed a photo from: .*Handrail is loose.*before photo/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("a second phone carries on the same walk", async ({ page, browser }) => {
  const email = await signUp(page);
  await addHome(page);
  await page.getByRole("link", { name: "Walk this home" }).click();
  await page.getByRole("button", { name: /Maple Street/ }).click();
  await page.getByRole("button", { name: /^Kitchen/ }).click();
  await restFine(page);
  await expect(page.getByText("Saved to your account")).toBeVisible({ timeout: 15_000 });
  const second = await browser.newContext(), b = await second.newPage();
  await signIn(b, email);
  await b.goto("/walk");
  await b.getByRole("button", { name: /Maple Street.*answered/ }).click();
  await expect(b.getByRole("button", { name: /^Kitchen.*All answered/ })).toBeVisible();
  await b.getByRole("button", { name: /^Bathroom/ }).click();
  await restFine(b);
  // The page still says "Saved" from before for a moment, so wait for the new answers to be sent.
  await expect(b.getByText("Sending to your account")).toBeVisible();
  await expect(b.getByText("Saved to your account")).toBeVisible({ timeout: 15_000 });
  await page.goto("/walk");
  await page.getByRole("button", { name: /Maple Street.*answered/ }).click();
  await expect(page.getByRole("button", { name: /^Bathroom.*All answered/ })).toBeVisible({ timeout: 15_000 });
  await second.close();
});

test("an answer we have reworded since is asked again, and a home says which standard it is walked by", async ({ page }) => {
  await signUp(page);
  await addHome(page);
  const homeId = page.url().split("/").pop()!, id = crypto.randomUUID();
  await expect(page.getByText(/^Questions follow NSPIRE/)).toBeVisible();
  const at = new Date(Date.now() - 60_000).toISOString();
  const res = await page.request.put(`/api/walks/${id}`, { headers: { origin: new URL(page.url()).origin }, data: { homeId, walkedOn: at.slice(0, 10), finished: false, answers: [{ placeId: "kitchen", checkId: "outlets", state: "problem", faults: ["elec.damaged"], note: "By the sink", photos: [], at, by: "Ann" }] } });
  expect(res.status()).toBe(200);
  await page.goto("/walk");
  await page.getByRole("button", { name: /Maple Street.*answered/ }).click();
  await page.getByRole("button", { name: /^Kitchen/ }).click();
  const outlet = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: /outlets, switches/i }) });
  await expect(outlet.getByText("You picked: An outlet, switch or its cover is broken.")).toBeVisible();
  await checkPage(page);
  await page.screenshot({ path: `test-results/again-${page.viewportSize()!.width}.png` });
  // The rest can be called fine in one go. The problem isn't part of the rest.
  await expect(page.getByText("19 of 19 left.")).toBeVisible();
  await page.getByRole("button", { name: "The other 18 are fine" }).click();
  await page.getByRole("button", { name: "Yes, they're fine" }).click();
  await expect(page.getByText("1 of 19 left.")).toBeVisible();
  await expect(outlet.getByText("You picked: An outlet, switch or its cover is broken.")).toBeVisible();
  await expect(page.getByRole("button", { name: /(other|last).*fine/ })).toHaveCount(0);
  await outlet.getByLabel("A cover is missing, a gap is wider than half an inch, or a wire shows").check();
  await expect(outlet.getByText("You picked:")).toHaveCount(0);
  await expect(outlet.getByRole("checkbox", { checked: true })).toHaveCount(1);
  await expect(page.getByText("Saved to your account")).toBeVisible({ timeout: 15_000 });
});

test("signing out warns about work that isn't saved yet, and clears the phone", async ({ page, context }) => {
  await signUp(page);
  await addHome(page);
  await page.getByRole("link", { name: "Walk this home" }).click();
  await expect(page.getByText("This phone is ready to work with no signal.")).toBeVisible({ timeout: 20_000 });
  // The account can be reached, but it won't take walks.
  await context.route("**/api/walks/**", (r) => r.fulfill({ status: 500, json: { error: "Busy" } }));
  await page.getByRole("button", { name: /Maple Street/ }).click();
  await page.getByRole("button", { name: /^Kitchen/ }).click();
  await restFine(page);
  await page.goto("/app");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("hasn't been saved to your account")).toBeVisible();
  await page.getByRole("button", { name: "Stay signed in" }).click();
  await context.unroute("**/api/walks/**");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/walk");
  await expect(page.getByRole("heading", { name: "Get this phone ready" })).toBeVisible();
});

test("a pasted letter becomes repairs with a countdown", async ({ page }) => {
  await signUp(page);
  await addHome(page);
  await page.getByRole("link", { name: "Add an inspector's letter" }).click();
  await page.getByRole("button", { name: "Read the letter" }).click();
  await expect(page.getByText("Paste or type at least one item")).toBeVisible();
  await page.getByLabel("What the letter says").fill("Dear property owner,\n1. Hallway - smoke detector missing\n2. Toilet is loose at the base\n3. Purple gnome in yard");
  await page.getByRole("button", { name: "Read the letter" }).click();
  await expect(page.getByLabel("Closest item on HUD's checklist").first()).toHaveValue("smoke.missing");
  await expect(page.getByLabel("Closest item on HUD's checklist").nth(1)).toHaveValue("toilet.loose");
  await checkPage(page);
  await page.getByRole("button", { name: /^Save 2 repairs/ }).click();
  await expect(page.getByText("2 items, 0 done.")).toBeVisible();
  await expect(page.getByText(/2[34] hours left/)).toBeVisible();
  await expect(page.getByText(/(29|30) days left/)).toBeVisible();
  await checkPage(page);
  await page.goto("/app");
  await expect(page.getByText(/1 repair from the inspector's letter due by/)).toBeVisible();
});

test("a member can open finished work again, and only an owner can delete it", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signUp(page); await addHome(page);
  const url = page.url(), headers = { origin: new URL(url).origin }, guest = newEmail("guest");
  const sent = await page.request.post(`/api/homes/${url.split("/").at(-1)}/letters`, { headers, data: { notifiedAt: new Date().toISOString(), extendedTo: null, lines: [{ text: "Porch rail loose", def: null, severity: "moderate", trade: "handyman" }] } });
  expect(sent.status()).toBe(200);
  await page.reload(); await page.getByRole("button", { name: "Mark as done" }).click(); await expect(page.getByText("Done, 1")).toBeVisible();
  await page.goto("/app/settings"); await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();

  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest))); await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click(); await theirs.waitForURL("**/app");
  await theirs.goto(url); await theirs.getByText("Done, 1").click(); await theirs.getByRole("button", { name: "Not done after all" }).click();
  await theirs.getByRole("button", { name: "Edit" }).click();
  await expect(theirs.getByText("This repair was marked as done once, so it and its photos from then are proof. Only an owner can delete it. Ask Owner.")).toBeVisible();
  await expect(theirs.getByText("This letter has repairs that were marked as done. Only an owner can delete it. Ask Owner.")).toBeVisible();
  await expect(theirs.getByRole("button", { name: /^Delete (letter|this repair)$/ })).toHaveCount(0);
  await theirs.getByText("Put away or delete this home").click(); await expect(theirs.getByText("This home has repairs that were marked as done. Only an owner can delete it. Ask Owner. You can put it away.")).toBeVisible();
  await expect(theirs.getByRole("button", { name: "Delete home" })).toHaveCount(0); await expect(theirs.getByRole("button", { name: "Put away", exact: true })).toBeVisible();
  await checkPage(theirs); await other.close();

  await page.goto(url); await page.getByRole("button", { name: "Delete letter" }).click(); await expect(page.getByText("1 was marked as done.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Keep it" }).click();
  await page.getByRole("button", { name: "Edit" }).click(); await page.getByRole("button", { name: "Delete this repair" }).click();
  await expect(page.getByText("Delete this repair for good?")).toBeVisible(); await checkPage(page);
  await page.getByRole("button", { name: "Yes, delete this repair" }).click(); await expect(page.getByText("Porch rail loose")).toHaveCount(0);
});

test("accounts: invite, reset, export and delete", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const email = await signUp(page);
  await addHome(page);
  const guest = newEmail("guest");
  await page.getByRole("link", { name: "Workspace" }).click();
  await page.getByLabel("Email of the person to invite").fill(guest);
  await page.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(page.getByText(guest)).toBeVisible();
  const other = await browser.newContext(), theirs = await other.newPage();
  await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Corner Shop" })).toBeVisible();
  await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest");
  await theirs.getByLabel("Password").fill(password);
  await theirs.getByRole("button", { name: "Create account and join" }).click();
  await expect(theirs.getByRole("link", { name: "Maple Street", exact: true })).toBeVisible();
  await theirs.goto("/app/settings");
  await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0);
  await expect(theirs.getByText("An owner can change it.")).toBeVisible();
  await other.close();
  const box = page.getByRole("combobox", { name: "Time zone" });
  await expect(box).toHaveValue(Intl.DateTimeFormat().resolvedOptions().timeZone); // From the browser.
  await box.selectOption({ label: "Hawaii" }); await page.getByRole("button", { name: "Save time zone" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.reload(); await expect(box).toHaveValue("Pacific/Honolulu"); await checkPage(page);
  await page.goto("/app/history"); await expect(page.getByText("changed the time zone")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");
  await page.goto("/forgot");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email)));
  await page.getByLabel("New password").fill("a brand new password");
  await page.getByRole("button", { name: "Save new password" }).click();
  await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password");
  await expect(page.getByRole("link", { name: "Maple Street", exact: true })).toBeVisible();
  await page.goto("/app/history");
  await expect(page.getByText("added a home: Maple Street")).toBeVisible();
  await page.goto("/app/settings");
  const zip = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download everything" }).click();
  expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click();
  await page.getByRole("button", { name: "Yes, delete workspace" }).click();
  await page.waitForURL("**/welcome");
  await checkPage(page);
});

test("the sample opens in one click, is marked, and every screen of it is accessible", async ({ page }) => {
  await page.goto("/");
  for (const spot of ["Outlet", "Smoke alarm", "Window", "Handrail", "Water heater"]) {
    await page.getByRole("button", { name: spot, exact: true }).click();
    await page.getByRole("button", { name: "Problem", exact: true }).click();
    await expect(page.getByText("Added to your repair list:")).toBeVisible();
  }
  await expect(page.getByText("You found all 5.")).toBeVisible();
  // The last label fades in, and half faded it has too little contrast.
  await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished)));
  await checkPage(page);
  await page.getByRole("button", { name: "Try it with a sample home" }).first().click();
  await page.waitForURL("**/app");
  await expect(page.getByText("This is made-up sample data")).toBeVisible();
  await checkPage(page);
  await page.getByRole("link", { name: "Maple Street", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Maple Street", level: 1 })).toBeVisible();
  await checkPage(page);
  await page.getByRole("button", { name: "Edit" }).first().click();
  await checkPage(page);
  await page.getByRole("link", { name: "Photo report" }).click();
  await expect(page.getByRole("heading", { name: /Photo report/ })).toBeVisible();
  await checkPage(page);
  for (const path of ["/app/repairs", "/app/history", "/app/settings"]) { await page.goto(path); await checkPage(page); }
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every other page is accessible, titled and fits the screen", async ({ page }) => {
  test.setTimeout(120_000);
  const titles = new Set<string>(), site = ["/", "/how", "/pricing", "/checklist", "/method", "/help", "/contact", "/privacy", "/terms"];
  for (const path of [...site, "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page", "/walk"]) { await page.goto(path); await checkPage(page); if (site.includes(path)) { titles.add(await page.title()); expect(await page.locator("meta[name=description]").getAttribute("content"), path).toBeTruthy(); } }
  expect(titles.size).toBe(site.length);
  await page.goto("/");
  if (page.viewportSize()!.width < 700) { await page.getByText("Menu", { exact: true }).click(); await checkPage(page); }
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Pricing" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /One price a year/ })).toBeVisible();
  await expect(page.locator("details.menu")).not.toHaveAttribute("open");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Pat");
  await page.getByLabel("Your email").fill("pat@example.com");
  await page.getByLabel("Message").fill("My housing authority asks for something else.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("We have your message")).toBeVisible();
  expect(lastMail("owner@example.com")).toContain("asks for something else");
  await page.goto("/checklist");
  await page.getByLabel("Find an item").fill("smoke alarm");
  await expect(page.getByRole("status")).toHaveText(/^[1-9]\d? items?$/);
  await signUp(page);
  for (const path of ["/app", "/app/homes/new", "/app/repairs", "/app/history", "/app/settings", "/app/account"]) { await page.goto(path); await checkPage(page); }
});
