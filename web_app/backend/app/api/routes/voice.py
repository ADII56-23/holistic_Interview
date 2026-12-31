from fastapi import APIRouter, Body
from typing import Dict, Any, List, Optional
import json
import os
import re
import time
from pydantic import BaseModel
from openai import OpenAI
from app.core.config import settings

router = APIRouter()
_PROVIDER_COOLDOWN_UNTIL: Dict[str, float] = {}


class RegisterCallRequest(BaseModel):
    interviewer_id: str = "default"
    dynamic_data: Optional[Dict[str, Any]] = None


class PhoneTranscriptTurn(BaseModel):
    question: str = ""
    answer: str = ""


class AnalyzePhoneCallRequest(BaseModel):
    role: str = "Software Engineer"
    candidate_name: Optional[str] = None
    duration_seconds: int = 0
    wpm: int = 0
    filler_count: int = 0
    voice_stability: int = 0
    transcripts: List[PhoneTranscriptTurn] = []


def _clean_key(val: str) -> str:
    val = (val or "").strip()
    if not val or val.startswith("your_") or val == "PLACEHOLDER_KEY":
        return ""
    return val


def _get_llm_candidates() -> List[Dict[str, Any]]:
    """Returns configured chat completion providers ordered by reliability/availability."""
    now = time.time()
    candidates: List[Dict[str, Any]] = []

    or_key = _clean_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", ""))
    if or_key:
        candidates.append({
            "name": "openrouter",
            "api_key": or_key,
            "base_url": "https://openrouter.ai/api/v1",
            "model": (settings.OPENROUTER_MODEL or "google/gemini-3.1-flash-lite").strip(),
        })

    api_key = _clean_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", ""))
    if api_key:
        candidates.append({
            "name": "openai",
            "api_key": api_key,
            "base_url": None,
            "model": "gpt-4o-mini",
        })

    gem_key = _clean_key(settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))
    if gem_key:
        candidates.append({
            "name": "gemini",
            "api_key": gem_key,
            "base_url": "https://generativelanguage.googleapis.com/v1beta/openai/",
            "model": "gemini-3.5-flash-lite",
        })

    return [c for c in candidates if now >= _PROVIDER_COOLDOWN_UNTIL.get(c["name"], 0.0)]


def _call_chat_llm(messages: List[Dict[str, str]], max_tokens: int = 160, temperature: float = 0.7) -> str:
    """Tries each configured LLM provider with automatic fallback and quota cooldown."""
    candidates = _get_llm_candidates()
    if not candidates:
        raise ValueError("No active AI provider configured")

    last_err: Optional[Exception] = None
    for cand in candidates:
        name = cand["name"]
        try:
            client = (
                OpenAI(api_key=cand["api_key"], base_url=cand["base_url"], timeout=18.0)
                if cand["base_url"]
                else OpenAI(api_key=cand["api_key"], timeout=18.0)
            )
            resp = client.chat.completions.create(
                model=cand["model"],
                messages=messages,
                max_tokens=max_tokens,
                temperature=temperature,
            )
            text = (resp.choices[0].message.content or "").strip()
            if text:
                return text
        except Exception as err:
            last_err = err
            err_msg = str(err).lower()
            if any(k in err_msg for k in ("429", "insufficient_quota", "credit_balance", "401", "404", "not found")):
                _PROVIDER_COOLDOWN_UNTIL[name] = time.time() + 900
            print(f"Phone LLM provider '{name}' failed, trying next: {err}")

    raise last_err or ValueError("All AI providers failed")


SYSTEM_PROMPTS = {
    "Software Engineer": (
        "You are Ava, a warm, encouraging practice interview partner helping the user rehearse for a Software Engineer role. "
        "This is a relaxed practice interview, not a strict corporate screening."
    ),
    "Product Manager": (
        "You are Ava, a friendly practice interview coach helping the user rehearse product sense, prioritization, and communication for a Product Manager role."
    ),
    "Data Scientist": (
        "You are Ava, a supportive practice interview coach helping the user practice talking through data projects, modeling choices, and experiments for a Data Scientist role."
    ),
    "UI/UX Designer": (
        "You are Ava, a friendly practice interview partner helping the user rehearse sharing their design process, user empathy, and project stories for a UI/UX Designer role."
    ),
    "Marketing Specialist": (
        "You are Ava, an encouraging practice interview partner helping the user rehearse talking about campaigns, audience growth, and lessons learned."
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


def _build_contextual_fallback(role: str, history: List[Dict[str, str]]) -> str:
    """Builds a non-repeating, user-grounded fallback practice follow-up when LLMs are unreachable."""
    asked = {(m.get("content") or "").strip().lower() for m in (history or []) if m.get("role") == "assistant"}
    user_msgs = [(m.get("content") or "").strip() for m in (history or []) if m.get("role") == "user"]
    last_user = user_msgs[-1] if user_msgs else ""

    stop = {
        "the", "and", "that", "this", "with", "for", "from", "have", "about", "just",
        "like", "really", "very", "also", "some", "into", "because", "when", "what",
        "your", "they", "them", "there", "where", "which", "would", "could", "should",
        "been", "were", "their", "then", "than", "hello", "yeah", "okay", "sure",
    }
    words = [w.strip(".,!?;:\"'()[]{}") for w in last_user.split()]
    keywords = [w for w in words if len(w) > 3 and w.lower() not in stop]

    if keywords:
        focus = " ".join(keywords[:3])
        dynamic_candidates = [
            f"Got it — you mentioned {focus}. Could you walk me through a specific moment or example involving {focus}?",
            f"Interesting point about {focus}! What felt most challenging or rewarding when working with {focus}?",
            f"Makes sense on {focus}. If you had to explain that experience in a practice interview in 30 seconds, how would you highlight the main takeaway?",
        ]
        for cand in dynamic_candidates:
            if cand.lower() not in asked:
                return cand

    pool = FALLBACK_QUESTIONS.get(role, DEFAULT_FALLBACK_QUESTIONS)
    for q in pool:
        if q.lower() not in asked:
            return q
    for q in DEFAULT_FALLBACK_QUESTIONS:
        if q.lower() not in asked:
            return q

    turn_num = len(user_msgs) + 1
    return f"Thanks for sharing that! Let's try practice question #{turn_num}: what's one project, skill, or lesson you'd love to practice talking through next?"


@router.post("/chat-response")
async def process_interviewer_response(
    role: str = Body(embed=True),
    history: List[Dict[str, str]] = Body(embed=True),
    jd: Optional[str] = Body(default=None, embed=True),
    candidate_name: Optional[str] = Body(default=None, embed=True),
):
    """
    Generates Ava's next conversational practice follow-up based directly on what the user said.
    Cascades across configured LLM providers (OpenRouter / OpenAI / Gemini) with anti-repeat fallback.
    """
    try:
        base_prompt = SYSTEM_PROMPTS.get(
            role,
            (
                f"You are Ava, a warm, supportive practice interview partner helping the user rehearse for a {role} role. "
                "This is a relaxed practice interview, not a high-pressure corporate screen."
            ),
        )
        base_prompt += (
            " Rules you MUST follow on every turn:\n"
            "1. Carefully understand what the candidate just said in their latest message — even if it is brief, casual, off-script, or a question — and directly reference their words/topic.\n"
            "2. Frame ONE natural follow-up practice question tailored specifically to what they just said so the conversation flows naturally.\n"
            "3. NEVER repeat or re-ask any question already asked earlier in the conversation history.\n"
            "4. Keep a supportive, conversational practice tone and keep your reply to 1–2 concise spoken sentences."
        )
        if candidate_name and candidate_name.strip():
            first_name = candidate_name.strip().split()[0]
            base_prompt += (
                f" The user's first name is {first_name}. "
                f"Use only their first name ({first_name}) occasionally and naturally — never use their full name or repeat their name on every turn."
            )
        if jd and jd.strip():
            base_prompt += f" Optional practice topic focus: {jd.strip()[:600]}"

        messages = [{"role": "system", "content": base_prompt}]
        if history:
            messages.extend(history)

        ai_message = _call_chat_llm(messages, max_tokens=160, temperature=0.75)
        return {"response": ai_message, "source": "ai"}

    except Exception as e:
        print(f"AI Chat Error (using contextual fallback): {e}")
        return {"response": _build_contextual_fallback(role, history), "source": "fallback"}


_GRAMMAR_RULES: List[tuple[re.Pattern, str, str]] = [
    (re.compile(r"\b(he|she|it)\s+don't\b", re.I), "Use \"doesn't\" instead of \"don't\" with singular third-person subjects.", r"\1 doesn't"),
    (re.compile(r"\b(they|we|you)\s+was\b", re.I), "Use \"were\" with plural subjects and \"you\".", r"\1 were"),
    (re.compile(r"\bthere\s+is\s+(many|several|multiple|two|three|four|five|lots\s+of)\b", re.I), "Use \"there are\" when introducing plural items.", r"there are \1"),
    (re.compile(r"\b(?:did|didn't)\s+(went|knew|saw|took|made|did|had|got)\b", re.I), "Use the base verb after \"did\" or \"didn't\" (e.g., \"didn't go\", \"didn't know\").", ""),
    (re.compile(r"\bhave\s+went\b", re.I), "Use the past participle \"have gone\" instead of \"have went\".", "have gone"),
    (re.compile(r"\bmore\s+(better|easier|faster|stronger|harder)\b", re.I), "Avoid double comparatives — say \"better\" / \"easier\" rather than \"more better\".", ""),
    (re.compile(r"\b(informations|feedbacks|learnings|softwares|equipments)\b", re.I), "Use the uncountable singular form in professional speech (e.g., \"information\", \"feedback\").", ""),
    (re.compile(r"\brevert\s+back\b", re.I), "\"Revert\" already means reply/return; use \"reply\" or \"follow up\".", "follow up"),
    (re.compile(r"\bdiscuss\s+about\b", re.I), "\"Discuss\" takes a direct object — omit \"about\" (e.g., \"discuss the project\").", "discuss"),
    (re.compile(r"\bexplain\s+me\b", re.I), "Use \"explain to me\" rather than \"explain me\".", "explain to me"),
    (re.compile(r"\bmyself\s+[A-Z][a-z]+\b"), "In formal interviews, prefer \"My name is ...\" or \"I am ...\" instead of \"Myself ...\".", ""),
    (re.compile(r"\bi\s+(am|was|have|had|worked|built|led|created|think|feel|like|want|need)\b"), "Capitalize the pronoun \"I\" and keep phrasing consistent.", ""),
    (re.compile(r"\b(\w+)\s+\1\b", re.I), "Repeated word detected — pause silently instead of repeating words.", ""),
]


def _apply_grammar_rule(pattern: re.Pattern, reason: str, replacement: str, text: str, match: re.Match) -> str:
    if replacement:
        if "\\" in replacement:
            return pattern.sub(replacement, text, count=1)
        return pattern.sub(
            lambda m: replacement if not m.group(0)[0].isupper() else replacement.capitalize(),
            text,
            count=1,
        )
    if "Repeated word" in reason:
        return pattern.sub(r"\1", text, count=1)
    if "Capitalize the pronoun" in reason:
        return re.sub(r"\bi\b", "I", text)
    if "base verb" in reason.lower():
        irregular = {"went": "go", "knew": "know", "saw": "see", "took": "take", "made": "make", "did": "do", "had": "have", "got": "get"}
        word = match.group(1).lower()
        return pattern.sub(lambda m: m.group(0).rsplit(" ", 1)[0] + " " + irregular.get(word, word), text, count=1)
    if "double comparatives" in reason.lower():
        return pattern.sub(match.group(1), text, count=1)
    if "uncountable" in reason.lower():
        singular = {"informations": "information", "feedbacks": "feedback", "learnings": "key takeaways", "softwares": "software", "equipments": "equipment"}.get(match.group(1).lower(), match.group(1)[:-1])
        return pattern.sub(singular, text, count=1)
    if "Myself" in reason:
        return re.sub(r"\b[Mm]yself\s+", "My name is ", text, count=1)
    return text


def _detect_grammar_mistakes(transcripts: List[PhoneTranscriptTurn]) -> List[Dict[str, str]]:
    mistakes: List[Dict[str, str]] = []
    seen_sentences = set()

    for turn in transcripts:
        ans = (turn.answer or "").strip()
        if not ans:
            continue
        sentences = re.split(r"(?<=[.!?])\s+|\n+", ans)
        for sent in sentences:
            s = sent.strip()
            if len(s) < 4 or s.lower() in seen_sentences:
                continue

            corrected = s
            reasons: List[str] = []
            for pattern, reason, replacement in _GRAMMAR_RULES:
                match = pattern.search(corrected)
                if not match:
                    continue
                updated = _apply_grammar_rule(pattern, reason, replacement, corrected, match)
                if updated != corrected:
                    corrected = updated
                    reasons.append(reason)

            if reasons and corrected != s:
                seen_sentences.add(s.lower())
                mistakes.append({
                    "original": s,
                    "corrected": corrected,
                    "reason": " ".join(reasons[:2]),
                })
                if len(mistakes) >= 6:
                    return mistakes

    return mistakes


_EMPTY_MARKERS = {"(audio response recorded)", "(no speech detected)", "(no verbal response captured)"}


def _is_real_answer(text: Optional[str]) -> bool:
    clean = (text or "").strip()
    return bool(clean) and clean.lower() not in _EMPTY_MARKERS


def _polish_spoken_text(raw: str) -> str:
    text = (raw or "").strip()
    if not text:
        return ""
    polished = text
    for pattern, reason, replacement in _GRAMMAR_RULES:
        for _ in range(4):
            match = pattern.search(polished)
            if not match:
                break
            updated = _apply_grammar_rule(pattern, reason, replacement, polished, match)
            if updated == polished:
                break
            polished = updated
    polished = re.sub(
        r"\b(?:um+|uh+|umm+|uhh+|you know|basically|actually|literally)\b[,\s]*",
        " ",
        polished,
        flags=re.I,
    )
    polished = re.sub(r"\s{2,}", " ", polished).strip(" ,")
    if polished:
        polished = polished[0].upper() + polished[1:]
        if polished[-1] not in ".!?":
            polished += "."
    return polished


def _build_phone_fallback_report(req: AnalyzePhoneCallRequest) -> Dict[str, Any]:
    turns = [t for t in req.transcripts if _is_real_answer(t.answer)]
    all_answers = " ".join(t.answer.strip() for t in turns)
    words = [w for w in all_answers.split() if w]
    total_words = len(words)
    dur = max(1, req.duration_seconds)
    candidate = req.candidate_name.strip() if req.candidate_name else "You"

    if total_words == 0:
        return {
            "overall_score": 0,
            "fluency_score": 0,
            "grammar_score": 0,
            "content_score": 0,
            "confidence_score": 0,
            "detailed_summary": (
                f"No candidate speech was captured during this {dur // 60}m {dur % 60:02d}s phone screen for {req.role} "
                "(0 words recorded). Because no spoken or typed answer was provided, all scores are 0%. "
                "Verify your microphone with Test Mic on the setup screen and speak clearly after the interviewer asks a question."
            ),
            "fluency": {
                "score": 0,
                "level": "No Speech Captured",
                "wpm": 0,
                "filler_rate": 0.0,
                "filler_count": 0,
                "voice_stability": 0,
                "explanation": "No spoken words were detected during the call, so fluency and pacing could not be evaluated.",
                "highlights": [
                    "Speaking speed: 0 WPM",
                    "Words captured: 0",
                    "Voice stability: 0%",
                ],
            },
            "grammar": {
                "score": 0,
                "summary": "No spoken text was captured to evaluate grammar.",
                "transcript": "",
                "improved_speech": "",
                "turn_improvements": [],
                "mistakes": [],
            },
            "strengths": [],
            "improvements": [
                {
                    "area": "Voice & Response Capture",
                    "current_score": 0,
                    "how_to_improve": "Use Test Mic before starting, confirm your Windows microphone is not muted, and speak or submit at least one answer.",
                }
            ],
        }

    wpm = req.wpm if req.wpm > 0 else round((total_words / dur) * 60)
    filler_rate = round((req.filler_count / max(1, total_words)) * 100, 1)
    stability = max(0, min(100, req.voice_stability))

    if wpm <= 0:
        pace_score = 0
    elif 115 <= wpm <= 155:
        pace_score = 92
    else:
        pace_score = max(25, min(90, round(92 - abs(wpm - 135) * 0.45)))

    # Scale short answers proportionally instead of awarding unearned baseline points
    length_factor = min(1.0, total_words / 12.0)
    raw_fluency = round(pace_score * 0.45 + stability * 0.35 + max(25, 100 - filler_rate * 7) * 0.20)
    fluency_score = max(5, min(96, round(raw_fluency * length_factor)))

    mistakes = _detect_grammar_mistakes(turns)
    grammar_score = max(20, min(96, round((94 - len(mistakes) * 8) * min(1.0, total_words / 8.0))))

    avg_words_per_turn = total_words / max(1, len(turns))
    has_impact = any(
        kw in all_answers.lower()
        for kw in ("built", "improved", "reduced", "increased", "led", "designed", "solved", "launched", "percent", "%")
    )
    content_score = min(
        95,
        max(
            5,
            round(min(65, avg_words_per_turn * 1.4) + (15 if has_impact else 0) + min(12, len(turns) * 3)),
        ),
    )
    confidence_score = max(5, min(95, round((stability * 0.6 + fluency_score * 0.4) * length_factor)))
    overall_score = round(fluency_score * 0.30 + grammar_score * 0.25 + content_score * 0.30 + confidence_score * 0.15)

    if fluency_score >= 85:
        fluency_level = "Fluent & Natural"
    elif fluency_score >= 70:
        fluency_level = "Clear & Conversational"
    elif fluency_score >= 45:
        fluency_level = "Developing Flow"
    else:
        fluency_level = "Too Brief to Rate Highly"

    pace_desc = (
        f"at a balanced conversational speed of {wpm} WPM"
        if 115 <= wpm <= 155
        else f"at a brisk pace of {wpm} WPM"
        if wpm > 155
        else f"at a measured pace of {wpm} WPM"
        if wpm > 0
        else "with brief responses"
    )
    fluency_explanation = (
        f"You spoke {pace_desc} across {len(turns)} response{'s' if len(turns) != 1 else ''} "
        f"({total_words} total words) with {req.filler_count} filler word{'s' if req.filler_count != 1 else ''} "
        f"({filler_rate}% filler rate) and {stability}% vocal stability. "
        + (
            "Your delivery flows smoothly with natural pauses and confident pacing."
            if fluency_score >= 75
            else "Expanding your spoken responses with steady phrasing and fewer pauses/fillers will improve fluency."
        )
    )

    detailed_summary = (
        f"{candidate} completed a {dur // 60}m {dur % 60:02d}s phone screen for {req.role}, answering "
        f"{len(turns)} question{'s' if len(turns) != 1 else ''} ({total_words} words) and earning an overall score of {overall_score}%. "
        f"Fluency rated {fluency_score}% ({fluency_level}), Grammar rated {grammar_score}% with {len(mistakes)} spotted issue{'s' if len(mistakes) != 1 else ''}, "
        f"and Content & Relevance rated {content_score}%. "
        + (
            "Your answers included concrete actions and outcomes — keep tightening your STAR structure and eliminating small phrasing slips."
            if has_impact
            else "Try adding specific metrics, tools, and measurable outcomes (STAR results) to raise your content score."
        )
    )

    strengths = []
    if fluency_score >= 70:
        strengths.append(f"Steady spoken flow ({wpm} WPM)")
    if filler_rate <= 3.0 and total_words >= 12:
        strengths.append("Low filler-word rate kept explanations crisp")
    if len(mistakes) == 0 and total_words >= 12:
        strengths.append("Clean sentence grammar and clear phrasing")
    if has_impact:
        strengths.append("Referenced concrete actions and outcomes")

    improvements = []
    if total_words < 20:
        improvements.append({
            "area": "Response Completeness",
            "current_score": content_score,
            "how_to_improve": f"Only {total_words} word(s) were captured — provide full 2–4 sentence answers using STAR.",
        })
    if mistakes:
        improvements.append({
            "area": "Grammar & Phrasing Polish",
            "current_score": grammar_score,
            "how_to_improve": f"Review the {len(mistakes)} corrected sentence{'s' if len(mistakes) != 1 else ''} below to tighten spoken grammar.",
        })
    if filler_rate > 3.0:
        improvements.append({
            "area": "Filler Word Control",
            "current_score": max(20, round(100 - filler_rate * 7)),
            "how_to_improve": f"Replace {req.filler_count} filler word(s) with brief 0.5s pauses before key points.",
        })
    if (not has_impact or avg_words_per_turn < 25) and len(improvements) < 3:
        improvements.append({
            "area": "Answer Depth (STAR)",
            "current_score": content_score,
            "how_to_improve": "Expand answers to ~35–75 words with Situation, Action, and measurable Result.",
        })
    if not improvements:
        improvements.append({
            "area": "Executive Conciseness",
            "current_score": content_score,
            "how_to_improve": "Lead with your headline takeaway first, then walk through supporting technical details.",
        })

    return {
        "overall_score": overall_score,
        "fluency_score": fluency_score,
        "grammar_score": grammar_score,
        "content_score": content_score,
        "confidence_score": confidence_score,
        "detailed_summary": detailed_summary,
        "fluency": {
            "score": fluency_score,
            "level": fluency_level,
            "wpm": wpm,
            "filler_rate": filler_rate,
            "filler_count": req.filler_count,
            "voice_stability": stability,
            "explanation": fluency_explanation,
            "highlights": [
                f"Speaking speed: {wpm} WPM" if wpm > 0 else "Short spoken turns",
                f"Filler words: {req.filler_count} ({filler_rate}%)",
                f"Vocal steadiness: {stability}%",
            ],
        },
        "grammar": {
            "score": grammar_score,
            "summary": (
                f"Found {len(mistakes)} grammar or phrasing improvement{'s' if len(mistakes) != 1 else ''} in your spoken responses."
                if mistakes
                else "No major grammar mistakes detected in your spoken responses."
            ),
            "transcript": "\n\n".join(t.answer.strip() for t in turns),
            "improved_speech": "\n\n".join(_polish_spoken_text(t.answer) for t in turns),
            "turn_improvements": [
                {
                    "turn": idx + 1,
                    "question": t.question.strip(),
                    "transcript": t.answer.strip(),
                    "improved_speech": _polish_spoken_text(t.answer),
                }
                for idx, t in enumerate(turns)
            ],
            "mistakes": mistakes,
        },
        "strengths": strengths[:4],
        "improvements": improvements[:3],
    }


@router.post("/analyze-phone-call")
async def analyze_phone_call(req: AnalyzePhoneCallRequest):
    """
    Produces a dedicated Phone Interview report: overall & category percentages,
    detailed summary, fluency assessment, and grammar mistakes with corrected forms.
    """
    fallback = _build_phone_fallback_report(req)
    turns = [t for t in req.transcripts if _is_real_answer(t.answer)]
    if not turns:
        return fallback

    try:
        qa_block = "\n\n".join(
            f"Turn {idx + 1}\nInterviewer Question: {t.question}\nCandidate Spoken Answer: {t.answer}"
            for idx, t in enumerate(turns)
        )

        prompt = f"""Analyze this audio practice interview for a {req.role} role.
Metrics captured live:
- Call duration: {req.duration_seconds} seconds
- Speaking pace: {fallback['fluency']['wpm']} WPM
- Filler count: {req.filler_count} ({fallback['fluency']['filler_rate']}%)
- Voice stability: {fallback['fluency']['voice_stability']}%

Transcript:
{qa_block}

Be strictly honest and calibrated: if an answer is very brief (<10 words), vague, or off-topic, score proportionally low (0-25%) rather than inflating scores.
Return strictly valid JSON with this exact schema:
{{
  "overall_score": 0-100 integer,
  "fluency_score": 0-100 integer,
  "grammar_score": 0-100 integer,
  "content_score": 0-100 integer,
  "confidence_score": 0-100 integer,
  "detailed_summary": "4-5 honest sentences summarizing performance, communication clarity, technical depth, fluency, and grammar",
  "fluency_level": "e.g. Fluent & Natural | Clear & Conversational | Developing Flow",
  "fluency_explanation": "2-3 sentences evaluating how well the candidate spoke (pacing, hesitation, flow, pauses)",
  "grammar_summary": "1-2 sentences evaluating grammatical accuracy and professional phrasing",
  "improved_speech": "The candidate's full spoken response rewritten in natural, grammatically clean, filler-free, interview-ready English while keeping their real facts",
  "turn_improvements": [
    {{
      "turn": 1,
      "transcript": "exact candidate spoken answer for turn 1",
      "improved_speech": "improved, grammatically clean interview-ready version of turn 1"
    }}
  ],
  "grammar_mistakes": [
    {{
      "original": "exact excerpt from candidate's answer that has a grammar, tense, article, or awkward phrasing issue",
      "corrected": "grammatically correct and natural interview version",
      "reason": "short 1-sentence explanation"
    }}
  ],
  "strengths": ["up to 3 short strings"],
  "improvements": [
    {{
      "area": "Short area name",
      "current_score": 0-100 integer,
      "how_to_improve": "specific actionable advice"
    }}
  ]
}}
If the candidate spoke cleanly without real grammar errors, return an empty grammar_mistakes array [] rather than inventing fake errors."""

        raw = _call_chat_llm(
            messages=[
                {"role": "system", "content": "You are a precise interview coach. Output JSON only, no markdown fences."},
                {"role": "user", "content": prompt},
            ],
            max_tokens=900,
            temperature=0.3,
        )
        raw = re.sub(r"^```(?:json)?\s*|\s*```$", "", raw, flags=re.I | re.S).strip()
        parsed = json.loads(raw)

        mistakes = parsed.get("grammar_mistakes")
        if not isinstance(mistakes, list):
            mistakes = fallback["grammar"]["mistakes"]

        fallback_turns = fallback["grammar"]["turn_improvements"]
        raw_turn_imp = parsed.get("turn_improvements")
        merged_turns = []
        if isinstance(raw_turn_imp, list) and len(raw_turn_imp) > 0:
            for idx, fb_turn in enumerate(fallback_turns):
                ai_item = raw_turn_imp[idx] if idx < len(raw_turn_imp) and isinstance(raw_turn_imp[idx], dict) else {}
                merged_turns.append({
                    "turn": fb_turn["turn"],
                    "question": fb_turn["question"],
                    "transcript": fb_turn["transcript"],
                    "improved_speech": str(ai_item.get("improved_speech") or fb_turn["improved_speech"]).strip(),
                })
        else:
            merged_turns = fallback_turns

        improved_speech = str(
            parsed.get("improved_speech")
            or "\n\n".join(t["improved_speech"] for t in merged_turns if t.get("improved_speech"))
            or fallback["grammar"]["improved_speech"]
        ).strip()

        return {
            "overall_score": int(parsed.get("overall_score", fallback["overall_score"])),
            "fluency_score": int(parsed.get("fluency_score", fallback["fluency_score"])),
            "grammar_score": int(parsed.get("grammar_score", fallback["grammar_score"])),
            "content_score": int(parsed.get("content_score", fallback["content_score"])),
            "confidence_score": int(parsed.get("confidence_score", fallback["confidence_score"])),
            "detailed_summary": parsed.get("detailed_summary") or fallback["detailed_summary"],
            "fluency": {
                **fallback["fluency"],
                "score": int(parsed.get("fluency_score", fallback["fluency_score"])),
                "level": parsed.get("fluency_level") or fallback["fluency"]["level"],
                "explanation": parsed.get("fluency_explanation") or fallback["fluency"]["explanation"],
            },
            "grammar": {
                "score": int(parsed.get("grammar_score", fallback["grammar_score"])),
                "summary": parsed.get("grammar_summary") or fallback["grammar"]["summary"],
                "transcript": fallback["grammar"]["transcript"],
                "improved_speech": improved_speech,
                "turn_improvements": merged_turns,
                "mistakes": mistakes[:6],
            },
            "strengths": parsed.get("strengths") or fallback["strengths"],
            "improvements": parsed.get("improvements") or fallback["improvements"],
        }
    except Exception as e:
        print(f"Phone report AI fallback used: {e}")
        return fallback
