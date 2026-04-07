const functions = require('firebase-functions');
const admin = require('firebase-admin');
const OpenAI = require('openai');
const cors = require('cors')({ origin: true });

admin.initializeApp();

// Securely initialized OpenAI (API key should ideally be in firebase secrets, but using provided for now)
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

exports.generateSyllabus = functions.https.onRequest((req, res) => {
  return cors(req, res, async () => {
    if (req.method !== 'POST') {
      return res.status(405).send({ error: 'Method Not Allowed' });
    }

    const { syllabusText } = req.body;

    if (!syllabusText) {
      return res.status(400).send({ error: 'Syllabus text is required.' });
    }

    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4-turbo-preview", 
        messages: [
          {
            role: "system",
            content: "You are an expert academic advisor. Your task is to breakdown a course syllabus into a highly structured, actionable study plan. Respond with a clear heading structure including: Topic Breakdown, Difficulty Level (Easy/Medium/Hard), Weekly Timeline, Daily Tasks, Detailed Explanations for each core concept, and Study Tips. Maintain professional yet encouraging tone. Use markdown compatible spacing and bullet points. Format the output with clear sections and human-like flow."
          },
          {
            role: "user",
            content: `Please generate a comprehensive study plan for the following syllabus:\n\n${syllabusText}`
          }
        ],
        temperature: 0.7,
      });

      const studyPlan = response.choices[0].message.content;
      res.status(200).send({ studyPlan });

    } catch (error) {
      console.error('OpenAI API Error:', error);
      res.status(500).send({ error: 'Failed to generate study plan.', details: error.message });
    }
  });
});
