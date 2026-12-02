from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.utils import get_pagination_params, no_content
from app.services.question_service import QuestionService

question_bp = Blueprint('question', __name__)

@question_bp.route('/questions', methods=['POST'])
@jwt_required()
def create_question():
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    current_user_id = get_jwt_identity()
    result, status = QuestionService.create(data, current_user_id)
    return jsonify(result), status

@question_bp.route('/questions/<int:question_id>', methods=['GET'])
@jwt_required()
def get_question(question_id):
    current_user_id = get_jwt_identity()
    result, status = QuestionService.get_by_id(question_id, current_user_id)
    return jsonify(result), status

@question_bp.route('/disciplines/<int:discipline_id>/questions', methods=['GET'])
@jwt_required()
def get_questions_by_discipline(discipline_id):
    current_user_id = get_jwt_identity()
    page, size = get_pagination_params()
    result, status = QuestionService.get_by_discipline(discipline_id, current_user_id, page, size)
    return jsonify(result), status

@question_bp.route('/questions/<int:question_id>', methods=['PUT'])
@jwt_required()
def update_question(question_id):
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    current_user_id = get_jwt_identity()
    result, status = QuestionService.update(question_id, data, current_user_id)
    return jsonify(result), status

@question_bp.route('/questions/<int:question_id>', methods=['DELETE'])
@jwt_required()
def delete_question(question_id):
    current_user_id = get_jwt_identity()
    result, status = QuestionService.delete(question_id, current_user_id)
    if status == 204:
        return no_content()
    return jsonify(result), status