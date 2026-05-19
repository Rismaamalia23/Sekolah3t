
const axios = require('axios');

async function checkCampaigns() {
    try {
        const response = await axios.get('http://localhost:5000/api/donor/campaigns');
        const campaigns = response.data.data;
        console.log(`Found ${campaigns.length} campaigns`);
        campaigns.forEach(c => {
            console.log(`Title: ${c.title}`);
            console.log(`Image URL: ${c.imageUrl}`);
            console.log('---');
        });
    } catch (error) {
        console.error('Error fetching campaigns:', error.message);
    }
}

checkCampaigns();
