const GEMINI_API_KEY = "AIzaSyB1Hywrr-eMmZKnTTbG3_thI7a4UkqAjD4";
const modelsToTest = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-latest",
  "gemini-1.0-pro"
];

async function testModels() {
  for (const model of modelsToTest) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Hello" }] }]
        })
      });
      const data = await response.json();
      console.log(`Model: ${model}`, response.status, data.error ? data.error.message : "Success");
    } catch (err) {
      console.error(err);
    }
  }
}

testModels();
