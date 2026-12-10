from app.routes.admin import admin_bp
from app.routes.ai import ai_bp
from app.routes.assessments import assessments_bp
from app.routes.auth import auth_bp
from app.routes.modules import modules_bp
from app.routes.quizzes import quizzes_bp
from app.routes.reflections import reflections_bp
from app.routes.scenarios import scenarios_bp


def register_blueprints(app):
    app.register_blueprint(auth_bp)
    app.register_blueprint(modules_bp)
    app.register_blueprint(quizzes_bp)
    app.register_blueprint(assessments_bp)
    app.register_blueprint(reflections_bp)
    app.register_blueprint(scenarios_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(admin_bp)
