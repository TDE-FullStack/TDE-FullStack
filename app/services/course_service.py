from app import db
from app.models.curso import Curso

class CourseService:
    @staticmethod
    def get_all(page, size):
        return Curso.query.paginate(page=page, per_page=size, error_out=False).items

    @staticmethod
    def create(data):
        novo = Curso(nome=data['nome'], descricao=data['descricao'], formato_aula=data['formato_aula'])
        db.session.add(novo)
        db.session.commit()
        return novo
