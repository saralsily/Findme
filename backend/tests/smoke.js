// Runs against a dedicated temporary local MongoDB database, never findme_db.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");
const net = require("node:net");
const crypto = require("node:crypto");
const mongoose = require("mongoose");

async function test(base) {
  let count = 0;
  async function api(route, status, method = "GET", token, body) {
    const response = await fetch(base + route, {
      method,
      headers: {
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...(body === undefined ? {} : { "Content-Type": "application/json" })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json();
    assert.equal(response.status, status, method + " " + route + ": " + JSON.stringify(data));
    count++;
    return data;
  }
  const stamp = crypto.randomBytes(5).toString("hex");
  const password = "LocalTestPwd123!";
  const makeUser = async name => api("/api/auth/register", 201, "POST", null,
    { name, email: name + stamp + "@example.com", password });
  const finder = await makeUser("finder");
  const owner = await makeUser("owner");
  const other = await makeUser("other");
  await api("/api/auth/register", 409, "POST", null, { name: "Duplicate", email: owner.user.email, password });
  await api("/api/auth/login", 401, "POST", null, { email: owner.user.email, password: "IncorrectPassword" });
  const session = await api("/api/auth/login", 200, "POST", null, { email: owner.user.email, password });
  assert.equal(session.user.id, owner.user.id);
  assert.equal((await api("/api/auth/me", 200, "GET", owner.token)).user.id, owner.user.id);
  await api("/api/reports/my", 401);
  assert.equal((await api("/api/reports/my", 200, "GET", finder.token)).reports.length, 0);

  const item = { title: "Test headphones", category: "سماعات", location: "المكتبة", eventTime: new Date().toISOString() };
  const { report: lost } = await api("/api/reports", 201, "POST", owner.token, { ...item, type: "lost" });
  const { report: found } = await api("/api/reports", 201, "POST", finder.token, { ...item,
    type: "found", custody: "held", currentLocation: "مع الطالبة", verificationQuestion: "ما لون الملصق؟",
    custodyUpdatedAt: new Date().toISOString(), image: "data:image/png;base64,iVBORw0KGgo=" });
  assert.ok(found.id && lost.id);
  assert.equal((await api("/api/reports/my?type=lost", 200, "GET", owner.token)).reports[0].id, lost.id);
  await api("/api/reports/" + found.id + "/status", 403, "PATCH", owner.token, { custody: "security", currentLocation: "الأمن" });
  const update = await api("/api/reports/" + found.id + "/status", 200, "PATCH", finder.token,
    { custody: "security", currentLocation: "الأمن", custodyUpdatedAt: new Date().toISOString() });
  assert.equal(update.report.custody, "security");
  assert.equal(update.report.eventTime, found.eventTime);
  await api("/api/claims", 404, "POST", owner.token, { foundReportId: found.id, verificationAnswer: "Green" });
  await api("/api/reports/" + found.id + "/status", 200, "PATCH", finder.token,
    { custody: "held", currentLocation: "مع الطالبة", verificationQuestion: "ما لون الملصق؟" });

  const search = await api("/api/search?type=found&q=Test%20headphones", 200, "GET", owner.token);
  assert.ok(search.reports.some(report => report.id === found.id));
  assert.ok(!search.reports.some(report => report.id === lost.id));
  await api("/api/search?q=", 400, "GET", owner.token);
  await api("/api/matching/" + lost.id, 403, "GET", finder.token);
  const matching = await api("/api/matching/" + lost.id, 200, "GET", owner.token);
  assert.equal(matching.matches.find(match => String(match.reportId) === found.id).score, 100);
  await api("/api/claims", 403, "POST", finder.token, { foundReportId: found.id, verificationAnswer: "Self" });
  const { claim } = await api("/api/claims", 201, "POST", owner.token, { foundReportId: found.id, verificationAnswer: "Green" });
  const { claim: wrong } = await api("/api/claims", 201, "POST", other.token, { foundReportId: found.id, verificationAnswer: "Red" });
  await api("/api/claims", 409, "POST", owner.token, { foundReportId: found.id, verificationAnswer: "Green" });
  await api("/api/claims/" + claim._id + "/decision", 403, "PATCH", owner.token, { status: "accepted" });
  await api("/api/claims/" + claim._id + "/messages", 403, "GET", owner.token);
  const received = await api("/api/claims/received", 200, "GET", finder.token);
  assert.ok(received.claims.some(request => request.verificationAnswer === "Green"));
  await api("/api/claims/" + wrong._id + "/decision", 200, "PATCH", finder.token, { status: "rejected" });
  await api("/api/claims/" + claim._id + "/decision", 200, "PATCH", finder.token, { status: "accepted" });
  await api("/api/claims/" + claim._id + "/messages", 403, "GET", other.token);
  await api("/api/claims/" + claim._id + "/pickup", 400, "PATCH", finder.token,
    { pickupDate: new Date(Date.now() - 3600000).toISOString(), pickupLocation: "الأمن" });
  await api("/api/claims/" + claim._id + "/pickup", 200, "PATCH", finder.token,
    { pickupDate: new Date(Date.now() + 86400000).toISOString(), pickupLocation: "الأمن" });
  const requests = await api("/api/claims/my", 200, "GET", owner.token);
  assert.equal(requests.claims[0].pickupLocation, "الأمن");
  assert.equal(requests.claims[0].verificationAnswer, undefined);
  await api("/api/claims/" + claim._id + "/messages", 201, "POST", owner.token, { text: "شكراً" });
  await api("/api/claims/" + claim._id + "/messages", 201, "POST", finder.token, { text: "عفواً" });
  assert.equal((await api("/api/claims/" + claim._id + "/messages", 200, "GET", owner.token)).messages.length, 2);
  await api("/api/claims/" + claim._id + "/complete", 200, "PATCH", finder.token);
  assert.equal((await api("/api/reports/" + found.id, 200, "GET", owner.token)).report.status, "delivered");
  await api("/api/claims/" + claim._id + "/messages", 409, "POST", owner.token, { text: "Closed" });
  assert.equal((await api("/api/claims/my", 200, "GET", owner.token)).claims[0].status, "completed");
  await api("/api/reports/" + lost.id + "/status", 200, "PATCH", owner.token, { status: "closed" });
  console.log("PASS:", count, "API requests, including authentication, reports, matching, claims, authorized messaging and completion.");
}

async function main() {
  const id = crypto.randomBytes(8).toString("hex");
  const uri = "mongodb://127.0.0.1:27017/findme_smoke_" + id;
  const listener = net.createServer();
  await new Promise(resolve => listener.listen(0, "127.0.0.1", resolve));
  const port = listener.address().port;
  await new Promise(resolve => listener.close(resolve));
  // Fail early if local MongoDB is not available.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  const child = spawn(process.execPath, [path.join(__dirname, "../server.js")], {
    cwd: path.join(__dirname, ".."),
    env: { ...process.env, MONGO_URI: uri, PORT: String(port), JWT_SECRET: crypto.randomBytes(32).toString("hex") },
    stdio: ["ignore", "pipe", "pipe"]
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Test server did not start")), 20000);
      child.stdout.on("data", data => { if (data.toString().includes("Server running")) { clearTimeout(timer); resolve(); } });
      child.stderr.on("data", data => process.stderr.write(data));
      child.once("exit", code => { clearTimeout(timer); reject(new Error("Test server exited: " + code)); });
      child.once("error", error => { clearTimeout(timer); reject(error); });
    });
    await test("http://127.0.0.1:" + port);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      await new Promise(resolve => {
        child.once("exit", resolve);
        child.kill();
      });
    }
    // Only delete the unique database generated by this test.
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { test };
