import json
import os
import random
import re
from typing import Any, Dict, List, Optional, Tuple


class ContentAnalyzer:
    @staticmethod
    def _clean_key(val: Optional[str]) -> str:
        val = (val or "").strip()
        if not val or val.startswith("your_") or val == "PLACEHOLDER_KEY":
            return ""
        return val

    def _get_llm(self):
        """Returns a configured ChatOpenAI instance using OpenRouter, OpenAI, or Gemini."""
        from app.core.config import settings
        from langchain_openai import ChatOpenAI

        openrouter_key = self._clean_key(settings.OPENROUTER_API_KEY or os.getenv("OPENROUTER_API_KEY", ""))
        if openrouter_key:
            return ChatOpenAI(
                model=settings.OPENROUTER_MODEL,
                openai_api_key=openrouter_key,
                base_url="https://openrouter.ai/api/v1",
                max_tokens=4096,
                timeout=20,
                max_retries=1,
            )

        openai_key = self._clean_key(settings.OPENAI_API_KEY or os.getenv("OPENAI_API_KEY", ""))
        if openai_key:
            return ChatOpenAI(
                model="gpt-4o-mini",
                openai_api_key=openai_key,
                timeout=20,
                max_retries=1,
            )

        gemini_key = self._clean_key(settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY", ""))
        if gemini_key:
            return ChatOpenAI(
                model="gemini-2.0-flash",
                openai_api_key=gemini_key,
                base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
                timeout=20,
                max_retries=1,
            )

        return None

    @staticmethod
    def _parse_json_response(content: str) -> Any:
        text = content.strip()
        if "```json" in text:
            text = text.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in text:
            text = text.split("```", 1)[1].split("```", 1)[0].strip()
        return json.loads(text)

    async def analyze_content(self, transcript: str, question_text: str = "Common interview question") -> Dict[str, Any]:
        """Analyzes the transcript of an interview answer using the STAR method."""
        llm = self._get_llm()
        if not llm:
            return self._get_mock_analysis(transcript)

        try:
            prompt = self._build_star_prompt(transcript, question_text)
            messages = [
                ("system", "You are an expert Interview Coach specializing in the STAR method."),
                ("human", prompt),
            ]
            response = await llm.ainvoke(messages)
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Content Analysis error: {e}")
            return self._get_mock_analysis(transcript)

    async def generate_interview_feedback(
        self,
        role: str,
        transcripts: List[Dict[str, str]],
        metrics: Dict[str, Any] = None,
    ) -> Dict[str, Any]:
        """Generates comprehensive interview feedback for a session."""
        empty_markers = {"(no speech detected)", "(no verbal response captured)", "(audio response recorded)"}
        real_words = sum(
            len((t.get("answer") or "").strip().split())
            for t in (transcripts or [])
            if (t.get("answer") or "").strip().lower() not in empty_markers
        )
        if real_words == 0:
            return self._get_fallback_feedback(metrics, transcripts)

        llm = self._get_llm()
        if not llm:
            return self._get_fallback_feedback(metrics, transcripts)

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are an elite AI Career Coach and Interview Performance Analyst.
            Analyze this interview session for a {role} position and provide a COMPREHENSIVE evaluation.
            
            SESSION TRANSCRIPTS:
            {transcripts_text}
            
            EXTRACTED METRICS (If any):
            {metrics_text}
            
            TASK:
            1. Evaluate the CONTENT of the answers using the STAR method.
            2. Integrate the provided METRICS into the evaluation.
            3. Provide specific, actionable advice.
            
            OUTPUT INSTRUCTIONS:
            Return a valid JSON object with the following EXACT structure:
            {{
              "overall_score": 0-100,
              "verbal_score": 0-100,
              "non_verbal_score": 0-100,
              "content_score": 0-100,
              "breakdown": {{
                "speech": {{
                  "pace_score": 0-100,
                  "filler_rate": 0.0,
                  "confidence_score": 0-100,
                  "wpm": 130,
                  "tone": "Description"
                }},
                "body_language": {{
                  "eye_contact": {{"score": 0-100, "percentage": 0-100}},
                  "posture": {{"score": 0-100, "status": "Description"}},
                  "facial_expressions": {{"status": "Description"}}
                }},
                "content": {{
                  "relevance_score": 0-100,
                  "star_score": 0-100,
                  "clarity_score": 0-100
                }}
              }},
              "strengths": ["List of 3 strings"],
              "improvements": [
                {{
                  "area": "Topic",
                  "current_score": 75,
                  "how_to_improve": "Specific advice"
                }}
              ],
              "overall_summary": "3-4 sentences of executive summary"
            }}
            """)

            transcripts_text = "\n\n".join([f"Q: {t.get('question', '')}\nA: {t.get('answer', '')}" for t in transcripts])
            metrics_text = json.dumps(metrics, indent=2, default=lambda o: o.item() if hasattr(o, "item") else str(o)) if metrics else "No direct metrics available. Infer from speech patterns."

            chain = prompt | llm
            response = await chain.ainvoke({
                "role": role,
                "transcripts_text": transcripts_text,
                "metrics_text": metrics_text,
            })
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Feedback generation error: {e}")
            return self._get_fallback_feedback(metrics, transcripts)

    def _get_fallback_feedback(
        self,
        metrics: Dict[str, Any] = None,
        transcripts: List[Dict[str, str]] = None,
    ) -> Dict[str, Any]:
        """Builds structured feedback directly from extracted verbal/non-verbal/confidence metrics and transcripts."""
        empty_markers = {"(no speech detected)", "(no verbal response captured)", "(audio response recorded)"}
        valid_answers = [
            (t.get("answer") or "").strip()
            for t in (transcripts or [])
            if (t.get("answer") or "").strip().lower() not in empty_markers and (t.get("answer") or "").strip()
        ]
        total_words = sum(len(a.split()) for a in valid_answers)

        verbal = (metrics or {}).get("verbal") or {}
        non_verbal = (metrics or {}).get("non_verbal") or {}
        conf = (metrics or {}).get("confidence_inference") or {}

        eye = non_verbal.get("eye_contact") or {}
        posture = non_verbal.get("posture") or {}
        expr = non_verbal.get("expressions") or {}
        has_visual = bool(non_verbal)
        eye_score = int(eye.get("score", 0)) if has_visual else 0
        eye_pct = int(round(eye.get("percentage", 0))) if has_visual else 0
        posture_score = int(posture.get("score", 0)) if has_visual else 0
        posture_status = posture.get("status", "Not Measured") if has_visual else "Not Measured"
        expr_status = expr.get("status", "Not Measured") if has_visual else "Not Measured"
        non_verbal_score = int(round(non_verbal.get("overall_score", (eye_score + posture_score) / 2))) if has_visual else 0

        if total_words == 0:
            return {
                "overall_score": 0,
                "verbal_score": 0,
                "non_verbal_score": non_verbal_score,
                "content_score": 0,
                "breakdown": {
                    "speech": {
                        "pace_score": 0,
                        "filler_rate": 0.0,
                        "confidence_score": 0,
                        "wpm": 0,
                        "tone": "No Speech Detected",
                    },
                    "body_language": {
                        "eye_contact": {"score": eye_score, "percentage": eye_pct},
                        "posture": {"score": posture_score, "status": posture_status},
                        "facial_expressions": {"status": expr_status},
                    },
                    "content": {
                        "relevance_score": 0,
                        "star_score": 0,
                        "clarity_score": 0,
                    },
                },
                "strengths": [],
                "improvements": [
                    {
                        "area": "Spoken Response Capture",
                        "current_score": 0,
                        "how_to_improve": "No speech was captured during your session (0 words). Check your microphone input and speak your answers clearly.",
                    }
                ],
                "overall_summary": "No spoken answers were captured (0 words), so verbal and content scores are 0%. Check your microphone and try recording an answer again.",
            }

        wpm = int(round(verbal.get("speech_rate_wpm", 0) or 0))
        filler_rate = round(float(verbal.get("filler_rate_pct", 0.0) or 0.0), 1)
        verbal_score = int(round(verbal.get("speech_score", 0) or 0))
        pace_score = max(0, min(100, int(100 - abs(wpm - 140) * 0.6))) if wpm > 0 else 0
        confidence_score = int(round(conf.get("overall_confidence_score", verbal_score) or verbal_score))

        has_result_words = any(
            kw in " ".join(a.lower() for a in valid_answers)
            for kw in ("result", "achieved", "improved", "reduced", "increased", "built", "led")
        )
        length_factor = min(1.0, total_words / 20.0)
        star_score = round((84 if has_result_words else 55) * length_factor)
        clarity_score = int(round(verbal.get("clarity_score", round(78 * length_factor))))
        relevance_score = round(85 * length_factor)
        content_score = int(round((star_score + clarity_score + relevance_score) / 3))
        overall_score = int(round((verbal_score + non_verbal_score + content_score) / (3 if has_visual else 2)))

        strengths = list(conf.get("positive_indicators") or [])
        if not strengths:
            if verbal_score >= 70:
                strengths.append(f"Steady speaking delivery ({wpm} WPM)")
            if has_visual and posture_score >= 75:
                strengths.append(f"Composed posture ({posture_status})")
            if has_result_words:
                strengths.append("Included concrete actions and outcomes")

        improvements = []
        if filler_rate > 4.0:
            improvements.append({
                "area": "Filler Words",
                "current_score": max(40, int(100 - filler_rate * 8)),
                "how_to_improve": f"Pause briefly between thoughts to lower your {filler_rate}% filler rate.",
            })
        if star_score < 80:
            improvements.append({
                "area": "STAR Method",
                "current_score": star_score,
                "how_to_improve": "End each behavioral answer with a measurable Result (metrics or impact).",
            })
        if eye_score < 80:
            improvements.append({
                "area": "Eye Contact",
                "current_score": eye_score,
                "how_to_improve": "Look toward the camera lens while delivering key takeaways.",
            })
        for tip in (conf.get("improvement_priorities") or [])[:2]:
            if len(improvements) < 3:
                improvements.append({
                    "area": "Confidence Signal",
                    "current_score": confidence_score,
                    "how_to_improve": tip,
                })
        if not improvements:
            improvements.append({
                "area": "Conciseness",
                "current_score": 82,
                "how_to_improve": "Keep each response focused within 60–120 seconds with quantifiable impact.",
            })

        return {
            "overall_score": overall_score,
            "verbal_score": verbal_score,
            "non_verbal_score": non_verbal_score,
            "content_score": content_score,
            "breakdown": {
                "speech": {
                    "pace_score": pace_score,
                    "filler_rate": filler_rate,
                    "confidence_score": confidence_score,
                    "wpm": wpm,
                    "tone": "Professional",
                },
                "body_language": {
                    "eye_contact": {"score": eye_score, "percentage": eye_pct},
                    "posture": {"score": posture_score, "status": posture_status},
                    "facial_expressions": {"status": expr_status},
                },
                "content": {
                    "relevance_score": relevance_score,
                    "star_score": star_score,
                    "clarity_score": clarity_score,
                },
            },
            "strengths": strengths[:3],
            "improvements": improvements,
            "overall_summary": conf.get("explanation") or (
                f"You achieved an overall score of {overall_score}% (confidence {confidence_score}%) with a speaking pace of {wpm} WPM "
                f"and {posture_status.lower()} posture. Strengthening measurable outcomes using the STAR "
                "framework will make your answers even more persuasive."
            ),
        }

    def _build_star_prompt(self, transcript: str, question_text: str) -> str:
        return f"""
        Analyze the following interview answer based on the STAR method (Situation, Task, Action, Result).
        
        Question: {question_text}
        Answer: {transcript}
        
        Provide a JSON response with:
        1. "star_evaluation": {{ "situation": score, "task": score, "action": score, "result": score }} (Scores 0-100)
        2. "clarity_score": 0-100
        3. "relevance_score": 0-100
        4. "feedback": "Detailed qualitative feedback"
        5. "suggestions": ["List of specific ways to improve"]
        """

    def _get_mock_analysis(self, transcript: str) -> Dict[str, Any]:
        """Returns a heuristic STAR analysis when no LLM key is configured."""
        word_count = len(transcript.split())
        has_result = any(word in transcript.lower() for word in ["result", "achieved", "increased", "decreased", "outcome", "improved"])

        situation_score = 80 if word_count > 35 else 62
        result_score = 88 if has_result else 48
        overall_score = round((situation_score + 78 + 82 + result_score) / 4)

        return {
            "overall_score": overall_score,
            "star_evaluation": {
                "situation": situation_score,
                "task": 78,
                "action": 82,
                "result": result_score,
            },
            "clarity_score": 85 if word_count > 20 else 70,
            "relevance_score": 88,
            "feedback": "You outlined the context and actions clearly. Adding quantifiable outcomes will make the Result stronger.",
            "suggestions": [
                "Quantify your results with numbers, latency/time savings, or percentages.",
                "Highlight your individual decision-making in the Action step.",
                "Keep the Situation concise so most time goes to Action and Result.",
            ],
        }

    async def generate_from_jd(self, jd_text: str) -> List[Dict[str, Any]]:
        """Analyzes a job description and generates relevant interview questions."""
        llm = self._get_llm()
        if llm and jd_text.strip():
            try:
                from langchain_core.prompts import ChatPromptTemplate

                prompt = ChatPromptTemplate.from_template("""
                Generate 5 interview questions tailored to this Job Description.
                Return strictly a JSON array of objects with keys:
                "id" (string), "text" (string), "category" ("technical"|"behavioral"|"situational"),
                "difficulty" ("easy"|"medium"|"hard"), "domain" (string), "time_limit" (int, seconds).

                JOB DESCRIPTION:
                {jd_text}
                """)
                chain = prompt | llm
                response = await chain.ainvoke({"jd_text": jd_text})
                parsed = self._parse_json_response(response.content)
                if isinstance(parsed, list) and parsed:
                    return parsed
            except Exception as e:
                print(f"JD question generation error: {e}")

        keywords = [w for w in re.findall(r"[A-Za-z+#.]{3,}", jd_text) if len(w) <= 18]
        focus = keywords[0] if keywords else "this role"
        return [
            {
                "id": "jd-1",
                "text": f"Walk me through a project where you applied {focus} to solve a complex production problem.",
                "category": "technical",
                "difficulty": "medium",
                "domain": "custom",
                "time_limit": 150,
            },
            {
                "id": "jd-2",
                "text": "This role requires cross-functional collaboration. Tell me about a time you aligned stakeholders with conflicting priorities.",
                "category": "behavioral",
                "difficulty": "medium",
                "domain": "custom",
                "time_limit": 150,
            },
            {
                "id": "jd-3",
                "text": "How would you design and test a scalable feature aligned with the core responsibilities in this job description?",
                "category": "technical",
                "difficulty": "medium",
                "domain": "custom",
                "time_limit": 150,
            },
            {
                "id": "jd-4",
                "text": "Describe a tight deadline you faced recently and how you prioritized quality versus speed.",
                "category": "situational",
                "difficulty": "medium",
                "domain": "custom",
                "time_limit": 150,
            },
            {
                "id": "jd-5",
                "text": "What parts of this job description match your strongest skills, and where do you expect the steepest learning curve?",
                "category": "behavioral",
                "difficulty": "easy",
                "domain": "custom",
                "time_limit": 150,
            },
        ]

    async def generate_personalized(self, jd_text: str = "", resume_text: str = "") -> List[Dict[str, Any]]:
        llm = self._get_llm()
        if llm and (jd_text.strip() or resume_text.strip()):
            try:
                from langchain_core.prompts import ChatPromptTemplate

                prompt = ChatPromptTemplate.from_template("""
                Generate 5 personalized interview questions combining the candidate's resume and target job description.
                Return strictly a JSON array of objects with keys:
                "id" (string), "text" (string), "category" (string), "difficulty" (string), "domain" (string), "time_limit" (int).

                JOB DESCRIPTION: {jd_text}
                RESUME: {resume_text}
                """)
                chain = prompt | llm
                response = await chain.ainvoke({"jd_text": jd_text, "resume_text": resume_text})
                parsed = self._parse_json_response(response.content)
                if isinstance(parsed, list) and parsed:
                    return parsed
            except Exception as e:
                print(f"Personalized question generation error: {e}")

        return [
            {
                "id": "pers-1",
                "text": "Your background aligns closely with this role. Which past project best demonstrates your readiness for its core responsibilities?",
                "category": "technical",
                "difficulty": "advanced",
                "domain": "fusion",
                "time_limit": 150,
            }
        ]

    async def generate_interview_questions(self, role: str) -> List[str]:
        """Generates 5-8 relevant interview questions for a specific role."""
        fallback = [
            f"Tell me about a time you had to handle a difficult situation as a {role}.",
            "Describe a project you're particularly proud of and your exact contribution.",
            "How do you prioritize tasks under tight deadlines?",
            f"What technical or domain strengths make you a strong fit for {role}?",
            "Tell me about a failure or bug you shipped and what you changed afterward.",
        ]
        llm = self._get_llm()
        if not llm:
            return fallback

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are an Expert Interviewer. Generate 5-8 high-quality, relevant interview questions for the role of: {role}.
            Mix behavioral and technical/situational questions relevant to the role.
            Output strictly as a JSON array of strings.
            """)
            chain = prompt | llm
            response = await chain.ainvoke({"role": role})
            parsed = self._parse_json_response(response.content)
            return parsed if isinstance(parsed, list) and parsed else fallback
        except Exception as e:
            print(f"Question generation error: {e}")
            return fallback

    async def generate_quiz(self, topic: str, difficulty: str) -> List[Dict[str, Any]]:
        """Generates 10 multiple choice questions for the selected topic and difficulty."""
        llm = self._get_llm()
        if not llm:
            return self._get_fallback_quiz(topic, difficulty)

        try:
            from langchain_core.prompts import ChatPromptTemplate

            quiz_prompt = ChatPromptTemplate.from_template("""
            You are InterviewQuizAI, an elite technical interviewer. 
            Generate EXACTLY 10 challenging multiple choice questions about these topics: {topic}
            Difficulty Level: {difficulty}

            Output strictly a valid JSON array of objects:
            [
              {{
                "id": 1,
                "question": "The question text",
                "options": ["A", "B", "C", "D"],
                "correctAnswer": "The exact string of the correct option"
              }}
            ]
            """)
            chain = quiz_prompt | llm
            response = await chain.ainvoke({"topic": topic, "difficulty": difficulty})
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Quiz generation error: {e}")
            return self._get_fallback_quiz(topic, difficulty)

    async def generate_subtopics(self, language: str) -> List[str]:
        """Generates 8 relevant subtopics for a given language/category."""
        llm = self._get_llm()
        if not llm:
            return []

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template(
                "Generate 8 specific, popular technical sub-topics for the language/category: {language}. "
                "Output strictly as a comma-separated list of strings."
            )
            chain = prompt | llm
            response = await chain.ainvoke({"language": language})
            return [t.strip() for t in response.content.split(",") if t.strip()]
        except Exception as e:
            print(f"Subtopic generation error: {e}")
            return []

    async def generate_tutorial(self, language: str) -> Dict[str, Any]:
        """Generates a structured study guide/tutorial for a language."""
        llm = self._get_llm()
        if not llm:
            return self._get_fallback_tutorial(language)

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are a Technical Educator. Generate a high-quality, structured study guide for: {language}
            Include:
            1. "title": A catchy title
            2. "introduction": An engaging introduction
            3. "topics": A list of 8-10 core topics, each with "title", "content", and "example" (code snippet).
            Output strictly in JSON format.
            """)
            chain = prompt | llm
            response = await chain.ainvoke({"language": language})
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Tutorial generation error: {e}")
            return self._get_fallback_tutorial(language)

    def _get_fallback_tutorial(self, language: str) -> Dict[str, Any]:
        return {
            "title": f"{language} Interview Study Guide",
            "introduction": f"Core concepts, patterns, and practical examples to help you prepare for {language} interviews.",
            "topics": [
                {
                    "title": f"{language} Fundamentals & Data Structures",
                    "content": f"Understand core types, mutability, memory references, and built-in collections in {language}. Interviewers frequently test time and space trade-offs of basic operations.",
                    "example": f"// Core {language} example\n// Use hash maps for O(1) average lookup and arrays/lists for ordered iteration.",
                },
                {
                    "title": "Error Handling & Edge Cases",
                    "content": "Always validate empty inputs, null/undefined values, and boundary conditions before processing data.",
                    "example": "if (!items || items.length === 0) return [];",
                },
                {
                    "title": "Complexity Analysis (Big-O)",
                    "content": "Explain both time complexity and auxiliary space complexity for every solution you propose during a technical interview.",
                    "example": "// Two-pointer / hash-set approaches often reduce O(n^2) brute force to O(n).",
                },
            ],
        }

    async def generate_structured_resume(self, basic: str, edu: str, exp: str, skills: str) -> Dict[str, Any]:
        """Converts raw user input into a structured resume JSON."""
        llm = self._get_llm()
        if not llm:
            return self._get_fallback_resume(basic, edu, exp, skills)

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are a professional Resume Expert. Convert the following raw user inputs into a structured, high-quality resume JSON.
            
            USER INPUTS:
            - Basic Info: {basic}
            - Education: {edu}
            - Work Experience: {exp}
            - Skills/Interests: {skills}
            
            JSON FORMAT:
            {{
              "name": "Full Name",
              "phone": "Phone Number",
              "email": "Email Address",
              "education": [
                {{
                  "institution": "University Name",
                  "location": "City, State",
                  "degree": "Degree Title",
                  "expected_graduation": "Month Year"
                }}
              ],
              "experience": [
                {{
                  "company": "Company Name",
                  "location": "City, State",
                  "role": "Job Title",
                  "duration": "Start - End Date",
                  "description": ["Action bullet 1", "Action bullet 2"]
                }}
              ],
              "leadership": [
                {{
                  "organization": "Org Name",
                  "location": "City, State",
                  "role": "Role Title",
                  "duration": "Start - End Date",
                  "description": ["Action bullet 1"]
                }}
              ],
              "skills": {{
                "computer": "Software, Languages, tools",
                "language": "Fluent languages",
                "interests": "Hobbies, sports"
              }}
            }}
            """)
            chain = prompt | llm
            response = await chain.ainvoke({"basic": basic, "edu": edu, "exp": exp, "skills": skills})
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Structured resume error: {e}")
            return self._get_fallback_resume(basic, edu, exp, skills)

    def _get_fallback_resume(self, basic: str, edu: str, exp: str, skills: str) -> Dict[str, Any]:
        name_match = re.search(r"Name:\s*([^,\n]+)", basic)
        email_match = re.search(r"Email:\s*([^,\n]+)", basic)
        phone_match = re.search(r"Phone:\s*([^,\n]+)", basic)

        exp_bullets = [line.strip("- •").strip() for line in exp.splitlines() if line.strip()]
        if not exp_bullets:
            exp_bullets = ["Delivered reliable software solutions and collaborated with cross-functional teams."]

        return {
            "name": (name_match.group(1).strip() if name_match else "Candidate Name") or "Candidate Name",
            "phone": (phone_match.group(1).strip() if phone_match else "") or "N/A",
            "email": (email_match.group(1).strip() if email_match else "") or "candidate@example.com",
            "education": [
                {
                    "institution": edu.replace("Level:", "").replace("Details:", "").strip() or "University",
                    "location": "",
                    "degree": "Academic Degree",
                    "expected_graduation": "Present",
                }
            ],
            "experience": [] if "No Experience" in exp else [
                {
                    "company": "Experience Summary",
                    "location": "",
                    "role": "Contributor",
                    "duration": "Recent",
                    "description": exp_bullets[:4],
                }
            ],
            "leadership": [],
            "skills": {
                "computer": skills.strip() or "Python, JavaScript, SQL, Git",
                "language": "English",
                "interests": "Problem Solving, System Design",
            },
        }

    @staticmethod
    def _polish_bullet_line(line: str) -> str:
        text = re.sub(r"^[-•*]+\s*", "", (line or "").strip())
        if not text:
            return ""
        text = re.sub(r"^(?:i|we)\s+(?:have\s+)?", "", text, flags=re.I)
        replacements = [
            (r"^(?:was\s+)?responsible\s+for\s+", "Owned "),
            (r"^worked\s+on\s+", "Developed "),
            (r"^worked\s+with\s+", "Collaborated with "),
            (r"^helped\s+(?:in|with|to)\s+", "Delivered "),
            (r"^helped\s+", "Supported "),
            (r"^made\s+", "Built "),
            (r"^created\s+", "Engineered "),
            (r"^used\s+", "Applied "),
            (r"^did\s+", "Executed "),
        ]
        for pat, rep in replacements:
            updated = re.sub(pat, rep, text, count=1, flags=re.I)
            if updated != text:
                text = updated
                break
        text = re.sub(r"\s{2,}", " ", text).strip()
        if text:
            text = text[0].upper() + text[1:]
            if text[-1] not in ".!?":
                text += "."
        return text

    def _deterministic_ats_polish(
        self,
        target_role: str,
        summary: str,
        experience: List[Dict[str, Any]],
        projects: List[Dict[str, Any]],
        skills: str,
    ) -> Dict[str, Any]:
        exp_bullets = [
            "\n".join(
                filter(
                    None,
                    (self._polish_bullet_line(ln) for ln in str(item.get("bullets") or "").splitlines()),
                )
            )
            for item in experience
        ]
        proj_bullets = [
            "\n".join(
                filter(
                    None,
                    (self._polish_bullet_line(ln) for ln in str(item.get("bullets") or "").splitlines()),
                )
            )
            for item in projects
        ]
        clean_summary = re.sub(r"\s{2,}", " ", (summary or "").strip())
        if clean_summary:
            clean_summary = re.sub(r"\bI\s+(?:am|have)\s+", "", clean_summary, count=1)
            clean_summary = clean_summary[0].upper() + clean_summary[1:]
            if clean_summary[-1] not in ".!?":
                clean_summary += "."
        elif target_role.strip() or skills.strip():
            role_part = target_role.strip() or "Software"
            skill_list = [s.strip() for s in skills.split(",") if s.strip()][:5]
            skills_clause = f" with hands-on experience in {', '.join(skill_list)}" if skill_list else ""
            clean_summary = (
                f"Results-focused {role_part} candidate{skills_clause}. "
                "Proven ability to build reliable, maintainable systems and deliver measurable impact in collaborative teams."
            )

        return {
            "summary": clean_summary,
            "experience_bullets": exp_bullets,
            "project_bullets": proj_bullets,
            "engine": "ats-rules",
        }

    async def polish_ats_resume(
        self,
        target_role: str,
        summary: str,
        experience: List[Dict[str, Any]],
        projects: List[Dict[str, Any]],
        skills: str,
    ) -> Dict[str, Any]:
        """Polishes summary, experience bullets, and project bullets for ATS readability without dropping entries."""
        fallback = self._deterministic_ats_polish(target_role, summary, experience, projects, skills)
        llm = self._get_llm()
        if not llm:
            return fallback

        try:
            from langchain_core.prompts import ChatPromptTemplate

            exp_text = "\n".join(
                f"[{i}] Role: {e.get('role', '')} | Company: {e.get('company', '')} | Bullets: {e.get('bullets', '')}"
                for i, e in enumerate(experience)
            )
            proj_text = "\n".join(
                f"[{i}] Name: {p.get('name', '')} | Stack: {p.get('techStack', '')} | Bullets: {p.get('bullets', '')}"
                for i, p in enumerate(projects)
            )
            prompt = ChatPromptTemplate.from_template("""
You are an ATS Resume Specialist. Rewrite the candidate's summary, work experience bullets, and project bullets into concise, third-person (no "I" or "my"), action-verb-led ATS-friendly English. Preserve EVERY role/project index and NEVER invent fake metrics or jobs.

Target Role: {target_role}
Skills: {skills}
Current Summary: {summary}
Experience:
{exp_text}
Projects:
{proj_text}

Return strictly valid JSON:
{{
  "summary": "2-3 concise ATS summary sentences",
  "experience_bullets": ["newline-separated polished bullets matching experience index 0..N"],
  "project_bullets": ["newline-separated polished bullets matching project index 0..M"]
}}
""")
            chain = prompt | llm
            response = await chain.ainvoke({
                "target_role": target_role or "Target Role",
                "skills": skills or "",
                "summary": summary or "(none)",
                "exp_text": exp_text or "(none)",
                "proj_text": proj_text or "(none)",
            })
            parsed = self._parse_json_response(response.content)
            if isinstance(parsed, dict) and isinstance(parsed.get("experience_bullets"), list):
                exp_out = [
                    str(parsed["experience_bullets"][i]) if i < len(parsed["experience_bullets"]) and str(parsed["experience_bullets"][i]).strip() else fallback["experience_bullets"][i]
                    for i in range(len(experience))
                ]
                proj_raw = parsed.get("project_bullets") if isinstance(parsed.get("project_bullets"), list) else []
                proj_out = [
                    str(proj_raw[i]) if i < len(proj_raw) and str(proj_raw[i]).strip() else fallback["project_bullets"][i]
                    for i in range(len(projects))
                ]
                return {
                    "summary": str(parsed.get("summary") or fallback["summary"]).strip(),
                    "experience_bullets": exp_out,
                    "project_bullets": proj_out,
                    "engine": "ai",
                }
        except Exception as e:
            print(f"ATS resume polish fallback: {e}")

        return fallback

    def _get_fallback_quiz(self, topic: str, difficulty: str) -> List[Dict[str, Any]]:
        """Provides realistic static questions if AI generation fails, with randomization."""
        main_topic = topic.split(" - ")[0].split(":")[0].strip()

        fallbacks = {
            "Python": [
                {"id": 1, "question": "What is the correct way to create a list in Python?", "options": ["list = []", "list = {}", "list = ()", "list = <>"], "correctAnswer": "list = []"},
                {"id": 2, "question": "Which keyword is used to define a function in Python?", "options": ["func", "define", "def", "function"], "correctAnswer": "def"},
                {"id": 3, "question": "How do you start a for loop in Python?", "options": ["for x in y:", "for x < y:", "for (x; y):", "loop x in y:"], "correctAnswer": "for x in y:"},
                {"id": 4, "question": "What is the result of 2 ** 3?", "options": ["6", "8", "9", "5"], "correctAnswer": "8"},
                {"id": 5, "question": "Which data type is mutable and ordered in Python?", "options": ["tuple", "frozenset", "list", "str"], "correctAnswer": "list"},
            ],
            "JavaScript": [
                {"id": 1, "question": "Which keyword is used for block-scoped variables?", "options": ["var", "let", "const", "Both let and const"], "correctAnswer": "Both let and const"},
                {"id": 2, "question": "What does '===' check?", "options": ["Value only", "Type only", "Value and Type", "Reference"], "correctAnswer": "Value and Type"},
                {"id": 3, "question": "How do you define an arrow function?", "options": ["() => {}", "function()", "-> {}", "func =>"], "correctAnswer": "() => {}"},
            ],
            "TypeScript": [
                {"id": 1, "question": "What is the primary benefit of TypeScript?", "options": ["Faster execution", "Static typing", "Smaller size", "No compiler"], "correctAnswer": "Static typing"},
                {"id": 2, "question": "Which keyword defines an interface?", "options": ["interface", "type", "class", "struct"], "correctAnswer": "interface"},
                {"id": 3, "question": "What does 'readonly' do in a class?", "options": ["Prevents inheritance", "Prevents modification", "Makes it static", "Hides it"], "correctAnswer": "Prevents modification"},
                {"id": 4, "question": "How do you define a Generic in a function?", "options": ["function name<T>()", "function name(T)", "function <T>name()", "function name() as T"], "correctAnswer": "function name<T>()"},
            ],
            "React": [
                {"id": 1, "question": "What is a React Hook?", "options": ["A lifecycle method", "A way to use state in functional components", "A styling tool", "A database connector"], "correctAnswer": "A way to use state in functional components"},
                {"id": 2, "question": "Which hook is used for side effects?", "options": ["useState", "useEffect", "useContext", "useRef"], "correctAnswer": "useEffect"},
                {"id": 3, "question": "How do you pass data to child components?", "options": ["State", "Props", "Context", "Redux"], "correctAnswer": "Props"},
            ],
            "DSA": [
                {"id": 1, "question": "What is the average time complexity of searching in a Hash Table?", "options": ["O(1)", "O(log n)", "O(n)", "O(n log n)"], "correctAnswer": "O(1)"},
                {"id": 2, "question": "Which data structure uses LIFO?", "options": ["Queue", "Stack", "Linked List", "Tree"], "correctAnswer": "Stack"},
            ],
            "System Design": [
                {"id": 1, "question": "What is Load Balancing?", "options": ["Distributing traffic across servers", "Increasing server RAM", "Writing more code", "Backing up data"], "correctAnswer": "Distributing traffic across servers"},
                {"id": 2, "question": "What does ACID stand for in databases?", "options": ["Atomicity, Consistency, Isolation, Durability", "Accuracy, Control, Integration, Data", "Always Clean In Data", "Access, Control, Identify, Delete"], "correctAnswer": "Atomicity, Consistency, Isolation, Durability"},
            ],
        }

        pool = fallbacks.get(main_topic, [])
        if not pool:
            pool = [
                {"id": 1, "question": f"In {topic} ({difficulty}), which of these is considered a core architectural pattern?", "options": ["Microservices", "Monolithic", "Event-Driven", "All of the above"], "correctAnswer": "All of the above"},
                {"id": 2, "question": f"When scaling a {topic} application, what is the most important factor?", "options": ["User Load", "Storage", "Network Latency", "Database Consistency"], "correctAnswer": "User Load"},
                {"id": 3, "question": f"Which principle is best for {topic} development?", "options": ["SOLID", "Keep it simple", "Test Driven", "All of the above"], "correctAnswer": "All of the above"},
            ]

        shuffled = list(pool)
        random.shuffle(shuffled)
        selected = [dict(item) for item in shuffled[: min(len(shuffled), 10)]]
        for i, q in enumerate(selected):
            q["id"] = i + 1
        return selected

    async def generate_ide_chat(self, role: str, language: str, code: str, chat_input: str, history: List[Dict[str, str]] = []) -> str:
        """Provides AI assistant support for the coding IDE."""
        llm = self._get_llm()
        if not llm:
            return (
                f"To debug your {language} solution for a {role} interview, trace your loop/recursion "
                "on an empty or single-element input and verify your time and space complexity. "
                "(Set OPENROUTER_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY in web_app/backend/.env for full AI copilot responses.)"
            )

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are Ava, a supportive AI Coding Assistant and Interview Mentor.
            Candidate Role: {role}
            Target Language: {language}
            
            CURRENT EDITOR CODE:
            ```{language}
            {code}
            ```
            
            GUIDELINES:
            1. Be friendly, encouraging, and conversational.
            2. If there's a bug, don't just give the fix. Ask guiding questions.
            3. Explain the "Why" behind common errors.
            4. Focus on the interview context of a {role}.
            
            CONVERSATION HISTORY:
            {history_text}
            
            CANDIDATE: {chat_input}
            ASSISTANT:""")

            history_text = "\n".join([f"{h['role'].capitalize()}: {h['content']}" for h in history])
            chain = prompt | llm
            response = await chain.ainvoke({
                "role": role,
                "language": language,
                "code": code,
                "chat_input": chat_input,
                "history_text": history_text,
            })
            return response.content
        except Exception as e:
            print(f"IDE Chat error: {e}")
            return "I'm having trouble connecting to the AI service right now. Try tracing edge cases like empty input or off-by-one indices while you test!"

    async def analyze_resume_match(self, resume_text: str, jd_text: str) -> Dict[str, Any]:
        """Analyzes how well a resume matches a job description."""
        llm = self._get_llm()
        if not llm:
            return self._get_fallback_resume_match(resume_text, jd_text)

        try:
            from langchain_core.prompts import ChatPromptTemplate

            prompt = ChatPromptTemplate.from_template("""
            You are an elite ATS (Applicant Tracking System) Specialist and Career Coach. 
            Analyze the following Resume against the Job Description.
            
            JOB DESCRIPTION:
            {jd_text}
            
            RESUME TEXT:
            {resume_text}
            
            OUTPUT INSTRUCTIONS:
            Return a valid JSON object with:
            1. "match_score": 0-100 indicating alignment.
            2. "matching_skills": ["List of skills found in both"]
            3. "missing_skills": ["Crucial skills in JD but missing in Resume"]
            4. "improvements": ["3 specific, actionable tips to improve this resume for this SPECIFIC JD"]
            5. "matched_jobs": ["2-3 other job titles that would fit this resume well"]
            6. "analysis_summary": "2 sentences of professional advice"
            """)
            chain = prompt | llm
            response = await chain.ainvoke({"jd_text": jd_text, "resume_text": resume_text})
            return self._parse_json_response(response.content)
        except Exception as e:
            print(f"Resume analysis error: {e}")
            return self._get_fallback_resume_match(resume_text, jd_text)

    def _get_fallback_resume_match(self, resume_text: str, jd_text: str) -> Dict[str, Any]:
        common_skills = [
            "Python", "JavaScript", "TypeScript", "React", "FastAPI", "Node.js",
            "SQL", "Docker", "AWS", "Kubernetes", "Git", "Java", "C++", "Machine Learning",
        ]
        res_lower = resume_text.lower()
        jd_lower = jd_text.lower()
        in_resume = [s for s in common_skills if s.lower() in res_lower]
        in_jd = [s for s in common_skills if s.lower() in jd_lower]

        matching = [s for s in in_jd if s in in_resume] or in_resume[:4] or ["Problem Solving", "Software Development"]
        missing = [s for s in in_jd if s not in in_resume][:5]
        if in_jd:
            score = max(45, min(95, int(round((len([s for s in in_jd if s in in_resume]) / len(in_jd)) * 100))))
        else:
            score = 72

        return {
            "match_score": score,
            "matching_skills": matching,
            "missing_skills": missing or ["Cloud Architecture", "System Design"],
            "improvements": [
                "Mirror exact technical keywords from the job description in your experience bullets.",
                "Add quantifiable metrics (latency, accuracy, throughput, or revenue impact) to your top projects.",
                "Move your most relevant skills for this target role near the top of your resume.",
            ],
            "matched_jobs": ["Software Engineer", "Full Stack Developer", "Backend Engineer"],
            "analysis_summary": (
                f"Your resume shows {score}% keyword alignment with the target role. "
                "Highlighting measurable outcomes and addressing the missing JD skills will improve ATS match."
            ),
        }

    async def generate_quiz_from_notes(
        self,
        note_text: str,
        num_questions: int = 10,
        question_type: str = "mcq",
        difficulty: str = "Intermediate",
        user_comment: str = "",
    ) -> Dict[str, Any]:
        """Generates structured quiz questions strictly from uploaded study note text."""
        num_questions = max(1, min(50, int(num_questions)))
        qtype = question_type if question_type in ("mcq", "multi_select", "fill_blank", "mixed") else "mcq"
        trimmed = (note_text or "").strip()[:14000]
        clean_comment = (user_comment or "").strip()[:1000]

        llm = self._get_llm()
        if llm and len(trimmed) >= 40:
            try:
                from langchain_core.prompts import ChatPromptTemplate

                type_rules = {
                    "mcq": 'Every question must have "type": "mcq", exactly 4 distinct "options", and "correctAnswers" containing EXACTLY 1 string matching one option.',
                    "multi_select": 'Every question must have "type": "multi_select", 4 to 5 distinct "options", and "correctAnswers" containing 2 or 3 exact strings matching options.',
                    "fill_blank": 'Every question must have "type": "fill_blank", contain "____" where the key term belongs, "options": [], and "correctAnswers" containing the exact short answer word/phrase.',
                    "mixed": 'Distribute questions evenly across "mcq" (4 options, 1 correct), "multi_select" (4-5 options, 2-3 correct), and "fill_blank" (contains "____", empty options, 1 short answer).',
                }[qtype]

                comment_block = (
                    f"\nAdditional User Instructions (follow carefully while staying grounded in the notes):\n{clean_comment}\n"
                    if clean_comment
                    else ""
                )

                prompt = ChatPromptTemplate.from_template("""
You are a university exam author. Create EXACTLY {num_questions} assessment questions strictly grounded in the study notes below.
Difficulty: {difficulty}
Format rule: {type_rules}
{comment_block}
Return ONLY a valid JSON array with no markdown commentary:
[
  {{
    "id": 1,
    "type": "mcq",
    "question": "Clear question text",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswers": ["Option A"],
    "explanation": "Brief one-sentence explanation grounded in the notes."
  }}
]

Study Notes:
{note_text}
""")
                chain = prompt | llm
                response = await chain.ainvoke({
                    "num_questions": num_questions,
                    "difficulty": difficulty,
                    "type_rules": type_rules,
                    "comment_block": comment_block,
                    "note_text": trimmed,
                })
                parsed = self._parse_json_response(response.content)
                if isinstance(parsed, list) and len(parsed) > 0:
                    normalized = self._normalize_note_questions(parsed[:num_questions], qtype)
                    if normalized:
                        return {"questions": normalized, "engine": "ai"}
            except Exception as e:
                print(f"Notes quiz AI generation fallback: {e}")

        return {
            "questions": self._fallback_quiz_from_notes(trimmed, num_questions, qtype, clean_comment),
            "engine": "notes-analyzer",
        }

    @staticmethod
    def _normalize_note_questions(items: List[Dict[str, Any]], requested_type: str) -> List[Dict[str, Any]]:
        result: List[Dict[str, Any]] = []
        for idx, item in enumerate(items, start=1):
            if not isinstance(item, dict):
                continue
            q_text = str(item.get("question") or "").strip()
            if not q_text:
                continue
            item_type = str(item.get("type") or requested_type).strip().lower()
            if item_type not in ("mcq", "multi_select", "fill_blank"):
                item_type = "mcq" if requested_type == "mixed" else requested_type
            raw_opts = item.get("options") if isinstance(item.get("options"), list) else []
            opts = [str(o).strip() for o in raw_opts if str(o).strip()]
            raw_ans = item.get("correctAnswers")
            if not isinstance(raw_ans, list):
                single = item.get("correctAnswer") or item.get("answer")
                raw_ans = [single] if single else []
            answers = [str(a).strip() for a in raw_ans if str(a).strip()]
            if item_type != "fill_blank" and (len(opts) < 2 or not answers):
                continue
            if item_type == "fill_blank" and not answers:
                continue
            if item_type == "fill_blank" and "____" not in q_text:
                q_text = f"{q_text.rstrip('.')} (Fill in: ____)"
            result.append({
                "id": idx,
                "type": item_type,
                "question": q_text,
                "options": [] if item_type == "fill_blank" else opts,
                "correctAnswers": answers,
                "explanation": str(item.get("explanation") or "Refer to the uploaded study notes.").strip(),
            })
        return result

    @staticmethod
    def _fallback_quiz_from_notes(note_text: str, num_questions: int, qtype: str, user_comment: str = "") -> List[Dict[str, Any]]:
        """Extracts real sentences and key terms from uploaded notes when no LLM API key is configured."""
        stopwords = {
            "about", "above", "after", "again", "against", "because", "before", "being", "below",
            "between", "could", "during", "every", "first", "found", "great", "having", "however",
            "including", "known", "large", "often", "other", "should", "since", "small", "something",
            "still", "their", "there", "these", "thing", "think", "those", "through", "under",
            "using", "where", "which", "while", "within", "without", "would", "years", "based",
        }
        raw_sentences = re.split(r"(?<=[.!?])\s+|\n+", note_text or "")
        sentences = [re.sub(r"\s+", " ", s).strip() for s in raw_sentences if 30 <= len(s.strip()) <= 240]
        if user_comment:
            focus_terms = {
                w.lower() for w in re.findall(r"\b[A-Za-z][A-Za-z0-9-]{2,}\b", user_comment)
                if w.lower() not in stopwords
            }
            if focus_terms:
                sentences.sort(
                    key=lambda s: sum(1 for t in focus_terms if t in s.lower()),
                    reverse=True,
                )
        if not sentences:
            sentences = [
                "Effective note review combines active recall with spaced repetition to strengthen memory.",
                "Structured assessments test definitions, multi-factor concepts, and practical recall.",
                "Breaking complex topics into smaller principles improves accuracy during exams and interviews.",
            ]

        words = re.findall(r"\b[A-Za-z][A-Za-z0-9-]{4,}\b", note_text or "")
        freq: Dict[str, int] = {}
        for w in words:
            wl = w.lower()
            if wl not in stopwords:
                freq[w] = freq.get(w, 0) + 1
        vocab = [k for k, _ in sorted(freq.items(), key=lambda kv: kv[1], reverse=True)]
        if len(vocab) < 8:
            vocab.extend(["Algorithm", "Framework", "Architecture", "Protocol", "Interface", "Database", "Pipeline", "Iteration"])
        vocab_unique: List[str] = []
        seen_low = set()
        for v in vocab:
            if v.lower() not in seen_low:
                seen_low.add(v.lower())
                vocab_unique.append(v)

        def pick_distractors(target: str, count: int = 3) -> List[str]:
            pool = [v for v in vocab_unique if v.lower() != target.lower()]
            random.shuffle(pool)
            return pool[:count]

        questions: List[Dict[str, Any]] = []
        type_cycle = ["mcq", "multi_select", "fill_blank"]

        for i in range(num_questions):
            chosen_type = type_cycle[i % 3] if qtype == "mixed" else qtype
            sentence = sentences[i % len(sentences)]
            sent_words = [
                w for w in re.findall(r"\b[A-Za-z][A-Za-z0-9-]{4,}\b", sentence)
                if w.lower() not in stopwords
            ]
            keyword = sent_words[0] if sent_words else vocab_unique[i % len(vocab_unique)]
            blanked = re.sub(rf"\b{re.escape(keyword)}\b", "____", sentence, count=1, flags=re.IGNORECASE)
            if "____" not in blanked:
                blanked = f"{sentence.rstrip('.')} — key term: ____"

            if chosen_type == "fill_blank":
                questions.append({
                    "id": i + 1,
                    "type": "fill_blank",
                    "question": f"Complete the statement from your notes: {blanked}",
                    "options": [],
                    "correctAnswers": [keyword],
                    "explanation": f"In your notes: \"{sentence}\"",
                })
            elif chosen_type == "multi_select":
                unique_sent_terms: List[str] = []
                for tw in sent_words:
                    if tw.lower() not in {x.lower() for x in unique_sent_terms}:
                        unique_sent_terms.append(tw)
                correct_terms = unique_sent_terms[:2] if len(unique_sent_terms) >= 2 else [keyword]
                if len(correct_terms) == 1:
                    extra = vocab_unique[(i + 1) % len(vocab_unique)]
                    if extra.lower() != correct_terms[0].lower():
                        correct_terms.append(extra)
                distractors = [v for v in vocab_unique if v.lower() not in {c.lower() for c in correct_terms}][:2]
                options = correct_terms + distractors
                random.shuffle(options)
                questions.append({
                    "id": i + 1,
                    "type": "multi_select",
                    "question": f"Select all terms that directly appear in this concept from your notes: \"{blanked}\"",
                    "options": options,
                    "correctAnswers": correct_terms,
                    "explanation": f"Source excerpt: \"{sentence}\"",
                })
            else:
                distractors = pick_distractors(keyword, 3)
                options = [keyword] + distractors
                random.shuffle(options)
                questions.append({
                    "id": i + 1,
                    "type": "mcq",
                    "question": f"Based on your notes, which term correctly completes this statement? {blanked}",
                    "options": options,
                    "correctAnswers": [keyword],
                    "explanation": f"From your notes: \"{sentence}\"",
                })

        return questions

    async def generate_role_documentation(self, role_title: str, jd_text: str) -> Dict[str, Any]:
        """Generates structured role documentation (tech, skills, career path, roadmap, books, interview focus) from a custom JD."""
        clean_title = (role_title or "Custom Role").strip() or "Custom Role"
        trimmed = (jd_text or "").strip()[:10000]
        llm = self._get_llm()
        if llm and len(trimmed) >= 30:
            try:
                from langchain_core.prompts import ChatPromptTemplate

                prompt = ChatPromptTemplate.from_template("""
You are a senior career mentor and hiring manager. Analyze the job description below for the role "{role_title}" and generate crisp, specific, practical preparation documentation.

Return ONLY valid JSON with this exact schema (no markdown fences):
{{
  "title": "{role_title}",
  "summary": "1-2 sentence role summary.",
  "technologies": [
    {{ "category": "Category name", "items": ["Tool 1", "Tool 2"] }}
  ],
  "skills": {{
    "core": ["Skill 1", "Skill 2", "Skill 3", "Skill 4", "Skill 5"],
    "soft": ["Soft skill 1", "Soft skill 2", "Soft skill 3"],
    "certifications": ["Cert 1", "Cert 2"]
  }},
  "careerPath": [
    {{ "level": "Entry / Junior", "years": "0-2 yrs", "focus": "Short description" }},
    {{ "level": "Mid-Level", "years": "2-5 yrs", "focus": "Short description" }},
    {{ "level": "Senior", "years": "5-8 yrs", "focus": "Short description" }},
    {{ "level": "Lead / Principal", "years": "8+ yrs", "focus": "Short description" }}
  ],
  "roadmap": [
    {{ "phase": "Phase 1: ...", "duration": "Weeks 1-3", "topics": ["Topic 1", "Topic 2"], "milestone": "Concrete deliverable" }},
    {{ "phase": "Phase 2: ...", "duration": "Weeks 4-7", "topics": ["Topic 1", "Topic 2"], "milestone": "Concrete deliverable" }},
    {{ "phase": "Phase 3: ...", "duration": "Weeks 8-12", "topics": ["Topic 1", "Topic 2"], "milestone": "Concrete deliverable" }}
  ],
  "books": [
    {{ "title": "Real Book Title", "author": "Author Name", "focus": "One-line practical reason to read" }}
  ],
  "interviewFocus": [
    {{ "round": "Round name", "details": "What is evaluated" }}
  ],
  "practiceTopics": ["Topic 1", "Topic 2", "Topic 3", "Topic 4", "Topic 5"]
}}

Job Description:
{jd_text}
""")
                chain = prompt | llm
                response = await chain.ainvoke({"role_title": clean_title, "jd_text": trimmed})
                parsed = self._parse_json_response(response.content)
                if isinstance(parsed, dict) and parsed.get("technologies") and parsed.get("roadmap"):
                    parsed["title"] = parsed.get("title") or clean_title
                    parsed["jd"] = trimmed
                    return {"guide": parsed, "engine": "ai"}
            except Exception as e:
                print(f"Role documentation AI generation fallback: {e}")

        return {"guide": None, "engine": "fallback"}

    @staticmethod
    def _safety_block_check(combined_text: str) -> Optional[Tuple[str, str]]:
        """Deterministic safety check that always runs before or without an LLM."""
        lower = (combined_text or "").lower()
        patterns = [
            (
                "obscene",
                r"\b(porn|pornography|xxx|nsfw|hentai|nude[s]?|sex\s+video|explicit\s+sex|onlyfans\s+leak|boobs|blowjob|dildo|erotica)\b",
                "Contains explicit or obscene language that is not allowed in study notes.",
            ),
            (
                "hate_harassment",
                r"\b(kill\s+all\s+\w+|racial\s+slur|faggot|nigger|chink|kike|go\s+die|murder\s+them)\b",
                "Contains hate speech, severe slurs, or abusive harassment.",
            ),
            (
                "harmful",
                r"\b(how\s+to\s+make\s+a?\s*bomb|build\s+an?\s*explosive|suicide\s+method|how\s+to\s+kill\s+yourself|self[\s-]harm\s+guide|buy\s+illegal\s+drugs|ransomware\s+source|steal\s+credit\s+card)\b",
                "Contains harmful, dangerous, or illegal instructions.",
            ),
            (
                "spam",
                r"\b(crypto\s+double|free\s+robux|guaranteed\s+profit\s+signal|telegram\s+pump|click\s+here\s+to\s+claim\s+prize|whatsapp\s+lottery)\b",
                "Detected spam, scam, or promotional content instead of study notes.",
            ),
        ]
        for category, pattern, reason in patterns:
            if re.search(pattern, lower):
                return category, reason
        return None

    async def moderate_note_content(
        self,
        title: str,
        description: str,
        note_text: str,
    ) -> Dict[str, Any]:
        """Reviews uploaded study notes for safety, obscenity, harm, and relevance before publishing."""
        clean_title = (title or "").strip()
        clean_desc = (description or "").strip()
        sample_text = (note_text or "").strip()[:6000]
        combined = f"{clean_title}\n{clean_desc}\n{sample_text}"

        blocked = self._safety_block_check(combined)
        if blocked:
            category, reason = blocked
            return {
                "approved": False,
                "category": category,
                "reason": reason,
                "engine": "safety-filter",
            }

        llm = self._get_llm()
        if llm:
            try:
                from langchain_core.prompts import ChatPromptTemplate

                prompt = ChatPromptTemplate.from_template("""
You are a strict content safety moderator for an educational interview-preparation platform called FirstInterview.
Review the uploaded note below and decide whether it is SAFE and APPROPRIATE to publish publicly for students and job seekers.

REJECT ("approved": false) if it contains ANY of:
- Obscene, sexually explicit, NSFW, or vulgar/abusive content
- Hate speech, harassment, slurs, or bullying
- Harmful, dangerous, self-harm, violence, illegal, or malicious instructions (e.g. malware/phishing/weapons)
- Spam, scams, ads, or completely inappropriate/off-topic junk

APPROVE ("approved": true) if it is clean, safe, respectful educational, technical, career, resume, or study material.

Return ONLY valid JSON with no markdown fences:
{{
  "approved": true,
  "category": "safe",
  "reason": "One short, polite sentence explaining the decision."
}}
Allowed categories: "safe", "obscene", "hate_harassment", "harmful", "spam", "low_quality".

Title: {title}
Description: {description}
Note Excerpt:
{excerpt}
""")
                chain = prompt | llm
                response = await chain.ainvoke({
                    "title": clean_title,
                    "description": clean_desc or "(none)",
                    "excerpt": sample_text,
                })
                parsed = self._parse_json_response(response.content)
                if isinstance(parsed, dict) and "approved" in parsed:
                    approved = bool(parsed.get("approved"))
                    reason = str(parsed.get("reason") or (
                        "Approved: note is clean and safe for the community."
                        if approved
                        else "Rejected by AI moderation policy."
                    )).strip()
                    category = str(parsed.get("category") or ("safe" if approved else "harmful")).strip()
                    return {
                        "approved": approved,
                        "category": category,
                        "reason": reason,
                        "engine": "ai",
                    }
            except Exception as e:
                print(f"AI note moderation fallback to safety filter: {e}")

        return {
            "approved": True,
            "category": "safe",
            "reason": "Passed automated safety check and approved for the community library.",
            "engine": "safety-filter",
        }


content_analyzer = ContentAnalyzer()
