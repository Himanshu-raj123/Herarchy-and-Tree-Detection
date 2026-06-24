const express = require('express');
const cors = require('cors');
const path = require('path');
const { processGraphData } = require('./graphProcessor');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const USER_ID = "student_24062026";
const EMAIL_ID = "student@chitkara.edu.in";
const COLLEGE_ROLL_NUMBER = "CH1001";

app.post('/bfhl', (req, res) => {
  try {
    const data = req.body.data;
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: "Invalid request. 'data' must be an array of strings." });
    }

    // Call the helper logic from graphProcessor.js
    const result = processGraphData(data);

    res.json({
      user_id: USER_ID,
      email_id: EMAIL_ID,
      college_roll_number: COLLEGE_ROLL_NUMBER,
      ...result
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
