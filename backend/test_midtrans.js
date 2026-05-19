const http = require('http');

const data = JSON.stringify({
    campaignId: '6971540176e639ec2b2704b2', // Replace with valid ID if this fails with 404
    amount: 250000,
    donorName: 'Test Donor',
    email: 'test@example.com',
    isAnonymous: false
});

const options = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/midtrans/create-transaction',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    console.log(`Status: ${res.statusCode}`);
    res.on('data', (d) => {
        process.stdout.write(d);
    });
});

req.on('error', (e) => {
    console.error(`Problem with request: ${e.message}`);
});

req.write(data);
req.end();
