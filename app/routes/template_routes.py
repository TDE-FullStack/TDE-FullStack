from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.utils import admin_required, no_content
from app.services.template_service import TemplateService

template_bp = Blueprint('template', __name__)

@template_bp.route('/templates', methods=['GET'])
@jwt_required()
def get_templates():
    result, status = TemplateService.get_all()
    return jsonify(result), status

@template_bp.route('/templates', methods=['POST'])
@admin_required
def create_template():
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    result, status = TemplateService.create(data)
    return jsonify(result), status

@template_bp.route('/templates/<int:template_id>', methods=['PUT'])
@admin_required
def update_template(template_id):
    data = request.get_json(silent=True)
    if data is None:
        return jsonify({"error": "Corpo da requisição inválido ou ausente"}), 400
    result, status = TemplateService.update(template_id, data)
    return jsonify(result), status

@template_bp.route('/templates/<int:template_id>', methods=['DELETE'])
@admin_required
def delete_template(template_id):
    result, status = TemplateService.delete(template_id)
    if status == 204:
        return no_content()
    return jsonify(result), status

@template_bp.route('/evaluations/<int:avaliacao_id>/generate-pdf', methods=['POST'])
@jwt_required()
def generate_pdf(avaliacao_id):
    data = request.get_json(silent=True)
    if data is None or not data.get('template_id'):
        return jsonify({"error": "template_id é obrigatório"}), 400

    current_user_id = get_jwt_identity()
    response = TemplateService.generate_evaluation_pdf(
        avaliacao_id,
        data.get('template_id'),
        current_user_id
    )

    if isinstance(response, tuple):
        return jsonify(response[0]), response[1]
    return response