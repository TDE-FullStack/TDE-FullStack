from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.utils import admin_required, get_json_body, get_pagination_params, no_content
from app.services.course_service import CourseService

course_bp = Blueprint('course', __name__)


@course_bp.route('/courses', methods=['GET'])
@jwt_required()
def get_courses():
    page, size = get_pagination_params()
    result, status = CourseService.get_all(page, size)
    return jsonify(result), status


@course_bp.route('/courses/<int:course_id>', methods=['GET'])
@jwt_required()
def get_course(course_id):
    result, status = CourseService.get_by_id(course_id)
    return jsonify(result), status


@course_bp.route('/courses', methods=['POST'])
@admin_required
def create_course():
    data, error_response = get_json_body()
    if error_response:
        return error_response
    result, status = CourseService.create(data)
    return jsonify(result), status


@course_bp.route('/courses/<int:course_id>', methods=['PUT'])
@admin_required
def update_course(course_id):
    data, error_response = get_json_body()
    if error_response:
        return error_response
    result, status = CourseService.update(course_id, data)
    return jsonify(result), status


@course_bp.route('/courses/<int:course_id>', methods=['DELETE'])
@admin_required
def delete_course(course_id):
    result, status = CourseService.delete(course_id)
    if status == 204:
        return no_content()
    return jsonify(result), status