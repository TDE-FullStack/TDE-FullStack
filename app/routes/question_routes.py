from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.utils import get_json_body, get_pagination_params, no_content
from app.services.question_service import QuestionService

question_bp = Blueprint('question', __name__)


def _parse_question_filters(include_discipline=True):
    filters = {
        'tipo': request.args.get('tipo'),
        'dificuldade': request.args.get('dificuldade'),
        'search': request.args.get('search'),
    }
    if include_discipline:
        raw_disc = request.args.get('disciplina_id')
        if raw_disc is not None and raw_disc.strip() != '':
            try:
                filters['disciplina_id'] = int(raw_disc)
            except ValueError:
                return None, (jsonify({"error": "disciplina_id inválido"}), 400)
        else:
            filters['disciplina_id'] = None
    return filters, None


@question_bp.route('/questions', methods=['GET'])
@jwt_required()
def list_questions():
    filters, error_response = _parse_question_filters(include_discipline=True)
    if error_response:
        return error_response
    current_user_id = get_jwt_identity()
    page, size = get_pagination_params()
    result, status = QuestionService.list_questions(current_user_id, page, size, filters)
    return jsonify(result), status

@question_bp.route('/questions', methods=['POST'])
@jwt_required()
def create_question():
    data, error_response = get_json_body()
    if error_response:
        return error_response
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
    filters, _ = _parse_question_filters(include_discipline=False)
    current_user_id = get_jwt_identity()
    page, size = get_pagination_params()
    result, status = QuestionService.get_by_discipline(discipline_id, current_user_id, page, size, filters)
    return jsonify(result), status

@question_bp.route('/questions/<int:question_id>', methods=['PUT'])
@jwt_required()
def update_question(question_id):
    data, error_response = get_json_body()
    if error_response:
        return error_response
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