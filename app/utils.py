from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app import db
from app.models.usuario import Usuario

MAX_PAGE_SIZE = 100


def get_pagination_params(default_size=10, max_size=MAX_PAGE_SIZE):
    """Cast seguro dos parâmetros de paginação.

    Se 'page' ou 'size' não forem inteiros válidos, usa page=1 e size=10.
    Impõe um limite máximo para 'size' (default 100) para evitar DoS.
    """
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
    """Resposta padronizada para DELETE bem-sucedido (204, sem corpo)."""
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