
const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

const MOCK_RESPONSE = {
    role: 'assistant',
    content: "I'm sorry, but I can't provide a real response right now because the OpenAI API Key is missing. Please add your API key to the .env file as VITE_OPENAI_API_KEY to enable full functionality. For now, I can tell you that I'm ready to help once connected!"
};

export const generateAIResponse = async (messages) => {
    if (!API_KEY) {
        console.warn("Missing OpenAI API Key");
        // Simulate network delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        return { ...MOCK_RESPONSE, id: Date.now() };
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo', // Or 'gpt-4' if available/preferred
                messages: messages.map(msg => ({
                    role: msg.type === 'ai' ? 'assistant' : 'user', // Map internal type to API role
                    content: msg.text
                })),
                temperature: 0.7,
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Failed to fetch response');
        }

        const data = await response.json();
        return {
            id: Date.now(),
            type: 'ai',
            text: data.choices[0].message.content,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
    } catch (error) {
        console.error("AI API Error:", error);
        return {
            id: Date.now(),
            type: 'ai',
            text: `Error: ${error.message}. Please check your API key and connection.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
    }
};

export const generateSyllabusPlan = async (syllabusText) => {
    if (!API_KEY) {
        console.warn("Missing OpenAI API Key");
        await new Promise(resolve => setTimeout(resolve, 1500));
        return "## Mock Study Plan\n\n**Note:** Real generation requires an API Key.\n\n### Week 1: Introduction\n- Review syllabus\n- Setup development environment\n\n### Week 2: Core Concepts\n- Read Chapter 1-3\n- Complete Assignment 1";
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system',
                        content: 'You are an expert educational assistant. Your goal is to analyze the provided syllabus and generate a structured, easy-to-follow study plan. Break it down by weeks or modules. detailed but concise.'
                    },
                    {
                        role: 'user',
                        content: `Here is my syllabus:\n\n${syllabusText}\n\nPlease generate a study plan.`
                    }
                ],
                temperature: 0.5,
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || 'Failed to generate plan');
        }

        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error("Syllabus Generation Error:", error);
        throw error;
    }
};
