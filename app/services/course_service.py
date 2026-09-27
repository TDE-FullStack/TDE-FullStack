from app import db
from app.models.curso import Curso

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
        paginated = Curso.query.paginate(page=page, per_page=size, error_out=False)
        return {
            "items": [CourseService._serialize(c) for c in paginated.items],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }, 200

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

        nome = data.get('nome')
        formato = data.get('formato_aula')
        descricao = data.get('descricao')
        if not isinstance(nome, str) or not nome.strip() or len(nome) > 255:
            return {"error": "Nome é obrigatório (até 255 caracteres)"}, 400
        if descricao is not None and (not isinstance(descricao, str) or len(descricao) > 255):
            return {"error": "descricao deve ser um texto de até 255 caracteres"}, 400
        if formato not in VALID_FORMATOS:
            return {"error": "formato_aula deve ser um de: presencial, EAD, semi-presencial"}, 400

        novo = Curso(nome=nome.strip(), descricao=descricao, formato_aula=formato)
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
            if not isinstance(data['nome'], str) or not data['nome'].strip():
                return {"error": "Nome inválido"}, 400
            course.nome = data['nome'].strip()
        if 'descricao' in data:
            descricao = data['descricao']
            if descricao is not None and (not isinstance(descricao, str) or len(descricao) > 255):
                return {"error": "descricao deve ser um texto de até 255 caracteres"}, 400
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

        db.session.delete(course)
        db.session.commit()
        return None, 204