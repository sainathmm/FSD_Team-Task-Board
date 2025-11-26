const axios = require('axios');

const API_URL = 'http://localhost:5001/api';

async function testAnalytics() {
    try {
        // 1. Register/Login to get token
        console.log('Registering/Logging in...');
        let token;
        try {
            const regRes = await axios.post(`${API_URL}/auth/register`, {
                name: 'Debug User',
                email: 'debug_' + Date.now() + '@test.com',
                password: 'password123'
            });
            token = regRes.data.token;
            console.log('Registration successful. Token obtained.');
        } catch (e) {
            console.log('Registration failed, trying login...');
            try {
                const loginRes = await axios.post(`${API_URL}/auth/login`, {
                    email: 'test@gmail.com',
                    password: 'password123'
                });
                token = loginRes.data.token;
            } catch (loginError) {
                console.error('Login also failed:', loginError.response?.data || loginError.message);
                throw new Error('Authentication failed');
            }
        }

        // 2. Call Analytics Endpoint
        console.log('Fetching analytics...');
        const analyticsRes = await axios.get(`${API_URL}/analytics/workspace`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log('Analytics Data:', JSON.stringify(analyticsRes.data, null, 2));

    } catch (error) {
        console.error('Test Failed!');
        if (error.response) {
            console.error('Status:', error.response.status);
            console.error('Data:', error.response.data);
        } else {
            console.error('Error:', error.message);
        }
    }
}

testAnalytics();
