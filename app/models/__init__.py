from app import db
from app.models.usuario import Usuario, usuario_curso, usuario_disciplina
from app.models.curso import Curso
from app.models.disciplina import Disciplina
from app.models.questao import Questao, OpcaoQuestao
from app.models.avaliacao import Avaliacao, AvaliacaoQuestao, TemplateAvaliacao

user_courses = usuario_curso
user_disciplines = usuario_disciplina

__all__ = [
    'db',
    'Usuario',
    'usuario_curso',
    'usuario_disciplina',
    'user_courses',
    'user_disciplines',
    'Curso',
    'Disciplina',
    'Questao',
    'OpcaoQuestao',
    'Avaliacao',
    'AvaliacaoQuestao',
    'TemplateAvaliacao',
]