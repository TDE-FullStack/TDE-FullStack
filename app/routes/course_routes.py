from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from app.utils import admin_required
from app.services.course_service import CourseService

course_bp = Blueprint('course', __name__)

@course_bp.route('/courses', methods=['GET'])
@jwt_required()
def get_courses():
    page = int(request.args.get('page', 1))
    size = int(request.args.get('size', 10))
    courses = CourseService.get_all(page, size)
    return jsonify([{"id": c.id, "nome": c.nome} for c in courses]), 200

@course_bp.route('/courses', methods=['POST'])
@admin_required
def create_course():
    data = request.get_json()
    course = CourseService.create(data)
    return jsonify({"message": "Curso criado", "id": course.id}), 201

@course_bp.route('/courses/<int:course_id>', methods=['DELETE'])
@admin_required
def delete_course(course_id):
    from app.models.curso import curso
    from app import db
    from app.models import user_courses
    
    if user_courses.query.filter_by(curso_id=course_id).first():
        return jsonify({"error": "Não é possível deletar curso com usuários ativos"}), 400
    
    course = curso.query.get(course_id)
    if not course:
        return jsonify({"error": "curso não encontrado"}), 404
    
    db.session.delete(course)
    db.session.commit()
    return jsonify({"message": "curso deletado"}), 200
