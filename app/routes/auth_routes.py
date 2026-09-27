from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token
from app.models.usuario import Usuario

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400

    email = data.get('email')
    senha = data.get('senha')
    if not email or not senha:
        return jsonify({"error": "Email e senha são obrigatórios"}), 400

    user = Usuario.query.filter_by(email=email).first()
    if user and user.check_password(senha):
        token = create_access_token(identity=str(user.id))
        return jsonify(access_token=token), 200
    return jsonify({"error": "Credenciais inválidas"}), 401
