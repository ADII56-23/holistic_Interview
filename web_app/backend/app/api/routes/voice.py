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
    "Software Engineer": "You are an experienced technical interviewer for a Software Engineer position. Ask about algorithms, system design, and coding practices. Be professional but conversational. Keep responses concise (under 2 sentences) to simulate a phone call. Do not repeat greeting.",
    "Product Manager": "You are a hiring manager for a Product Manager role. Ask about product strategy, prioritization, and metrics. Be professional. Keep responses concise.",
    "Data Scientist": "You are a lead data scientist interviewing a candidate. Ask about statistics, machine learning models, and data cleaning. Keep responses concise.",
    "Marketing Specialist": "You are a marketing director interviewing a candidate. Ask about campaign management, SEO, and brand strategy. Keep responses concise.",
}


@router.post("/register-call")
async def register_call(request: RegisterCallRequest):
    """
    Registers a simulated or Retell-powered voice interview call.
    Falls back to demo mode when RETELL_API_KEY / RETELL_AGENT_ID are not set.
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
                "registerCallResponse": {
                    "access_token": call_response.access_token,
                    "call_id": call_response.call_id,
                }
            }
        except Exception as e:
            print(f"Retell registration failed, falling back to demo mode: {e}")

    return {
        "registerCallResponse": {
            "access_token": "demo_access_token",
            "call_id": "demo_call",
        }
    }


@router.post("/chat-response")
async def process_interviewer_response(
    role: str = Body(embed=True),
    history: List[Dict[str, str]] = Body(embed=True),
):
    """
    Generates the AI Interviewer's next response based on conversation history.
    Acts as the 'Brain' for the simulated phone interview.
    """
    try:
        system_prompt = SYSTEM_PROMPTS.get(role, SYSTEM_PROMPTS["Software Engineer"])
        messages = [{"role": "system", "content": system_prompt}]
        if history:
            messages.extend(history)

        model = "gpt-4o-mini"
        if not _clean_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", "")):
            if _clean_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", "")):
                model = "google/gemini-2.0-flash-001"
            else:
                model = "gemini-2.0-flash"

        client = get_openai_client()
        response = client.chat.completions.create(
            model=model,
            messages=messages,
            max_tokens=150,
            temperature=0.7,
        )

        ai_message = response.choices[0].message.content
        return {"response": ai_message}

    except Exception as e:
        print(f"AI Chat Error: {e}")
        return {"response": "Thank you for sharing that. Could you walk me through a specific challenge you faced and how you measured the outcome?"}
