import os
import click
from dotenv import load_dotenv
from flask import Flask, jsonify

from app.config import config_by_name
from app.extensions import cors, db, jwt, limiter, migrate
from app.models import RefreshToken
from app.routes import register_blueprints


def create_app(config_name: str | None = None) -> Flask:
    load_dotenv()
    app = Flask(__name__)

    env_name = config_name or os.environ.get("FLASK_ENV", "development")
    cfg_class = config_by_name.get(env_name, config_by_name["development"])
    app.config.from_object(cfg_class)

    db.init_app(app)
    with app.app_context():
        db.create_all()
    migrate.init_app(app, db)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )
    limiter.init_app(app)

    # Check token revocation against refresh_tokens table
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload: dict) -> bool:
        jti = jwt_payload.get("jti")
        if not jti:
            return True
        token_row = RefreshToken.query.filter_by(jti=jti).first()
        if token_row and token_row.revoked_at is not None:
            return True
        return False

    @jwt.revoked_token_loader
    def revoked_token_response(_jwt_header, _jwt_payload):
        return jsonify({"error": "Session has been revoked. Please sign in again."}), 401

    @jwt.expired_token_loader
    def expired_token_response(_jwt_header, _jwt_payload):
        return jsonify({"error": "Session expired. Please refresh or sign in again."}), 401

    @jwt.unauthorized_loader
    def missing_token_response(_err):
        return jsonify({"error": "Authentication token is required."}), 401

    register_blueprints(app)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "HarmonyHub API"})

    @app.cli.command("seed-db")
    def seed_db_command():
        from seed import seed_all
        seed_all()
        click.echo("HarmonyHub database seeded successfully.")

    @app.cli.command("create-admin")
    @click.option("--email", prompt=True)
    @click.option("--name", prompt=True)
    @click.option("--password", prompt=True, hide_input=True, confirmation_prompt=True)
    def create_admin_command(email: str, name: str, password: str):
        from seed import ensure_admin_user
        ensure_admin_user(email=email, full_name=name, password=password)
        click.echo(f"Admin account provisioned for {email}.")

    return app
