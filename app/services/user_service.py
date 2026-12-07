from sqlalchemy.orm import selectinload
from app import db
from app.models.usuario import Usuario
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from sqlalchemy.exc import IntegrityError

VALID_TIPOS = {'admin', 'autor'}
MAX_TEXT_LENGTH = 255


class UserService:
    @staticmethod
    def _serialize_user(user, include_relations=False):
        data = {
            "id": user.id,
            "nome": user.nome,
            "email": user.email,
            "tipo": user.tipo
        }
        if include_relations:
            data["cursos"] = [{"id": c.id, "nome": c.nome} for c in user.cursos]
            data["disciplinas"] = [{"id": d.id, "nome": d.nome} for d in user.disciplinas]
        return data

    @staticmethod
    def get_by_id(user_id, requester_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        
        requester = db.session.get(Usuario, int(requester_id))
        is_admin = requester and requester.tipo == 'admin'
        is_self = str(user_id) == str(requester_id)

        if not is_admin and not is_self:
            return {"error": "Acesso negado"}, 403

        return UserService._serialize_user(user, include_relations=True), 200

    @staticmethod
    def create_user(data):
        if not isinstance(data, dict) or not data:
            return {"error": "Dados inválidos"}, 400

        required_fields = ('nome', 'email', 'senha', 'tipo')
        missing = [field for field in required_fields if not data.get(field)]
        if missing:
            return {"error": f"Campos obrigatórios ausentes: {', '.join(missing)}"}, 400

        nome = data['nome']
        email = data['email']
        senha = data['senha']
        tipo = data['tipo']

        if tipo not in VALID_TIPOS:
            return {"error": "tipo deve ser um de: admin, autor"}, 400

        if not isinstance(nome, str) or not nome.strip() or len(nome) > MAX_TEXT_LENGTH:
            return {"error": "nome deve ser um texto não vazio de até 255 caracteres"}, 400

        if not isinstance(email, str):
            return {"error": "email inválido"}, 400

        normalized_email = email.strip().lower()
        if '@' not in normalized_email or len(normalized_email) > MAX_TEXT_LENGTH:
            return {"error": "email inválido"}, 400

        if not isinstance(senha, str) or not senha.strip():
            return {"error": "Senha é obrigatória"}, 400

        existing = db.session.execute(
            db.select(Usuario).filter_by(email=normalized_email)
        ).scalar_one_or_none()
        if existing:
            return {"error": "Email já cadastrado"}, 400

        # A verificação de permissão de admin é responsabilidade do decorador
        # @admin_required aplicado na rota. Não duplicar aqui.

        novo_usuario = Usuario(
            email=normalized_email,
            nome=nome.strip(),
            tipo=tipo
        )
        novo_usuario.set_password(senha)
        db.session.add(novo_usuario)
        db.session.commit()
        return {"message": "Usuário criado com sucesso", "id": novo_usuario.id}, 201

    @staticmethod
    def update_self_data(user_id, data):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        if 'nome' in data:
            nome = data['nome']
            if not isinstance(nome, str) or not nome.strip() or len(nome) > MAX_TEXT_LENGTH:
                return {"error": "nome deve ser um texto não vazio de até 255 caracteres"}, 400
            user.nome = nome.strip()
        if 'email' in data:
            email = data['email']
            if not isinstance(email, str) or '@' not in email or len(email) > MAX_TEXT_LENGTH:
                return {"error": "email inválido"}, 400
            user.email = email.strip().lower()

        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return {"error": "Email já cadastrado"}, 400

        return {"message": "Dados atualizados com sucesso"}, 200

    @staticmethod
    def delete_user(user_id, current_user_id=None):
        if current_user_id is not None and str(user_id) == str(current_user_id):
            return {"error": "Não é possível remover o próprio usuário"}, 400

        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        
        has_questoes = user.questoes.first() is not None
        has_avaliacoes = user.avaliacoes.first() is not None
        if has_questoes or has_avaliacoes:
            return {"error": "Não é possível remover usuário com questões ou avaliações cadastradas"}, 400

        user.cursos = []
        user.disciplinas = []
        db.session.delete(user)
        db.session.commit()
        return None, 204

    @staticmethod
    def reset_password(user_id, data, current_user_id=None):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400
        nova_senha = data.get('nova_senha')
        if not isinstance(nova_senha, str) or not nova_senha.strip():
            return {"error": "Nova senha deve ser um texto não vazio"}, 400

        if current_user_id is not None and str(user_id) == str(current_user_id):
            return {"error": "Apenas a senha de outro usuário pode ser resetada por aqui"}, 400

        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        user.set_password(nova_senha)
        db.session.commit()
        return {"message": "Senha redefinida com sucesso"}, 200

    @staticmethod
    def change_password(user_id, data):
        if not isinstance(data, dict) or not data:
            return {"error": "Dados inválidos"}, 400

        senha_atual = data.get('senha_atual')
        nova_senha = data.get('nova_senha')

        if not isinstance(senha_atual, str) or not senha_atual.strip():
            return {"error": "Senha atual é obrigatória"}, 400
        if not isinstance(nova_senha, str) or not nova_senha.strip():
            return {"error": "Nova senha deve ser um texto não vazio"}, 400

        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        if not user.check_password(senha_atual):
            return {"error": "Senha atual incorreta"}, 400

        if senha_atual == nova_senha:
            return {"error": "Nova senha deve ser diferente da senha atual"}, 400

        user.set_password(nova_senha)
        db.session.commit()
        return {"message": "Senha alterada com sucesso"}, 200

    @staticmethod
    def get_all_users(page, size):
        paginated = (
            Usuario.query
            .options(selectinload(Usuario.cursos), selectinload(Usuario.disciplinas))
            .order_by(Usuario.id)
            .paginate(page=page, per_page=size, error_out=False)
        )
        return {
            "items": [
                UserService._serialize_user(u, include_relations=True)
                for u in paginated.items
            ],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }

    @staticmethod
    def add_course(user_id, course_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404

        if course in user.cursos:
            return {"error": "Usuário já está associado a este curso"}, 400

        user.cursos.append(course)
        db.session.commit()
        return {"message": "Curso vinculado com sucesso"}, 200

    @staticmethod
    def remove_course(user_id, course_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        course = db.session.get(Curso, course_id)
        if not course:
            return {"error": "Curso não encontrado"}, 404

        if course not in user.cursos:
            return {"error": "Usuário não possui vínculo com este curso"}, 400

        user.cursos.remove(course)
        db.session.commit()
        return None, 204

    @staticmethod
    def add_discipline(user_id, discipline_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        discipline = db.session.get(Disciplina, discipline_id)
        if not discipline:
            return {"error": "Disciplina não encontrada"}, 404

        if discipline in user.disciplinas:
            return {"error": "Usuário já está associado a esta disciplina"}, 400

        user.disciplinas.append(discipline)
        db.session.commit()
        return {"message": "Disciplina vinculada com sucesso"}, 200

    @staticmethod
    def remove_discipline(user_id, discipline_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404
        discipline = db.session.get(Disciplina, discipline_id)
        if not discipline:
            return {"error": "Disciplina não encontrada"}, 404

        if discipline not in user.disciplinas:
            return {"error": "Usuário não possui vínculo com esta disciplina"}, 400

        user.disciplinas.remove(discipline)
        db.session.commit()
        return None, 204