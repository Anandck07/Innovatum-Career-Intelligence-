const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: './server/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function checkData() {
    console.log("🔍 Inspecting 'workshops' table...");
    const { data, error } = await supabase.from('workshops').select('*').limit(1);
    if (error) {
        console.error("❌ Error fetching workshops:", error.message);
        return;
    }
    if (data.length === 0) {
        console.log("⚠️  No workshops found in table.");
        return;
    }
    console.log("✅ Sample Workshop Data keys:", Object.keys(data[0]));
    console.log("💡 Sample ID value:", data[0].id || data[0]._id || "MISSING");
}

checkData();
