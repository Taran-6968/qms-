import http from "node:http";

const checkEndpoint = (url) => {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve({ status: res.statusCode, body: data }));
    }).on("error", (err) => reject(err));
  });
};

async function runTests() {
  console.log("Running backend health check tests...");
  try {
    const res = await checkEndpoint("http://localhost:8000/api/v1");
    if (res.status === 200) {
      console.log("✔ GET /api/v1 - Status 200 OK");
      process.exit(0);
    } else {
      console.error(`✖ GET /api/v1 returned status ${res.status}`);
      process.exit(1);
    }
  } catch (err) {
    console.error("✖ Health check failed:", err.message);
    process.exit(1);
  }
}

runTests();
