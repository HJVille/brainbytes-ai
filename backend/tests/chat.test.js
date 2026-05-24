const axios = require('axios');

const API_URL = 'http://localhost:3000/api';
const testId = Date.now();
let profileId;
let materialId;

async function runTests() {
  console.log('Running BrainBytes Week 3 API tests...');

  try {
    console.log('Test 1: Health check');
    const health = await axios.get(`${API_URL}/health`);
    console.log('Health:', health.data);
    console.assert(health.data.status === 'ok', 'Health check failed');

    console.log('Test 2: Create test profile');
    const profile = await axios.post(`${API_URL}/profiles`, {
      name: `Week 3 Test ${testId}`,
      email: `week3-${testId}@student.local`,
      preferredSubjects: ['science']
    });
    profileId = profile.data._id;
    console.assert(profileId, 'Profile was not created');

    console.log('Test 3: Send chat message');
    const chat = await axios.post(`${API_URL}/messages`, {
      text: 'What is photosynthesis?',
      subject: 'science',
      profileId
    });
    console.assert(chat.data.userMessage, 'User message was not returned');
    console.assert(chat.data.aiMessage, 'AI message was not returned');
    console.assert(chat.data.questionType === 'definition', 'Question type detection failed');

    console.log('Test 4: Get chat history');
    const history = await axios.get(`${API_URL}/messages?profileId=${profileId}&limit=10`);
    console.assert(Array.isArray(history.data), 'History response is not an array');
    console.assert(history.data.length >= 2, 'Chat history was not persisted');

    console.log('Test 5: Reject empty message');
    try {
      await axios.post(`${API_URL}/messages`, {
        text: '   ',
        subject: 'science',
        profileId
      });
      console.assert(false, 'Empty message should have failed');
    } catch (error) {
      console.assert(error.response.status === 400, 'Empty message did not return 400');
    }

    console.log('Test 6: Simple tutor answers');
    const math = await axios.post(`${API_URL}/messages`, {
      text: 'What is 2+5?',
      subject: 'math',
      profileId
    });
    console.assert(math.data.aiMessage.text.includes('= 7'), 'Simple math answer failed');

    const noun = await axios.post(`${API_URL}/messages`, {
      text: 'What is noun?',
      subject: 'english',
      profileId
    });
    console.assert(noun.data.aiMessage.text.toLowerCase().includes('person, place, thing'), 'Noun answer failed');

    console.log('Test 7: Learning material CRUD');
    const createdMaterial = await axios.post(`${API_URL}/materials`, {
      subject: 'science',
      topic: 'Water Cycle',
      content: 'Evaporation, condensation, precipitation.',
      profileId
    });
    materialId = createdMaterial.data._id;
    console.assert(materialId, 'Learning material was not created');

    const updatedMaterial = await axios.put(`${API_URL}/materials/${materialId}`, {
      subject: 'science',
      topic: 'Updated Water Cycle',
      content: 'Water moves through evaporation, condensation, and precipitation.',
      profileId
    });
    console.assert(updatedMaterial.data.topic === 'Updated Water Cycle', 'Learning material was not updated');

    const materials = await axios.get(`${API_URL}/materials?profileId=${profileId}`);
    console.assert(materials.data.some(item => item._id === materialId), 'Learning material was not retrieved');

    await axios.delete(`${API_URL}/materials/${materialId}?profileId=${profileId}`);
    materialId = null;

    console.log('All Week 3 API tests passed.');
  } catch (error) {
    console.error('Week 3 API test failed:', error.response?.data || error.message);
    process.exitCode = 1;
  } finally {
    if (materialId && profileId) {
      try {
        await axios.delete(`${API_URL}/materials/${materialId}?profileId=${profileId}`);
      } catch (error) {
        console.error('Material cleanup failed:', error.response?.data || error.message);
      }
    }
    if (profileId) {
      try {
        await axios.delete(`${API_URL}/profiles/${profileId}`);
      } catch (error) {
        console.error('Cleanup failed:', error.response?.data || error.message);
      }
    }
  }
}

runTests();
