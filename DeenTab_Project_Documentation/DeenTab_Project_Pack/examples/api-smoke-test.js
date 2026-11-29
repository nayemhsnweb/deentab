// Run this in a browser console to check the public endpoints.
// CORS must also be tested from the actual chrome-extension:// origin.

const checks = [
  ["AlQuran Cloud surah list", "https://api.alquran.cloud/v1/surah"],
  ["AlQuran Cloud Bengali editions", "https://api.alquran.cloud/v1/edition?format=text&language=bn"],
  ["AlAdhan methods", "https://api.aladhan.com/v1/methods"],
  ["Kafela collections", "https://api.kafela.net/v1/collections"],
];

for (const [label, url] of checks) {
  try {
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    console.log(label, response.status, await response.json());
  } catch (error) {
    console.error(label, "FAILED", error);
  }
}
