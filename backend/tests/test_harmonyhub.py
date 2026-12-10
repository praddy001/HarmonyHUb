from datetime import timedelta
from unittest.mock import patch
import uuid
import pytest

from app import create_app
from app.extensions import db
from app.models import (
    EmailVerification,
    Module,
    PersonalityAssessment,
    Quiz,
    Scenario,
    User,
)
from app.models.base import utcnow
from seed import ensure_admin_user, seed_all


@pytest.fixture()
def app_ctx():
    app = create_app("testing")
    with app.app_context():
        db.create_all()
        seed_all()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app_ctx):
    return app_ctx.test_client()


def _capture_otp_sender():
    sent = []

    def fake_send(to_email, full_name, otp, purpose):
        sent.append({"to": to_email, "name": full_name, "otp": otp, "purpose": purpose})

    return sent, fake_send


def _register_and_login_student(client, email="student1@example.com", name="Student One", password="Password123"):
    sent, fake_send = _capture_otp_sender()
    with patch("app.services.otp_service.send_otp_email", side_effect=fake_send):
        reg_res = client.post(
            "/api/auth/register",
            json={
                "full_name": name,
                "email": email,
                "password": password,
                "confirm_password": password,
                "role": "admin",  # Attempt privilege escalation; must be ignored
            },
        )
        assert reg_res.status_code == 201
        reg_otp = sent[-1]["otp"]

        ver_res = client.post("/api/auth/verify-email", json={"email": email, "otp": reg_otp})
        assert ver_res.status_code == 200
        assert ver_res.get_json()["verified"] is True

        login_res = client.post("/api/auth/login", json={"email": email, "password": password})
        assert login_res.status_code == 200
        assert login_res.get_json()["otp_required"] is True
        login_otp = sent[-1]["otp"]

        otp_login_res = client.post(
            "/api/auth/verify-login-otp",
            json={"email": email, "otp": login_otp},
        )
        assert otp_login_res.status_code == 200
        data = otp_login_res.get_json()
        assert data["user"]["role"] == "student"
        return data["access_token"], data["user"]


def test_registration_otp_security_expiry_attempts_and_reuse(client):
    sent, fake_send = _capture_otp_sender()
    with patch("app.services.otp_service.send_otp_email", side_effect=fake_send):
        res = client.post(
            "/api/auth/register",
            json={
                "full_name": "Riya Patel",
                "email": "riya@example.com",
                "password": "Password123",
                "confirm_password": "Password123",
            },
        )
        assert res.status_code == 201
        first_otp = sent[-1]["otp"]

        # Unverified account cannot login
        unverified_login = client.post(
            "/api/auth/login", json={"email": "riya@example.com", "password": "Password123"}
        )
        assert unverified_login.status_code == 403

        # Wrong OTP attempts exhaust after 5 failures
        for _ in range(5):
            bad = client.post("/api/auth/verify-email", json={"email": "riya@example.com", "otp": "000000"})
            assert bad.status_code == 400

        # Original OTP is now locked/consumed even if entered accurately
        locked = client.post("/api/auth/verify-email", json={"email": "riya@example.com", "otp": first_otp})
        assert locked.status_code == 400

        # Cooldown blocks immediate resend; bypassing timestamp allows resend
        cooldown_res = client.post("/api/auth/resend-otp", json={"email": "riya@example.com", "purpose": "register"})
        assert cooldown_res.status_code == 429

        latest_ev = EmailVerification.query.filter_by(email="riya@example.com").order_by(EmailVerification.created_at.desc()).first()
        latest_ev.created_at = utcnow() - timedelta(seconds=65)
        db.session.commit()

        resend_res = client.post("/api/auth/resend-otp", json={"email": "riya@example.com", "purpose": "register"})
        assert resend_res.status_code == 200
        second_otp = sent[-1]["otp"]

        # Verify succeeds with second OTP
        ok = client.post("/api/auth/verify-email", json={"email": "riya@example.com", "otp": second_otp})
        assert ok.status_code == 200

        # Single-use: reusing second OTP fails
        reuse = client.post("/api/auth/verify-email", json={"email": "riya@example.com", "otp": second_otp})
        assert reuse.status_code == 400


def test_login_otp_and_logout_revocation(client):
    token, _ = _register_and_login_student(client)
    headers = {"Authorization": f"Bearer {token}"}

    me_ok = client.get("/api/auth/me", headers=headers)
    assert me_ok.status_code == 200

    logout_res = client.post("/api/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    # Revoked token must fail
    me_revoked = client.get("/api/auth/me", headers=headers)
    assert me_revoked.status_code == 401


def test_module_completion_quiz_personality_scoring_and_badges(client):
    token, _ = _register_and_login_student(client, email="learner@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    mods_res = client.get("/api/modules", headers=headers)
    assert mods_res.status_code == 200
    modules = mods_res.get_json()["modules"]
    assert len(modules) == 4

    # Complete all 4 modules (topics, activities, quiz, assessment) + 1 scenario
    for mod in modules:
        detail = client.get(f"/api/modules/{mod['id']}", headers=headers).get_json()
        for topic in detail["topics"]:
            assert client.post(f"/api/modules/topics/{topic['id']}/complete", headers=headers).status_code == 200
            for act in topic["activities"]:
                assert (
                    client.post(
                        f"/api/modules/activities/{act['id']}/complete",
                        headers=headers,
                        json={"response": {"note": "completed"}},
                    ).status_code
                    == 200
                )

        mod_uuid = uuid.UUID(detail["module"]["id"])
        quiz = Quiz.query.filter_by(module_id=mod_uuid).first()
        quiz_payload = {str(q.id): q.correct_answer for q in quiz.questions}
        q_res = client.post(f"/api/quizzes/{quiz.id}/submit", headers=headers, json={"answers": quiz_payload})
        assert q_res.status_code == 201
        assert q_res.get_json()["attempt"]["percentage"] == 100.0

        assess = PersonalityAssessment.query.filter_by(module_id=mod_uuid).first()
        # Choose first option for each question (weighted toward reflective dimensions)
        assess_answers = {str(pq.id): str(pq.options[0].id) for pq in assess.questions}
        a_res = client.post(
            f"/api/assessments/{assess.id}/submit",
            headers=headers,
            json={"answers": assess_answers},
        )
        assert a_res.status_code == 201
        result = a_res.get_json()["result"]
        assert len(result["dimension_scores"]) >= 5
        assert any(v > 50 for v in result["dimension_scores"].values())

        # Retake with lowest-weight option should yield noticeably lower dimension scores
        low_answers = {str(pq.id): str(pq.options[-1].id) for pq in assess.questions}
        low_res = client.post(
            f"/api/assessments/{assess.id}/submit",
            headers=headers,
            json={"answers": low_answers},
        )
        assert low_res.status_code == 201
        low_scores = low_res.get_json()["result"]["dimension_scores"]
        assert sum(low_scores.values()) < sum(result["dimension_scores"].values())

    # Complete an ethical scenario so ethics_in_it badge unlocks
    sc = Scenario.query.first()
    sc_res = client.post(
        f"/api/scenarios/{sc.id}/submit",
        headers=headers,
        json={
            "problem_identification": "Authorization leak vs deadline pressure.",
            "stakeholders_identified": sc.stakeholders[:2],
            "values_identified": sc.values[:2],
            "chosen_action": sc.possible_actions[0]["label"],
            "consequence_analysis": "Protects student records.",
            "reflection": "Always prioritize user safety.",
        },
    )
    assert sc_res.status_code == 201

    # Check overall Harmony Profile
    profile_res = client.get("/api/personality/my-profile", headers=headers)
    assert profile_res.status_code == 200
    profile = profile_res.get_json()
    assert profile["is_complete"] is True
    assert profile["completed_modules"] == 4

    # Check Dashboard & Badges
    dash_res = client.get("/api/dashboard/student", headers=headers)
    assert dash_res.status_code == 200
    dash = dash_res.get_json()
    assert dash["overall_progress"] == 100.0
    earned_badges = {b["key"] for b in dash["badges"] if b["earned"]}
    assert earned_badges == {
        "self_explorer",
        "relationship_builder",
        "nature_conscious",
        "ethics_in_it",
        "harmony_explorer",
    }


def test_private_reflections_isolation_and_admin_authorization(client):
    token1, _ = _register_and_login_student(client, email="stu1@example.com")
    token2, _ = _register_and_login_student(client, email="stu2@example.com")

    # Student 1 creates a private reflection
    create_res = client.post(
        "/api/reflections",
        headers={"Authorization": f"Bearer {token1}"},
        json={"title": "Private Thought", "response": "Only for me"},
    )
    assert create_res.status_code == 201
    ref_id = create_res.get_json()["reflection"]["id"]

    # Student 2 cannot read, update, or delete Student 1's reflection
    list2 = client.get("/api/reflections", headers={"Authorization": f"Bearer {token2}"}).get_json()
    assert len(list2["reflections"]) == 0
    assert (
        client.put(
            f"/api/reflections/{ref_id}",
            headers={"Authorization": f"Bearer {token2}"},
            json={"title": "Tamper"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/reflections/{ref_id}",
            headers={"Authorization": f"Bearer {token2}"},
        ).status_code
        == 404
    )

    # Student cannot access admin routes
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {token1}"}).status_code == 403

    # Provision admin and sign in via OTP
    ensure_admin_user("faculty@example.com", "Faculty Admin", "AdminPass123")
    sent, fake_send = _capture_otp_sender()
    with patch("app.services.otp_service.send_otp_email", side_effect=fake_send):
        assert (
            client.post("/api/auth/login", json={"email": "faculty@example.com", "password": "AdminPass123"}).status_code
            == 200
        )
        admin_otp = sent[-1]["otp"]
        verify_res = client.post(
            "/api/auth/verify-login-otp", json={"email": "faculty@example.com", "otp": admin_otp}
        )
        assert verify_res.status_code == 200
        admin_token = verify_res.get_json()["access_token"]

    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    dash_res = client.get("/api/admin/dashboard", headers=admin_headers)
    assert dash_res.status_code == 200
    assert dash_res.get_json()["summary"]["total_students"] == 2
    assert "Only for me" not in str(dash_res.get_json())


def test_ai_assistant_config_guard_and_mocked_reply(client, app_ctx):
    token, _ = _register_and_login_student(client, email="aiuser@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Unconfigured Gemini returns 503 with clear error
    status_res = client.get("/api/ai/status", headers=headers)
    assert status_res.get_json()["configured"] is False
    unconf_res = client.post("/api/ai/chat", headers=headers, json={"message": "What is Sanyam?"})
    assert unconf_res.status_code == 503

    # When configured, calls Gemini and persists conversation
    app_ctx.config["GEMINI_API_KEY"] = "test-valid-key"
    with patch("app.services.gemini_service.requests.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": "Sanyam is conscious self-regulation toward the body."}]}}]
        }
        chat_res = client.post("/api/ai/chat", headers=headers, json={"message": "What is Sanyam?"})
        assert chat_res.status_code == 200
        conv_id = chat_res.get_json()["conversation"]["id"]

        convs = client.get("/api/ai/conversations", headers=headers).get_json()["conversations"]
        assert len(convs) == 1
        assert client.delete(f"/api/ai/conversations/{conv_id}", headers=headers).status_code == 200
