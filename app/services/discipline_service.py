from app import db
from app.models.disciplina import Disciplina

class DisciplineService:
    @staticmethod
    def get_all(page, size):
        return Disciplina.query.paginate(page=page, per_page=size, error_out=False).items

    @staticmethod
    def create(data):
        novo = Disciplina(**data)
        db.session.add(novo)
        db.session.commit()
        return novo
