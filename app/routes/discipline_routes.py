from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.utils import admin_required
from app.services.discipline_service import DisciplineService

discipline_bp = Blueprint('discipline', __name__)

@discipline_bp.route('/disciplines', methods=['GET'])
@jwt_required()
def get_disciplines():
    page = int(request.args.get('page', 1))
    size = int(request.args.get('size', 10))
    disciplines = DisciplineService.get_all(page, size)
    return jsonify([{"id": d.id, "nome": d.nome} for d in disciplines]), 200

@discipline_bp.route('/disciplines', methods=['POST'])
@admin_required
def create_discipline():
    data = request.get_json()
    discipline = DisciplineService.create(data)
    return jsonify({"message": "Disciplina criada", "id": discipline.id}), 201

@discipline_bp.route('/disciplines/<int:discipline_id>', methods=['DELETE'])
@admin_required
def delete_discipline(discipline_id):
    from app.models.disciplina import Disciplina
    from app import db
    from app.models import user_disciplines
    
    if user_disciplines.query.filter_by(disciplina_id=discipline_id).first():
        return jsonify({"error": "Não é possível deletar disciplina com usuários ativos"}), 400
    
    discipline = Disciplina.query.get(discipline_id)
    if not discipline:
        return jsonify({"error": "disciplina não encontrada"}), 404
    
    db.session.delete(discipline)
    db.session.commit()
    return jsonify({"message": "disciplina deletada"}), 200
