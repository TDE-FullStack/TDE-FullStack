from app import db
from app.models.disciplina import Disciplina
from app.models.curso import Curso
from app.utils import paginate_response, validate_optional_text, validate_required_text

VALID_TURNOS = {'Vespertino', 'Noturno'}


class DisciplineService:
    @staticmethod
    def _serialize(discipline):
        return {
            "id": discipline.id,
            "nome": discipline.nome,
            "descricao": discipline.descricao,
            "carga_horaria": discipline.carga_horaria,
            "turno": discipline.turno,
            "curso_id": discipline.curso_id,
        }

    @staticmethod
    def get_all(page, size):
        paginated = Disciplina.query.order_by(Disciplina.id).paginate(page=page, per_page=size, error_out=False)
        return paginate_response(paginated, DisciplineService._serialize), 200

    @staticmethod
    def get_by_id(discipline_id):
        discipline = db.session.get(Disciplina, discipline_id)
        if not discipline:
            return {"error": "Disciplina não encontrada"}, 404
        return DisciplineService._serialize(discipline), 200

    @staticmethod
    def get_by_course(course_id, page, size):
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404
        paginated = (
            Disciplina.query
            .filter_by(curso_id=course_id)
            .order_by(Disciplina.id)
            .paginate(page=page, per_page=size, error_out=False)
        )
        return paginate_response(paginated, DisciplineService._serialize), 200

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

        carga = data.get('carga_horaria')
        turno = data.get('turno')
        curso_id = data.get('curso_id')

        if not isinstance(carga, int) or isinstance(carga, bool) or carga <= 0:
            return {"error": "carga_horaria deve ser um inteiro positivo"}, 400
        if turno not in VALID_TURNOS:
            return {"error": "turno deve ser um de: Vespertino, Noturno"}, 400
        if not isinstance(curso_id, int) or not db.session.get(Curso, curso_id):
            return {"error": "curso_id inválido ou inexistente"}, 400

        nova = Disciplina(
            nome=nome,
            descricao=descricao,
            carga_horaria=carga,
            turno=turno,
            curso_id=curso_id,
        )
        db.session.add(nova)
        db.session.commit()
        return {"message": "Disciplina criada", "id": nova.id}, 201

    @staticmethod
    def update(discipline_id, data):
        discipline = db.session.get(Disciplina, discipline_id)
        if not discipline:
            return {"error": "Disciplina não encontrada"}, 404
        if not isinstance(data, dict) or not data:
            return {"error": "Dados inválidos"}, 400

        if 'nome' in data:
            nome, err = validate_required_text(data['nome'], 'Nome')
            if err:
                return {"error": err}, 400
            discipline.nome = nome
        if 'descricao' in data:
            descricao, err = validate_optional_text(data['descricao'], 'descricao')
            if err:
                return {"error": err}, 400
            discipline.descricao = descricao
        if 'carga_horaria' in data:
            carga = data['carga_horaria']
            if not isinstance(carga, int) or isinstance(carga, bool) or carga <= 0:
                return {"error": "carga_horaria deve ser um inteiro positivo"}, 400
            discipline.carga_horaria = carga
        if 'turno' in data:
            if data['turno'] not in VALID_TURNOS:
                return {"error": "turno inválido"}, 400
            discipline.turno = data['turno']
        if 'curso_id' in data:
            if not isinstance(data['curso_id'], int) or not db.session.get(Curso, data['curso_id']):
                return {"error": "curso_id inválido ou inexistente"}, 400
            discipline.curso_id = data['curso_id']

        db.session.commit()
        return {"message": "Disciplina atualizada"}, 200

    @staticmethod
    def delete(discipline_id):
        discipline = db.session.get(Disciplina, discipline_id)
        if not discipline:
            return {"error": "Disciplina não encontrada"}, 404
        if discipline.usuarios.count() > 0:
            return {"error": "Não é possível remover a disciplina: existem usuários associados"}, 400
        if discipline.questoes.first() is not None:
            return {"error": "Não é possível remover a disciplina: existem questões associadas"}, 400
        if bool(discipline.avaliacoes):
            return {"error": "Não é possível remover a disciplina: existem avaliações associadas"}, 400

        db.session.delete(discipline)
        db.session.commit()
        return None, 204