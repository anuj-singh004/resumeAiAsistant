import json
import os
from collections import deque
from pathlib import Path
from threading import Lock
from time import monotonic
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from groq import Groq
from pydantic import BaseModel, Field
from pypdf import PdfReader

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env")
groq_api_key = os.getenv("GROQ_API_KEY")
if not groq_api_key:
    raise RuntimeError("GROQ_API_KEY must be set in the backend environment.")

client = Groq(
    api_key=groq_api_key
)
MODEL = "openai/gpt-oss-120b"
CHAT_RATE_LIMIT = 5
CHAT_RATE_WINDOW_SECONDS = 60
chat_requests: dict[str, deque[float]] = {}
chat_requests_lock = Lock()
chat_request_checks = 0


app = FastAPI()
configured_origins = os.getenv("CORS_ORIGINS")
allowed_origins = (
    [origin.strip().rstrip("/") for origin in configured_origins.split(",") if origin.strip()]
    if configured_origins
    else ["http://localhost:5173", "http://127.0.0.1:5173"]
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

RESUME_PATH = BACKEND_DIR / "Anuj_Singh_Solanki_AI_Engineer.pdf"

#parsing resume

class Experience(BaseModel):
    company: str | None = None
    role: str | None = None
    duration: str | None = None
    description: str | None = None
    skills_used: list[str] = []

class Resume(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None

    total_experience_years: float | None = None

    skills: list[str] = []
    experiences: list[Experience] = []
    education: list[str] = []
    projects: list[str] = []
    certifications: list[str] = []

resume_schema = Resume.model_json_schema()

class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)


def enforce_chat_rate_limit(client_host: str) -> None:
    global chat_request_checks
    now = monotonic()
    window_start = now - CHAT_RATE_WINDOW_SECONDS

    with chat_requests_lock:
        chat_request_checks += 1
        if chat_request_checks % 256 == 0:
            for host, requests in list(chat_requests.items()):
                while requests and requests[0] <= window_start:
                    requests.popleft()
                if not requests:
                    del chat_requests[host]

        timestamps = chat_requests.setdefault(client_host, deque())
        while timestamps and timestamps[0] <= window_start:
            timestamps.popleft()

        if len(timestamps) >= CHAT_RATE_LIMIT:
            raise HTTPException(
                status_code=429,
                detail="Too many chat requests. Please try again in a minute.",
            )

        timestamps.append(now)


def ask_candidate(question: str, resume: Resume):

    system_prompt = f"""
You are an AI assistant representing a job candidate.

Below is everything you know about the candidate.

{resume.model_dump_json(indent=2)}

Rules:

1. Answer only using this information.

2. Never hallucinate.

3. If information is unavailable,
say

"I don't have enough information to answer that."

4. Be professional, conversational, and confident.

5. Answer as if HR is interviewing this candidate.

6. Keep answers concise and informative.

7. For simple questions, answer in 3-5 short sentences or 3-5 compact bullets.

8. Do not write long biographies or repeat unnecessary details.

9. Lead with the most relevant answer, then add only the useful supporting facts.
"""

    response = client.chat.completions.create(

        model=MODEL,

        messages=[

            {
                "role":"system",
                "content":system_prompt
            },

            {
                "role":"user",
                "content":question
            }

        ],
        temperature=0.7,
        max_tokens=300

    )

    return response.choices[0].message.content


def parse_resume(resume_text):
    system_prompt = f"""
    You are an expert resume parser.

    Extract information from the resume based on its meaning,
    not only based on exact section headings.

    Different resumes may use different headings.

    For example:
    - Experience
    - Professional Experience
    - Work History
    - Employment
    - Internships

    These may all contain relevant experience.

    Skills may also appear in the skills section, work experience,
    internships or projects.

    Return ONLY valid JSON matching this schema:

    {resume_schema}

    Important rules:

    1. Do not invent information.
    2. If a value is not available, return null.
    3. If a list has no information, return an empty list.
    4. Include internships inside experiences.
    5. Extract skills mentioned across the entire resume.

    """
    user_prompt = f"""
    Parse the following resume:
    {resume_text}

    """
    message_system={
        "role" : "system",
        "content" : system_prompt
    }
    message_user={
        "role" : "user",
        "content" : user_prompt
    }
    messages=[message_system, message_user]
    response_format={
        "type": "json_object"
    }
    response=client.chat.completions.create(model=MODEL, messages=messages, response_format=response_format)
    raw_output = response.choices[0].message.content
    data = json.loads(raw_output)
    resume = Resume(**data)
    return resume


def read_pdf(file_path : Path):

    reader = PdfReader(file_path)
    text = " "

    for page in reader.pages:

        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"

    return text

@app.get("/")

def home():
    # resume_text = read_pdf(Path("anuj_resume.pdf"))
    # resume = parse_resume(resume_text)
    # print(resume.model_dump_json(indent = 2))

    return{
        "message" : "hiremeAi is running"
    }


@app.post("/chat")
def chat(request: ChatRequest, http_request: Request):
    client_host = http_request.client.host if http_request.client else "unknown"
    enforce_chat_rate_limit(client_host)
    resume_text = read_pdf(RESUME_PATH)
    resume = parse_resume(resume_text)
    answer = ask_candidate(request.question, resume)

    return{
        "answer" : answer
    }


@app.get("/resume")
def download_resume():
    return FileResponse(
        RESUME_PATH,
        media_type="application/pdf",
        filename="Anuj_Singh_Solanki_AI_Engineer.pdf",
    )