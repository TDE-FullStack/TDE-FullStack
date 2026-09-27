from app import db
from app.models.usuario import Usuario
from sqlalchemy.exc import IntegrityError

VALID_TIPOS = {'admin', 'autor'}
MAX_TEXT_LENGTH = 255


class UserService:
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

        if not isinstance(email, str) or '@' not in email or len(email) > MAX_TEXT_LENGTH:
            return {"error": "email inválido"}, 400

        if not isinstance(senha, str) or not senha.strip():
            return {"error": "Senha é obrigatória"}, 400

        existing = db.session.execute(
            db.select(Usuario).filter_by(email=email)
        ).scalar_one_or_none()
        if existing:
            return {"error": "Email já cadastrado"}, 400

        # A verificação de permissão de admin é responsabilidade do decorador
        # @admin_required aplicado na rota. Não duplicar aqui.

        novo_usuario = Usuario(
            email=email,
            nome=nome,
            tipo=tipo
        )
        novo_usuario.set_password(senha)
        db.session.add(novo_usuario)
        db.session.commit()
        return {"message": "Usuário criado com sucesso"}, 201

    @staticmethod
    def update_self_data(user_id, data):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        if 'nome' in data:
            nome = data['nome']
            if not isinstance(nome, str) or not nome.strip() or len(nome) > MAX_TEXT_LENGTH:
                return {"error": "nome deve ser um texto não vazio de até 255 caracteres"}, 400
            user.nome = nome
        if 'email' in data:
            email = data['email']
            if not isinstance(email, str) or '@' not in email or len(email) > MAX_TEXT_LENGTH:
                return {"error": "email inválido"}, 400
            user.email = email

        try:
            db.session.commit()
        except IntegrityError:
            db.session.rollback()
            return {"error": "Email já cadastrado"}, 400

        return {"message": "Dados atualizados com sucesso"}, 200

    @staticmethod
    def delete_user(user_id):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        user.cursos = []
        user.disciplinas = []
        db.session.delete(user)
        db.session.commit()
        return None, 204

    @staticmethod
    def reset_password(user_id, data):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400
        nova_senha = data.get('nova_senha', data.get('new_password'))
        if not isinstance(nova_senha, str) or not nova_senha.strip():
            return {"error": "Nova senha deve ser um texto não vazio"}, 400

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
        paginated = Usuario.query.paginate(page=page, per_page=size, error_out=False)
        return {
            "items": [
                {"id": u.id, "nome": u.nome, "email": u.email, "tipo": u.tipo}
                for u in paginated.items
            ],
            "total": paginated.total,
            "page": paginated.page,
            "size": paginated.per_page,
            "pages": paginated.pages,
        }
