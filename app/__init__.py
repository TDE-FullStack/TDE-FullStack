import os
from datetime import timedelta
from flask import Flask, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, jwt_required
from flask_cors import CORS

db = SQLAlchemy()
jwt = JWTManager()

SQLITE_PREFIX = 'sqlite:///'


def _project_root():
    """Raiz do projeto (pasta que contém run.py e app/)."""
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _normalize_database_uri(raw_uri, base_dir):
    """Resolve caminhos SQLite relativos a partir da raiz do projeto.

    `sqlite:///instance/tde1.sqlite` vira um caminho absoluto, evitando que o
    Flask-SQLAlchemy resolva relativo à pasta `instance/` (o que duplicaria o
    diretório). `sqlite:///:memory:` e caminhos absolutos são mantidos como
    estão, preservando a configuração usada nos testes.
    """
    if not raw_uri or not raw_uri.startswith(SQLITE_PREFIX):
        return raw_uri

    path = raw_uri[len(SQLITE_PREFIX):]
    if not path or path == ':memory:':
        return raw_uri

    if not os.path.isabs(path):
        path = os.path.join(base_dir, path)
    path = os.path.abspath(path)
    return SQLITE_PREFIX + path.replace('\\', '/')


def _sqlite_file_path(uri):
    if not uri or not uri.startswith(SQLITE_PREFIX):
        return None
    path = uri[len(SQLITE_PREFIX):]
    if not path or path == ':memory:':
        return None
    return path


def _ensure_sqlite_directory(uri):
    """Garante que a pasta do arquivo SQLite exista antes do primeiro acesso."""
    file_path = _sqlite_file_path(uri)
    if not file_path:
        return
    directory = os.path.dirname(file_path)
    if directory:
        os.makedirs(directory, exist_ok=True)


def _env_flag(name, default=False):
    """Lê uma flag booleana de ambiente ('1', 'true', 'yes', 'on')."""
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in ('1', 'true', 'yes', 'on')


def _init_local_database(app):
    """Cria tabelas ausentes para desenvolvimento local. Nunca apaga dados."""
    with app.app_context():
        db.create_all()


def create_app(test_config=None):
    app = Flask(__name__)

    raw_origins = os.getenv('CORS_ORIGINS', 'http://localhost:4200,http://127.0.0.1:4200')
    cors_origins = [origin.strip() for origin in raw_origins.split(',') if origin.strip()]
    if cors_origins == ['*']:
        CORS(app)
    else:
        CORS(app, resources={r"/api/*": {"origins": cors_origins}})

    if test_config:
        app.config.update(test_config)
    else:
        db_url = os.getenv('DB_URL')
        jwt_secret = os.getenv('JWT_SECRET')
        missing = [
            name for name, value in (('DB_URL', db_url), ('JWT_SECRET', jwt_secret))
            if not value or not value.strip()
        ]
        if missing:
            raise RuntimeError(
                "Variaveis de ambiente obrigatorias ausentes: "
                + ", ".join(missing)
                + ". Configure o .env a partir do .env.example."
            )
        app.config['SQLALCHEMY_DATABASE_URI'] = db_url
        app.config['JWT_SECRET_KEY'] = jwt_secret

    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

    # Criação automática de tabelas é conveniência de desenvolvimento. Em
    # produção, defina AUTO_INIT_DB=false e aplique migrações versionadas.
    if 'AUTO_INIT_DB' not in app.config:
        app.config['AUTO_INIT_DB'] = _env_flag('AUTO_INIT_DB', default=True)

    uri = app.config.get('SQLALCHEMY_DATABASE_URI')
    normalized_uri = _normalize_database_uri(uri, _project_root())
    if normalized_uri:
        app.config['SQLALCHEMY_DATABASE_URI'] = normalized_uri

    db.init_app(app)
    jwt.init_app(app)

    from app.models.usuario import Usuario

    @jwt.user_lookup_loader
    def user_lookup_callback(_jwt_header, jwt_data):
        identity = jwt_data.get('sub')
        try:
            user_id = int(identity)
        except (TypeError, ValueError):
            return None
        return db.session.get(Usuario, user_id)

    from app.errors import register_error_handlers
    register_error_handlers(app)

    from app.routes.auth_routes import auth_bp
    from app.routes.user_routes import user_bp
    from app.routes.course_routes import course_bp
    from app.routes.discipline_routes import discipline_bp
    from app.routes.question_routes import question_bp
    from app.routes.evaluation_routes import evaluation_bp
    from app.routes.template_routes import template_bp

    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(user_bp, url_prefix='/api')
    app.register_blueprint(course_bp, url_prefix='/api')
    app.register_blueprint(discipline_bp, url_prefix='/api')
    app.register_blueprint(question_bp, url_prefix='/api')
    app.register_blueprint(evaluation_bp, url_prefix='/api')
    app.register_blueprint(template_bp, url_prefix='/api')

    # Criação automática de tabelas só fora dos testes e com AUTO_INIT_DB ativo.
    # O admin padrão NÃO é criado aqui: use `python scripts/init_db.py` (seed).
    if not app.config.get('TESTING') and app.config.get('AUTO_INIT_DB'):
        _ensure_sqlite_directory(app.config.get('SQLALCHEMY_DATABASE_URI'))
        _init_local_database(app)

    @app.route('/')
    @jwt_required()
    def root():
        return jsonify({
            "status": "online",
            "message": "API de Gestao de Avaliacoes rodando com sucesso!",
            "version": "1.0",
        }), 200

    return app