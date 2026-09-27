from app import db

class Disciplina(db.Model):
    __tablename__ = 'disciplinas'
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(255), nullable=False)
    descricao = db.Column(db.Text)
    carga_horaria = db.Column(db.Integer, nullable=False)
    turno = db.Column(db.String(50), nullable=False) # Enum validation manual
    curso_id = db.Column(db.Integer, db.ForeignKey('cursos.id'), nullable=False)
