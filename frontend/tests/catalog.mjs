// Run from frontend with Next.js running and Chrome + puppeteer-core available.
// All API calls are intercepted. No account or database required.
import { createRequire } from "node:module";
import assert from "node:assert/strict";
import fs from "node:fs";
const puppeteer = createRequire(import.meta.url)(
  process.env.PUPPETEER_CORE_PATH || "puppeteer-core",
);
const doc = fs.readFileSync(
  new URL("../../backend/API_REFERENCE.md", import.meta.url),
  "utf8",
);
const example = (heading) =>
  JSON.parse(
    doc
      .split("### " + heading + "\n")[1]
      .split("**Response")[1]
      .split("```json")[1]
      .split("```")[0],
  ).data;
let business = example("Get business"),
  drafts = example("List pending drafts").slice(1),
  products = [
    {
      ...example("List approved products")[0],
      id: "old",
      name: "Hidden item",
      status: "INACTIVE",
    },
  ];
const base = process.env.TEST_ORIGIN || "http://localhost:5173";
(async () => {
  const browser = await puppeteer.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    await p.setViewport({ width: 1280, height: 900 });
    const problems = [];
    p.on("pageerror", (e) => problems.push(e.message));
    await p.setRequestInterception(true);
    const created = example("Create product draft");
    let failOnce = true;
    p.on("request", async (r) => {
      const path = new URL(r.url()).pathname;
      if (!path.startsWith("/api/")) return r.continue();
      const headers = {
        "Access-Control-Allow-Origin": base,
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "content-type",
        "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      };
      if (r.method() === "OPTIONS") return r.respond({ status: 204, headers });
      const req = r.method() + " " + path.replace("/api/v1", ""),
        body = JSON.parse(r.postData() || "{}");
      let data,
        status = 200;
      try {
        switch (req) {
          case "GET /users/me":
            data = { business, productCount: products.length };
            break;
          case "GET /business":
            data = business;
            break;
          case "GET /catalog/drafts":
            data = drafts;
            break;
          case "GET /catalog/products":
            data = products;
            break;
          case "POST /catalog/drafts":
            assert.deepEqual(body, { transcript: "20 milk packets" });
            data = { ...created, category: null, categoryId: null };
            drafts.unshift(data);
            status = 201;
            break;
          case "PATCH /catalog/drafts/" + created.id:
            assert.deepEqual(body, { transcript: "Dairy, zero stock" });
            data = example("Update product draft");
            data.draft.stock = 0;
            data.draft.revisionCount = 3;
            data.remainingRevisions = 0;
            data.canVoiceUpdate = false;
            drafts[0] = data.draft;
            break;
          case "POST /catalog/drafts/approve/" + created.id:
            assert(!r.postData());
            if (failOnce) {
              failOnce = false;
              status = 409;
              break;
            }
            data = { ...example("Approve product draft"), stock: 0 };
            products.unshift(data);
            drafts.shift();
            break;
          case "POST /catalog/drafts/55555555-5555-4555-8555-555555555555/discard":
            assert(!r.postData());
            data = example("Discard product draft");
            drafts = [];
            break;
          case "PATCH /business":
            assert.deepEqual(body, { name: "New name" });
            business = data = { ...business, ...body };
            break;
          case "PATCH /business/categories/" + business.categoryOptions[0].id:
            assert.deepEqual(body, { name: "Fresh Dairy" });
            data = { id: business.categoryOptions[0].id, name: body.name };
            break;
          default:
            throw Error("unexpected " + req);
        }
      } catch (e) {
        problems.push(e.message);
        status = 400;
      }
      return r.respond({
        status,
        headers,
        contentType: "application/json",
        body: JSON.stringify({
          success: status < 300,
          data,
          message: "Draft changed",
        }),
      });
    });
    const wait = (s) => p.waitForSelector(s),
      click = async (s) => {
        await wait(s);
        await p.click(s);
      },
      text = (s) => p.$eval(s, (e) => e.innerText),
      tab = (n) => click(".tabs button:nth-child(" + n + ")");
    await p.goto(base + "/dashboard");
    await wait(".composer");
    await p.type("textarea", "20 milk packets");
    await click(".send");
    await wait(".review");
    assert(await p.$(".decisions .btn:disabled"));
    assert.match(await text(".review"), /Category missing/);
    await click(".decisions button:nth-child(2)");
    await wait("textarea");
    await p.type("textarea", "Dairy, zero stock");
    await click(".send");
    await wait(".decisions .btn:enabled");
    assert.match(await text(".review"), /0 in stock/);
    assert.equal(await p.$$(".decisions button").then((x) => x.length), 2);
    await click(".decisions .btn");
    await wait("[role=alert]");
    assert(await p.$(".review"));
    await click(".decisions .btn");
    await wait(".composer");
    await p.reload();
    await click(".pending .row");
    await click(".decisions button:last-child");
    await wait(".composer");
    assert.equal(drafts.length, 0);
    await p.evaluate(
      (id) =>
        localStorage.setItem(
          "inventory:" + id,
          JSON.stringify([{ name: "Legacy item", stock: 5, price: "20" }]),
        ),
      business.id,
    );
    await tab(2);
    await wait("details summary");
    assert.match(await text("details"), /Earlier browser inventory/);
    await wait(".finder");
    assert.match(await text(".desk"), /Hidden item/);
    await p.select("[aria-label=Status]", "empty");
    assert.doesNotMatch(await text(".desk"), /Hidden item/);
    await tab(3);
    await wait(".cards");
    assert.doesNotMatch(await text(".showcase"), /Earlier browser inventory/);
    assert.doesNotMatch(await text(".showcase"), /Hidden item/);
    assert.match(await text(".showcase"), /Out of stock/);
    await p.emulateMediaType("print");
    assert.equal(
      await p.$eval(".tabs", (e) => getComputedStyle(e).display),
      "none",
    );
    await p.emulateMediaType("screen");
    await tab(4);
    await wait("[name=city]");
    async function replace(sel, v) {
      await p.$eval(sel, (e) => e.select());
      await p.keyboard.type(v);
    }
    await replace("input[name=name]", "New name");
    await click(".desk form .btn");
    await p.waitForFunction(
      () => document.querySelector("h1").innerText === "New name",
    );
    await replace('[aria-label="Rename Dairy"]', "Fresh Dairy");
    await click(".paper form.bar button");
    await wait('[aria-label="Rename Fresh Dairy"]');
    await tab(3);
    assert.match(await text(".showcase"), /Fresh Dairy/);
    await p.setViewport({ width: 375, height: 800 });
    await p.goto(base + "/catalog");
    await wait(".cards");
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      375,
    );

    assert.deepEqual(problems, []);
    console.log("PASS");
  } finally {
    await browser.close();
  }
})();
