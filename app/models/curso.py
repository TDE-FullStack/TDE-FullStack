from app import db

class Curso(db.Model):
    __tablename__ = 'cursos'
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(255), nullable=False)
    descricao = db.Column(db.Text)
    formato_aula = db.Column(db.String(50), nullable=False) # Enum validation manual
    disciplinas = db.relationship('Disciplina', backref='curso', lazy=True, cascade='all, delete-orphan')
