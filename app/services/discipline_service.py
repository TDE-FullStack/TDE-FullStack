from app import db
from app.models.disciplina import Disciplina
from app.models.curso import Curso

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
        paginated = Disciplina.query.paginate(page=page, per_page=size, error_out=False)
        return {
            "items": [DisciplineService._serialize(d) for d in paginated.items],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }, 200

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
            .paginate(page=page, per_page=size, error_out=False)
        )
        return {
            "items": [DisciplineService._serialize(d) for d in paginated.items],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }, 200

    @staticmethod
    def create(data):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400

        nome = data.get('nome')
        descricao = data.get('descricao')
        carga = data.get('carga_horaria')
        turno = data.get('turno')
        curso_id = data.get('curso_id')

        if not isinstance(nome, str) or not nome.strip() or len(nome) > 255:
            return {"error": "Nome é obrigatório (até 255 caracteres)"}, 400
        if descricao is not None and (not isinstance(descricao, str) or len(descricao) > 255):
            return {"error": "descricao deve ser um texto de até 255 caracteres"}, 400
        if not isinstance(carga, int) or isinstance(carga, bool) or carga <= 0:
            return {"error": "carga_horaria deve ser um inteiro positivo"}, 400
        if turno not in VALID_TURNOS:
            return {"error": "turno deve ser um de: Vespertino, Noturno"}, 400
        if not isinstance(curso_id, int) or not db.session.get(Curso, curso_id):
            return {"error": "curso_id inválido ou inexistente"}, 400

        nova = Disciplina(
            nome=nome.strip(),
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
            if not isinstance(data['nome'], str) or not data['nome'].strip():
                return {"error": "Nome inválido"}, 400
            if len(data['nome']) > 255:
                return {"error": "Nome deve ter até 255 caracteres"}, 400
            discipline.nome = data['nome'].strip()
        if 'descricao' in data:
            if data['descricao'] is not None and (
                not isinstance(data['descricao'], str) or len(data['descricao']) > 255
            ):
                return {"error": "descricao deve ser um texto de até 255 caracteres"}, 400
            discipline.descricao = data['descricao']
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
            return {"error": "Não é possível deletar disciplina com usuários ativos"}, 400

        db.session.delete(discipline)
        db.session.commit()
        return None, 204