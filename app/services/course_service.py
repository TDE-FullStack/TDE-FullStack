from app import db
from app.models.curso import Curso
from app.utils import paginate_response, validate_optional_text, validate_required_text

VALID_FORMATOS = {'presencial', 'EAD', 'semi-presencial'}


class CourseService:
    @staticmethod
    def _serialize(course):
        return {
            "id": course.id,
            "nome": course.nome,
            "descricao": course.descricao,
            "formato_aula": course.formato_aula,
        }

    @staticmethod
    def get_all(page, size):
        paginated = Curso.query.order_by(Curso.id).paginate(page=page, per_page=size, error_out=False)
        return paginate_response(paginated, CourseService._serialize), 200

    @staticmethod
    def get_by_id(course_id):
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404
        return CourseService._serialize(course), 200

    @staticmethod
    def create(data):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        nome, err = validate_required_text(data.get('nome'), 'Nome')
        if err:
            return {"error": err}, 400

        descricao, err = validate_optional_text(data.get('descricao'), 'descricao')
        if err:
            return {"error": err}, 400

        formato = data.get('formato_aula')
        if formato not in VALID_FORMATOS:
            return {"error": "formato_aula deve ser um de: presencial, EAD, semi-presencial"}, 400

        novo = Curso(nome=nome, descricao=descricao, formato_aula=formato)
        db.session.add(novo)
        db.session.commit()
        return {"message": "Curso criado", "id": novo.id}, 201

    @staticmethod
    def update(course_id, data):
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404
        if not isinstance(data, dict) or not data:
            return {"error": "Dados inválidos"}, 400

        if 'nome' in data:
            nome, err = validate_required_text(data['nome'], 'Nome')
            if err:
                return {"error": err}, 400
            course.nome = nome
        if 'descricao' in data:
            descricao, err = validate_optional_text(data['descricao'], 'descricao')
            if err:
                return {"error": err}, 400
            course.descricao = descricao
        if 'formato_aula' in data:
            if data['formato_aula'] not in VALID_FORMATOS:
                return {"error": "formato_aula inválido"}, 400
            course.formato_aula = data['formato_aula']

        db.session.commit()
        return {"message": "Curso atualizado"}, 200

    @staticmethod
    def delete(course_id):
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404
        if course.usuarios.count() > 0:
            return {"error": "Não é possível deletar curso com usuários ativos"}, 400
        if course.disciplinas:
            return {"error": "Não é possível deletar curso com disciplinas vinculadas"}, 400
        if course.avaliacoes:
            return {"error": "Não é possível deletar curso com avaliações vinculadas"}, 400

        db.session.delete(course)
        db.session.commit()
        return None, 204