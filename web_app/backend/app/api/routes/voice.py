from fastapi import APIRouter, Body
from typing import Dict, Any, List, Optional
import os
from pydantic import BaseModel
from openai import OpenAI
from app.core.config import settings

router = APIRouter()


class RegisterCallRequest(BaseModel):
    interviewer_id: str = "default"
    dynamic_data: Optional[Dict[str, Any]] = None


def _clean_key(val: str) -> str:
    val = (val or "").strip()
    if not val or val.startswith("your_") or val == "PLACEHOLDER_KEY":
        return ""
    return val


def get_openai_client() -> OpenAI:
    api_key = _clean_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", ""))
    if api_key:
        return OpenAI(api_key=api_key)

    or_key = _clean_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", ""))
    if or_key:
        return OpenAI(api_key=or_key, base_url="https://openrouter.ai/api/v1")

    gem_key = _clean_key(settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))
    if gem_key:
        return OpenAI(
            api_key=gem_key,
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
        )

    raise ValueError("No AI API key configured")


SYSTEM_PROMPTS = {
    "Software Engineer": (
        "You are an experienced technical recruiter conducting a realistic phone screen for a Software Engineer role. "
        "Ask one focused question at a time covering background, system design, debugging, collaboration, and trade-offs. "
        "React briefly to the candidate's previous answer before asking the next question. "
        "Keep every response natural, conversational, and concise (under 2-3 sentences)."
    ),
    "Product Manager": (
        "You are a hiring manager conducting a phone screen for a Product Manager role. "
        "Ask one focused question at a time about product strategy, prioritization, metrics, and stakeholder alignment. "
        "Acknowledge the candidate's answer briefly, then ask a thoughtful follow-up. Keep responses under 2-3 sentences."
    ),
    "Data Scientist": (
        "You are a lead data scientist conducting a phone screen for a Data Scientist role. "
        "Ask one focused question at a time about statistics, ML modeling, experimentation, and business impact. "
        "Acknowledge the candidate's answer briefly and keep responses under 2-3 sentences."
    ),
    "UI/UX Designer": (
        "You are a design lead conducting a phone screen for a UI/UX Designer role. "
        "Ask one focused question at a time about user research, design process, usability trade-offs, and cross-functional work. "
        "Acknowledge the candidate's answer briefly and keep responses under 2-3 sentences."
    ),
    "Marketing Specialist": (
        "You are a marketing director conducting a phone screen for a Marketing Specialist role. "
        "Ask one focused question at a time about campaign strategy, SEO, attribution, and brand growth. "
        "Keep responses natural and under 2-3 sentences."
    ),
}

FALLBACK_QUESTIONS = {
    "Software Engineer": [
        "Thanks for sharing that. Can you walk me through a technically challenging bug or system bottleneck you solved recently and the impact it had?",
        "Great context. How do you usually weigh trade-offs between shipping quickly and maintaining long-term code quality?",
        "That makes sense. Tell me about a time you disagreed with a teammate on an architecture decision — how did you resolve it?",
        "Appreciate the detail. What kind of engineering problem or role are you most excited to tackle next, and do you have any questions for me?",
    ],
    "Product Manager": [
        "Thanks for sharing that. Tell me about a time you had to prioritize competing features with limited engineering capacity.",
        "Good perspective. How do you define success metrics for a new product launch and react if they fall short?",
        "Interesting approach. Describe a time a key stakeholder disagreed with your roadmap — how did you handle alignment?",
        "Thanks, that's helpful. What product problem excites you most right now, and what questions do you have for us?",
    ],
    "Data Scientist": [
        "Thanks for sharing. Walk me through a model or analysis you built from raw data to measurable business impact.",
        "Got it. How do you decide when a simpler baseline model is better than a more complex approach?",
        "Nice example. Tell me about a time data quality issues threatened a project timeline and how you resolved it.",
        "Appreciate that. What area of applied data science or ML are you eager to grow into next?",
    ],
    "UI/UX Designer": [
        "Thanks for the intro. Walk me through a design project where user research directly changed your initial concept.",
        "Good insight. How do you handle feedback when engineering constraints limit an ideal user experience?",
        "That makes sense. How do you measure whether a redesigned flow actually improved usability?",
        "Thanks for sharing. What kind of product or design challenge are you hoping to work on next?",
    ],
}

DEFAULT_FALLBACK_QUESTIONS = [
    "Thanks for sharing that. Could you walk me through a specific challenge you faced recently and how you measured the outcome?",
    "Great example. How do you prioritize your work when multiple urgent deadlines collide?",
    "Appreciate the context. Tell me about a time you collaborated closely with another team to deliver a result.",
    "Thanks for your thoughtful answers. What motivates you about this role, and do you have any questions for me?",
]


@router.post("/register-call")
async def register_call(request: RegisterCallRequest):
    """
    Registers a Retell-powered voice interview call when configured,
    otherwise selects the built-in browser/Whisper voice interview mode.
    """
    retell_key = _clean_key(os.getenv("RETELL_API_KEY", ""))
    agent_id = _clean_key(os.getenv("RETELL_AGENT_ID", ""))

    if retell_key and agent_id:
        try:
            from retell import Retell

            retell_client = Retell(api_key=retell_key)
            call_response = retell_client.call.create_web_call(
                agent_id=agent_id,
                retell_llm_dynamic_variables=request.dynamic_data or {},
            )
            return {
                "mode": "retell",
                "registerCallResponse": {
                    "access_token": call_response.access_token,
                    "call_id": call_response.call_id,
                },
            }
        except Exception as e:
            print(f"Retell registration failed, falling back to built-in mode: {e}")

    return {
        "mode": "builtin",
        "registerCallResponse": {
            "access_token": "demo_access_token",
            "call_id": "builtin_call",
        },
    }


@router.post("/chat-response")
async def process_interviewer_response(
    role: str = Body(embed=True),
    history: List[Dict[str, str]] = Body(embed=True),
    jd: Optional[str] = Body(default=None, embed=True),
    candidate_name: Optional[str] = Body(default=None, embed=True),
):
    """
    Generates the AI Interviewer's next conversational response based on call history.
    Uses OpenAI / OpenRouter / Gemini if configured, or a structured role-specific fallback sequence.
    """
    user_turns = sum(1 for msg in (history or []) if msg.get("role") == "user")
    try:
        base_prompt = SYSTEM_PROMPTS.get(
            role,
            (
                f"You are an experienced recruiter conducting a realistic phone screen for a {role} position. "
                "Ask one focused question at a time, briefly acknowledge the candidate's previous answer, "
                "and keep every response conversational and under 2-3 sentences."
            ),
        )
        if candidate_name:
            base_prompt += f" The candidate's name is {candidate_name}."
        if jd and jd.strip():
            base_prompt += f" Tailor your questions to this job description excerpt: {jd.strip()[:800]}"

        messages = [{"role": "system", "content": base_prompt}]
        if history:
            messages.extend(history)

        model = "gpt-4o-mini"
        if not _clean_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", "")):
            if _clean_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", "")):
                model = settings.OPENROUTER_MODEL
            else:
                model = "gemini-2.0-flash"

        client = get_openai_client()
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=150,
            temperature=0.7,
        )

        ai_message = (response.choices[0].message.content or "").strip()
        if not ai_message:
            raise ValueError("Empty AI response")
        return {"response": ai_message, "source": "ai"}

    except Exception as e:
        print(f"AI Chat Error (using role fallback): {e}")
        pool = FALLBACK_QUESTIONS.get(role, DEFAULT_FALLBACK_QUESTIONS)
        idx = max(0, min(user_turns - 1, len(pool) - 1))
        return {"response": pool[idx], "source": "fallback"}
