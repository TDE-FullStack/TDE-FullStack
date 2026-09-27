from app import db
from app.models.usuario import Usuario
from sqlalchemy.exc import IntegrityError
from flask_jwt_extended import get_jwt_identity


class UserService:
    @staticmethod
    def create_user(data, current_user_id=None):
        if Usuario.query.filter_by(email=data['email']).first():
            return {"error": "Email já cadastrado"}, 400
            
        # Verificar se o usuário atual é admin
        if current_user_id is not None:
            try:
                current_user_id = int(current_user_id)
            except (TypeError, ValueError):
                return {"error": "Acesso negado"}, 403
            current_user = db.session.get(Usuario, current_user_id)
            if not current_user or current_user.tipo != 'admin':
                return {"error": "Acesso negado"}, 403
        
        novo_usuario = Usuario(
            email=data['email'],
            nome=data['nome'],
            tipo=data['tipo']
        )
        novo_usuario.set_password(data['senha'])
        db.session.add(novo_usuario)
        db.session.commit()
        return {"message": "Usuário criado com sucesso"}, 201

    @staticmethod
    def update_self_data(user_id, data):
        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        if 'nome' in data:
            user.nome = data['nome']
        if 'email' in data:
            user.email = data['email']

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
        return {"message": "Usuário deletado com sucesso"}, 200

    @staticmethod
    def reset_password(user_id, data):
        if not isinstance(data, dict):
            return {"error": "Dados inválidos"}, 400
        password = data.get('new_password')
        if not isinstance(password, str) or not password.strip():
            return {"error": "Nova senha deve ser um texto não vazio"}, 400

        user = db.session.get(Usuario, user_id)
        if not user:
            return {"error": "Usuário não encontrado"}, 404

        user.set_password(password)
        db.session.commit()
        return {"message": "Senha redefinida com sucesso"}, 200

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
