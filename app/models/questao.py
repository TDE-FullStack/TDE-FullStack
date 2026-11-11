from app import db

class Questao(db.Model):
    __tablename__ = 'questoes'

    id = db.Column(db.Integer, primary_key=True)
    tipo = db.Column(db.String(20), nullable=False)
    dificuldade = db.Column(db.String(20), nullable=False)
    descricao = db.Column(db.Text, nullable=False)
    
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplinas.id'), nullable=False)
    autor_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)

    disciplina = db.relationship('Disciplina', backref=db.backref('questoes', lazy='dynamic'))
    autor = db.relationship('Usuario', backref=db.backref('questoes', lazy='dynamic'))
    opcoes = db.relationship('OpcaoQuestao', backref='questao', cascade='all, delete-orphan', lazy=True)


class OpcaoQuestao(db.Model):
    __tablename__ = 'opcoes_questao'

    id = db.Column(db.Integer, primary_key=True)
    questao_id = db.Column(db.Integer, db.ForeignKey('questoes.id'), nullable=False)
    texto = db.Column(db.Text, nullable=False)
    correta = db.Column(db.Boolean, default=False, nullable=False)