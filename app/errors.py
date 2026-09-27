# -*- coding: utf-8 -*-
"""Error handlers globais padronizados em JSON."""
from flask import jsonify
from werkzeug.exceptions import HTTPException
from flask_jwt_extended.exceptions import (
    NoAuthorizationError,
    InvalidHeaderError,
    JWTDecodeError,
    RevokedTokenError,
    FreshTokenRequired,
    UserLookupError,
    UserClaimsVerificationError,
    WrongTokenError,
)


def register_error_handlers(app):
    """Registra todos os handlers de erro da aplicacao."""

    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"error": "Recurso não encontrado"}), 404

    @app.errorhandler(400)
    def bad_request(error):
        return jsonify({"error": "Requisição inválida"}), 400

    @app.errorhandler(403)
    def forbidden(error):
        return jsonify({"error": "Acesso negado"}), 403

    @app.errorhandler(405)
    def method_not_allowed(error):
        return jsonify({"error": "Método não permitido"}), 405

    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"error": "Erro interno do servidor"}), 500

    # --- Erros do Flask-JWT-Extended (todos retornam 401) ---

    @app.errorhandler(NoAuthorizationError)
    def handle_missing_token(error):
        return jsonify({"error": "Token de autenticação ausente"}), 401

    @app.errorhandler(InvalidHeaderError)
    def handle_invalid_header(error):
        return jsonify({"error": "Cabeçalho de autorização inválido"}), 401

    @app.errorhandler(JWTDecodeError)
    def handle_decode_error(error):
        return jsonify({"error": "Token inválido"}), 401

    @app.errorhandler(RevokedTokenError)
    def handle_revoked_token(error):
        return jsonify({"error": "Token revogado"}), 401

    @app.errorhandler(FreshTokenRequired)
    def handle_fresh_token(error):
        return jsonify({"error": "Token atualizado necessário"}), 401

    @app.errorhandler(UserLookupError)
    def handle_user_lookup(error):
        return jsonify({"error": "Usuário do token não encontrado"}), 401

    @app.errorhandler(UserClaimsVerificationError)
    def handle_claims(error):
        return jsonify({"error": "Token inválido"}), 401

    @app.errorhandler(WrongTokenError)
    def handle_wrong_token(error):
        return jsonify({"error": "Tipo de token incorreto"}), 401

    @app.errorhandler(HTTPException)
    def handle_http_exception(error):
        return jsonify({"error": error.description}), error.code