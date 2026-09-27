from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.utils import admin_required
from app.services.discipline_service import DisciplineService

discipline_bp = Blueprint('discipline', __name__)


@discipline_bp.route('/disciplines', methods=['GET'])
@jwt_required()
def get_disciplines():
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 10, type=int)
    result, status = DisciplineService.get_all(page, size)
    return jsonify(result), status


@discipline_bp.route('/disciplines/<int:discipline_id>', methods=['GET'])
@jwt_required()
def get_discipline(discipline_id):
    result, status = DisciplineService.get_by_id(discipline_id)
    return jsonify(result), status


@discipline_bp.route('/courses/<int:course_id>/disciplines', methods=['GET'])
@jwt_required()
def get_disciplines_by_course(course_id):
    result, status = DisciplineService.get_by_course(course_id)
    return jsonify(result), status


@discipline_bp.route('/disciplines', methods=['POST'])
@admin_required
def create_discipline():
    data = request.get_json(silent=True)
    result, status = DisciplineService.create(data)
    return jsonify(result), status


@discipline_bp.route('/disciplines/<int:discipline_id>', methods=['PUT'])
@admin_required
def update_discipline(discipline_id):
    data = request.get_json(silent=True)
    result, status = DisciplineService.update(discipline_id, data)
    return jsonify(result), status


@discipline_bp.route('/disciplines/<int:discipline_id>', methods=['DELETE'])
@admin_required
def delete_discipline(discipline_id):
    result, status = DisciplineService.delete(discipline_id)
    return jsonify(result), status