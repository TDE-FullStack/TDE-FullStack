from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.utils import admin_required, get_pagination_params, no_content
from app.services.user_service import UserService

user_bp = Blueprint('user', __name__)


@user_bp.route('/users', methods=['POST'])
@admin_required
def create_user():
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    result, status = UserService.create_user(data)
    return jsonify(result), status


@user_bp.route('/users', methods=['GET'])
@admin_required
def get_users():
    page, size = get_pagination_params()
    users = UserService.get_all_users(page, size)
    return jsonify(users), 200


@user_bp.route('/users/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    current_user_id = str(get_jwt_identity())
    result, status = UserService.get_by_id(user_id, current_user_id)
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>', methods=['PUT'])
@jwt_required()
def update_user(user_id):
    if str(get_jwt_identity()) != str(user_id):
        return jsonify({"error": "Acesso negado"}), 403

    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    if not isinstance(data, dict) or not data:
        return jsonify({"error": "Dados inválidos"}), 400
    if set(data) - {'nome', 'email'}:
        return jsonify({"error": "Apenas nome e email podem ser alterados"}), 400
    if any(not isinstance(value, str) or not value.strip() or len(value) > 255 for value in data.values()):
        return jsonify({"error": "Nome e email devem ser textos não vazios de até 255 caracteres"}), 400

    result, status = UserService.update_self_data(user_id, data)
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>', methods=['DELETE'])
@admin_required
def delete_user(user_id):
    result, status = UserService.delete_user(user_id)
    if status == 204:
        return no_content()
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>/reset-password', methods=['POST'])
@admin_required
def reset_password(user_id):
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    result, status = UserService.reset_password(user_id, data)
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>/change-password', methods=['PUT'])
@jwt_required()
def change_password(user_id):
    if str(get_jwt_identity()) != str(user_id):
        return jsonify({"error": "Acesso negado"}), 403

    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    result, status = UserService.change_password(user_id, data)
    return jsonify(result), status

@user_bp.route('/users/<int:user_id>/courses/<int:course_id>', methods=['POST'])
@admin_required
def link_course(user_id, course_id):
    result, status = UserService.add_course(user_id, course_id)
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>/courses/<int:course_id>', methods=['DELETE'])
@admin_required
def unlink_course(user_id, course_id):
    result, status = UserService.remove_course(user_id, course_id)
    if status == 204:
        return no_content()
    return jsonify(result), status

@user_bp.route('/users/<int:user_id>/disciplines/<int:discipline_id>', methods=['POST'])
@admin_required
def link_discipline(user_id, discipline_id):
    result, status = UserService.add_discipline(user_id, discipline_id)
    return jsonify(result), status


@user_bp.route('/users/<int:user_id>/disciplines/<int:discipline_id>', methods=['DELETE'])
@admin_required
def unlink_discipline(user_id, discipline_id):
    result, status = UserService.remove_discipline(user_id, discipline_id)
    if status == 204:
        return no_content()
    return jsonify(result), status