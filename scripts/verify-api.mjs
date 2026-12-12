const API = "https://mongotest2026.vercel.app/api/foods";

function getFoods(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.data)) return data.data;
    if (data && Array.isArray(data.foods)) return data.foods;
    return [];
}

async function requestJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
    return response.json();
}

async function main() {
    console.log("Checking Nigerian Foods API...");
    const collection = getFoods(await requestJson(API));
    console.log("Collection records:", collection.length);
    if (collection.length !== 30) {
        throw new Error("Expected 30 food records, received " + collection.length);
    }

    let passed = 0;
    let failed = [];
    for (const food of collection) {
        try {
            const detail = await requestJson(API + "/" + encodeURIComponent(food.id));
            const record = detail.data || detail.food || detail;
            if (!record || String(record.id) !== String(food.id)) {
                throw new Error("Detail response did not match ID " + food.id);
            }
            passed++;
            console.log("PASS detail:", food.id, food.name);
        } catch (error) {
            failed.push({ id: food.id, name: food.name, error: error.message });
            console.error("FAIL detail:", food.id, error.message);
        }
    }

    console.log("Detail endpoints passed:", passed + "/" + collection.length);
    if (failed.length) {
        console.error("Failed detail records:", failed);
        process.exitCode = 1;
    } else {
        console.log("PASS: all 30 detail endpoints responded with matching IDs.");
    }
}

main().catch(function (error) {
    console.error("API verification failed:", error.message);
    process.exitCode = 1;
});
