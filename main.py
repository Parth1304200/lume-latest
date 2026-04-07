import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from openai import OpenAI
from dotenv import load_dotenv

# Load environment variables from .env file (if exists)
load_dotenv()

app = FastAPI()

# Enable CORS for the React app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize OpenAI client 
# Using the provided key as fallback or from environment
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=OPENAI_API_KEY)

class AnalyzeRequest(BaseModel):
    message: str

class TestRequest(BaseModel):
    topic: str
    difficulty: str = "medium"
    noteContent: str = ""

class ResultAnalysisRequest(BaseModel):
    score: int
    total: int
    answers: list
    questions: list

@app.post("/analyze")
async def analyze(request: AnalyzeRequest):
    if not request.message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")
        
    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system", 
                    "content": "Act like a ChatGPT tutor. Explain clearly for students using headings, bullet points, step-by-step explanations, and examples."
                },
                {"role": "user", "content": request.message}
            ],
            temperature=0.7,
        )
        return {"reply": response.choices[0].message.content}
    except Exception as e:
        print(f"Error calling OpenAI: {e}")
        raise HTTPException(status_code=500, detail="Something went wrong while processing your request.")

@app.post("/generate-test")
async def generate_test(request: TestRequest):
    try:
        prompt = f"Generate a mock test on the topic: {request.topic}. "
        if request.noteContent:
            prompt += f"Use this content as a base: {request.noteContent}. "
        
        prompt += f"""
        Difficulty: {request.difficulty}
        Format: JSON only.
        Structure: 
        {{
            "title": "Test Title",
            "questions": [
                {{
                    "id": 1,
                    "type": "mcq",
                    "question": "Question text",
                    "options": ["A", "B", "C", "D"],
                    "correctAnswer": "Exact text of correct option"
                }},
                {{
                    "id": 2,
                    "type": "short",
                    "question": "Question text",
                    "correctAnswer": "Brief model answer (1-2 sentences)"
                }}
            ]
        }}
        Generate 5 MCQs and 3 short answer questions.
        """

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are an expert examiner. Generate challenging but fair questions. Return ONLY JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={ "type": "json_object" }
        )
        import json
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"Error generating test: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze-results")
async def analyze_results(request: ResultAnalysisRequest):
    try:
        prompt = f"""
        Analyze these student mock test results:
        Score: {request.score}/{request.total}
        
        Questions and Answers:
        {json.dumps(request.questions)}
        User Answers: {json.dumps(request.answers)}
        
        Provide:
        1. Overall performance summary.
        2. Skill Level (Beginner/Intermediate/Advanced).
        3. Weak areas to focus on.
        4. Actionable improvement suggestions.
        
        Keep it encouraging and educational. Use markdown.
        """

        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {"role": "system", "content": "You are an expert academic counselor. Provide constructive feedback."},
                {"role": "user", "content": prompt}
            ]
        )
        return {"feedback": response.choices[0].message.content}
    except Exception as e:
        print(f"Error analyzing results: {e}")
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
