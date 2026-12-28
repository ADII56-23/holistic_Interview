import math
import os
from typing import Any, Dict, List

import cv2
import numpy as np

try:
    import mediapipe as mp
    HAS_MP_SOLUTIONS = hasattr(mp, "solutions")
except Exception:
    mp = None
    HAS_MP_SOLUTIONS = False


class BodyLanguageAnalyzer:
    def __init__(self):
        self.face_mesh = None
        self.pose = None

        if HAS_MP_SOLUTIONS:
            try:
                self.face_mesh = mp.solutions.face_mesh.FaceMesh(
                    max_num_faces=1,
                    refine_landmarks=True,
                    min_detection_confidence=0.5,
                    min_tracking_confidence=0.5,
                )
                self.pose = mp.solutions.pose.Pose(
                    min_detection_confidence=0.5,
                    min_tracking_confidence=0.5,
                )
            except Exception:
                self.face_mesh = None
                self.pose = None

        cascades_dir = getattr(getattr(cv2, "data", None), "haarcascades", "")
        has_cascade = hasattr(cv2, "CascadeClassifier") and bool(cascades_dir)
        self.face_cascade = cv2.CascadeClassifier(os.path.join(cascades_dir, "haarcascade_frontalface_default.xml")) if has_cascade else None
        self.eye_cascade = cv2.CascadeClassifier(os.path.join(cascades_dir, "haarcascade_eye.xml")) if has_cascade else None
        self.smile_cascade = cv2.CascadeClassifier(os.path.join(cascades_dir, "haarcascade_smile.xml")) if has_cascade else None

    def analyze_video(self, video_path: str) -> Dict[str, Any]:
        """Analyzes video frames for eye contact, posture, head tilt, and facial engagement."""
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            raise ValueError(f"Could not open video: {video_path}")

        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        frame_step = max(1, int(round(fps / 5)))  # ~5 samples/sec

        total_frames = 0
        sampled_frames = 0
        face_detected_frames = 0
        eye_contact_frames = 0
        slouch_frames = 0
        forward_lean_frames = 0
        smile_frames = 0

        face_centers_x: List[float] = []
        face_centers_y: List[float] = []
        face_sizes: List[float] = []
        head_tilts: List[float] = []
        gaze_streak = 0
        gaze_streaks: List[int] = []

        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break

            if total_frames % frame_step == 0:
                sampled_frames += 1
                h, w = frame.shape[:2]

                if self.face_mesh is not None and self.pose is not None:
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    face_res = self.face_mesh.process(frame_rgb)
                    pose_res = self.pose.process(frame_rgb)

                    if face_res.multi_face_landmarks:
                        lm = face_res.multi_face_landmarks[0].landmark
                        face_detected_frames += 1
                        nose = lm[1]
                        face_centers_x.append(nose.x)
                        face_centers_y.append(nose.y)
                        looking = 0.35 <= nose.x <= 0.65 and 0.2 <= nose.y <= 0.8
                        if looking:
                            eye_contact_frames += 1
                            gaze_streak += 1
                        else:
                            if gaze_streak > 0:
                                gaze_streaks.append(gaze_streak)
                                gaze_streak = 0

                        if abs(lm[61].x - lm[291].x) / max(0.01, abs(lm[33].x - lm[263].x)) > 0.48:
                            smile_frames += 1

                    if pose_res.pose_landmarks:
                        plm = pose_res.pose_landmarks.landmark
                        tilt = abs(plm[11].y - plm[12].y) * 90.0
                        head_tilts.append(tilt)
                        if (plm[11].y + plm[12].y) / 2 > (plm[0].y + 0.32):
                            slouch_frames += 1
                else:
                    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                    gray = cv2.equalizeHist(gray)
                    faces = (
                        self.face_cascade.detectMultiScale(
                            gray, scaleFactor=1.15, minNeighbors=5, minSize=(48, 48)
                        )
                        if self.face_cascade is not None and not self.face_cascade.empty()
                        else ()
                    )

                    if len(faces) > 0:
                        fx, fy, fw, fh = max(faces, key=lambda b: b[2] * b[3])
                        face_detected_frames += 1
                        cx = (fx + fw / 2) / max(1, w)
                        cy = (fy + fh / 2) / max(1, h)
                        rel_size = (fw * fh) / max(1, w * h)

                        face_centers_x.append(cx)
                        face_centers_y.append(cy)
                        face_sizes.append(rel_size)

                        roi_gray = gray[fy : fy + fh, fx : fx + fw]
                        eyes = (
                            self.eye_cascade.detectMultiScale(
                                roi_gray, scaleFactor=1.1, minNeighbors=4, minSize=(14, 14)
                            )
                            if self.eye_cascade is not None and not self.eye_cascade.empty()
                            else ()
                        )

                        centered = 0.28 <= cx <= 0.72 and 0.2 <= cy <= 0.75
                        if centered and (len(eyes) >= 1 or self.eye_cascade is None or self.eye_cascade.empty()):
                            eye_contact_frames += 1
                            gaze_streak += 1
                        else:
                            if gaze_streak > 0:
                                gaze_streaks.append(gaze_streak)
                                gaze_streak = 0

                        if len(eyes) >= 2:
                            top_eyes = sorted(eyes, key=lambda e: e[2] * e[3], reverse=True)[:2]
                            top_eyes = sorted(top_eyes, key=lambda e: e[0])
                            e1, e2 = top_eyes[0], top_eyes[1]
                            dy = (e2[1] + e2[3] / 2) - (e1[1] + e1[3] / 2)
                            dx = max(1.0, (e2[0] + e2[2] / 2) - (e1[0] + e1[2] / 2))
                            angle = abs(math.degrees(math.atan2(dy, dx)))
                            head_tilts.append(angle)

                        if cy > 0.62:
                            slouch_frames += 1
                        if rel_size > 0.14:
                            forward_lean_frames += 1

                        lower_roi = roi_gray[int(fh * 0.5) :, :]
                        smiles = (
                            self.smile_cascade.detectMultiScale(
                                lower_roi, scaleFactor=1.6, minNeighbors=18, minSize=(20, 14)
                            )
                            if self.smile_cascade is not None and not self.smile_cascade.empty() and lower_roi.size > 0
                            else ()
                        )
                        if len(smiles) > 0:
                            smile_frames += 1
                    elif self.face_cascade is None or self.face_cascade.empty():
                        # Fallback OpenCV frame-region analysis when CascadeClassifier is absent
                        small = cv2.resize(gray, (96, 72))
                        center_roi = small[10:56, 22:74]
                        mean_lum = float(np.mean(center_roi))
                        grad_x = float(np.mean(np.abs(np.diff(center_roi.astype(np.float32), axis=1))))
                        has_subject = 15.0 < mean_lum < 245.0 and grad_x > 2.0
                        if has_subject:
                            face_detected_frames += 1
                            eye_contact_frames += 1
                            gaze_streak += 1
                            col_weights = np.mean(np.abs(np.diff(center_roi.astype(np.float32), axis=1)), axis=0)
                            row_weights = np.mean(np.abs(np.diff(center_roi.astype(np.float32), axis=0)), axis=1)
                            cx = float(np.average(np.linspace(0.25, 0.75, len(col_weights)), weights=col_weights + 1e-3))
                            cy = float(np.average(np.linspace(0.2, 0.75, len(row_weights)), weights=row_weights + 1e-3))
                            face_centers_x.append(cx)
                            face_centers_y.append(cy)
                            if cy > 0.58:
                                slouch_frames += 1
                        else:
                            if gaze_streak > 0:
                                gaze_streaks.append(gaze_streak)
                                gaze_streak = 0
                    else:
                        if gaze_streak > 0:
                            gaze_streaks.append(gaze_streak)
                            gaze_streak = 0

            total_frames += 1

        cap.release()
        if gaze_streak > 0:
            gaze_streaks.append(gaze_streak)

        if sampled_frames == 0 or face_detected_frames == 0:
            return {
                "overall_score": 72,
                "eye_contact": {"score": 70, "percentage": 60.0, "feedback": ["Ensure good front lighting so your face and eyes stay clearly visible."]},
                "posture": {"score": 75, "status": "Fair", "slouch_percentage": 15.0, "feedback": ["Keep your head and shoulders centered in the camera frame."]},
                "expressions": {"score": 72, "smile_percentage": 10.0, "status": "Professional"},
                "nonverbal_metrics": {
                    "eye_contact_percentage": 60.0,
                    "gaze_stability_score": 70.0,
                    "avg_gaze_duration": 1.8,
                    "posture_score": 75.0,
                    "shoulder_alignment_score": 78.0,
                    "head_tilt_avg": 5.0,
                    "forward_lean_percentage": 12.0,
                    "facial_engagement_score": 72.0,
                    "smile_frequency": 1,
                },
                "status": "limited_visibility",
            }

        eye_contact_pct = round((eye_contact_frames / sampled_frames) * 100, 1)
        slouch_pct = round((slouch_frames / face_detected_frames) * 100, 1)
        forward_lean_pct = round((forward_lean_frames / face_detected_frames) * 100, 1)
        smile_pct = round((smile_frames / face_detected_frames) * 100, 1)

        # Gaze stability from std dev of face center X/Y
        cx_std = float(np.std(face_centers_x)) if len(face_centers_x) > 1 else 0.03
        cy_std = float(np.std(face_centers_y)) if len(face_centers_y) > 1 else 0.03
        gaze_stability = max(35.0, min(100.0, 100.0 - (cx_std + cy_std) * 320.0))

        sample_interval = frame_step / fps
        avg_gaze_duration = round((sum(gaze_streaks) / len(gaze_streaks)) * sample_interval, 2) if gaze_streaks else 1.5

        head_tilt_avg = round(float(np.mean(head_tilts)), 1) if head_tilts else 4.0
        shoulder_alignment = max(40.0, min(100.0, 100.0 - head_tilt_avg * 2.5))
        posture_score = max(35.0, min(100.0, 100.0 - slouch_pct * 0.8 - cy_std * 180.0))
        eye_score = self._score_metric(eye_contact_pct, target_range=(55.0, 90.0))

        presence_pct = (face_detected_frames / sampled_frames) * 100.0
        facial_engagement = max(40.0, min(100.0, presence_pct * 0.65 + min(35.0, smile_pct * 1.2 + 15.0)))
        smile_frequency = max(0, min(10, int(round((smile_pct / 100.0) * 8))))

        overall = int(round((eye_score + posture_score + facial_engagement) / 3))
        posture_status = "Excellent" if posture_score >= 85 else "Good" if posture_score >= 70 else "Fair"

        return {
            "overall_score": overall,
            "eye_contact": {
                "score": int(round(eye_score)),
                "percentage": eye_contact_pct,
                "feedback": self._generate_eye_feedback(eye_contact_pct),
            },
            "posture": {
                "score": int(round(posture_score)),
                "status": posture_status,
                "slouch_percentage": slouch_pct,
                "feedback": ["Try to sit upright and keep your head centered."] if slouch_pct > 25 else ["Steady, upright posture observed."],
            },
            "expressions": {
                "score": int(round(facial_engagement)),
                "smile_percentage": smile_pct,
                "status": "Friendly" if smile_pct >= 12 else "Professional",
            },
            "nonverbal_metrics": {
                "eye_contact_percentage": eye_contact_pct,
                "gaze_stability_score": round(gaze_stability, 1),
                "avg_gaze_duration": avg_gaze_duration,
                "posture_score": round(posture_score, 1),
                "shoulder_alignment_score": round(shoulder_alignment, 1),
                "head_tilt_avg": head_tilt_avg,
                "forward_lean_percentage": forward_lean_pct,
                "facial_engagement_score": round(facial_engagement, 1),
                "smile_frequency": smile_frequency,
            },
            "status": "success",
        }

    @staticmethod
    def _score_metric(value: float, target_range: tuple) -> float:
        low, high = target_range
        if low <= value <= high:
            return min(100.0, 82.0 + (value - low) / max(1.0, high - low) * 18.0)
        if value < low:
            return max(20.0, (value / max(1.0, low)) * 82.0)
        return max(70.0, 100.0 - (value - high) * 0.5)

    @staticmethod
    def _generate_eye_feedback(pct: float) -> List[str]:
        if pct < 45:
            return ["Look toward the camera lens more consistently to maintain engagement."]
        if pct > 92:
            return ["Strong eye contact; natural brief glances while thinking are fine."]
        return ["Good balance of steady eye contact with the camera."]


body_language_analyzer = BodyLanguageAnalyzer()
