from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.utils import get_json_body, get_pagination_params, no_content
from app.services.evaluation_service import EvaluationService

evaluation_bp = Blueprint('evaluation', __name__)

@evaluation_bp.route('/evaluations', methods=['POST'])
@jwt_required()
def create_evaluation():
    data, error_response = get_json_body()
    if error_response:
        return error_response
    current_user_id = get_jwt_identity()
    result, status = EvaluationService.create(data, current_user_id)
    return jsonify(result), status

@evaluation_bp.route('/evaluations/<int:avaliacao_id>', methods=['GET'])
@jwt_required()
def get_evaluation(avaliacao_id):
    current_user_id = get_jwt_identity()
    result, status = EvaluationService.get_by_id(avaliacao_id, current_user_id)
    return jsonify(result), status

@evaluation_bp.route('/evaluations/<int:avaliacao_id>', methods=['PUT'])
@jwt_required()
def update_evaluation(avaliacao_id):
    data, error_response = get_json_body()
    if error_response:
        return error_response
    current_user_id = get_jwt_identity()
    result, status = EvaluationService.update(avaliacao_id, data, current_user_id)
    return jsonify(result), status

@evaluation_bp.route('/evaluations', methods=['GET'])
@jwt_required()
def get_evaluations():
    current_user_id = get_jwt_identity()
    page, size = get_pagination_params()
    result, status = EvaluationService.get_all(current_user_id, page, size)
    return jsonify(result), status

@evaluation_bp.route('/disciplines/<int:disciplina_id>/evaluations', methods=['GET'])
@jwt_required()
def get_evaluations_by_discipline(disciplina_id):
    current_user_id = get_jwt_identity()
    page, size = get_pagination_params()
    result, status = EvaluationService.get_all(current_user_id, page, size, disciplina_id=disciplina_id)
    return jsonify(result), status

@evaluation_bp.route('/evaluations/<int:avaliacao_id>', methods=['DELETE'])
@jwt_required()
def delete_evaluation(avaliacao_id):
    current_user_id = get_jwt_identity()
    result, status = EvaluationService.delete(avaliacao_id, current_user_id)
    if status == 204:
        return no_content()
    return jsonify(result), status