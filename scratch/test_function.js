const url = "https://cjcyvhsmkdzburzsuxnb.supabase.co/functions/v1/analyze-thyroid";
const headers = {
    "Content-Type": "application/json",
    "Authorization": "Bearer sb_publishable_ORrHp2VYJfFzxZ5upZHD-Q_qq5CFnln"
};
const payload = {
    "image": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "tumorSize": 1.5
};

async function test() {
    try {
        const res = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        console.log(`Status Code: ${res.status}`);
        console.log(`Response: ${JSON.stringify(data, null, 2)}`);
    } catch (err) {
        console.error(err);
    }
}

test();
