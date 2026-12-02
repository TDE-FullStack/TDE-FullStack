from flask import Blueprint, jsonify
from flask_jwt_extended import create_access_token
from app import db
from app.models.usuario import Usuario
from app.utils import get_json_body

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data, error_response = get_json_body()
    if error_response:
        return error_response

    email = data.get('email')
    senha = data.get('senha')
    if not isinstance(email, str) or not isinstance(senha, str) or not email.strip() or not senha.strip():
        return jsonify({"error": "Email e senha são obrigatórios"}), 400

    normalized_email = email.strip().lower()
    user = db.session.execute(
        db.select(Usuario).filter_by(email=normalized_email)
    ).scalar_one_or_none()
    if user and user.check_password(senha):
        token = create_access_token(identity=str(user.id))
        return jsonify(access_token=token), 200
    return jsonify({"error": "Credenciais inválidas"}), 401
