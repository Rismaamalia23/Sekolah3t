const http = require('http');

const req = http.get('http://localhost:5000/api/donor/donors/all', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('Response length:', data.length);
    if (data.length < 500) {
      console.log('Response:', data);
    } else {
      console.log('Response preview:', data.substring(0, 200) + '...');
    }
  });
});

req.on('error', (e) => {
  console.error('Request error:', e.message);
});