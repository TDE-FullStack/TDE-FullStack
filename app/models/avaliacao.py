from app import db
from datetime import datetime, timezone

class TemplateAvaliacao(db.Model):
    __tablename__ = 'templates_avaliacao'

    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(255), nullable=False)
    nome_arquivo = db.Column(db.String(255), nullable=False)


class AvaliacaoQuestao(db.Model):
    __tablename__ = 'avaliacao_questoes'

    id = db.Column(db.Integer, primary_key=True)
    avaliacao_id = db.Column(db.Integer, db.ForeignKey('avaliacoes.id'), nullable=False)
    questao_id = db.Column(db.Integer, db.ForeignKey('questoes.id'), nullable=False)
    valor_questao = db.Column(db.Float, nullable=False)

    questao = db.relationship('Questao', backref='avaliacoes_associadas')


class Avaliacao(db.Model):
    __tablename__ = 'avaliacoes'

    id = db.Column(db.Integer, primary_key=True)
    curso_id = db.Column(db.Integer, db.ForeignKey('cursos.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplinas.id'), nullable=False)
    autor_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    
    semestre = db.Column(db.String(20), nullable=False)
    data_avaliacao = db.Column(db.Date, nullable=False)
    data_elaboracao = db.Column(
        db.Date,
        default=lambda: datetime.now(timezone.utc).date(),
        nullable=False
    )
    tipo = db.Column(db.String(50), nullable=False)
    
    valor = db.Column(db.Float, nullable=False)
    qtd_multipla_escolha = db.Column(db.Integer, nullable=False)
    qtd_abertas = db.Column(db.Integer, nullable=False)

    autor = db.relationship('Usuario', backref=db.backref('avaliacoes', lazy='dynamic'))
    curso = db.relationship('Curso', backref='avaliacoes')
    disciplina = db.relationship('Disciplina', backref='avaliacoes')
    
    questoes = db.relationship('AvaliacaoQuestao', backref='avaliacao', cascade='all, delete-orphan', lazy=True)