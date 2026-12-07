from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app import db
from app.models.usuario import Usuario

MAX_PAGE_SIZE = 100
MAX_TEXT_LENGTH = 255


def get_json_body():
    """Lê o corpo JSON da requisição ou retorna erro 400 padronizado."""
    data = request.get_json(silent=True)
    if data is None:
        return None, (jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400)
    return data, None


def paginate_response(paginated, serializer):
    """Formata a estrutura padrão de resposta paginada."""
    return {
        "items": [serializer(item) for item in paginated.items],
        "total": paginated.total,
        "page": paginated.page,
        "size": paginated.per_page,
        "pages": paginated.pages,
    }


def validate_required_text(value, field_label, max_length=MAX_TEXT_LENGTH):
    """Valida texto obrigatório não vazio dentro do limite de caracteres."""
    if not isinstance(value, str) or not value.strip() or len(value) > max_length:
        return None, f"{field_label} deve ser um texto não vazio de até {max_length} caracteres"
    return value.strip(), None


def validate_optional_text(value, field_name, max_length=MAX_TEXT_LENGTH):
    """Valida texto opcional (None ou str dentro do limite de caracteres)."""
    if value is None:
        return None, None
    if not isinstance(value, str) or len(value) > max_length:
        return None, f"{field_name} deve ser um texto de até {max_length} caracteres"
    return value, None


def get_pagination_params(default_size=10, max_size=MAX_PAGE_SIZE):
    try:
        page = int(request.args.get('page', 1))
    except (TypeError, ValueError):
        page = 1
    try:
        size = int(request.args.get('size', default_size))
    except (TypeError, ValueError):
        size = default_size

    if page < 1:
        page = 1
    if size < 1:
        size = default_size
    if size > max_size:
        size = max_size
    return page, size


def no_content():
    """Resposta padronizada para DELETE"""
    return '', 204


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        verify_jwt_in_request()
        try:
            user_id = int(get_jwt_identity())
        except (TypeError, ValueError):
            return jsonify({"error": "Acesso negado"}), 403
        user = db.session.get(Usuario, user_id)
        if not user or user.tipo != 'admin':
            return jsonify({"error": "Acesso negado"}), 403
        return fn(*args, **kwargs)
    return wrapper